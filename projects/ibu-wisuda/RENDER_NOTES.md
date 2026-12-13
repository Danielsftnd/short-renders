# RENDER NOTES — Ibu dan Foto Wisuda yang Belum Terpasang

## Spesifikasi final
- Komposisi Remotion: `IbuWisuda`, 1080x1920, 30 fps, 1800 frame (60 detik).
- Format baru keputusan user 2026-12-13 (menggantikan 5000 frame/60fps).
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
Di ruang tamu Bu Lastri semua bingkai foto terpasang rapi kecuali satu
tempat kosong di tengah dinding; foto wisuda anaknya, Dimas, selalu
disimpan terbungkus kain di laci bufet. Dulu demi kuliah Dimas, Bu Lastri
menjual gelang emas terakhirnya dan mencuci pakaian tetangga sampai larut
malam. Hari wisuda Dimas berjanji memasang foto itu sendiri di dinding
rumah mereka sendiri, tetapi ia bekerja di kota jauh dan jarang pulang.
Tetangga heran; Bu Lastri menjawab rumah ini masih kontrakan, ia menunggu
janji Dimas: dinding mereka sendiri. Suatu sore berhujan Dimas pulang
basah kuyup menggenggam kunci rumah — twist: bertahun-tahun ia menabung
diam-diam dan sudah membeli rumah itu. Laci dibuka dengan tangan gemetar,
lalu berdua mereka menggantung foto wisuda tepat di tengah dinding.
Penutup CTA lisan persis: "Jangan lupa subscribe dan like, ya!"

## Narasi
- Aria `avocado_v2:MAI_01`, bahasa Indonesia, speed 146.
- Kalibrasi: 133=65,76 / 144=58,66 / 145=60,84 / **146=59,11 (dipilih,
  paling dekat di bawah 60)** / 149=56,34 detik.
- File: `stories/ibu-foto-wisuda/voice/voice.wav` (= voice-146.wav),
  59,11 detik (≤ 60 detik; ekor ±0,89 detik dipad silence saat mix),
  180 kata, 8 beat (28/20/19/24/22/19/25/23 kata).
- `stories/ibu-foto-wisuda/words.json` dari faster-whisper (decode 16 kHz
  float32 via ffmpeg), 156 kata selaras + 24 interpolasi.
- Shot bounds (frame @30fps, dari timing beat words.json):
  `[0, 269, 467, 657, 872, 1114, 1309, 1561, 1800]`

## Adegan & karakter
- Karakter Broughton three.js yang sama (kartu 2D pos.ts: Bu Lastri kebaya
  ungu sanggul abu kacamata, Dimas kemeja biru + toga wisuda shot 3 +
  basah kuyup shot 6–7, tetangga shot 5), BUKAN gambar AI.
- Satu set ruang tamu: dinding galeri bingkai foto keluarga abstrak +
  satu tempat kosong tengah (bayangan bekas bingkai + paku tua), bufet
  berlaci di bawahnya, jendela musim kiri (hujan/daun), pintu kanan,
  meja teh, rak buku, lampu gantung, tanaman foreground, debu cahaya +
  uap teh. Kilas balik shot 2: bak cucian + pakaian + gelang emas di meja.
- Bingkai foto wisuda hero 3D: lis emas, foto abstrak toga + topi
  mortarboard + gulungan ijazah (tanpa tulisan), kain pembungkus berpita
  merah. Alur prop: laci → dipegang Dimas (3) → di atas bufet terbungkus
  dielap ibu (4) → keluar laci ke dada ibu, kain dibuka (7) → digantung
  berdua di tengah dinding (8). Selalu ditopang tangan/laci/dinding.
- Safe zone Shorts: atas 8%, kanan 16%, bawah 25%, kiri 4%.
- Tanpa caption/label/tulisan terbaca di video.
- Audit kualitas 2026-12-12 diterapkan: `helpers/framing.ts` disalin ke
  `src/videos/wisuda/framing.ts` (identik), cek proyeksi
  `scripts/framing_check.ts` = FRAMING_OK (24 sampel: 8 shot x awal/
  tengah/akhir), kamera sejajar mata, karakter utama 35–45% frame, tokoh
  di samping furnitur (tidak terbelah meja/bufet/bangku), ekspresi berubah
  ≥2x per shot emosional, tangan bekerja pada prop (menyentuh bekas paku,
  mencuci, mengelap kain bingkai, menggenggam kunci, membuka laci,
  menggantung bingkai), contact shadow semua tokoh, kedalaman 3 lapis +
  partikel debu/hujan/daun/uap.
- Still diagnostik CPU: `out/smoke-f*.png` (8 shot + transisi),
  contact sheet `out/contact-sheet.png`, dibaca visual, nol cacat keras.

## Zip Colab
- `~/workspace/colab/ibu-wisuda-colab.zip`: source-only kecil tanpa
  wrapper, TANPA stories/voice/out/node_modules.
- Di Colab: unzip, `npm install` (atau symlink node_modules bila tersedia),
  bundle `src/index.ts`, render chunk 6x300 skala 1.0 angle-egl mode full.

## Drive & unduh chunk
- Upload chunk ke Google Drive: `MyDrive/shorts-render/ibu-wisuda/`.
- WAJIB share EKSPLISIT PER FILE satu per satu ke danielsefti15@gmail.com
  sebagai Viewer (berbagi folder saja tidak cukup) dan CATAT ID tiap file
  untuk unduh per ID via konektor Drive.
- Setelah chunk lengkap: gabung, skor + SFX CC0, mix (musik jauh di bawah
  narasi, duck besar), verifikasi CTA + still final multi-frame, kirim hasil.

## Minor diterima tahap 1
- Gelang emas shot 2 kecil di atas meja teh (cincin emas + permata merah);
  terbaca sebagai perhiasan pada ukuran tampil, bukan prop utama.
- Garis laci bufet yang sedang menutup melintas di belakang torso Dimas
  pada awal shot 8 (di belakang kartu, bukan menembus badan).
- Figur pada bingkai foto keluarga galeri sangat stilasi (kepala bulat +
  badan oval) — disengaja, foto abstrak tanpa tulisan.
- Berkas cahaya jendela berupa bidang transparan miring samar di kiri.
