# RENDER NOTES — Penjaga Sekolah dan Bel untuk Kelas Terakhir

## Spesifikasi final
- Komposisi Remotion: `PenjagaSekolah`, 1080x1920, 30 fps, 1800 frame (60 detik).
- Format keputusan user 2026-12-13 (menggantikan 5000 frame/60fps).
- Render penuh GPU Colab saja: `REMOTION_GL=angle-egl`, skala 1.0, mode full,
  post penuh (ink + lens blur + bloom + tone mapping + grade, MSAA 4).
- Draft/preview DILEWATI atas instruksi user (percepat GPU, nonstop):
  langsung render full berurutan tanpa jeda begitu GPU tersambung.
- Chunk: 6 chunk x 300 frame (0–299, 300–599, 600–899, 900–1199,
  1200–1499, 1500–1799).
- JANGAN render final di CPU; CPU hanya still diagnostik tahap 1
  (`REMOTION_GL=swangle --browser-executable=/usr/bin/google-chrome --gl=swangle`).
  Bersihkan `/tmp/remotion-webpack-bundle-*` berkala (tmpfs kecil).

## Cerita (fiksi sedih, twist)
Tiap pagi Pak Wiryo, penjaga sekolah tua, membuka gerbang dan membunyikan
bel kuningan tuanya memanggil anak-anak masuk kelas; dulu ia hafal semua
nama, juga yang selalu terlambat. Kini gedung sekolah akan ditutup,
murid pindah ke gedung baru, dan besok ia pensiun setelah 32 tahun.
Pagi terakhir ia menyapu koridor, membuka tiap pintu kelas, mengelap bel
sampai berkilau. Sore kelas terakhir pulang, halaman sunyi, tangannya
gemetar mengangkat bel untuk bunyi perpisahan. Tiba-tiba gerbang terbuka:
puluhan alumni masuk berbaris rapi seperti murid terlambat. Di depan
mereka Bu Ratna, kepala sekolah baru — dulu anak yang tiap pagi
ditunggu Pak Wiryo di gerbang. Twist: bel itu tidak ikut pensiun;
gedung jadi ruang belajar kampung dan Pak Wiryo tetap penjaga paginya.
Ia membunyikan bel keras-keras, anak-anak berlari masuk, pagi hidup
lagi. Penutup CTA lisan persis: "Jangan lupa subscribe dan like, ya!"

## Narasi
- Aria `avocado_v2:MAI_01`, bahasa Indonesia, speed 143.
- Kalibrasi: 142=61,43 / **143=59,91 (dipilih, paling dekat di bawah 60)**
  / 144=58,55 / 145=57,26 / 146=56,46 / 148=60,94 detik.
- File: `stories/penjaga-sekolah-bel/voice/voice.wav` (= voice-143.wav),
  59,91 detik (≤ 60 detik; ekor ±0,09 detik dipad silence saat mix),
  179 kata, 8 beat (21/20/22/20/21/19/32/24 kata).
- `stories/penjaga-sekolah-bel/words.json` dari faster-whisper (decode
  16 kHz float32 via ffmpeg), 159 kata selaras + 20 interpolasi.
- Shot bounds (frame @30fps, dari timing beat words.json):
  `[0, 228, 433, 626, 832, 1082, 1304, 1582, 1800]`

## Adegan & karakter
- Karakter Broughton three.js yang sama (kartu 2D pos.ts: Pak Wiryo
  seragam khaki + topi penjaga + kumis abu, muda di kilas balik shot 2;
  Bu Ratna blazer teal sanggul; anak seragam putih-merah bertas ransel;
  alumni dewasa), BUKAN gambar AI.
- Satu set halaman + fasad sekolah: deretan pintu/jendela kelas,
  koridor berpilar, atap genteng, kelas tengah berpapan tulis coretan
  kapur abstrak (tanpa tulisan), gerbang besi foreground membuka,
  tiang bendera merah-putih, pohon, semak bunga, lingkaran upacara
  paving, meja guru (shot 4), sapu koridor (shot 3), daun jatuh +
  debu cahaya.
- Bel kuningan HERO 3D: badan lathe kuningan + cincin ukir + bibir
  mulut + bandul berayun + gagang kayu + cincin suara mengembang saat
  dibunyikan. Alur prop: dibunyikan di gerbang (1–2) → tergantung di
  gantungan dinding samping pintu (3) → di atas meja guru dielap (4) →
  diangkat gemetar untuk perpisahan (5) → diturunkan di samping badan
  (6) → dipeluk di dada (7) → dibunyikan keras lalu diturunkan untuk
  lambaian CTA (8). Selalu ditopang tangan/meja/gantungan, tidak
  menutupi wajah (di kanan wajah).
- Safe zone Shorts: atas 8%, kanan 16%, bawah 25%, kiri 4%.
- Tanpa caption/label/tulisan terbaca di video.
- Audit kualitas 2026-12-12 diterapkan: `helpers/framing.ts` disalin ke
  `src/videos/bel/framing.ts` (identik), cek proyeksi
  `scripts/framing_check.ts` = FRAMING_OK (24 sampel: 8 shot x awal/
  tengah/akhir; bel hero + pilar + tiang bendera + pilar gerbang vs
  wajah), kamera sejajar mata, karakter utama 35–45% frame, tokoh di
  samping furnitur (tidak terbelah meja/pilar/gerbang), ekspresi
  berubah ≥2x per shot emosional, tangan bekerja pada prop (membuka
  gerbang, mengayun bel, menyapu, mengelap bel, memeluk bel, melambai
  CTA), contact shadow semua tokoh, kedalaman 3 lapis (gerbang
  foreground, tokoh, fasad) + partikel daun/debu.
- Still diagnostik CPU: `out/smoke-f*.png` (8 shot + transisi),
  contact sheet `out/contact-sheet.png`, dibaca visual, nol cacat keras.

## Zip Colab
- `~/workspace/colab/penjaga-sekolah-colab.zip`: source-only kecil tanpa
  wrapper, TANPA stories/voice/out/node_modules.
- Di Colab: unzip, `npm install` (atau symlink node_modules bila tersedia),
  bundle `src/index.ts`, render chunk 6x300 skala 1.0 angle-egl mode full.

## Drive & unduh chunk
- Upload chunk ke Google Drive: `MyDrive/shorts-render/penjaga-sekolah/`.
- WAJIB share EKSPLISIT PER FILE satu per satu ke danielsefti15@gmail.com
  sebagai Viewer (berbagi folder saja tidak cukup) dan CATAT ID tiap file
  untuk unduh per ID via konektor Drive.
- Setelah chunk lengkap: gabung, skor + SFX CC0 (bel kuningan wajib
  sinkron ayunan shot 1/2/5/8), mix (musik jauh di bawah narasi, duck
  besar), verifikasi CTA + still final multi-frame, kirim hasil.

## Minor diterima tahap 1
- Pilar gerbang bata foreground memotong tepi kiri/kanan frame sebagai
  framing kedalaman; wajah tokoh utama tidak tertutup (FRAMING_OK).
- Bendera merah-putih di kiri atas sebagian terpotong tepi pada
  beberapa shot (elemen latar, bukan prop hero).
- Figur alumni/anak latar sebagian di belakang pilar koridor pada
  shot ramai (6–8); wajah utama Wiryo/Ratna selalu utuh.
- Coretan kapur papan tulis berupa gambar abstrak matahari/rumah/pohon,
  disengaja tanpa tulisan terbaca.
