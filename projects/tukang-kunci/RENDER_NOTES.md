# RENDER NOTES — Tukang Kunci dan Gembok Rumah Kosong

## Spesifikasi final
- Komposisi Remotion: `TukangKunci`, 1080x1920, 30 fps, 1800 frame (60 detik).
- Format keputusan user 2026-12-13 (menggantikan 5000 frame/60fps).
- Render penuh GPU Colab saja: `REMOTION_GL=angle-egl`, skala 1.0, mode full,
  post penuh (ink + lens blur + bloom + tone mapping + grade, MSAA 4).
- Draft/preview DILEWATI atas instruksi user (percepat GPU, nonstop):
  langsung render full berurutan tanpa jeda begitu GPU tersambung.
- Chunk: 6 chunk x 300 frame (0–299, 300–599, 600–899, 900–1199,
  1200–1499, 1500–1799).
- JANGAN render final di CPU; CPU hanya still diagnostik tahap 1
  (`REMOTION_GL=swangle --browser-executable=/usr/bin/google-chrome --gl=swangle`).
  Bersihkan `/tmp/remotion-webpack-bundle-*` berkala (tmpfs 512M);
  still tahap 1 memakai `REMOTION_TMP=<proyek>/.tmp-remotion` agar
  bundle tidak terhapus pembersihan /tmp proses lain.

## Cerita (fiksi sedih, twist)
Setiap pagi sebelum membuka lapak kuncinya, Pak Slamet menyeberangi
gang dan membuka gembok rumah kosong di seberang dengan kunci
kuningan yang selalu tergantung di lehernya. Ia menyapu halaman,
menyiram bunga melati, mengelap gembok sampai mengilap, lalu sore
menguncinya lagi hati-hati; tetangga mengira rumah itu titipan orang
kaya. Twist: rumah itu dulu rumahnya bersama Sari, istrinya, yang
sepuluh tahun lalu terpaksa dijual untuk biaya pengobatan Sari;
Sari tetap pergi selamanya, pembelinya merantau dan menitipkan
kunci rumah itu kepadanya. Membuka gembok setiap pagi adalah
caranya pulang. Suatu pagi anak perempuannya berdiri menangis di
gerbang: diam-diam ia membeli kembali rumah itu untuk ayahnya dan
menyerahkan kuncinya — "rumah ini memang selalu rumah Bapak".
Sejak itu gemboknya tak pernah terkunci lagi, jendela rumah menyala
hangat lagi. Penutup CTA lisan persis:
"Jangan lupa subscribe dan like, ya!"

## Naskah (176 kata, 8 beat: 25/21/21/21/22/21/21/24)
1. Setiap pagi sebelum membuka lapaknya, Pak Slamet menyeberangi gang sempit dan membuka gembok rumah kosong di seberang dengan kunci kuningan yang selalu tergantung di lehernya.
2. Ia menyapu halaman, menyiram bunga melati di pagar, dan mengelap gembok itu sampai mengilap, seolah pemiliknya akan pulang hari ini juga.
3. Tetangga mengira rumah itu titipan orang kaya. Pak Slamet hanya tersenyum, lalu sore harinya mengunci gembok itu lagi dengan sangat hati-hati.
4. Padahal rumah itu dulu rumahnya bersama Sari, istrinya. Sepuluh tahun lalu rumah itu terpaksa dijual untuk biaya pengobatan Sari yang panjang.
5. Sari tetap pergi untuk selamanya. Pembelinya merantau jauh dan tak pernah menempati rumah itu, tetapi menitipkan kunci rumah itu kepada Pak Slamet.
6. Sejak itu, membuka gembok setiap pagi adalah caranya pulang. Di halaman itu, ia masih mendengar tawa Sari di antara bunga melati.
7. Suatu pagi, perempuan muda berdiri di gerbang sambil menangis. Ia anak Pak Slamet, yang diam-diam membeli kembali rumah itu untuk ayahnya.
8. Sambil menyerahkan kunci, ia berbisik, rumah ini memang selalu rumah Bapak. Sejak itu, gemboknya tak pernah terkunci lagi. Jangan lupa subscribe dan like, ya!

## Narasi
- Aria `avocado_v2:MAI_01`, bahasa Indonesia, speed 134.
- Kalibrasi: 130=60,88 / 132=56,77 / **134=58,67 (dipilih, paling
  dekat di bawah 60)** / 138=54,36 / 141=57,55 detik
  (durasi sintesis bervariasi antar-run).
- File: `stories/tukang-kunci/voice/voice.wav` (= voice-134.wav),
  58,67 detik (≤ 60 detik; ekor ±1,33 detik dipad silence saat mix),
  176 kata. CTA mulai 56,18 detik, bicara berakhir 58,58 detik.
- `stories/tukang-kunci/words.json` dari faster-whisper (decode
  16 kHz float32 via ffmpeg), 158 kata selaras + 18 interpolasi.
- Shot bounds (frame @30fps, dari timing beat words.json):
  `[0, 235, 445, 659, 876, 1118, 1322, 1508, 1800]`
  (beat mulai 0 / 7,84 / 14,82 / 21,98 / 29,20 / 37,26 / 44,06 /
  50,26 detik).

## Adegan & karakter
- Karakter Broughton three.js yang sama (kartu 2D pos.ts: Pak
  Slamet tua kemeja olive + celemek kulit + topi abu + kumis abu +
  kunci kuningan di leher, muda kemeja biru di kilas balik; Sari
  kebaya teal hijab krem; putrinya hijab dusty rose + blus rose;
  tetangga perempuan), BUKAN gambar AI.
- Satu set gang kampung: lapak tukang kunci kiri (gerobak kayu +
  roda + meja kerja + ragum + anak kunci blank + kikir, tenda
  terpal bergaris, papan kunci 18 anak kunci + 4 gembok gantung,
  kotak alat merah, ember), rumah kosong tengah-kanan (dinding krem
  pudar noda lembap, atap genteng, teras + pilar, jendela berdaun
  kayu, pintu hijau), rumah tetangga biru/merah muda di tepi,
  pagar besi + gerbang membuka ke halaman, pot melati, pohon,
  tiang listrik jauh, awan, kelopak melati + debu cahaya.
  Tanpa tulisan terbaca.
- GEMBOK KUNINGAN HERO 3D di kait gerbang (1,48 / y1,12): badan
  kuningan + belenggu baja yang berayun membuka (1, 6) / menutup
  (3), kunci kuningan tertancap berputar saat membuka/mengunci,
  kilau hangat saat dilap (2) dan penutup (8), bayangan kontak di
  paving. Hilang di kilas balik (4, rumah masih hidup); jendela +
  celah pintu menyala hangat di 4 dan 8, redup di 7, gelap saat
  rumah kosong.
- Safe zone Shorts: atas 8%, kanan 16%, bawah 25%, kiri 4%.
- Tanpa caption/label/tulisan terbaca di video.
- Audit kualitas 2026-12-12 diterapkan: `helpers/framing.ts`
  disalin ke `src/videos/kunci/framing.ts` (identik), cek proyeksi
  `scripts/framing_check.ts` = FRAMING_OK (24 sampel: 8 shot x
  awal/tengah/akhir; gembok hero + tiang kait/pagar + papan kunci
  + pohon + tiang tenda vs wajah), kamera sejajar mata, karakter
  utama ±38–44% frame, tokoh di samping gerbang/gerobak (tidak
  terbelah furnitur), ekspresi berubah ≥2x per shot emosional,
  tangan bekerja pada prop (memutar kunci gembok, menyapu,
  menyiram gayung, mengelap gembok, mengikir anak kunci, memegang
  gembok/kunci, menyodorkan kunci, mengusap air mata, memeluk,
  melambai CTA), contact shadow semua tokoh + gembok, kedalaman
  3 lapis (pot melati/paving foreground, tokoh + pagar/gerbang,
  rumah + lapak + pohon) + partikel kelopak/debu.
- Still diagnostik CPU: `out/smoke-f*.png` (8 shot + pose +
  transisi), contact sheet `out/contact-sheet.png`, dibaca visual,
  nol cacat keras. Perbaikan selama tahap 1: kamera lebih dekat +
  tilt naik (foreground paving kosong dikecilkan), lapak digeser
  ke tengah agar terbaca (5), pot melati dikecilkan + digeser ke
  belakang tokoh, gembok digeser dari tepi kanan ke jangkauan
  tangan, pose holdKey Slamet muda ditambahkan, gayung/kikir/sapu
  diperbesar, blus Putri digelapkan, tangan usap air mata keluar
  hijab, pohon digeser keluar frame.

## Zip Colab
- `~/workspace/colab/tukang-kunci-colab.zip`: source-only kecil
  tanpa wrapper, TANPA stories/voice/out/node_modules.
- Di Colab: unzip, `npm install` (atau symlink node_modules bila
  tersedia), bundle `src/index.ts`, render chunk 6x300 skala 1.0
  angle-egl mode full.

## Drive & unduh chunk
- Upload chunk ke Google Drive: `MyDrive/shorts-render/tukang-kunci/`.
- WAJIB share EKSPLISIT PER FILE satu per satu ke
  danielsefti15@gmail.com sebagai Viewer (berbagi folder saja
  tidak cukup) dan CATAT ID tiap file untuk unduh per ID via
  konektor Drive.
- Setelah chunk lengkap: gabung, skor + SFX CC0 (klik gembok +
  kunci kuningan, gerbang besi, sapu lidi, air gayung, kikir anak
  kunci, suasana gang pagi, kelopak tertiup; musik jauh di bawah
  narasi, duck besar), mix, verifikasi CTA + still final
  multi-frame, kirim hasil.

## Minor diterima tahap 1
- Tetangga (8) sebagian di belakang Pak Slamet; wajahnya tetap
  utuh terbaca (FRAMING_OK).
- Tenda terpal lapak terbaca tipis dari samping di shot lebar;
  bergaris teal-putih jelas di shot lapak (5).
- Foreground paving gang ±25% frame bawah, bertekstur cobble +
  pot melati + bayangan kontak (bukan bidang kosong).
- Gembok hero setinggi telinga di kanan wajah Pak Slamet saat
  membuka/mengunci; tidak menutupi wajah (checkPropVsFace lolos),
  tangan menyentuh badan gembok.
- Tangan usap air mata Putri (7) kecil di tepi hijab; ekspresi
  sedih/khawatir + air mata tetap terbaca.
