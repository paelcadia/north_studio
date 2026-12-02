#!/usr/bin/env python3
"""Generate per-scene video clips for yt_en, yt_id, and tiktok."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
from pathlib import Path
from typing import Any

PLATFORMS = ("yt_en", "yt_id", "tiktok")
FORMATS = {"yt_en": ("16:9", 1920, 1080), "yt_id": ("16:9", 1920, 1080),
           "tiktok": ("9:16", 1080, 1920)}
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


def configured_resolutions(config: dict[str, Any]) -> dict[str, tuple[int, int]]:
    defaults = {key: (value[1], value[2]) for key, value in FORMATS.items()}
    raw = config.get("video", {}).get("resolutions", {})
    for platform, dimensions in raw.items():
        if platform not in defaults:
            continue
        if (not isinstance(dimensions, list) or len(dimensions) != 2
                or any(not isinstance(x, int) or x <= 0 for x in dimensions)):
            raise RuntimeError(f"video.resolutions.{platform} must be [positive_width, positive_height]")
        width, height = dimensions
        expected_aspect = FORMATS[platform][0]
        if (expected_aspect == "16:9" and width * 9 != height * 16
                or expected_aspect == "9:16" and width * 16 != height * 9):
            raise RuntimeError(f"video.resolutions.{platform} must preserve {expected_aspect} aspect ratio")
        defaults[platform] = (width, height)
    return defaults


def load_storyboard(path: Path, platform: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Cannot read valid JSON from {path}: {exc}") from exc
    if not isinstance(data, dict):
        raise RuntimeError("storyboard.json must be a JSON object")
    platforms = data.get("platforms")
    item = platforms.get(platform) if isinstance(platforms, dict) else None
    if not isinstance(item, dict):
        raise RuntimeError(f"storyboard.json must contain platforms.{platform}")
    expected_aspect = FORMATS[platform][0]
    if item.get("format") != expected_aspect:
        raise RuntimeError(f"platforms.{platform}.format must be '{expected_aspect}'")
    scenes = item.get("scenes")
    if not isinstance(scenes, list) or not scenes:
        raise RuntimeError(f"platforms.{platform} must contain a non-empty 'scenes' array")
    durations = 0.0
    for index, scene in enumerate(scenes, start=1):
        if not isinstance(scene, dict) or not str(scene.get("scene_id", "")).strip():
            raise RuntimeError(f"Scene {index} in {platform} is missing scene_id")
        if not str(scene.get("visual_prompt", "")).strip():
            raise RuntimeError(f"Scene {scene.get('scene_id', index)} in {platform} is missing visual_prompt")
        try:
            duration = float(scene["duration_sec"])
        except (KeyError, TypeError, ValueError) as exc:
            raise RuntimeError(f"Scene {scene['scene_id']} has an invalid duration_sec") from exc
        if duration <= 0:
            raise RuntimeError(f"Scene {scene['scene_id']} duration_sec must be positive")
        durations += duration
    if platform == "tiktok" and not 45 <= durations <= 60:
        raise RuntimeError(f"TikTok storyboard duration must total 45–60 seconds; got {durations:g}")
    return data, scenes


def filter_escape_path(path: Path) -> str:
    value = path.resolve().as_posix()
    return value.replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")


def make_mock(ffmpeg: str, output: Path, scene_id: str, prompt: str,
              width: int, height: int, duration: float) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    snippet = prompt.strip().replace("\r", " ").replace("\n", " ")[:260]
    text = scene_id + "\n\n" + textwrap.fill(snippet, width=30 if height > width else 52)
    temp_name: str | None = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", suffix=".txt",
                                         prefix="scene_", dir=output.parent, delete=False) as handle:
            handle.write(text)
            temp_name = handle.name
        textfile = filter_escape_path(Path(temp_name))
        fontsize = max(28, min(width, height) // 24)
        video_filter = (f"drawtext=textfile='{textfile}':fontcolor=white:fontsize={fontsize}:"
                        "x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.58:"
                        "boxborderw=24:line_spacing=12")
        command = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i",
                   f"color=c=0x18212b:s={width}x{height}:r=24:d={duration}", "-vf", video_filter,
                   "-t", str(duration), "-an", "-c:v", "libx264", "-preset", "ultrafast",
                   "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output)]
        subprocess.run(command, check=True, capture_output=True, text=True)
    finally:
        if temp_name:
            Path(temp_name).unlink(missing_ok=True)


def call_video_api(prompt: str, duration: float, aspect_ratio: str, output_path: Path) -> None:
    """Provider integration placeholder; no video provider is configured yet."""
    api_key = os.environ.get("VIDEO_API_KEY")
    if not api_key:
        raise RuntimeError("VIDEO_API_KEY is not set; configure it before using --mode api")
    _ = (prompt, duration, aspect_ratio, output_path, api_key)
    raise NotImplementedError("VIDEO_API_KEY was found, but no provider integration is configured.")


def generate_platform(workspace: Path, data: dict[str, Any], platform: str,
                      mode: str, ffmpeg: str | None, ffprobe: str | None,
                      resolutions: dict[str, tuple[int, int]]) -> None:
    _, scenes = load_storyboard(workspace / "storyboard.json", platform)
    aspect = FORMATS[platform][0]
    width, height = resolutions[platform]
    clips_dir = workspace / "clips" / platform
    clips_dir.mkdir(parents=True, exist_ok=True)
    anchor = str(data.get("art_style_anchor", ""))
    platform_anchor = str(data["platforms"][platform].get("art_style_anchor", ""))
    for index, scene in enumerate(scenes, start=1):
        output = clips_dir / f"vid_{index:02d}.mp4"
        duration, prompt = float(scene["duration_sec"]), str(scene["visual_prompt"])
        if mode == "mock":
            assert ffmpeg
            make_mock(ffmpeg, output, str(scene["scene_id"]), prompt, width, height, duration)
        elif mode == "api":
            full_prompt = "\n\n".join(part for part in (anchor, platform_anchor, prompt) if part)
            call_video_api(full_prompt, duration, aspect, output)
        else:  # MCP renderers write clips into this contract directory before validation.
            if not output.is_file() or output.stat().st_size == 0:
                raise RuntimeError(
                    f"MCP clip missing or empty: {output}. Render scene {scene['scene_id']} there first."
                )
            if ffprobe:
                result = subprocess.run(
                    [ffprobe, "-v", "error", "-select_streams", "v:0", "-show_entries",
                     "stream=width,height", "-of", "json", str(output)],
                    check=True, capture_output=True, text=True,
                )
                try:
                    streams = json.loads(result.stdout).get("streams", [])
                    width_actual, height_actual = int(streams[0]["width"]), int(streams[0]["height"])
                except (IndexError, KeyError, TypeError, ValueError, json.JSONDecodeError) as exc:
                    raise RuntimeError(f"MCP clip is not a readable video: {output}") from exc
                if (width_actual, height_actual) != (width, height):
                    raise RuntimeError(
                        f"MCP clip {output} must be {width}x{height}; got {width_actual}x{height_actual}"
                    )
        if not output.is_file() or output.stat().st_size == 0:
            raise RuntimeError(f"Generator did not produce a non-empty clip: {output}")
        print(f"{platform}/{scene['scene_id']}: {output} ({duration:g}s, {aspect})")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", required=True, type=Path, help="Project workspace folder")
    parser.add_argument("--platform", choices=(*PLATFORMS, "all"), default="all")
    config = load_config()
    configured_mode = str(config.get("video", {}).get("default_provider", "mock")).lower()
    default_mode = os.environ.get("VIDEO_PROVIDER", configured_mode).strip().lower() or "mock"
    parser.add_argument("--mode", choices=("mock", "claude_mcp", "api"), default=default_mode)
    args = parser.parse_args()
    if args.mode not in ("mock", "claude_mcp", "api"):
        parser.error("VIDEO_PROVIDER must be 'mock', 'claude_mcp', or 'api'")
    workspace = args.workspace.expanduser().resolve()
    if not workspace.is_dir():
        parser.error(f"workspace folder does not exist: {workspace}")
    platforms = list(PLATFORMS) if args.platform == "all" else [args.platform]
    try:
        data = json.loads((workspace / "storyboard.json").read_text(encoding="utf-8-sig"))
        if not isinstance(data, dict):
            raise RuntimeError("storyboard.json must be a JSON object")
        resolutions = configured_resolutions(config)
        ffmpeg = shutil.which("ffmpeg") if args.mode == "mock" else None
        if args.mode == "mock" and not ffmpeg:
            raise RuntimeError("ffmpeg was not found on PATH")
        ffprobe = shutil.which("ffprobe") if args.mode == "claude_mcp" else None
        for platform in platforms:
            generate_platform(workspace, data, platform, args.mode, ffmpeg, ffprobe, resolutions)
    except NotImplementedError as exc:
        print(f"API mode is not ready: {exc}", file=sys.stderr)
        return 2
    except (RuntimeError, OSError, json.JSONDecodeError, subprocess.CalledProcessError) as exc:
        detail = exc.stderr.strip() if isinstance(exc, subprocess.CalledProcessError) and exc.stderr else str(exc)
        print(f"Error: {detail}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
