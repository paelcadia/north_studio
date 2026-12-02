#!/usr/bin/env python3
"""Extract a YouTube transcript or PDF text into workspace/source_material.txt."""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse


def youtube_video_id(url: str) -> str:
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower().removeprefix("www.")
    if host == "youtu.be":
        video_id = parsed.path.strip("/").split("/")[0]
    elif host in {"youtube.com", "m.youtube.com", "music.youtube.com"}:
        parts = [part for part in parsed.path.split("/") if part]
        video_id = (parse_qs(parsed.query).get("v", [""])[0] if parsed.path == "/watch"
                    else parts[1] if len(parts) > 1 and parts[0] in {"shorts", "embed", "live"} else "")
    else:
        video_id = ""
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
        raise ValueError("URL YouTube tidak valid atau tidak memuat ID video 11 karakter.")
    return video_id


def extract_youtube(url: str) -> str:
    video_id = youtube_video_id(url)
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
        api = YouTubeTranscriptApi()
        if hasattr(api, "fetch"):
            transcript = api.fetch(video_id, languages=["en", "id"])
            entries = transcript.to_raw_data() if hasattr(transcript, "to_raw_data") else transcript
        else:  # Compatibility with older youtube-transcript-api releases.
            entries = YouTubeTranscriptApi.get_transcript(video_id, languages=["en", "id"])
    except ImportError as exc:
        raise RuntimeError("youtube-transcript-api belum terpasang; jalankan pip install -r requirements.txt") from exc
    except Exception as exc:
        raise RuntimeError(f"Gagal mengambil transkrip YouTube: {exc}") from exc
    text = "\n".join(str(item.get("text", "")).strip() for item in entries if item.get("text", "").strip())
    if not text:
        raise RuntimeError("Transkrip YouTube kosong atau tidak tersedia.")
    return f"Source: YouTube {url}\nVideo ID: {video_id}\n\n{text}\n"


def extract_pdf(path: Path) -> str:
    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise RuntimeError("pypdf belum terpasang; jalankan pip install -r requirements.txt") from exc
    if not path.is_file():
        raise RuntimeError(f"File PDF tidak ditemukan: {path}")
    try:
        reader = PdfReader(str(path))
        pages = [page.extract_text() or "" for page in reader.pages]
    except Exception as exc:
        raise RuntimeError(f"Gagal membaca PDF {path}: {exc}") from exc
    text = "\n\n".join(f"[Halaman {index}]\n{content.strip()}"
                         for index, content in enumerate(pages, start=1) if content.strip())
    if not text.strip():
        raise RuntimeError("PDF tidak memiliki teks yang dapat diekstrak (mungkin berupa scan gambar).")
    return f"Source: PDF {path.name}\n\n{text}\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", required=True, type=Path, help="Project workspace folder")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--youtube", help="URL video YouTube")
    source.add_argument("--pdf", type=Path, help="Path ke file PDF")
    args = parser.parse_args()
    workspace = args.workspace.expanduser().resolve()
    if not workspace.is_dir():
        parser.error(f"workspace folder does not exist: {workspace}")
    try:
        text = extract_youtube(args.youtube) if args.youtube else extract_pdf(args.pdf.expanduser().resolve())
        output = workspace / "source_material.txt"
        output.write_text(text, encoding="utf-8")
        print(f"Extracted source material: {output} ({len(text)} characters)")
    except (RuntimeError, OSError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
