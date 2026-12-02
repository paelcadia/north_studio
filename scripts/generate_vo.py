#!/usr/bin/env python3
"""Generate per-scene voice-over audio for yt_en, yt_id, and tiktok."""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

PLATFORMS = ("yt_en", "yt_id", "tiktok")
VOICES = {"yt_en": "en-US-AndrewNeural", "yt_id": "id-ID-ArdiNeural", "tiktok": "id-ID-ArdiNeural"}
ROOT = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT / "config" / "studio_config.json"


def load_config() -> dict[str, Any]:
    try:
        value = json.loads(CONFIG_PATH.read_text(encoding="utf-8-sig"))
    except FileNotFoundError:
        return {}
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read studio config {CONFIG_PATH}: {exc}") from exc
    if not isinstance(value, dict):
        raise RuntimeError("studio_config.json must contain a JSON object")
    return value


def read_scenes(path: Path) -> list[dict[str, Any]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read valid JSON from {path}: {exc}") from exc
    scenes = data.get("scenes") if isinstance(data, dict) else None
    if not isinstance(scenes, list) or not scenes:
        raise RuntimeError(f"{path.name} must contain a non-empty 'scenes' array")
    for index, scene in enumerate(scenes, start=1):
        if not isinstance(scene, dict) or not str(scene.get("scene_id", "")).strip():
            raise RuntimeError(f"Scene {index} in {path.name} is missing scene_id")
        if not str(scene.get("narration_text", "")).strip():
            raise RuntimeError(f"Scene {scene.get('scene_id', index)} in {path.name} is missing narration_text")
    return scenes


def probe_duration(path: Path, ffprobe: str) -> float:
    result = subprocess.run(
        [ffprobe, "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        check=True, capture_output=True, text=True,
    )
    try:
        duration = float(result.stdout.strip())
    except ValueError as exc:
        raise RuntimeError(f"ffprobe returned no valid duration for {path}") from exc
    if duration <= 0:
        raise RuntimeError(f"Audio has invalid duration: {path}")
    return round(duration, 3)


def elevenlabs_voice(platform: str, config: dict[str, Any]) -> str:
    suffix = "EN" if platform == "yt_en" else "ID"
    env_voice = os.environ.get(f"ELEVENLABS_VOICE_ID_{suffix}", "").strip()
    voice_config = config.get("tts", {}).get("elevenlabs", {}).get("voice_ids", {})
    return env_voice or str(voice_config.get(platform, "")).strip()


def synthesize_elevenlabs(text: str, voice_id: str, api_key: str, model_id: str, output: Path) -> None:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({"text": text, "model_id": model_id,
                          "voice_settings": {"stability": 0.5, "similarity_boost": 0.75}}).encode("utf-8")
    request = Request(url, data=payload, headers={"xi-api-key": api_key,
                       "Content-Type": "application/json", "Accept": "audio/mpeg"}, method="POST")
    try:
        with urlopen(request, timeout=120) as response:
            audio = response.read()
    except (HTTPError, URLError, TimeoutError) as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:500] if isinstance(exc, HTTPError) else str(exc)
        raise RuntimeError(f"ElevenLabs TTS request failed: {detail}") from exc
    if not audio:
        raise RuntimeError("ElevenLabs returned an empty audio response")
    output.write_bytes(audio)


async def generate_platform(workspace: Path, platform: str, provider: str, config: dict[str, Any], ffprobe: str) -> None:
    scenes = read_scenes(workspace / f"script_{platform}.json")
    audio_dir = workspace / "audio" / platform
    audio_dir.mkdir(parents=True, exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    voice_id = elevenlabs_voice(platform, config) if provider == "elevenlabs" else ""
    actual_provider = provider
    if provider == "elevenlabs" and (not api_key or not voice_id):
        missing = "ELEVENLABS_API_KEY" if not api_key else f"ELEVENLABS_VOICE_ID_{'EN' if platform == 'yt_en' else 'ID'}"
        print(f"Warning: {missing} is empty; using edge-tts for {platform}.", file=sys.stderr)
        actual_provider = "edge"
    edge_tts = None
    if actual_provider == "edge":
        try:
            import edge_tts as edge_tts_module
            edge_tts = edge_tts_module
        except ImportError as exc:
            raise RuntimeError("edge-tts is not installed; run 'python -m pip install -r requirements.txt'") from exc
    tts_config = config.get("tts", {})
    model_id = str(tts_config.get("elevenlabs", {}).get("model_id", "eleven_multilingual_v2"))
    edge_voice = str(tts_config.get("edge_voices", {}).get(platform, VOICES[platform]))
    manifest: list[dict[str, Any]] = []
    for index, scene in enumerate(scenes, start=1):
        output = audio_dir / f"vo_{index:02d}.mp3"
        if actual_provider == "elevenlabs":
            synthesize_elevenlabs(str(scene["narration_text"]), voice_id, api_key, model_id, output)
        else:
            await edge_tts.Communicate(str(scene["narration_text"]), edge_voice).save(str(output))
        if not output.is_file() or output.stat().st_size == 0:
            raise RuntimeError(f"TTS did not produce a non-empty file: {output}")
        duration = probe_duration(output, ffprobe)
        manifest.append({"scene_id": str(scene["scene_id"]),
                         "audio_path": output.relative_to(workspace).as_posix(),
                         "duration_sec": duration})
        print(f"{platform}/{scene['scene_id']}: {output} ({duration:.3f}s)")
    manifest_path = audio_dir / "manifest.json"
    manifest_path.write_text(json.dumps({"platform": platform, "scenes": manifest},
                                        ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Manifest: {manifest_path}")


async def generate(workspace: Path, platforms: list[str], provider: str) -> None:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        raise RuntimeError("ffprobe was not found on PATH; install FFmpeg and make ffprobe available")
    config = load_config()
    for platform in platforms:
        await generate_platform(workspace, platform, provider, config, ffprobe)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    config = load_config()
    parser.add_argument("--workspace", required=True, type=Path, help="Project workspace folder")
    parser.add_argument("--platform", choices=(*PLATFORMS, "all"), default="all")
    configured_provider = str(config.get("tts", {}).get("default_provider", "edge")).lower()
    default_provider = os.environ.get("TTS_PROVIDER", configured_provider).strip().lower() or "edge"
    parser.add_argument("--provider", choices=("edge", "elevenlabs"), default=default_provider)
    args = parser.parse_args()
    if args.provider not in ("edge", "elevenlabs"):
        parser.error("TTS_PROVIDER must be 'edge' or 'elevenlabs'")
    workspace = args.workspace.expanduser().resolve()
    if not workspace.is_dir():
        parser.error(f"workspace folder does not exist: {workspace}")
    platforms = list(PLATFORMS) if args.platform == "all" else [args.platform]
    try:
        asyncio.run(generate(workspace, platforms, args.provider))
    except Exception as exc:
        detail = exc.stderr.strip() if isinstance(exc, subprocess.CalledProcessError) and exc.stderr else str(exc)
        print(f"Error: {detail}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
