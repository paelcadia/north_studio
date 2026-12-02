#!/usr/bin/env python3
"""Synchronize all platform clips to voice-over and render three final MP4 files."""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

PLATFORMS = ("yt_en", "yt_id", "tiktok")


def run_probe(ffprobe: str, path: Path) -> float:
    result = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration",
                             "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
                           check=True, capture_output=True, text=True)
    try:
        duration = float(result.stdout.strip())
    except ValueError as exc:
        raise RuntimeError(f"ffprobe returned no valid duration for {path}") from exc
    if duration <= 0:
        raise RuntimeError(f"Invalid media duration: {path}")
    return duration


def inside_workspace(workspace: Path, relative: str, label: str) -> Path:
    candidate = (workspace / relative).resolve()
    try:
        candidate.relative_to(workspace)
    except ValueError as exc:
        raise RuntimeError(f"{label} must be inside workspace: {relative}") from exc
    return candidate


def load_scenes(path: Path, label: str) -> list[dict[str, Any]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read valid JSON from {path}: {exc}") from exc
    scenes = data.get("scenes") if isinstance(data, dict) else None
    if not isinstance(scenes, list) or not scenes:
        raise RuntimeError(f"{label} must contain a non-empty 'scenes' array")
    ids: list[str] = []
    for index, item in enumerate(scenes, start=1):
        scene_id = str(item.get("scene_id", "")).strip() if isinstance(item, dict) else ""
        if not scene_id:
            raise RuntimeError(f"{label} scene {index} is missing scene_id")
        ids.append(scene_id)
    if len(ids) != len(set(ids)):
        raise RuntimeError(f"{label} contains duplicate scene_id values")
    return scenes


def load_manifest(path: Path) -> list[dict[str, Any]]:
    scenes = load_scenes(path, f"Manifest {path}")
    for scene in scenes:
        if not str(scene.get("audio_path", "")).strip():
            raise RuntimeError(f"Manifest scene {scene['scene_id']} is missing audio_path")
    return scenes


def render_platform(workspace: Path, platform: str, ffmpeg: str, ffprobe: str) -> Path:
    storyboard_path = workspace / "storyboard.json"
    try:
        storyboard = json.loads(storyboard_path.read_text(encoding="utf-8-sig"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read valid JSON from {storyboard_path}: {exc}") from exc
    platforms = storyboard.get("platforms") if isinstance(storyboard, dict) else None
    platform_data = platforms.get(platform) if isinstance(platforms, dict) else None
    if not isinstance(platform_data, dict):
        raise RuntimeError(f"storyboard.json must contain platforms.{platform}")
    storyboard_scenes = platform_data.get("scenes")
    if not isinstance(storyboard_scenes, list) or not storyboard_scenes:
        raise RuntimeError(f"platforms.{platform} must contain a non-empty scenes array")
    storyboard_ids = [str(item.get("scene_id", "")).strip() for item in storyboard_scenes]
    if any(not scene_id for scene_id in storyboard_ids) or len(storyboard_ids) != len(set(storyboard_ids)):
        raise RuntimeError(f"platforms.{platform} contains missing or duplicate scene IDs")

    manifest_path = workspace / "audio" / platform / "manifest.json"
    manifest = load_manifest(manifest_path)
    manifest_ids = [str(item["scene_id"]) for item in manifest]
    if manifest_ids != storyboard_ids:
        raise RuntimeError(f"Scene order/IDs in {manifest_path} do not match storyboard platforms.{platform}")

    clips_dir = workspace / "clips" / platform
    pairs: list[tuple[str, Path, Path, float, float]] = []
    for index, item in enumerate(manifest, start=1):
        scene_id = str(item["scene_id"])
        audio = inside_workspace(workspace, str(item["audio_path"]), "audio_path")
        clip = clips_dir / f"vid_{index:02d}.mp4"
        if not audio.is_file() or audio.stat().st_size == 0:
            raise RuntimeError(f"Missing or empty audio for {platform}/{scene_id}: {audio}")
        if not clip.is_file() or clip.stat().st_size == 0:
            raise RuntimeError(f"Missing or empty video clip for {platform}/{scene_id}: {clip}")
        pairs.append((scene_id, audio, clip, run_probe(ffprobe, audio), run_probe(ffprobe, clip)))

    output = workspace / f"final_{platform}.mp4"
    with tempfile.TemporaryDirectory(prefix=f".edit_{platform}_", dir=workspace) as temp:
        temp_dir = Path(temp)
        rendered: list[Path] = []
        for index, (scene_id, audio, clip, audio_duration, video_duration) in enumerate(pairs, start=1):
            scene_output = temp_dir / f"scene_{index:02d}.mp4"
            command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(clip), "-i", str(audio),
                       "-map", "0:v:0", "-map", "1:a:0", "-vf", f"setpts={audio_duration / video_duration:.12f}*PTS",
                       "-t", f"{audio_duration:.6f}", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                       "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-af", "apad",
                       "-movflags", "+faststart", str(scene_output)]
            subprocess.run(command, check=True, capture_output=True, text=True)
            if not scene_output.is_file() or scene_output.stat().st_size == 0:
                raise RuntimeError(f"FFmpeg produced no synchronized scene for {platform}/{scene_id}")
            rendered.append(scene_output)
            print(f"{platform}/{scene_id}: video {video_duration:.3f}s -> VO {audio_duration:.3f}s")

        concat_file = temp_dir / "concat.txt"
        concat_lines = [f"file '{item.resolve().as_posix().replace(chr(39), chr(39) + chr(92) + chr(39) + chr(39))}'"
                        for item in rendered]
        concat_file.write_text("\n".join(concat_lines) + "\n", encoding="utf-8")
        command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
                   "-i", str(concat_file), "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                   "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(output)]
        subprocess.run(command, check=True, capture_output=True, text=True)
    if not output.is_file() or output.stat().st_size == 0:
        raise RuntimeError(f"Final render missing or empty: {output}")
    print(f"Rendered: {output} ({run_probe(ffprobe, output):.3f}s)")
    return output


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", required=True, type=Path, help="Project workspace folder")
    args = parser.parse_args()
    workspace = args.workspace.expanduser().resolve()
    if not workspace.is_dir():
        parser.error(f"workspace folder does not exist: {workspace}")
    try:
        ffmpeg, ffprobe = shutil.which("ffmpeg"), shutil.which("ffprobe")
        if not ffmpeg or not ffprobe:
            raise RuntimeError("Both ffmpeg and ffprobe must be available on PATH")
        outputs = [render_platform(workspace, platform, ffmpeg, ffprobe) for platform in PLATFORMS]
        invalid = [str(path) for path in outputs if not path.is_file() or path.stat().st_size <= 0]
        if len(outputs) != 3 or invalid:
            raise RuntimeError(f"Final output verification failed; missing/empty: {', '.join(invalid) or 'output count != 3'}")
        print("Verified all three final MP4 files are present and non-empty.")
    except (RuntimeError, OSError, subprocess.CalledProcessError) as exc:
        detail = exc.stderr.strip() if isinstance(exc, subprocess.CalledProcessError) and exc.stderr else str(exc)
        print(f"Error: {detail}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
