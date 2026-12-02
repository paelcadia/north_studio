# SOP Orchestrator Konten Trading Lintas Platform

## Batas proyek
Setiap proyek video baru berada di `workspace/video_<YYYYMMDD_HHMMSS>/`. Simpan brief, sumber, JSON, audio, klip, dan render di workspace tersebut. Pertahankan seluruh desain UI, Cozy Garden, dan simulasi bawaan My Office; jangan ubah aplikasi, server, hooks, frontend, atau grand design.

## Penemuan skill gaya dinamis
Pada awal setiap proyek, Sari, Bima, dan Dimas wajib memindai semua `.claude/skills/*/SKILL.md`, membaca nama/deskripsi skill, lalu memuat skill gaya yang disebut eksplisit dalam brief Owner atau dicantumkan pada `config/studio_config.json` → `active_style_skills`. Terapkan hanya skill gaya terpilih selain aturan editorial inti `trading-funnel-blueprint` dan `viral-story-blueprint`. Skill baru dapat dibuat dengan `.claude/skills/_TEMPLATE_VIDEO_STYLE.md`.

## Urutan produksi
Semua worker memakai path persis yang sama, `<workspace_aktif>`, dari root repo.

1. Jika Owner memberi URL YouTube atau PDF, jalankan `python scripts/extract_source.py --workspace <workspace_aktif> --youtube <url>` atau `python scripts/extract_source.py --workspace <workspace_aktif> --pdf <path>`. Untuk sumber lebih dari satu, ekstrak satu per satu dan gabungkan dengan label sumber. Sari lalu memverifikasi fakta, menerapkan skill gaya aktif, dan menulis `storyboard.json` berisi `platforms.yt_en`, `platforms.yt_id`, `platforms.tiktok`.
2. Bima menulis `script_yt_en.json`, `script_yt_id.json`, dan `script_tiktok.json` sesuai storyboard serta skill aktif.
3. Laras dan Dimas bekerja paralel. Laras: `python scripts/generate_vo.py --workspace <workspace_aktif> --platform all` (opsional `--provider edge|elevenlabs`). Dimas memakai mock: `python scripts/generate_video.py --workspace <workspace_aktif> --platform all --mode mock`. Provider video dapat diatur `mock`, `claude_mcp`, atau `api`; untuk MCP, Dimas merender klip melalui tool MCP langsung ke `clips/<platform>/vid_NN.mp4`, lalu menjalankan worker dengan `--mode claude_mcp` untuk validasi.
4. Raka menjalankan `python scripts/edit_video.py --workspace <workspace_aktif>` setelah audio dan klip ketiga platform lengkap. Hasil: `final_yt_en.mp4`, `final_yt_id.mp4`, dan `final_tiktok.mp4`.
5. Setelah ketiga file final terverifikasi, laporkan dan minta ACC Owner. Jangan menerbitkan sebelum ACC.

## Provider dan style skills
Salin `.env.example` menjadi `.env` lalu muat variabelnya di shell sebelum menjalankan worker. `TTS_PROVIDER` memilih `edge` atau `elevenlabs`; CLI `--provider` dapat memilih per run. `VIDEO_PROVIDER` memilih `mock`, `claude_mcp`, atau `api`; CLI `--mode` dapat mengganti pilihan. Jangan commit rahasia API. `config/studio_config.json` memuat voice/model, resolusi, dan skill gaya aktif.

Skill gaya adalah folder baru dengan `SKILL.md` berdasar template. Sebut nama skill dalam brief atau tambahkan nama folder/skill ke `active_style_skills` untuk mengaktifkannya pada proyek.

## Standar editorial
Ikuti `.claude/skills/trading-funnel-blueprint/SKILL.md` dan `.claude/skills/viral-story-blueprint/SKILL.md`: klaim probabilistik tanpa janji profit, studi kasus, rasio platform yang benar, dan TikTok 45–60 detik. CTA bridging YouTube/Discord tepat sebelum kalimat paling akhir yang membentuk seamless loop menuju hook.

