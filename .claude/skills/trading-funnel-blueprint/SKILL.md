---
name: trading-funnel-blueprint
description: Standar riset dan produksi konten edukasi ICT/Prop Firm lintas YouTube EN, YouTube ID, dan TikTok Storytelling.
---

# Trading Funnel Blueprint

Gunakan satu topik riset untuk tiga konten terpisah: YouTube EN, YouTube ID, dan TikTok Storytelling. Topik ICT/Prop Firm mencakup CISD, IFVG, CRT, MSS, dan FVG.

## Standar edukasi dan riset
- Verifikasi fakta dan berita pasar terkini dari sumber kredibel. Bedakan fakta, interpretasi teknikal, dan hipotesis.
- Ajarkan definisi, konteks, cara membaca chart, invalidasi, keterbatasan, dan risiko. Gunakan studi kasus historis atau skenario berlabel, bukan ajakan mengambil posisi.
- Gunakan framing probabilitas seperti “dapat mengindikasikan”. Jangan menjanjikan profit, win rate, hasil funded account, atau hasil masa depan.
- Jelaskan bahwa hasil historis bukan jaminan. Jangan membuat klaim performa tanpa bukti dan konteks.
- Satu brief dan riset inti menjadi sumber ketiga format; lokalisasikan bahasa dan kedalaman untuk tiap audiens.

## TikTok Storytelling — 9:16, 45–60 detik
- Buat naskah vertikal 45–60 detik dengan hook langsung di awal.
- Hook wajib merujuk berita pasar terbaru yang terverifikasi atau kejadian nyata trader/prop firm dunia yang terverifikasi; beri tanggal/konteks.
- Hubungkan kejadian ke konsep teknikal hari itu. Jangan memaksakan hubungan yang tidak didukung bukti.
- Urutkan hook, konteks, konsep, satu studi kasus/contoh chart, batasan/invalidation, dan payoff.
- Letakkan CTA bridging singkat ke video panjang YouTube dan indikator gratis di Discord tepat sebelum kalimat penutup. Kalimat paling akhir tetap membentuk seamless loop yang tersambung secara tata bahasa ke hook pembuka. Jangan menjanjikan hasil dari indikator.

## YouTube Dual-Language — 16:9
- Buat dua naskah panjang terpisah: `EN` untuk audiens global dan `ID` untuk Indonesia. Jangan campur bahasa.
- Bedah konsep secara mendalam untuk pemula: istilah dasar, konteks, langkah membaca chart, studi kasus, invalidasi, risiko, miskonsepsi, dan rangkuman.
- Sertakan penanda visual chart 3D/2.5D yang jelas pada bagian penting: zona FVG, pergeseran MSS, urutan candle CRT, titik CISD/IFVG, label, kamera, dan transisi.
- Jaga fakta dan pelajaran yang sama di kedua bahasa, dengan lokalisasi istilah yang alami. Visual chart tidak boleh menyiratkan hasil pasti.

## Handoff
- Dari satu brief topik, tulis tiga file di root workspace aktif: `script_yt_en.json`, `script_yt_id.json`, dan `script_tiktok.json`.
- Storyboard/aset mencakup YouTube `16:9` serta TikTok `9:16`; adegan harus terkait ke naskahnya.
- Setiap output menyatakan bahasa, format, durasi, dan menggunakan JSON valid sesuai skema produksi.


## Pemilihan skill gaya
Pada awal proyek, pindai `.claude/skills/*/SKILL.md`. Terapkan skill gaya video yang Owner sebut di brief atau yang tercantum di `config/studio_config.json` → `active_style_skills`. Gunakan template `.claude/skills/_TEMPLATE_VIDEO_STYLE.md` untuk skill gaya baru. Skill gaya mengatur presentasi dan prompt; aturan akurasi trading dan framing probabilitas di blueprint ini tetap berlaku.
