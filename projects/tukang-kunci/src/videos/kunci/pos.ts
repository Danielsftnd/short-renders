// Karakter 2D gaya Broughton untuk "Ibu dan Foto Wisuda yang Belum Terpasang":
// kepala bulat BESAR ~1/3 tinggi, wajah + mata + mulut + ekspresi terbaca, outline tinta.
// Bu Lastri (kebaya ungu, sanggul abu, kacamata baca), Dimas (anak merantau, kemeja biru, toga wisuda),
// tetangga perempuan.
// Design space 600 x 1000, kaki di y = 975 (pijakan nempel lantai teras, tidak melayang).
import { INK, Pen, blobPts, headBlob, thickAngle, shade } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export type Expr = "tenang" | "senyum" | "khawatir" | "haru" | "kaget" | "sedih";
export type CharOpts = {
  expr?: Expr;
  blink?: number;
  lookDown?: number;
  lookSide?: number;
  lookUp?: number;
  /** tangan kanan naik menyalakan/mengelap bohlam di atas */
  reachUp?: number;
  /** memegang lilin kecil di depan dada (api digambar menyatu di kartu) */
  holdCandle?: number;
  /** menyodorkan botol obat ke kanan */
  serve?: number;
  /** mengantuk: kepala tertunduk, mata berat */
  sleepy?: number;
  /** melambai / tangan terangkat gembira */
  wave?: number;
  clap?: number;
  point?: number;
  phone?: number;
  back?: boolean;
  lean?: number;
  sway?: number;
  headTilt?: number;
  bob?: number;
  light?: number;
  armSwing?: number;
  /** fase gerakan merajut (radian); >-99 aktif */
  knit?: number;
  /** duduk di kursi: jarik melebar, kaki di lantai */
  seated?: boolean;
  /** memeluk selimut di pangkuan */
  hug?: number;
  /** tangan kanan naik mengelap/menyentuh kalender di dinding (fase gerak usap) */
  reachCal?: number;
  /** dua tangan naik menyobek lembar kalender */
  tear?: number;
  /** menyeduh teh: teko di tangan kanan menuang ke cangkir tangan kiri */
  pour?: number;
  /** memegang cangkir teh hangat di depan dada */
  holdCup?: number;
  /** memegang kalender baru di depan dada (Raka tiba) */
  hugCal?: number;
  /** melingkari tanggal dengan spidol merah (tangan kanan naik + spidol) */
  marker?: number;
  /** mencuci pakaian: dua tangan mengucek ke kanan-bawah (fase gerak) */
  wash?: number;
  /** menggenggam kunci rumah emas di depan dada */
  holdKey?: number;
  /** toga wisuda hitam + topi mortarboard + selempang emas */
  toga?: boolean;
  /** basah kuyup kehujanan: kemeja gelap + tetes air */
  wet?: boolean;
  /** membunyikan bel tangan kanan (fase ayunan radian); >-99 aktif */
  ringBell?: number;
  /** memegang bel turun di samping badan */
  holdBell?: number;
  /** menyapu koridor dua tangan (fase gerak); >-99 aktif */
  sweep?: number;
  /** mengelap bel di meja (fase gerak); >-99 aktif */
  wipe?: number;
  /** melambai tangan kiri (CTA sambil memegang bel kanan) */
  waveLeft?: number;
  /** tangan kiri membuka gerbang */
  gateArm?: number;
  /** melipat sarung di bale sebelah kanan (fase gerak); >-99 aktif */
  foldSarung?: number;
  /** memegang sarung terlipat di depan pinggang dua tangan */
  carrySarung?: number;
  /** tangan kanan menyampirkan sarung ke bahu anak di sebelah kanan */
  drapeSarung?: number;
  /** anak malu: dua tangan meremas ujung baju di depan perut (fase) */
  shyHands?: number;
  /** anak memegang sarung di bahu kirinya */
  holdShoulder?: number;
  /** menganyam tikar pandan dua tangan di depan-bawah (fase gerak); >-99 aktif */
  weaveTikar?: number;
  /** menggelar/mengelap tikar di samping kaki kanan (fase gerak); >-99 aktif */
  spreadTikar?: number;
  /** menepuk tempat kosong di tikar sebelah kanan (fase gerak); >-99 aktif */
  patTikar?: number;
  /** memegang tasbih dua tangan di depan dada */
  holdTasbih?: number;
  /** menunjuk tikar lebar sambil berpesan (tangan kanan ke kanan-bawah) */
  pointTikar?: number;
  /** memegang kelereng kaca biru di tangan kanan depan dada */
  holdMarble?: number;
  /** mengusap kelereng dua tangan di depan dada (fase gerak) */
  rubMarble?: number;
  /** membidik/menjentik kelereng: badan condong, tangan kanan turun ke depan (fase) */
  flickMarble?: number;
  /** menyodorkan kelereng ke kanan (memberi ke teman) */
  giveMarble?: number;
  /** mengusap air mata dua tangan (fase gerak) */
  wipeTears?: number;
  /** duduk bersila di tanah */
  seatedKid?: boolean;
  /** mengikir anak kunci di ragum kanan (fase gerak); >-99 aktif */
  fileKey?: number;
  /** memegang gembok kuningan dua tangan di depan dada */
  holdPadlock?: number;
  /** tangan kanan memutar kunci di gembok gerbang sebelah kanan */
  unlockGate?: number;
  /** mengelap gembok dengan kain (fase gerak); >-99 aktif */
  wipeLock?: number;
  /** menyiram bunga dengan gayung ke kanan-bawah (fase gerak) */
  waterPlant?: number;
  /** menyapu halaman dua tangan (fase gerak); >-99 aktif */
  sweepYard?: number;
  /** menyodorkan kunci kuningan ke kanan (memberi) */
  giveKey?: number;
};

const SKIN_OLD = "#e8b98a", SKIN_OLD_D = "#c08a5a";
const SKIN_Y = "#f2c49a", SKIN_Y_D = "#cf9a6a";
const SKIN_F = "#f7cfa8", SKIN_F_D = "#d8a878";
const GREY = "#c8c4bc";
const HAIR_D = "#2a1a12";
const GOLD = "#e8c45a";

// ---------------- wajah generik ----------------
const face = (p: Pen, o: { expr: Expr; blink: number; lookDown: number; lookSide: number; lookUp: number; skin: string; old?: boolean; lashes?: boolean; sing?: boolean }) => {
  const { expr, blink, lookDown, lookSide, lookUp, skin, old, lashes, sing } = o;
  const lid = clamp(blink, 0, 1);
  const eyeY = 330 + lookDown * 8 - lookUp * 10;
  const wide = expr === "kaget" ? 1.35 : 1;
  const eyeRx = 18 * wide, eyeRy = Math.max(2.5, 18 * wide * (1 - 0.85 * lid));
  for (const side of [-1, 1]) {
    const ex = 300 + side * 47, ix = ex + lookSide * 5;
    p.ell(ex, eyeY, eyeRx, eyeRy, "#f5efe4", 4);
    p.ell(ix, eyeY + lookDown * 4 - lookUp * 4, 8.5 * wide, Math.max(2, eyeRy * 0.5), "#2a1a12", 0);
    p.ell(ix - 2, eyeY - 3 + lookDown * 4 - lookUp * 4, 3.2, 3.2, "#fff8e0", 0);
    if (lashes) {
      p.stroke([[ex - 13, 308], [ex - 19, 298]], 4, HAIR_D);
      p.stroke([[ex + 13, 308], [ex + 19, 298]], 4, HAIR_D);
    }
  }
  const browCol = old ? GREY : HAIR_D;
  const browY = expr === "khawatir" || expr === "sedih" ? -10 : expr === "haru" ? -7 : expr === "kaget" ? -14 : -3;
  for (const side of [-1, 1]) {
    const ex = 300 + side * 47;
    const tilt = expr === "khawatir" || expr === "sedih" ? side * 7 : 0;
    p.stroke([[ex - 19, 292 + browY + tilt], [ex + 19, 292 + browY - tilt]], old ? 8 : 6, browCol);
  }
  if (old && (expr === "haru" || expr === "khawatir" || expr === "sedih")) p.stroke([[268, 272], [332, 272]], 3, shade(skin, 0.75));
  p.stroke([[295, 352], [301, 364], [309, 352]], 5, shade(skin, 0.8));
  const my = 408;
  if (sing) { p.ell(300, my + 2, 13, 17, "#7a2a22", 4); p.ell(300, my + 10, 8, 6, "#c86a5a", 0); }
  else if (expr === "kaget") p.ell(300, my + 4, 12, 15, "#4a2018", 4);
  else if (expr === "khawatir") p.ell(300, my + 4, 10, 13, "#4a2018", 4);
  else if (expr === "sedih") p.arc(300, my + 22, 22, 14, 195, 345, 7, INK);
  else if (expr === "haru") p.arc(300, my - 14, 27, 18, 15, 165, 8, INK);
  else if (expr === "senyum") p.arc(300, my - 12, 25, 17, 15, 165, 7, INK);
  else p.arc(300, my - 8, 16, 11, 15, 165, 6, INK);
  if (expr === "haru" || expr === "sedih") { p.ell(360, 354, 5, 9, "#bfe0f0", 0); p.ell(240, 354, 5, 9, "#bfe0f0", 0); }
  if (expr === "senyum" || expr === "haru") {
    p.ell(238, 372, 14, 9, "rgba(232,120,90,0.35)", 0);
    p.ell(362, 372, 14, 9, "rgba(232,120,90,0.35)", 0);
  }
};

const hand = (p: Pen, x: number, y: number, skin: string, r = 12) => {
  p.dot(x, y, r, skin); p.dot(x, y, r, INK); p.dot(x, y, r - 3, skin);
};
const shoes = (p: Pen, col: string) => {
  p.rot = null;
  for (const side of [-1, 1]) {
    const fx = 300 + side * 42;
    p.poly([[fx - 28, 940], [fx + 28, 940], [fx + 34, 968], [fx - 34, 968]], col, 5);
  }
};
/** kain jarik: rok sarung batik dari pinggang ke mata kaki, motif kawung sederhana */
const jarik = (p: Pen, col: string, colD: string, light: number, thick: number) => {
  const skirt = blobPts(300, 815, { a: 118, b: 165, nTop: 2.0, nBot: 2.7, egg: 0.05, asym: 0, rot: 0, noise: 0.006, seed: 91 });
  p.gradFill(skirt, col, colD, light);
  p.clip(skirt, () => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const cx = 228 + c * 48 + (r % 2) * 24, cy = 712 + r * 62;
      p.ell(cx, cy, 15, 20, "rgba(232,196,90,0.5)", 0);
      p.ell(cx, cy, 7, 10, "rgba(60,32,16,0.55)", 0);
    }
    p.poly([[300, 660], [352, 660], [392, 975], [330, 975]], "rgba(0,0,0,0.16)", 0); // lipatan wiru
  });
  p.inkRing(skirt, 11, thick);
};
const head = (p: Pen, o: { seed: number; skin: string; skinD: string; light: number; thick: number; ang: number; hair: "greySides" | "dark" | "bun" | "back" | "hijab"; hijabCol?: string; dy?: number }) => {
  const H = headBlob(o.seed, 122, 0), hc = 340, chin = hc + H.b, dy = o.dy ?? 0;
  p.rot = [rad(o.ang), 300, chin, 0, dy];
  p.poly([[278, 448], [322, 448], [322, 486], [278, 486]], o.skinD, 5);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, o.skin, o.skinD, o.light, H.a);
  p.clip(hp, () => {
    if (o.hair === "greySides") {
      p.poly([[184, 296], [208, 296], [208, 366], [184, 366]], GREY, 0);
      p.poly([[392, 296], [416, 296], [416, 366], [392, 366]], GREY, 0);
    } else if (o.hair === "back") {
      p.poly([[178, 210], [422, 210], [422, 470], [178, 470]], HAIR_D, 0);
      p.stroke([[240, 250], [232, 430]], 5, "#4a3020");
      p.stroke([[300, 238], [300, 440]], 5, "#4a3020");
      p.stroke([[360, 250], [368, 430]], 5, "#4a3020");
    } else if (o.hair === "hijab") {
      p.poly([[178, 210], [422, 210], [422, 330], [392, 268], [300, 250], [208, 268], [178, 330]], o.hijabCol ?? "#7a5aa8", 0);
    } else {
      p.poly([[184, 224], [416, 224], [416, 294], [372, 268], [300, 256], [228, 268], [184, 294]], HAIR_D, 0);
    }
  });
  p.inkRing(hp, 11, o.thick);
  if (o.hair === "bun") { p.ell(300, 208, 32, 24, HAIR_D, 5); p.dot(300, 200, 7, GOLD); }
  for (const side of [-1, 1]) p.ell(300 + side * 117, hc + 12, 12, 16, o.skin, 5);
  return { chin, ang: o.ang };
};

// ---------------- WARGA DESA (figuran shot 4 / penonton kilas balik) ----------------
export const drawVillager = (p: Pen, o: CharOpts & { shirt?: string; shirtD?: string; female?: boolean; peci?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    phone = 0, point = 0, clap = 0, back = false, lean = 0, sway = 0, headTilt = 0, bob = 0,
    light = rad(-120), shirt = "#3a6a8a", shirtD = "#274a62", female = false, peci = false, armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  if (female) jarik(p, "#5a4a6a", "#3e324c", light, thick);
  else {
    p.poly([[266, 798], [296, 798], [292, 942], [264, 942]], "#3a3a44", 4);
    p.poly([[304, 798], [334, 798], [336, 942], [308, 942]], "#3a3a44", 4);
  }
  const top = blobPts(300, 620, { a: 120, b: 164, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 71 });
  p.gradFill(top, shirt, shirtD, light);
  p.clip(top, () => { p.stroke([[300, 486], [300, 770]], 3, shirtD); });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [214, 516], shR: [number, number] = [386, 516];
  if (phone > 0.01) {
    p.line([shL, [206, 624], [232, 722]], shirtD, 20);
    hand(p, 232, 722, SKIN_Y);
    const hx = 404, hy = 612;
    p.line([shR, [410, 570], [hx, hy]], shirt, 20);
    p.poly([[hx - 26, hy - 58], [hx + 26, hy - 58], [hx + 26, hy + 30], [hx - 26, hy + 30]], "#1c1c22", 5); // HP
    p.poly([[hx - 19, hy - 50], [hx + 19, hy - 50], [hx + 19, hy + 20], [hx - 19, hy + 20]], "#a8d8f0", 0);
    hand(p, hx, hy + 26, SKIN_Y);
  } else if (point > 0.01) {
    p.line([shL, [206, 624], [232, 722]], shirtD, 20);
    hand(p, 232, 722, SKIN_Y);
    p.line([shR, [432, 528], [456, 540]], shirt, 20);
    hand(p, 456, 540, SKIN_Y);
    p.stroke([[456, 540], [484, 534]], 5, SKIN_Y);
  } else if (clap > 0.01) {
    const k = armSwing;
    p.line([shL, [232, 596], [272 + k, 640]], shirtD, 20);
    p.line([shR, [368, 596], [328 - k, 640]], shirt, 20);
    hand(p, 272 + k, 640, SKIN_Y); hand(p, 328 - k, 640, SKIN_Y);
  } else {
    p.line([shL, [206, 624], [232, 722]], shirtD, 20);
    hand(p, 232, 722, SKIN_Y);
    p.line([shR, [394, 624], [356, 722]], shirt, 20);
    hand(p, 356, 722, SKIN_Y);
  }
  head(p, { seed: 83, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: back ? "back" : female ? "bun" : "dark" });
  if (!back) face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y, lashes: female });
  if (peci && !back) {
    p.poly([[214, 268], [386, 268], [378, 196], [222, 196]], "#1c1c22", 5);
  }
  p.rot = null;
};

// ---------------- ANAK-ANAK DESA ----------------
export const drawKid = (p: Pen, o: CharOpts & { shirt?: string; shirtD?: string; girl?: boolean; pants?: string; backpack?: string; uniform?: boolean; capCol?: string; skinTone?: string } = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    wave = 0, clap = 0, back = false, lean = 0, sway = 0, headTilt = 0, bob = 0,
    light = rad(-120), shirt = "#e86a1e", shirtD = "#b84a10", girl = false, armSwing = 0, pants = "#3b5b9a", backpack,
    uniform = false, capCol, skinTone,
    holdMarble = 0, rubMarble = -99, flickMarble = -99, giveMarble = 0, wipeTears = -99, seatedKid = false } = o;
  const skinK = skinTone ?? SKIN_Y;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  if (!seatedKid) shoes(p, uniform ? "#2a2a2e" : "#f4f1ea");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  if (seatedKid) {
    // duduk bersila: dua kaki menyilang di tanah, sepatu di ujung silang
    p.poly([[196, 918], [404, 862], [424, 916], [226, 968]], pants, 5);
    p.poly([[404, 918], [196, 862], [176, 916], [374, 968]], shade(pants, 0.82), 5);
    p.ell(196, 940, 34, 17, uniform ? "#2a2a2e" : "#f4f1ea", 5);
    p.ell(404, 940, 34, 17, uniform ? "#2a2a2e" : "#f4f1ea", 5);
  } else {
    p.poly([[266, 798], [296, 798], [292, 942], [264, 942]], pants, 4);
    p.poly([[304, 798], [334, 798], [336, 942], [308, 942]], pants, 4);
  }
  if (seatedKid) p.rot = [rad(bodyAng), 300, 800, 0, 100 - bob]; // badan turun: duduk bersila
  if (backpack) { // tas ransel menyembul di sisi badan
    p.poly([[176, 540], [226, 540], [226, 716], [176, 716]], backpack, 5);
    p.poly([[374, 540], [424, 540], [424, 716], [374, 716]], backpack, 5);
  }
  const top = blobPts(300, 636, { a: 116, b: 150, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 97 });
  p.gradFill(top, shirt, shirtD, light);
  p.clip(top, () => {
    if (uniform) {
      p.poly([[282, 500], [318, 500], [306, 640], [294, 640]], "#c8322a", 0); // dasi merah SD
      p.poly([[300, 486], [262, 520], [300, 556], [338, 520]], shade(shirt, 0.92), 0); // kerah
      p.poly([[352, 600], [392, 600], [392, 648], [352, 648]], shade(shirt, 0.9), 3); // saku
    } else p.ell(300, 620, 34, 26, "rgba(255,255,255,0.75)", 0);
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [218, 524], shR: [number, number] = [382, 524];
  const marble = (mx: number, my: number, r = 27) => {
    p.ell(mx, my, r, r, "#2a7ad8", 5);
    p.ell(mx, my, r * 0.62, r * 0.62, "#7ac2f0", 0);
    p.arc(mx, my, r * 0.72, r * 0.4, 200, 340, 7, "#e8c45a");
    p.ell(mx - r * 0.36, my - r * 0.4, r * 0.22, r * 0.15, "#ffffff", 0);
  };
  if (wipeTears > -99) {
    const k = Math.sin(wipeTears) * 9;
    p.line([shL, [226, 540], [252 + k, 392]], shirtD, 19);
    p.line([shR, [374, 540], [348 - k, 392]], shirt, 19);
    hand(p, 252 + k, 388, skinK); hand(p, 348 - k, 388, skinK);
  } else if (rubMarble > -99) {
    const k = Math.sin(rubMarble) * 10;
    p.line([shL, [240, 620], [282, 664]], shirtD, 19);
    p.line([shR, [360, 620], [320 + k, 650]], shirt, 19);
    marble(302, 656, 29);
    hand(p, 278, 676, skinK); hand(p, 326 + k, 640, skinK);
  } else if (flickMarble > -99) {
    const k = Math.sin(flickMarble) * 14;
    p.line([shL, [208, 630], [238, 724]], shirtD, 19);
    hand(p, 238, 724, skinK);
    p.line([shR, [428, 640], [452, 776 + k]], shirt, 19);
    hand(p, 452, 782 + k, skinK);
    p.stroke([[452, 782 + k], [478, 796 + k]], 6, skinK); // jari jentikan
  } else if (giveMarble > 0.01) {
    p.line([shL, [208, 626], [234, 718]], shirtD, 19);
    hand(p, 234, 718, skinK);
    p.line([shR, [440, 580], [472, 612]], shirt, 19);
    marble(478, 596, 25);
    hand(p, 466, 624, skinK);
  } else if (holdMarble > 0.01) {
    p.line([shL, [208, 626], [234, 718]], shirtD, 19);
    hand(p, 234, 718, skinK);
    p.line([shR, [398, 612], [368, 646]], shirt, 19);
    marble(362, 626, 30);
    hand(p, 362, 656, skinK);
  } else if (wave > 0.01) {
    const hx = 440 + armSwing, hy = 420;
    p.line([shL, [206, 626], [234, 718]], shirtD, 19);
    hand(p, 234, 718, skinK);
    p.line([shR, [430, 486], [hx, hy]], shirt, 19);
    hand(p, hx, hy, skinK);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, skinK);
  } else if (clap > 0.01) {
    const k = armSwing;
    p.line([shL, [234, 600], [274 + k, 642]], shirtD, 19);
    p.line([shR, [366, 600], [326 - k, 642]], shirt, 19);
    hand(p, 274 + k, 642, skinK); hand(p, 326 - k, 642, skinK);
  } else {
    p.line([shL, [208, 626], [234, 718]], shirtD, 19);
    hand(p, 234, 718, skinK);
    p.line([shR, [392, 626], [358, 718]], shirt, 19);
    hand(p, 358, 718, skinK);
  }
  head(p, { seed: 103, skin: skinK, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: back ? "back" : girl ? "bun" : "dark", dy: seatedKid ? 100 - bob : -bob });
  if (!back) face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: skinK, lashes: girl });
  if (capCol && !back) {
    p.poly([[212, 272], [388, 272], [372, 198], [228, 198]], capCol, 5);
    p.ell(300, 276, 108, 16, shade(capCol, 0.8), 5);
  }
  p.rot = null;
};

// ---------------- PAK KARTO (penjaga toko kelontong) ----------------
const BATIK = "#2a6a5a", BATIK_D = "#1c4a3e";
const SARUNG = "#5a4a7a", SARUNG_D = "#3e3256";
export const drawKarto = (p: Pen, o: CharOpts & { young?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    reachUp = 0, holdCandle = 0, serve = 0, sleepy = 0, wave = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), young = false, armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const skin = young ? SKIN_Y : SKIN_OLD, skinD = young ? SKIN_Y_D : SKIN_OLD_D;
  shoes(p, "#4a3220"); // sandal kulit
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  // sarung kotak-kotak dari pinggang ke mata kaki
  const skirt = blobPts(300, 815, { a: 116, b: 165, nTop: 2.0, nBot: 2.7, egg: 0.05, asym: 0, rot: 0, noise: 0.006, seed: 91 });
  p.gradFill(skirt, SARUNG, SARUNG_D, light);
  p.clip(skirt, () => {
    for (let x = 196; x <= 404; x += 34) p.stroke([[x, 656], [x, 975]], 5, "rgba(232,220,190,0.5)");
    for (let y = 690; y <= 960; y += 34) p.stroke([[186, y], [414, y]], 5, "rgba(232,220,190,0.5)");
    p.poly([[300, 660], [350, 660], [390, 975], [330, 975]], "rgba(0,0,0,0.16)", 0);
  });
  p.inkRing(skirt, 11, thick);
  // kemeja batik hijau: motif daun emas, kerah terbuka, kancing
  const top = blobPts(300, 608, { a: 124, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 41 });
  p.gradFill(top, BATIK, BATIK_D, light);
  p.clip(top, () => {
    for (const [mx, my] of [[238, 540], [362, 540], [252, 640], [348, 640], [300, 592]] as const) {
      p.ell(mx, my, 17, 24, "rgba(232,196,90,0.55)", 0);
      p.ell(mx, my, 8, 12, "rgba(20,50,40,0.6)", 0);
    }
    p.stroke([[300, 486], [300, 744]], 4, BATIK_D);
    for (const y of [536, 592, 648, 704]) p.dot(318, y, 6, "#efe4cc");
    p.poly([[266, 458], [334, 458], [300, 524]], skin, 0); // kerah V
    p.poly([[196, 700], [404, 700], [404, 744], [196, 744]], "#2a2a33", 0); // ikat pinggang
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [212, 510], shR: [number, number] = [388, 510];
  if (reachUp > 0.01) {
    // tangan kanan naik ke bohlam di atas (menyalakan / mengelap), kiri memegang kain lap
    const hx = 448 + armSwing, hy = 300 + Math.abs(armSwing) * 0.5;
    p.line([shR, [446, 420], [hx, hy]], BATIK, 20);
    p.ell(hx + 6, hy - 8, 20, 14, "#f2e2b8", 4); // kain lap di tangan
    hand(p, hx, hy, skin);
    p.line([shL, [200, 622], [232, 720]], BATIK_D, 20);
    hand(p, 232, 720, skin);
  } else if (holdCandle > 0.01) {
    // dua tangan menangkup lilin kecil di depan dada; api + halo menyatu di kartu
    p.line([shL, [232, 612], [284, 664]], BATIK_D, 20);
    p.line([shR, [368, 612], [330, 664]], BATIK, 20);
    p.ell(307, 606, 58, 66, "rgba(255,190,90,0.30)", 0);
    p.poly([[292, 618], [322, 618], [322, 678], [292, 678]], "#f4ead2", 4); // batang lilin
    p.poly([[307, 566], [322, 600], [307, 622], [292, 600]], "#ffb84a", 3);  // api
    p.ell(307, 598, 7, 12, "#fff3c8", 0);
    hand(p, 284, 664, skin); hand(p, 330, 664, skin);
  } else if (serve > 0.01) {
    // tangan kanan menyodorkan botol obat cokelat kecil
    const hx = 462, hy = 586;
    p.line([shR, [442, 552], [hx, hy]], BATIK, 20);
    p.poly([[hx - 4, hy - 66], [hx + 30, hy - 66], [hx + 30, hy - 8], [hx - 4, hy - 8]], "#7a4a22", 4);
    p.poly([[hx + 4, hy - 84], [hx + 22, hy - 84], [hx + 22, hy - 66], [hx + 4, hy - 66]], "#d8352c", 3); // tutup merah
    p.poly([[hx + 1, hy - 48], [hx + 25, hy - 48], [hx + 25, hy - 24], [hx + 1, hy - 24]], "#f4ead2", 0); // label polos
    hand(p, hx, hy, skin);
    p.line([shL, [200, 622], [232, 720]], BATIK_D, 20);
    hand(p, 232, 720, skin);
  } else if (wave > 0.01) {
    p.line([shL, [200, 622], [232, 720]], BATIK_D, 20);
    hand(p, 232, 720, skin);
    const hx = 442 + armSwing, hy = 428;
    p.line([shR, [434, 488], [hx, hy]], BATIK, 19);
    hand(p, hx, hy, skin);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, skin);
  } else {
    p.line([shL, [200, 622], [230, 724]], BATIK_D, 20);
    hand(p, 230, 724, skin);
    p.line([shR, [400, 622], [358, 724]], BATIK, 20);
    hand(p, 358, 724, skin);
  }
  const hd = head(p, { seed: 23, skin, skinD, light, thick, ang: bodyAng + headTilt + (sleepy ? 7 : 0), hair: young ? "dark" : "greySides" });
  face(p, { expr, blink: sleepy ? Math.max(lid, 0.82) : lid, lookDown: sleepy ? 0.8 : lookDown, lookSide, lookUp, skin, old: !young });
  // kopiah/peci hitam beludru
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  p.poly([[212, 272], [388, 272], [376, 192], [224, 192]], "#1e1e26", 5);
  p.poly([[212, 272], [388, 272], [384, 244], [216, 244]], "#2e2e3a", 0);
  p.rot = null;
};

// ---------------- BU SARI (perawat kampung, kilas balik) ----------------
export const drawSari = (p: Pen, o: CharOpts = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#f4f1ea");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#3a6a8a", "#274a62", light, thick); // kain biru perawat desa
  const top = blobPts(300, 608, { a: 118, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 53 });
  p.gradFill(top, "#f6f2e8", "#d8d2c2", light);
  p.clip(top, () => {
    p.poly([[262, 462], [338, 462], [300, 552]], SKIN_F, 0);
    p.stroke([[300, 552], [300, 740]], 3, "#b8b2a2");
    for (const y of [584, 632, 680]) p.dot(316, y, 5, "#8a8474");
    // lencana palang merah kecil di dada kiri (simbol, bukan tulisan)
    p.poly([[238, 548], [254, 548], [254, 560], [266, 560], [266, 576], [254, 576], [254, 588], [238, 588], [238, 576], [226, 576], [226, 560], [238, 560]], "#d8352c", 0);
    p.poly([[200, 700], [400, 700], [400, 740], [200, 740]], "#3a6a8a", 0); // sabuk biru
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 510], shR: [number, number] = [384, 510];
  // tangan kiri menunjuk lampu di atas (pesannya), kanan memegang tas perawat
  const hx = 168 + armSwing, hy = 392;
  p.line([shL, [176, 470], [hx, hy]], "#e8e2d2", 19);
  hand(p, hx, hy, SKIN_F);
  p.stroke([[hx, hy], [hx - 8, hy - 30]], 5, SKIN_F);
  p.line([shR, [398, 620], [372, 700]], "#e8e2d2", 19);
  p.poly([[330, 700], [424, 700], [424, 792], [330, 792]], "#7a4a2a", 5); // tas perawat cokelat
  p.poly([[330, 700], [424, 700], [424, 732], [330, 732]], "#5a3418", 0);
  p.poly([[370, 738], [384, 738], [384, 750], [396, 750], [396, 764], [384, 764], [384, 776], [370, 776], [370, 764], [358, 764], [358, 750], [370, 750]], "#f6f2e8", 0);
  hand(p, 372, 700, SKIN_F);
  const hd = head(p, { seed: 61, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt, hair: "bun" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  // topi perawat putih dengan palang merah
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  p.poly([[224, 262], [376, 262], [352, 196], [248, 196]], "#fbf8f0", 5);
  p.poly([[292, 210], [308, 210], [308, 222], [320, 222], [320, 238], [308, 238], [308, 250], [292, 250], [292, 238], [280, 238], [280, 222], [292, 222]], "#d8352c", 0);
  p.rot = null;
};

// ---------------- IBU MENGGENDONG BAYI DEMAM ----------------
export const drawMother = (p: Pen, o: CharOpts & { hijab?: string } = {}) => {
  const { expr = "khawatir", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), hijab = "#8a4a6a" } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#3a2a1a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#6a3a4a", "#4a2734", light, thick);
  const top = blobPts(300, 608, { a: 120, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 67 });
  p.gradFill(top, "#a85a7a", "#7c3e58", light);
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [214, 512], shR: [number, number] = [386, 512];
  // dua lengan menggendong bayi terbungkus kain di dada (wajah bayi terbaca, tidak tertutup)
  p.line([shL, [230, 616], [282, 668]], "#7c3e58", 20);
  p.line([shR, [372, 616], [348, 664]], "#a85a7a", 20);
  const bundle = blobPts(312, 622, { a: 86, b: 74, nTop: 2.0, nBot: 2.4, egg: 0.1, asym: 0, rot: -0.18, noise: 0.005, seed: 71 });
  p.gradFill(bundle, "#7ab8d8", "#4a86a8", light);
  p.clip(bundle, () => {
    for (let i = 0; i < 4; i++) p.stroke([[238, 580 + i * 26], [390, 556 + i * 26]], 5, "rgba(255,255,255,0.55)");
  });
  p.inkRing(bundle, 8, thick);
  // wajah bayi kecil menyembul di atas bundel, pipi merah demam, mata terpejam
  p.ell(268, 560, 40, 36, "#f7cfa8", 5);
  p.arc(252, 558, 9, 6, 15, 165, 4, INK);
  p.arc(284, 558, 9, 6, 15, 165, 4, INK);
  p.ell(240, 576, 10, 7, "rgba(232,80,60,0.55)", 0);
  p.ell(296, 576, 10, 7, "rgba(232,80,60,0.55)", 0);
  p.arc(268, 584, 8, 5, 15, 165, 4, INK);
  p.stroke([[246, 528], [268, 518], [292, 528]], 6, HAIR_D); // rambut bayi
  hand(p, 282, 668, SKIN_F); hand(p, 348, 664, SKIN_F);
  head(p, { seed: 79, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt, hair: "hijab", hijabCol: hijab });
  // hijab eksplisit: lingkaran kain + juntai bahu + bukaan wajah
  p.ell(300, 336, 134, 140, hijab, 6);
  p.poly([[196, 420], [404, 420], [428, 540], [172, 540]], hijab, 5);
  p.ell(300, 348, 104, 110, SKIN_F, 4);
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  p.rot = null;
};

// ---------------- BU LASTRI (ibu perajut selimut) & NADIA (anak merantau) ----------------
// Duduk: jarik melebar menutupi lutut, kaki bersandal di lantai beranda, torso+ kepala
// sama besar seperti berdiri — kursi 3D di belakang kartu (world.ts), bukan membelah badan.
const KEBAYA = "#7a3a6e", KEBAYA_D = "#56284e";
const knitArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, phase: number, yarn: string) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const s1 = Math.sin(phase), s2 = Math.sin(phase + 2.4);
  const hxL = 258 + s1 * 9, hyL = 648 + Math.cos(phase) * 7;
  const hxR = 342 + s2 * 9, hyR = 648 + Math.cos(phase + 2.4) * 7;
  p.line([shL, [228, 600], [hxL, hyL]], sleeveD, 20);
  p.line([shR, [372, 600], [hxR, hyR]], sleeve, 20);
  // jarum rajut panjang bersilangan di atas pangkuan, ujung berknop
  p.stroke([[hxL - 58, hyL + 34], [hxR + 30, hyR - 52]], 6, "#c8b088");
  p.stroke([[hxR + 58, hyR + 34], [hxL - 30, hyL - 52]], 6, "#b89a6e");
  p.dot(hxL - 60, hyL + 36, 8, "#8a6a3e"); p.dot(hxR + 60, hyR + 36, 8, "#8a6a3e");
  // gumpalan rajutan kecil di antara tangan + benang menjuntai ke pangkuan
  p.ell(300, 664, 52, 30, yarn, 4);
  p.stroke([[262, 656], [300, 644], [338, 656]], 4, "rgba(255,255,255,0.55)");
  p.stroke([[300, 692], [292, 736], [306, 772]], 4, yarn);
  hand(p, hxL, hyL, skin); hand(p, hxR, hyR, skin);
};
const seatedJarik = (p: Pen, col: string, colD: string, light: number, thick: number) => {
  const skirt = blobPts(300, 838, { a: 152, b: 142, nTop: 2.0, nBot: 2.7, egg: 0.05, asym: 0, rot: 0, noise: 0.006, seed: 91 });
  p.gradFill(skirt, col, colD, light);
  p.clip(skirt, () => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      const cx = 196 + c * 52 + (r % 2) * 26, cy = 742 + r * 56;
      p.ell(cx, cy, 15, 20, "rgba(232,196,90,0.5)", 0);
      p.ell(cx, cy, 7, 10, "rgba(60,32,16,0.55)", 0);
    }
    p.poly([[300, 706], [356, 706], [404, 975], [330, 975]], "rgba(0,0,0,0.16)", 0);
  });
  p.inkRing(skirt, 11, thick);
};


// ---------------- lengan bekerja (kalender/teh) ----------------
/** Tangan kanan naik ke kalender dinding (mengelap/mengelus), usapan halus berfase. */
const reachCalArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, phase: number, cloth = false) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const hx = 474 + Math.sin(phase) * 15, hy = 314 + Math.cos(phase) * 18;
  p.line([shL, [208, 616], [242, 700]], sleeveD, 20); hand(p, 242, 700, skin);
  p.line([shR, [446, 462], [hx, hy]], sleeve, 19);
  if (cloth) p.ell(hx + 6, hy - 8, 26, 18, "#f2e2b8", 4); // kain lap di tangan
  hand(p, hx, hy, skin);
};
/** Dua tangan naik menyobek lembar kalender di atas-kanan. */
const tearArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, k: number) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const pull = Math.sin(k) * 8;
  p.line([shL, [310, 470], [438, 330 + pull]], sleeveD, 19); hand(p, 438, 330 + pull, skin);
  p.line([shR, [448, 462], [480, 322 - pull]], sleeve, 19); hand(p, 480, 322 - pull, skin);
};
/** Menyeduh teh: teko kecil menuang ke cangkir (uap digambar di world). */
const pourArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, phase: number) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const tilt = Math.sin(phase) * 4;
  p.line([shL, [238, 610], [286, 662]], sleeveD, 20);
  p.poly([[258, 640], [314, 640], [306, 684], [266, 684]], "#f6f2e8", 4); // cangkir
  p.ell(286, 640, 28, 7, "#b8763e", 3);
  hand(p, 286, 672, skin);
  p.line([shR, [392, 592], [372, 612 + tilt]], sleeve, 19);
  // teko enamel hijau miring menuang
  p.ell(388, 588 + tilt, 42, 34, "#3e7a5a", 5);
  p.poly([[352, 574 + tilt], [318, 596 + tilt], [330, 612 + tilt], [356, 600 + tilt]], "#2a563e", 4);
  p.stroke([[318, 606 + tilt], [300, 640]], 5, "#d8a860"); // aliran teh
  p.arc(424, 588 + tilt, 16, 20, -70, 110, 7, "#2a563e");
  p.dot(388, 552 + tilt, 9, "#2a563e");
  hand(p, 414, 606 + tilt, skin);
};
/** Memegang cangkir teh hangat dua tangan di dada. */
const holdCupArms = (p: Pen, sleeve: string, sleeveD: string, skin: string) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  p.line([shL, [240, 612], [282, 660]], sleeveD, 20);
  p.line([shR, [360, 612], [322, 660]], sleeve, 20);
  p.poly([[272, 626], [332, 626], [324, 676], [280, 676]], "#f6f2e8", 4);
  p.ell(302, 626, 30, 8, "#b8763e", 3);
  p.arc(336, 650, 12, 14, -70, 110, 6, "#c8bfae");
  hand(p, 282, 662, skin); hand(p, 322, 662, skin);
};
/** Tangan kanan naik melingkari tanggal, spidol merah di jari. */
const markerArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, phase: number) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const hx = 472 + Math.cos(phase) * 17, hy = 318 + Math.sin(phase) * 17;
  p.line([shL, [208, 616], [242, 700]], sleeveD, 20); hand(p, 242, 700, skin);
  p.line([shR, [444, 464], [hx, hy]], sleeve, 19);
  p.stroke([[hx - 6, hy + 16], [hx + 14, hy - 22]], 11, "#c8322a"); // spidol merah
  hand(p, hx, hy, skin);
};
/** Memeluk kalender baru terbungkus di depan dada (prop 3D digambar di world). */
const hugCalArms = (p: Pen, sleeve: string, sleeveD: string, skin: string) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  p.line([shL, [232, 620], [268, 690]], sleeveD, 20);
  p.line([shR, [368, 620], [336, 690]], sleeve, 20);
  hand(p, 268, 690, skin); hand(p, 336, 690, skin);
};
/** Telepon di telinga kanan, tangan kiri di dada. */
const phoneArms = (p: Pen, sleeve: string, sleeveD: string, skin: string) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  p.line([shL, [238, 612], [284, 672]], sleeveD, 20); hand(p, 284, 672, skin);
  p.line([shR, [448, 520], [424, 402]], sleeve, 19);
  p.poly([[404, 344], [440, 344], [440, 412], [404, 412]], "#1c1c22", 5);
  p.poly([[410, 354], [434, 354], [434, 402], [410, 402]], "#a8d8f0", 0);
  hand(p, 424, 408, skin);
};


/** Mencuci pakaian: dua tangan mengucek kain basah di kanan-bawah, busa beterbangan. */
const washArms = (p: Pen, sleeve: string, sleeveD: string, skin: string, phase: number) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  const s1 = Math.sin(phase), s2 = Math.sin(phase + 2.6);
  const hxL = 428 + s1 * 16, hyL = 700 + Math.cos(phase) * 10;
  const hxR = 468 + s2 * 16, hyR = 712 + Math.cos(phase + 2.6) * 10;
  p.line([shL, [300, 636], [hxL, hyL]], sleeveD, 20);
  p.line([shR, [448, 612], [hxR, hyR]], sleeve, 20);
  // kain basah warna-warni yang dikucek + busa sabun
  p.ell(438, 724, 52, 30, "#c86a8a", 4);
  p.ell(420, 712, 34, 20, "#7ab8d8", 0);
  for (const [bx, by, br] of [[398, 692, 11], [438, 680, 14], [478, 694, 10], [420, 664, 8], [462, 666, 9]] as const) {
    p.ell(bx + Math.sin(phase * 1.3 + bx) * 4, by, br, br * 0.85, "rgba(245,250,255,0.92)", 3);
  }
  hand(p, hxL, hyL, skin); hand(p, hxR, hyR, skin);
};
/** Menggenggam kunci rumah emas besar di depan dada, tangan lain menangkup. */
const holdKeyArms = (p: Pen, sleeve: string, sleeveD: string, skin: string) => {
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  p.line([shL, [240, 612], [292, 676]], sleeveD, 20);
  p.line([shR, [368, 604], [330, 648]], sleeve, 20);
  // kunci emas: cincin gantungan + batang + gigi kunci
  p.arc(322, 612, 19, 19, 0, 360, 9, GOLD);
  p.stroke([[330, 628], [352, 692]], 11, GOLD);
  p.stroke([[346, 672], [368, 664]], 9, GOLD);
  p.stroke([[352, 690], [374, 682]], 9, GOLD);
  hand(p, 330, 648, skin); hand(p, 292, 676, skin);
};

export const drawLastri = (p: Pen, o: CharOpts = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    hug = 0, wave = 0, sleepy = 0, reachCal = -99, tear = -99, pour = -99, holdCup = 0, phone = 0, wash = -99, hugCal = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#4a3220");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#6a4a2e", "#4a3018", light, thick);
  const top = blobPts(300, 608, { a: 120, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 41 });
  p.gradFill(top, KEBAYA, KEBAYA_D, light);
  p.clip(top, () => {
    for (const [mx, my] of [[240, 542], [360, 542], [254, 642], [346, 642]] as const) {
      p.ell(mx, my, 15, 21, "rgba(242,226,184,0.5)", 0);
      p.ell(mx, my, 7, 11, "rgba(20,50,40,0.55)", 0);
    }
    p.poly([[264, 458], [336, 458], [300, 530]], SKIN_OLD, 0); // kerah V kebaya
    p.stroke([[300, 530], [300, 744]], 4, KEBAYA_D);
    for (const y of [576, 630, 684]) p.dot(300, y, 6, GOLD); // peniti kebaya
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  if (hugCal > 0.01) {
    hugCalArms(p, KEBAYA, KEBAYA_D, SKIN_OLD);
  } else if (wash > -99) {
    washArms(p, KEBAYA, KEBAYA_D, SKIN_OLD, wash);
  } else if (reachCal > -99) {
    reachCalArms(p, KEBAYA, KEBAYA_D, SKIN_OLD, reachCal, true);
  } else if (tear > -99) {
    tearArms(p, KEBAYA, KEBAYA_D, SKIN_OLD, tear);
  } else if (pour > -99) {
    pourArms(p, KEBAYA, KEBAYA_D, SKIN_OLD, pour);
  } else if (holdCup > 0.01) {
    holdCupArms(p, KEBAYA, KEBAYA_D, SKIN_OLD);
  } else if (phone > 0.01) {
    phoneArms(p, KEBAYA, KEBAYA_D, SKIN_OLD);
  } else if (wave > 0.01) {
    p.line([shL, [206, 616], [238, 706]], KEBAYA_D, 20); hand(p, 238, 706, SKIN_OLD);
    const hx = 440 + armSwing, hy = 424;
    p.line([shR, [432, 490], [hx, hy]], KEBAYA, 19); hand(p, hx, hy, SKIN_OLD);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_OLD);
  } else if (hug > 0.01) {
    // dua lengan memeluk selimut di pangkuan
    p.line([shL, [232, 612], [282, 688]], KEBAYA_D, 20);
    p.line([shR, [368, 612], [330, 688]], KEBAYA, 20);
    hand(p, 282, 688, SKIN_OLD); hand(p, 330, 688, SKIN_OLD);
  } else {
    p.line([shL, [206, 616], [238, 706]], KEBAYA_D, 20); hand(p, 238, 706, SKIN_OLD);
    p.line([shR, [394, 616], [362, 706]], KEBAYA, 20); hand(p, 362, 706, SKIN_OLD);
  }
  const hd = head(p, { seed: 29, skin: SKIN_OLD, skinD: SKIN_OLD_D, light, thick, ang: bodyAng + headTilt + (sleepy ? 8 : 0), hair: "bun" });
  // sanggul abu-abu (rambut menua) di atas bun gelap
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  p.ell(300, 206, 34, 25, "#b8b4ac", 5);
  p.stroke([[276, 196], [324, 196]], 4, "#8f8b84");
  p.dot(300, 196, 7, GOLD);
  p.poly([[196, 300], [404, 300], [392, 238], [340, 216], [260, 216], [208, 238]], "#b8b4ac", 4);
  p.stroke([[232, 252], [300, 234], [368, 252]], 4, "#8f8b84");
  p.rot = null;
  face(p, { expr, blink: sleepy ? Math.max(lid, 0.85) : lid, lookDown: sleepy ? 0.8 : lookDown, lookSide, lookUp, skin: SKIN_OLD, old: true, lashes: true });
  // kacamata baca bulat (mata rabun): lingkaran + tangkai, tidak menutupi mata
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  const gy = 332 + lookDown * 8 - lookUp * 10;
  for (const side of [-1, 1]) {
    p.ell(300 + side * 47, gy, 30, 30, "rgba(200,228,245,0.18)", 4);
    p.stroke([[300 + side * 77, gy - 6], [300 + side * 112, gy - 16]], 4, "#5a4632");
  }
  p.stroke([[276, gy - 8], [324, gy - 8]], 4, "#5a4632");
  p.rot = null;
};

// ---------------- RAKA (anak merantau) ----------------
const RAKA_TOP = "#2e5a8a", RAKA_TOP_D = "#1e3e64";
export const drawDimas = (p: Pen, o: CharOpts = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    hug = 0, wave = 0, marker = -99, hugCal = 0, holdCup = 0, reachCal = -99, holdKey = 0, toga = false, wet = false,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#f4f1ea");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  // celana panjang cokelat
  p.poly([[262, 798], [298, 798], [294, 942], [260, 942]], "#5a4632", 4);
  p.poly([[302, 798], [338, 798], [340, 942], [306, 942]], "#5a4632", 4);
  const top = blobPts(300, 608, { a: 118, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 61 });
  const topCol = toga ? "#23232c" : wet ? "#22456e" : RAKA_TOP;
  const topColD = toga ? "#14141c" : wet ? "#162e4a" : RAKA_TOP_D;
  p.gradFill(top, topCol, topColD, light);
  p.clip(top, () => {
    p.poly([[268, 458], [332, 458], [300, 516]], SKIN_Y, 0); // kerah kemeja
    p.stroke([[300, 516], [300, 744]], 3, RAKA_TOP_D);
    for (const y of [564, 618, 672]) p.dot(300, y, 5, "#f6f2e8");
    p.poly([[336, 560], [384, 560], [384, 612], [336, 612]], topColD, 3); // saku dada
    if (toga) { // selempang emas + kalung medali wisuda (tanpa tulisan)
      p.poly([[252, 470], [300, 470], [348, 740], [300, 740]], GOLD, 0);
      p.poly([[300, 470], [348, 470], [300, 740], [252, 740]], "#c89a3a", 0);
      p.ell(300, 618, 17, 17, "#f2d878", 4);
    }
    if (wet) for (const [dx, dy] of [[238, 560], [352, 600], [272, 680], [366, 700], [226, 660]] as const)
      p.ell(dx, dy, 5, 11, "rgba(190,220,245,0.85)", 0); // tetes air hujan di kemeja
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  if (holdKey > 0.01) {
    holdKeyArms(p, topCol, topColD, SKIN_Y);
  } else if (marker > -99) {
    markerArms(p, topCol, topColD, SKIN_Y, marker);
  } else if (reachCal > -99) {
    reachCalArms(p, topCol, topColD, SKIN_Y, reachCal);
  } else if (hugCal > 0.01) {
    hugCalArms(p, topCol, topColD, SKIN_Y);
  } else if (holdCup > 0.01) {
    holdCupArms(p, topCol, topColD, SKIN_Y);
  } else if (wave > 0.01) {
    p.line([shL, [208, 616], [240, 706]], topColD, 19); hand(p, 240, 706, SKIN_Y);
    const hx = 442 + armSwing, hy = 420;
    p.line([shR, [434, 488], [hx, hy]], topCol, 19); hand(p, hx, hy, SKIN_Y);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_Y);
  } else if (hug > 0.01) {
    p.line([shL, [234, 612], [284, 688]], topColD, 19);
    p.line([shR, [366, 612], [328, 688]], topCol, 19);
    hand(p, 284, 688, SKIN_Y); hand(p, 328, 688, SKIN_Y);
  } else {
    p.line([shL, [208, 616], [240, 706]], topColD, 19); hand(p, 240, 706, SKIN_Y);
    p.line([shR, [392, 616], [360, 706]], topCol, 19); hand(p, 360, 706, SKIN_Y);
  }
  const hd = head(p, { seed: 73, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: "dark" });
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  p.poly([[198, 296], [402, 296], [396, 244], [350, 208], [300, 196], [250, 208], [204, 244]], HAIR_D, 4); // rambut pendek rapi membulat
  p.stroke([[238, 244], [362, 244]], 4, "#4a3020");
  if (toga) { // topi mortarboard wisuda + kuncir emas
    p.poly([[188, 232], [300, 186], [412, 232], [300, 276]], "#1c1c24", 5);
    p.poly([[252, 252], [348, 252], [348, 292], [252, 292]], "#23232c", 4);
    p.stroke([[412, 232], [420, 300]], 7, GOLD);
    p.ell(420, 312, 10, 16, GOLD, 3);
  }
  if (wet) for (const [dx, dy] of [[222, 300], [378, 320], [206, 380], [394, 400]] as const)
    p.ell(dx, dy, 5, 12, "rgba(190,220,245,0.9)", 0); // tetes air dari rambut/pipi
  p.rot = null;
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y });
};

// ---------------- PAK WIRYO (penjaga sekolah) & BU RATNA ----------------
// Seragam khaki polos + topi penjaga + kumis abu; pose bel/sapu/elap
// menyatu dengan belState/broomState di story.ts (tangan = titik genggam).
export const drawWiryo = (p: Pen, o: CharOpts & { young?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    ringBell = -99, holdBell = 0, sweep = -99, wipe = -99, hug = 0, waveLeft = 0, gateArm = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), young = false, armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const skin = young ? SKIN_Y : SKIN_OLD, skinD = young ? SKIN_Y_D : SKIN_OLD_D;
  const UNI = "#8a7a4e", UNI_D = "#6a5c38";
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  p.poly([[262, 798], [298, 798], [294, 942], [260, 942]], "#4e4636", 4);
  p.poly([[302, 798], [338, 798], [340, 942], [306, 942]], "#4e4636", 4);
  const top = blobPts(300, 608, { a: 122, b: 154, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 37 });
  p.gradFill(top, UNI, UNI_D, light);
  p.clip(top, () => {
    p.poly([[268, 458], [332, 458], [300, 516]], skin, 0);
    p.stroke([[300, 516], [300, 744]], 3, UNI_D);
    for (const y of [564, 618, 672]) p.dot(316, y, 5, "#efe4cc");
    p.poly([[222, 548], [272, 548], [272, 596], [222, 596]], UNI_D, 3); // saku dada
    p.poly([[330, 548], [380, 548], [380, 596], [330, 596]], UNI_D, 3);
    p.poly([[196, 702], [404, 702], [404, 744], [196, 744]], "#3a3226", 0); // sabuk
    p.poly([[282, 708], [318, 708], [318, 738], [282, 738]], GOLD, 3); // gesper
    // gantungan kunci di sabuk kiri (penanda penjaga, bukan prop utama)
    p.ell(228, 762, 13, 13, "rgba(0,0,0,0)", 4);
    p.stroke([[228, 775], [228, 800]], 6, GOLD);
    p.stroke([[228, 800], [244, 800]], 6, GOLD);
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [214, 512], shR: [number, number] = [386, 512];
  const leftDown = () => { p.line([shL, [206, 616], [238, 706]], UNI_D, 20); hand(p, 238, 706, skin); };
  if (ringBell > -99) {
    const hx = 452 + Math.sin(ringBell) * 24, hy = 438 + Math.abs(Math.cos(ringBell)) * 10;
    if (gateArm > 0.01) { p.line([shL, [172, 540], [158, 562]], UNI_D, 20); hand(p, 158, 562, skin); }
    else if (waveLeft > 0.01) {
      const wx = 158 + armSwing, wy = 424;
      p.line([shL, [168, 488], [wx, wy]], UNI_D, 19); hand(p, wx, wy, skin);
      for (let i = -1; i <= 1; i++) p.stroke([[wx, wy], [wx - 4 + i * 10, wy - 22]], 4, skin);
    } else leftDown();
    p.line([shR, [438, 486], [hx, hy]], UNI, 20); hand(p, hx, hy, skin);
  } else if (sweep > -99) {
    const sx = Math.sin(sweep) * 46;
    p.line([shL, [286, 612], [392 + sx * 0.5, 682]], UNI_D, 20);
    p.line([shR, [428, 576], [458 + sx, 604]], UNI, 20);
    hand(p, 392 + sx * 0.5, 682, skin); hand(p, 458 + sx, 604, skin);
  } else if (wipe > -99) {
    const hx = 455 + Math.sin(wipe) * 18, hy = 502 + Math.cos(wipe) * 14;
    leftDown();
    p.line([shR, [432, 520], [hx, hy]], UNI, 20);
    p.ell(hx + 8, hy - 4, 24, 16, "#f2e2b8", 4); // kain lap di tangan
    hand(p, hx, hy, skin);
  } else if (hug > 0.01) {
    p.line([shL, [252, 616], [332, 652]], UNI_D, 20);
    p.line([shR, [372, 606], [400, 622]], UNI, 20);
    hand(p, 332, 652, skin); hand(p, 400, 622, skin);
  } else if (holdBell > 0.01) {
    if (waveLeft > 0.01) {
      const wx = 158 + armSwing, wy = 424;
      p.line([shL, [168, 488], [wx, wy]], UNI_D, 19); hand(p, wx, wy, skin);
      for (let i = -1; i <= 1; i++) p.stroke([[wx, wy], [wx - 4 + i * 10, wy - 22]], 4, skin);
    } else leftDown();
    p.line([shR, [400, 606], [392, 660]], UNI, 20); hand(p, 392, 660, skin);
  } else {
    leftDown();
    p.line([shR, [394, 616], [362, 706]], UNI, 20); hand(p, 362, 706, skin);
  }
  const hd = head(p, { seed: 43, skin, skinD, light, thick, ang: bodyAng + headTilt, hair: young ? "dark" : "greySides" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin, old: !young });
  // kumis abu + topi penjaga khaki berlis
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  if (!young) p.arc(300, 398, 34, 16, 25, 155, 11, "#c8c4bc");
  p.poly([[206, 282], [394, 282], [382, 204], [218, 204]], UNI_D, 5);
  p.poly([[206, 282], [394, 282], [390, 254], [210, 254]], "#4e4636", 0);
  p.poly([[196, 282], [404, 282], [428, 306], [172, 306]], "#3a3226", 5); // lis topi
  p.dot(300, 230, 11, GOLD);
  p.rot = null;
};

export const drawRatna = (p: Pen, o: CharOpts = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    point = 0, clap = 0, wave = 0, hug = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const BLAZER = "#2e5a6a", BLAZER_D = "#1e3e4a";
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#5a4a6a", "#3e324c", light, thick);
  const top = blobPts(300, 608, { a: 118, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 59 });
  p.gradFill(top, BLAZER, BLAZER_D, light);
  p.clip(top, () => {
    p.poly([[262, 462], [338, 462], [300, 560]], "#f6f2e8", 0); // kemeja putih
    p.stroke([[300, 560], [300, 744]], 3, BLAZER_D);
    p.dot(300, 512, 8, GOLD); // bros
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  if (point > 0.01) {
    // tangan kiri menunjuk bel Pak Wiryo, kanan di dada
    p.line([shL, [168, 528], [146, 544]], BLAZER_D, 19); hand(p, 146, 544, SKIN_F);
    p.stroke([[146, 544], [118, 538]], 5, SKIN_F);
    p.line([shR, [366, 612], [322, 652]], BLAZER, 19); hand(p, 322, 652, SKIN_F);
  } else if (clap > 0.01) {
    const k = armSwing;
    p.line([shL, [234, 600], [274 + k, 642]], BLAZER_D, 19);
    p.line([shR, [366, 600], [326 - k, 642]], BLAZER, 19);
    hand(p, 274 + k, 642, SKIN_F); hand(p, 326 - k, 642, SKIN_F);
  } else if (wave > 0.01) {
    p.line([shL, [208, 616], [240, 706]], BLAZER_D, 19); hand(p, 240, 706, SKIN_F);
    const hx = 442 + armSwing, hy = 420;
    p.line([shR, [434, 488], [hx, hy]], BLAZER, 19); hand(p, hx, hy, SKIN_F);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_F);
  } else if (hug > 0.01) {
    p.line([shL, [234, 612], [284, 688]], BLAZER_D, 19);
    p.line([shR, [366, 612], [328, 688]], BLAZER, 19);
    hand(p, 284, 688, SKIN_F); hand(p, 328, 688, SKIN_F);
  } else {
    p.line([shL, [208, 616], [240, 706]], BLAZER_D, 19); hand(p, 240, 706, SKIN_F);
    p.line([shR, [392, 616], [360, 706]], BLAZER, 19); hand(p, 360, 706, SKIN_F);
  }
  head(p, { seed: 67, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt, hair: "bun" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  p.rot = null;
};

// ---------------- PAK KASAN, ISTRINYA & ANAK KECIL (sarung Jumat) ----------------
// Kakek: koko putih krem, peci putih, jenggot+kumis abu, sarung hijau
// kotak-kotak dipakai. Muda (kilas balik): peci hitam, tanpa jenggot.
// Hero sarung biru = prop 3D world.ts; tangan di sini = titik kontaknya.
const checkeredSkirt = (p: Pen, col: string, colD: string, line: string, light: number, thick: number) => {
  const skirt = blobPts(300, 815, { a: 116, b: 165, nTop: 2.0, nBot: 2.7, egg: 0.05, asym: 0, rot: 0, noise: 0.006, seed: 91 });
  p.gradFill(skirt, col, colD, light);
  p.clip(skirt, () => {
    for (let x = 200; x <= 404; x += 36) p.stroke([[x, 656], [x, 975]], 6, line);
    for (let y = 692; y <= 960; y += 36) p.stroke([[186, y], [414, y]], 6, line);
    p.poly([[300, 660], [350, 660], [390, 975], [330, 975]], "rgba(0,0,0,0.16)", 0);
  });
  p.inkRing(skirt, 11, thick);
};
export const drawKakek = (p: Pen, o: CharOpts & { young?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    foldSarung = -99, carrySarung = 0, drapeSarung = 0, waveLeft = 0, hug = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), young = false, armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const skin = young ? SKIN_Y : SKIN_OLD, skinD = young ? SKIN_Y_D : SKIN_OLD_D;
  const KOKO = "#f4ecd8", KOKO_D = "#d8c8a4";
  shoes(p, "#4a3220");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  checkeredSkirt(p, "#2e6a4a", "#1e4a32", "rgba(240,230,190,0.55)", light, thick);
  const top = blobPts(300, 608, { a: 122, b: 154, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 47 });
  p.gradFill(top, KOKO, KOKO_D, light);
  p.clip(top, () => {
    p.poly([[268, 458], [332, 458], [300, 516]], skin, 0);
    p.stroke([[300, 516], [300, 744]], 3, KOKO_D);
    for (const y of [560, 612, 664]) p.dot(316, y, 5, "#8a7a5a");
    p.poly([[222, 548], [272, 548], [272, 596], [222, 596]], KOKO_D, 3);
    p.poly([[330, 548], [380, 548], [380, 596], [330, 596]], KOKO_D, 3);
    p.stroke([[210, 700], [390, 700]], 5, "rgba(160,130,80,0.6)");
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [214, 512], shR: [number, number] = [386, 512];
  const leftDown = () => { p.line([shL, [206, 616], [238, 706]], KOKO_D, 20); hand(p, 238, 706, skin); };
  if (foldSarung > -99) {
    // dua tangan bekerja melipat di bale sebelah kanan badan
    const s1 = Math.sin(foldSarung), s2 = Math.sin(foldSarung + 2.2);
    const hxL = 428 + s1 * 16, hyL = 652 + Math.cos(foldSarung) * 10;
    const hxR = 498 + s2 * 14, hyR = 626 + Math.cos(foldSarung + 2.2) * 12;
    p.line([shL, [300, 612], [hxL, hyL]], KOKO_D, 20);
    p.line([shR, [446, 570], [hxR, hyR]], KOKO, 20);
    hand(p, hxL, hyL, skin); hand(p, hxR, hyR, skin);
  } else if (carrySarung > 0.01) {
    p.line([shL, [226, 612], [240, 672]], KOKO_D, 20);
    p.line([shR, [374, 612], [362, 672]], KOKO, 20);
    hand(p, 240, 672, skin); hand(p, 362, 672, skin);
  } else if (drapeSarung > 0.01) {
    leftDown();
    const hx = 478, hy = 578 + Math.sin(armSwing) * 4;
    p.line([shR, [448, 540], [hx, hy]], KOKO, 20); hand(p, hx, hy, skin);
  } else if (hug > 0.01) {
    p.line([shL, [252, 616], [330, 656]], KOKO_D, 20);
    p.line([shR, [368, 610], [398, 630]], KOKO, 20);
    hand(p, 330, 656, skin); hand(p, 398, 630, skin);
  } else {
    if (waveLeft > 0.01) {
      const wx = 158 + armSwing, wy = 424;
      p.line([shL, [168, 488], [wx, wy]], KOKO_D, 19); hand(p, wx, wy, skin);
      for (let i = -1; i <= 1; i++) p.stroke([[wx, wy], [wx - 4 + i * 10, wy - 22]], 4, skin);
    } else leftDown();
    p.line([shR, [394, 616], [362, 706]], KOKO, 20); hand(p, 362, 706, skin);
  }
  const hd = head(p, { seed: 51, skin, skinD, light, thick, ang: bodyAng + headTilt, hair: young ? "dark" : "greySides" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin, old: !young });
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  if (!young) {
    p.arc(300, 396, 36, 17, 25, 155, 13, "#d8d4cc");                    // kumis abu tebal
    p.arc(300, 432, 20, 12, 20, 160, 8, "#c8c4bc");                     // jenggot dagu tipis
  }
  // peci: putih (tua) / hitam (muda)
  p.poly([[212, 272], [388, 272], [378, 206], [222, 206]], young ? "#1e1e26" : "#f6f2e4", 5);
  p.poly([[212, 272], [388, 272], [384, 244], [216, 244]], young ? "#2e2e3a" : "#e0d6ba", 0);
  p.rot = null;
};

export const drawIstri = (p: Pen, o: CharOpts = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    carrySarung = 0, wave = 0, clap = 0, armSwing = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120) } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#3a2a1a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#6a3a5a", "#4a273e", light, thick);
  const top = blobPts(300, 608, { a: 118, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 63 });
  p.gradFill(top, "#2e7a6a", "#1e5a4e", light);
  p.clip(top, () => {
    for (const [mx, my] of [[240, 548], [360, 548], [300, 640]] as const) {
      p.ell(mx, my, 15, 21, "rgba(232,196,90,0.5)", 0);
      p.ell(mx, my, 7, 11, "rgba(16,48,40,0.55)", 0);
    }
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  if (wave > 0.01) {
    p.line([shL, [208, 616], [240, 706]], "#1e5a4e", 19); hand(p, 240, 706, SKIN_F);
    const hx = 442 + armSwing, hy = 420;
    p.line([shR, [434, 488], [hx, hy]], "#2e7a6a", 19); hand(p, hx, hy, SKIN_F);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_F);
  } else if (clap > 0.01) {
    const dx = Math.sin(armSwing) * 10;
    p.line([shL, [240, 610], [286 - dx, 650]], "#1e5a4e", 19); hand(p, 286 - dx, 650, SKIN_F);
    p.line([shR, [360, 610], [318 + dx, 650]], "#2e7a6a", 19); hand(p, 318 + dx, 650, SKIN_F);
  } else if (carrySarung > 0.01) {
    p.line([shL, [226, 612], [240, 672]], "#1e5a4e", 20);
    p.line([shR, [374, 612], [362, 672]], "#2e7a6a", 20);
    hand(p, 240, 672, SKIN_F); hand(p, 362, 672, SKIN_F);
  } else {
    p.line([shL, [208, 616], [240, 706]], "#1e5a4e", 19); hand(p, 240, 706, SKIN_F);
    p.line([shR, [392, 616], [360, 706]], "#2e7a6a", 19); hand(p, 360, 706, SKIN_F);
  }
  head(p, { seed: 71, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt, hair: "hijab", hijabCol: "#e8dcc0" });
  // hijab krem eksplisit: lingkaran kain + bukaan wajah + juntai bahu
  p.ell(300, 336, 134, 140, "#efe2c4", 6);
  p.poly([[196, 420], [404, 420], [428, 540], [172, 540]], "#efe2c4", 5);
  p.ell(300, 348, 104, 110, SKIN_F, 4);
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  p.rot = null;
};

export const drawAnak = (p: Pen, o: CharOpts = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    shyHands = -99, holdShoulder = 0, wave = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const KOKO = "#bcd8e8", KOKO_D = "#8ab4cc";
  shoes(p, "#4a3220");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  p.poly([[262, 798], [298, 798], [294, 942], [260, 942]], "#6a5138", 4);
  p.poly([[302, 798], [338, 798], [340, 942], [306, 942]], "#6a5138", 4);
  const top = blobPts(300, 620, { a: 116, b: 150, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 87 });
  p.gradFill(top, KOKO, KOKO_D, light);
  p.clip(top, () => {
    p.poly([[268, 470], [332, 470], [300, 524]], SKIN_Y, 0);
    p.stroke([[300, 524], [300, 748]], 3, KOKO_D);
    for (const y of [572, 624, 676]) p.dot(316, y, 5, "#5a7a8a");
    p.poly([[330, 556], [378, 556], [378, 602], [330, 602]], KOKO_D, 3);
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [218, 524], shR: [number, number] = [382, 524];
  if (shyHands > -99) {
    // meremas ujung baju: dua tangan bertemu di depan perut, bergerak gelisah
    const s = Math.sin(shyHands) * 7;
    p.line([shL, [244, 620], [282 + s, 700]], KOKO_D, 19);
    p.line([shR, [356, 620], [320 - s, 700]], KOKO, 19);
    hand(p, 282 + s, 700, SKIN_Y); hand(p, 320 - s, 700, SKIN_Y);
  } else if (holdShoulder > 0.01) {
    const hx = 212, hy = 556;
    p.line([shL, [196, 580], [hx, hy]], KOKO_D, 19); hand(p, hx, hy, SKIN_Y);
    if (wave > 0.01) {
      const wx = 442 + armSwing, wy = 420;
      p.line([shR, [434, 488], [wx, wy]], KOKO, 19); hand(p, wx, wy, SKIN_Y);
      for (let i = -1; i <= 1; i++) p.stroke([[wx, wy], [wx + 4 + i * 10, wy - 22]], 4, SKIN_Y);
    } else { p.line([shR, [392, 626], [358, 718]], KOKO, 19); hand(p, 358, 718, SKIN_Y); }
  } else {
    p.line([shL, [208, 626], [234, 718]], KOKO_D, 19); hand(p, 234, 718, SKIN_Y);
    p.line([shR, [392, 626], [358, 718]], KOKO, 19); hand(p, 358, 718, SKIN_Y);
  }
  const hd = head(p, { seed: 93, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: "dark" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y });
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  p.poly([[216, 270], [384, 270], [376, 210], [224, 210]], "#1e1e26", 5); // peci hitam anak
  p.poly([[216, 270], [384, 270], [380, 244], [220, 244]], "#2e2e3a", 0);
  p.rot = null;
};

// ---------------- NEK WARTI, MBOK DARMI, JAMAAH PENGAJIAN ----------------
// Nek Warti: hijab putih krem + kebaya hijau tua + jarik cokelat + kacamata
// (muda di kilas balik: hijab hijau muda, tanpa kacamata, kulit lebih muda).
// Mbok Darmi: hijab cokelat muda + kebaya ungu tua. Jamaah: hijab+kebaya
// warna parameter. Pose tangan bekerja: menganyam / menggelar-mengelap
// tikar / menepuk tempat kosong / tasbih / menunjuk tikar / melambai.
const hijabHead = (p: Pen, o: { seed: number; skin: string; skinD: string; light: number; thick: number; ang: number; hijab: string; hijabD: string }) => {
  head(p, { seed: o.seed, skin: o.skin, skinD: o.skinD, light: o.light, thick: o.thick, ang: o.ang, hair: "hijab", hijabCol: o.hijab });
  p.ell(300, 336, 136, 142, o.hijab, 6);
  p.poly([[194, 418], [406, 418], [432, 548], [168, 548]], o.hijab, 5);
  p.poly([[194, 418], [406, 418], [414, 470], [186, 470]], o.hijabD, 0);
  p.ell(300, 348, 104, 110, o.skin, 4);
};
const kebayaBody = (p: Pen, o: { top: string; topD: string; jarik: string; jarikD: string; skin: string; light: number; thick: number; seed: number }) => {
  jarik(p, o.jarik, o.jarikD, o.light, o.thick);
  const top = blobPts(300, 612, { a: 118, b: 150, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: o.seed });
  p.gradFill(top, o.top, o.topD, o.light);
  p.clip(top, () => {
    for (const [mx, my] of [[238, 600], [362, 600], [252, 690], [348, 690]] as const) {
      p.ell(mx, my, 14, 20, "rgba(242,226,184,0.45)", 0);
      p.ell(mx, my, 6, 10, "rgba(20,40,30,0.5)", 0);
    }
    p.stroke([[300, 556], [300, 748]], 4, o.topD);
    for (const y of [600, 652, 704]) p.dot(300, y, 6, GOLD);
  });
  p.inkRing(top, 11, o.thick);
};
const tikarArms = (p: Pen, o: CharOpts, sleeve: string, sleeveD: string, skin: string) => {
  const shL: [number, number] = [216, 516], shR: [number, number] = [384, 516];
  const downL = () => { p.line([shL, [208, 622], [240, 712]], sleeveD, 19); hand(p, 240, 712, skin); };
  const downR = () => { p.line([shR, [394, 622], [360, 712]], sleeve, 19); hand(p, 360, 712, skin); };
  if ((o.weaveTikar ?? -99) > -99) {
    // menganyam: dua tangan menyilang-nyilang di atas tikar setengah jadi
    const ph = o.weaveTikar ?? 0, s1 = Math.sin(ph), s2 = Math.sin(ph + 2.4);
    const hxL = 330 + s1 * 34, hyL = 706 + Math.cos(ph) * 12;
    const hxR = 448 + s2 * 30, hyR = 682 + Math.cos(ph + 2.4) * 14;
    p.line([shL, [286, 618], [hxL, hyL]], sleeveD, 19);
    p.line([shR, [438, 598], [hxR, hyR]], sleeve, 19);
    // helai daun pandan hijau di jari kanan, siap diselipkan
    p.stroke([[hxR - 6, hyR + 4], [hxR + 44, hyR - 34]], 9, "#3e8a4a");
    p.stroke([[hxR + 2, hyR + 10], [hxR + 40, hyR - 20]], 6, "#57a85e");
    hand(p, hxL, hyL, skin); hand(p, hxR, hyR, skin);
  } else if ((o.spreadTikar ?? -99) > -99) {
    // menggelar/mengelap: dua tangan menyapu ke kanan-bawah di samping kaki
    const ph = o.spreadTikar ?? 0, sw = Math.sin(ph) * 26;
    const hxL = 418 + sw, hyL = 928 + Math.cos(ph) * 10;
    const hxR = 516 + sw, hyR = 908 + Math.cos(ph + 0.7) * 12;
    p.line([shL, [300, 680], [hxL, hyL]], sleeveD, 19);
    p.line([shR, [452, 656], [hxR, hyR]], sleeve, 19);
    hand(p, hxL, hyL, skin); hand(p, hxR, hyR, skin);
  } else if ((o.patTikar ?? -99) > -99) {
    // menepuk tempat kosong: tangan kanan naik-turun lembut di kanan-bawah
    const ph = o.patTikar ?? 0, lift = Math.abs(Math.sin(ph)) * 34;
    downL();
    const hx = 486, hy = 916 - lift;
    p.line([shR, [450, 664], [hx, hy]], sleeve, 19);
    hand(p, hx, hy, skin, 14);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy + 8], [hx + i * 13, hy + 26]], 4, skin);
  } else if ((o.pointTikar ?? 0) > 0.01) {
    downL();
    const hx = 466, hy = 636 + Math.sin(o.armSwing ?? 0) * 6;
    p.line([shR, [442, 584], [hx, hy]], sleeve, 19);
    hand(p, hx, hy, skin);
    p.stroke([[hx, hy], [hx + 30, hy + 14]], 5, skin);
  } else if ((o.holdTasbih ?? 0) > 0.01) {
    p.line([shL, [240, 618], [284, 682]], sleeveD, 19);
    p.line([shR, [364, 612], [326, 676]], sleeve, 19);
    // untaian tasbih cokelat menggantung di antara dua tangan
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      p.dot(305 + Math.cos(a) * -34 + 0, 668 + Math.sin(a) * 40, 6, "#6a4226");
    }
    p.dot(305, 716, 8, GOLD);
    hand(p, 284, 682, skin); hand(p, 326, 676, skin);
  } else if ((o.wave ?? 0) > 0.01) {
    downL();
    const hx = 442 + (o.armSwing ?? 0), hy = 424;
    p.line([shR, [434, 490], [hx, hy]], sleeve, 19); hand(p, hx, hy, skin);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, skin);
  } else if ((o.clap ?? 0) > 0.01) {
    const k = o.armSwing ?? 0;
    p.line([shL, [236, 602], [276 + k, 646]], sleeveD, 19);
    p.line([shR, [366, 602], [328 - k, 646]], sleeve, 19);
    hand(p, 276 + k, 646, skin); hand(p, 328 - k, 646, skin);
  } else if ((o.hug ?? 0) > 0.01) {
    p.line([shL, [234, 618], [286, 692]], sleeveD, 19);
    p.line([shR, [368, 614], [334, 692]], sleeve, 19);
    hand(p, 286, 692, skin); hand(p, 334, 692, skin);
  } else { downL(); downR(); }
};

export const drawNenek = (p: Pen, o: CharOpts & { young?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), young = false } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const skin = young ? SKIN_F : SKIN_OLD, skinD = young ? SKIN_F_D : SKIN_OLD_D;
  const TOP = young ? "#2e7a6a" : "#1e5a44", TOP_D = young ? "#1e5a4e" : "#143e2e";
  shoes(p, "#3a2a1a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  kebayaBody(p, { top: TOP, topD: TOP_D, jarik: "#6a4a2e", jarikD: "#4a3018", skin, light, thick, seed: 41 });
  tikarArms(p, o, TOP, TOP_D, skin);
  hijabHead(p, { seed: 29, skin, skinD, light, thick, ang: bodyAng + headTilt,
    hijab: young ? "#a8d8c0" : "#f2e8d0", hijabD: young ? "#7ab89a" : "#d8c8a4" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin, old: !young, lashes: true });
  if (!young) {
    // kacamata baca bulat, tidak menutupi mata
    const gy = 332 + lookDown * 8 - lookUp * 10;
    for (const side of [-1, 1]) {
      p.ell(300 + side * 47, gy, 30, 30, "rgba(200,228,245,0.16)", 4);
      p.stroke([[300 + side * 77, gy - 6], [300 + side * 110, gy - 16]], 4, "#5a4632");
    }
    p.stroke([[276, gy - 8], [324, gy - 8]], 4, "#5a4632");
  }
  p.rot = null;
};

export const drawDarmi = (p: Pen, o: CharOpts = {}) => {
  const { expr = "senyum", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120) } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#3a2a1a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  kebayaBody(p, { top: "#6a3a6e", topD: "#4a274e", jarik: "#5a3a4a", jarikD: "#3e2734", skin: SKIN_F, light, thick, seed: 53 });
  tikarArms(p, o, "#6a3a6e", "#4a274e", SKIN_F);
  hijabHead(p, { seed: 61, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt,
    hijab: "#d8b088", hijabD: "#b88a5e" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  p.rot = null;
};

export const drawJamaah = (p: Pen, o: CharOpts & { hijab?: string; hijabD?: string; top?: string; topD?: string } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120),
    hijab = "#b8cce0", hijabD = "#8aa4c0", top = "#3a6a8a", topD = "#274a62" } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  kebayaBody(p, { top, topD, jarik: "#4a4a5e", jarikD: "#32323e", skin: SKIN_Y, light, thick, seed: 71 });
  tikarArms(p, o, top, topD, SKIN_Y);
  hijabHead(p, { seed: 83, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hijab, hijabD });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y, lashes: true });
  p.rot = null;
};

// ---------------- PAK SLAMET (tukang kunci) & PUTRINYA ----------------
// Slamet tua: kemeja olive + celemek kulit coklat, topi abu, kumis abu,
// kunci kuningan tergantung di leher. Muda (kilas balik): kemeja biru,
// rambut hitam, tanpa celemek/kumis. Pose kerja: mengikir kunci,
// memutar kunci gembok gerbang, mengelap gembok, menyapu, menyiram,
// memegang gembok, menyodorkan kunci, melambai, memeluk.
const padlockCard = (p: Pen, cx: number, cy: number, s: number) => {
  // badan gembok kuningan + belenggu + lubang kunci (prop hero di kartu)
  p.arc(cx, cy - 26 * s, 30 * s, 34 * s, 180, 360, 13 * s, "#8a8f96");
  p.poly([[cx - 42 * s, cy - 26 * s], [cx + 42 * s, cy - 26 * s],
    [cx + 46 * s, cy + 44 * s], [cx - 46 * s, cy + 44 * s]], "#d8a83a", 5);
  p.poly([[cx - 42 * s, cy - 26 * s], [cx - 12 * s, cy - 26 * s],
    [cx - 14 * s, cy + 44 * s], [cx - 46 * s, cy + 44 * s]], "#f0c860", 0);
  p.ell(cx, cy + 2 * s, 9 * s, 11 * s, "#4a3410", 0);
  p.poly([[cx - 4 * s, cy + 6 * s], [cx + 4 * s, cy + 6 * s],
    [cx + 6 * s, cy + 26 * s], [cx - 6 * s, cy + 26 * s]], "#4a3410", 0);
};
const keyCard = (p: Pen, cx: number, cy: number, s: number, ang = 0) => {
  const dx = Math.sin(ang), dy = Math.cos(ang);
  p.arc(cx, cy, 17 * s, 17 * s, 0, 360, 8 * s, GOLD);
  p.stroke([[cx + dx * 14 * s, cy + dy * 14 * s], [cx + dx * 62 * s, cy + dy * 62 * s]], 10 * s, GOLD);
  p.stroke([[cx + dx * 46 * s, cy + dy * 46 * s],
    [cx + dx * 46 * s + dy * 18 * s, cy + dy * 46 * s - dx * 18 * s]], 8 * s, GOLD);
  p.stroke([[cx + dx * 60 * s, cy + dy * 60 * s],
    [cx + dx * 60 * s + dy * 18 * s, cy + dy * 60 * s - dx * 18 * s]], 8 * s, GOLD);
};

export const drawSlamet = (p: Pen, o: CharOpts & { young?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    fileKey = -99, holdPadlock = 0, holdKey = 0, unlockGate = 0, wipeLock = -99,
    waterPlant = -99, sweepYard = -99, giveKey = 0, wave = 0, clap = 0, hug = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), young = false, armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  const skin = young ? SKIN_Y : SKIN_OLD, skinD = young ? SKIN_Y_D : SKIN_OLD_D;
  const TOP = young ? "#3a6a9a" : "#6a6a3e", TOP_D = young ? "#2a4e74" : "#4e4e2a";
  shoes(p, "#3a2a1a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  p.poly([[262, 798], [298, 798], [294, 942], [260, 942]], "#4a4038", 4);
  p.poly([[302, 798], [338, 798], [340, 942], [306, 942]], "#4a4038", 4);
  const top = blobPts(300, 608, { a: 122, b: 154, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 53 });
  p.gradFill(top, TOP, TOP_D, light);
  p.clip(top, () => {
    p.poly([[268, 458], [332, 458], [300, 516]], skin, 0);
    p.stroke([[300, 516], [300, 744]], 3, TOP_D);
    for (const y of [564, 618, 672]) p.dot(300, y, 5, "#e8dcc0");
    if (!young) {
      // celemek kulit tukang kunci + saku alat
      p.poly([[238, 540], [362, 540], [378, 760], [222, 760]], "#7a4e2a", 4);
      p.poly([[238, 540], [300, 540], [302, 760], [222, 760]], "#8f5f34", 0);
      p.poly([[262, 660], [338, 660], [338, 730], [262, 730]], "#64401f", 3);
      p.stroke([[268, 540], [282, 472]], 9, "#64401f");
      p.stroke([[332, 540], [318, 472]], 9, "#64401f");
      // kunci kuningan tergantung di leher (selalu dibawa)
      p.stroke([[272, 478], [300, 556]], 4, "#3a2a18");
      p.stroke([[328, 478], [300, 556]], 4, "#3a2a18");
      keyCard(p, 300, 566, 0.62, 0.12);
    }
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [214, 512], shR: [number, number] = [386, 512];
  const leftDown = () => { p.line([shL, [206, 616], [238, 706]], TOP_D, 20); hand(p, 238, 706, skin); };
  if (fileKey > -99) {
    // tangan kiri memegang anak kunci di ragum, kanan mengikir maju-mundur
    const fx = Math.sin(fileKey) * 30;
    p.line([shL, [320, 606], [424, 648]], TOP_D, 20);
    p.line([shR, [448, 584], [486 + fx, 626]], TOP, 20);
    // anak kunci blank kuningan + kikir baja bergagang kayu
    keyCard(p, 432, 652, 1.15, 1.25);
    p.stroke([[448 + fx, 644], [540 + fx, 600]], 15, "#9aa0a8");
    p.stroke([[540 + fx, 600], [572 + fx, 586]], 18, "#7a4e2a");
    hand(p, 424, 648, skin); hand(p, 486 + fx, 626, skin);
    for (let i = 0; i < 4; i++)
      p.ell(452 + ((fileKey * 40 + i * 23) % 44), 668 + i * 5, 3.4, 3.4, "rgba(240,200,96,0.9)", 0);
  } else if (unlockGate > 0.01) {
    // kanan memutar kunci di gembok gerbang (gembok 3D di ujung tangan),
    // kiri menahan badan gembok dari bawah
    p.line([shL, [330, 600], [434, 556]], TOP_D, 20);
    p.line([shR, [452, 520], [502, 514]], TOP, 20);
    keyCard(p, 488, 508, 0.85, 1.35);
    hand(p, 434, 556, skin); hand(p, 502, 514, skin);
  } else if (wipeLock > -99) {
    const wx = 494 + Math.sin(wipeLock) * 20, wy = 514 + Math.cos(wipeLock * 1.3) * 15;
    p.line([shL, [330, 600], [436, 558]], TOP_D, 20);
    p.line([shR, [454, 526], [wx, wy]], TOP, 20);
    p.ell(wx + 8, wy - 4, 30, 22, "#7ab8d8", 4); // kain lap biru
    p.ell(wx + 2, wy - 10, 18, 12, "#a8dcf0", 0);
    hand(p, 436, 558, skin); hand(p, wx, wy, skin);
  } else if (holdKey > 0.01) {
    p.line([shL, [242, 612], [282, 676]], TOP_D, 20);
    p.line([shR, [364, 604], [330, 648]], TOP, 20);
    keyCard(p, 322, 612, 1.05, 0.35);
    hand(p, 330, 648, skin); hand(p, 282, 676, skin);
  } else if (holdPadlock > 0.01) {
    p.line([shL, [242, 612], [272, 676]], TOP_D, 20);
    p.line([shR, [364, 612], [332, 676]], TOP, 20);
    padlockCard(p, 302, 648, 1.0);
    hand(p, 268, 680, skin); hand(p, 336, 680, skin);
  } else if (giveKey > 0.01) {
    leftDown();
    p.line([shR, [448, 566], [500, 612]], TOP, 20);
    keyCard(p, 512, 596, 0.95, 0.5);
    hand(p, 500, 612, skin);
  } else if (sweepYard > -99) {
    const sw = Math.sin(sweepYard) * 26;
    p.line([shL, [330, 606], [428 + sw * 0.5, 640]], TOP_D, 20);
    p.line([shR, [430, 592], [470 + sw, 700]], TOP, 20);
    // sapu lidi: gagang diagonal ke tanah kanan + kipas lidi
    p.stroke([[414 + sw * 0.4, 622], [512 + sw, 884]], 13, "#8a6a3e");
    for (let i = -3; i <= 3; i++)
      p.stroke([[512 + sw, 884], [512 + sw + i * 19, 962]], 7, "#c8a860");
    hand(p, 428 + sw * 0.5, 640, skin); hand(p, 470 + sw, 700, skin);
  } else if (waterPlant > -99) {
    const tilt = Math.sin(waterPlant) * 0.16;
    leftDown();
    p.line([shR, [446, 590], [492, 656]], TOP, 20);
    // gayung hijau menuang: badan + gagang + aliran air ke melati
    p.poly([[452, 624], [536, 624], [522, 712], [466, 712]], "#2e8a5a", 5);
    p.poly([[452, 624], [536, 624], [532, 656], [456, 656]], "#3aa86e", 0);
    p.stroke([[536, 640], [578, 606]], 11, "#1e6a42");
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      p.ell(552 + k * 30 + tilt * 60, 656 + k * k * 150, 6, 11, "rgba(150,210,245,0.95)", 0);
    }
    hand(p, 492, 656, skin);
  } else if (wave > 0.01) {
    leftDown();
    const hx = 442 + armSwing, hy = 420;
    p.line([shR, [434, 488], [hx, hy]], TOP, 19); hand(p, hx, hy, skin);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, skin);
  } else if (clap > 0.01) {
    const dx = Math.sin(armSwing) * 10;
    p.line([shL, [240, 610], [286 - dx, 650]], TOP_D, 19); hand(p, 286 - dx, 650, skin);
    p.line([shR, [360, 610], [318 + dx, 650]], TOP, 19); hand(p, 318 + dx, 650, skin);
  } else if (hug > 0.01) {
    // dua lengan terbuka menyambut pelukan ke kanan
    p.line([shL, [252, 616], [330, 656]], TOP_D, 20);
    p.line([shR, [452, 560], [498, 616]], TOP, 20);
    hand(p, 330, 656, skin); hand(p, 498, 616, skin);
  } else {
    leftDown();
    p.line([shR, [394, 616], [362, 706]], TOP, 20); hand(p, 362, 706, skin);
  }
  const hd = head(p, { seed: 57, skin, skinD, light, thick, ang: bodyAng + headTilt, hair: young ? "dark" : "greySides" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin, old: !young });
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  if (!young) {
    p.arc(300, 396, 36, 17, 25, 155, 13, "#d8d4cc"); // kumis abu
    // topi cap abu tukang kunci + lidah topi
    p.poly([[206, 282], [394, 282], [382, 214], [218, 214]], "#5a5e66", 5);
    p.poly([[206, 282], [394, 282], [390, 254], [210, 254]], "#454a52", 0);
    p.ell(300, 288, 118, 15, "#3a3e46", 4);
  } else {
    p.poly([[198, 296], [402, 296], [396, 244], [350, 208], [300, 196], [250, 208], [204, 244]], HAIR_D, 4);
  }
  p.rot = null;
};

export const drawPutri = (p: Pen, o: CharOpts = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    holdKey = 0, giveKey = 0, wipeTears = -99, hug = 0, wave = 0, clap = 0,
    lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), armSwing = 0 } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#5a3a4a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  jarik(p, "#2e6a6a", "#1e4a4a", light, thick);
  const top = blobPts(300, 608, { a: 118, b: 152, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 67 });
  p.gradFill(top, "#c86a7a", "#a04e5e", light);
  p.clip(top, () => {
    for (const [mx, my] of [[244, 552], [356, 552], [300, 648]] as const) {
      p.ell(mx, my, 13, 18, "rgba(200,120,130,0.45)", 0);
      p.ell(mx, my, 6, 9, "rgba(120,60,70,0.5)", 0);
    }
    p.stroke([[300, 516], [300, 744]], 3, "#a04e5e");
  });
  p.inkRing(top, 11, thick);
  const shL: [number, number] = [216, 512], shR: [number, number] = [384, 512];
  if (wipeTears > -99) {
    const wy = 372 + Math.sin(wipeTears) * 12;
    p.line([shL, [210, 520], [222, wy + 30]], "#a04e5e", 19);
    p.line([shR, [390, 520], [378, wy + 30]], "#c86a7a", 19);
    // tangan digambar setelah hijab (di bawah) agar tidak tertutup kain
  } else if (giveKey > 0.01) {
    // menyodorkan kunci ke kiri (ke arah ayah, kartu dicerminkan di cast)
    p.line([shL, [208, 616], [240, 706]], "#a04e5e", 19); hand(p, 240, 706, SKIN_F);
    p.line([shR, [448, 566], [500, 612]], "#c86a7a", 19);
    keyCard(p, 512, 596, 0.95, 0.5);
    hand(p, 500, 612, SKIN_F);
  } else if (holdKey > 0.01) {
    holdKeyArms(p, "#c86a7a", "#a04e5e", SKIN_F);
  } else if (hug > 0.01) {
    p.line([shL, [252, 616], [330, 656]], "#a04e5e", 19);
    p.line([shR, [452, 560], [498, 616]], "#c86a7a", 19);
    hand(p, 330, 656, SKIN_F); hand(p, 498, 616, SKIN_F);
  } else if (wave > 0.01) {
    p.line([shL, [208, 616], [240, 706]], "#a04e5e", 19); hand(p, 240, 706, SKIN_F);
    const hx = 442 + armSwing, hy = 420;
    p.line([shR, [434, 488], [hx, hy]], "#c86a7a", 19); hand(p, hx, hy, SKIN_F);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_F);
  } else if (clap > 0.01) {
    const dx = Math.sin(armSwing) * 10;
    p.line([shL, [240, 610], [286 - dx, 650]], "#a04e5e", 19); hand(p, 286 - dx, 650, SKIN_F);
    p.line([shR, [360, 610], [318 + dx, 650]], "#c86a7a", 19); hand(p, 318 + dx, 650, SKIN_F);
  } else {
    p.line([shL, [208, 616], [240, 706]], "#a04e5e", 19); hand(p, 240, 706, SKIN_F);
    p.line([shR, [392, 616], [360, 706]], "#c86a7a", 19); hand(p, 360, 706, SKIN_F);
  }
  head(p, { seed: 71, skin: SKIN_F, skinD: SKIN_F_D, light, thick, ang: bodyAng + headTilt, hair: "hijab", hijabCol: "#c88a96" });
  // hijab dusty rose eksplisit: lingkaran kain + bukaan wajah + juntai bahu
  p.ell(300, 336, 134, 140, "#d89aa6", 6);
  p.poly([[196, 420], [404, 420], [428, 540], [172, 540]], "#d89aa6", 5);
  p.ell(300, 348, 104, 110, SKIN_F, 4);
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_F, lashes: true });
  if (wipeTears > -99) {
    const wy = 372 + Math.sin(wipeTears) * 12;
    hand(p, 230, wy + 34, SKIN_F); hand(p, 370, wy + 34, SKIN_F);
  }
  p.rot = null;
};
