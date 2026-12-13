# Render Short via GitHub Actions (CPU)

Jalur render cadangan/utama-saat-GPU-kosong untuk short 3D (three.js + Remotion).
Aturan hybrid: **GPU Colab tersedia → pakai GPU; tidak tersedia → CPU di sini.**
Hasil chunk dinamai `gpu-partNN.mp4` sama seperti jalur Colab, jadi skrip mix
final tiap proyek (`final_mix.sh`) tinggal dipakai tanpa diubah.

## Cara kerja

1. Source tiap short tinggal di `projects/<nama>/` (isi sama seperti zip Colab:
   `src/`, `public/` bila ada, `remotion.config.ts`, `tsconfig.json`).
   Dependensi bersama ada di `package.json` root — proyek tidak perlu
   `node_modules` sendiri.
2. `queue.json` berisi antrean proyek. Push perubahan `queue.json` (atau
   `projects/**`) memicu workflow `.github/workflows/render-short.yml`.
3. Job `plan` menyusun matrix chunk (`scripts/plan.mjs`): tiap chunk
   (default 300 frame) jadi satu job paralel, maks 10 bersamaan.
4. Tiap job: Node 24, Chrome stable, ffmpeg, `npm ci`/`npm install`,
   lalu render CPU `REMOTION_GL=swangle`, mode full, skala 1.0, concurrency 4
   lewat `scripts/render_test.mjs`.
5. Chunk terverifikasi ffprobe lalu di-upload sebagai artifact
   `<project>-partNN` berisi `gpu-partNN.mp4` (retensi 14 hari).

Render satu proyek saja tanpa mengubah antrean: tab **Actions → Render Short
(CPU) → Run workflow**, isi `project`, `composition`, `frames`
(`fps`/`chunk_size`/`start_frame` opsional).

## Cara push (sekali setup, lalu tiap short baru)

```bash
cd ~/workspace/github-render
git init -b main            # sekali saja
git add -A && git commit -m "render queue"
git remote add origin https://github.com/<user>/<repo>.git   # sekali saja
git push -u origin main
```

Menambah short: salin source proyek ke `projects/<nama>/`, tambahkan entri di
`queue.json`, commit, push. Workflow jalan sendiri. Entri yang chunk-nya
sudah terunduh lengkap hapus dari `queue.json` supaya tidak dirender ulang.
Untuk melanjutkan chunk sisa, isi `start_frame` (contoh tukang-parkir mulai
frame 1200 karena part01–04 sudah ada dari GPU).

## Cara ambil artifact

- Web: tab **Actions → run yang selesai → Artifacts** di bawah, unduh tiap
  `<project>-partNN.zip`, ekstrak `gpu-partNN.mp4` ke folder `out/` proyek
  lokal, lalu jalankan `final_mix.sh` proyek itu.
- CLI: `gh run download <run-id> -n <project>-partNN -D <folder-tujuan>`
  (atau tanpa `-n` untuk semua artifact run itu).

## Batas GitHub Actions gratis (per 2026)

- **Repo publik: menit Actions tak terbatas** di runner standar — jalur ini
  yang dipakai supaya render nonstop tidak kehabisan kuota. Konsekuensinya
  source proyek terlihat publik; jangan taruh rahasia/kunci apa pun di repo.
- Repo privat: 2.000 menit/bulan (paket Free), sesudahnya berbayar per menit.
  Satu short 1800 frame = 6 chunk; menit terhitung per job, jadi paralel
  tetap menghabiskan menit yang sama — privat cepat habis.
- Job maks 6 jam (workflow ini timeout 350 menit), matrix maks 256 job/run,
  maks 20 job bersamaan (workflow ini dibatasi 10).
- Artifact: retensi default 90 hari (di sini diset 14 hari), kuota storage
  artifact akun Free 500 MB — unduh chunk lalu hapus artifact lama berkala.
  Chunk 300 frame 1080×1920 kira-kira 5–7 MB, satu short ±35 MB.
- Runner `ubuntu-latest` standar: 4 vCPU / 16 GB RAM, tanpa GPU — itulah
  sebabnya render memakai `swangle` (software GL); gambar sama, lebih lambat
  per frame daripada GPU, tetapi chunk berjalan paralel.
