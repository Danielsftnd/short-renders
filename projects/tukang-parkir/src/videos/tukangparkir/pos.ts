// Karakter 2D gaya Broughton untuk "Tukang Parkir dan Mobil yang Tak Pernah Dijemput":
// kepala bulat BESAR ~1/3 tinggi, wajah + mata + mulut + ekspresi terbaca, outline tinta.
// Pak Wiryo (tukang parkir tua: topi + rompi oranye reflektif), Dokter Arman (jas putih +
// stetoskop), Dimas kecil (piyama), Dimas dewasa (kemeja + bunga), pengunjung (figuran).
// Design space 600 x 1000, kaki di y = 975.
import { INK, Pen, blobPts, headBlob, thickAngle, shade } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export type Expr = "tenang" | "senyum" | "khawatir" | "haru" | "sakit";
export type CharOpts = {
  expr?: Expr;
  blink?: number;
  lookDown?: number;
  lookSide?: number;
  lookUp?: number;
  /** Pak Wiryo: mengelap mobil (tangan kanan + kain lap terangkat ke samping) */
  wipe?: number;
  /** tangan kanan menepuk pelan ke samping (kap mobil) */
  pat?: number;
  /** melambai */
  wave?: number;
  /** menunjuk bertanya (pengunjung) */
  point?: number;
  /** memegang buket bunga (Dimas dewasa) */
  holdFlower?: number;
  /** dokter menggendong (kedua lengan ke depan) */
  carry?: number;
  lean?: number;
  sway?: number;
  headTilt?: number;
  bob?: number;
  light?: number;
};

const SKIN_OLD = "#e8b98a", SKIN_OLD_D = "#c08a5a";
const SKIN_Y = "#f2c49a", SKIN_Y_D = "#cf9a6a";
const GREY = "#c8c4bc";
const VEST = "#e86a1e", VEST_D = "#b84a10", VEST_STRIPE = "#f5e8c8";
const SHIRT_W = "#3a6a7a", SHIRT_W_D = "#274a56";
const CAP = "#274a56", CAP_D = "#18323c";
const TROUSERS = "#3a3a4a";
const COAT = "#f4f6f8", COAT_D = "#c4ccd4";
const SCRUB = "#2e7a8a", SCRUB_D = "#1e5462";
const HAIR_D = "#2a1a12";

// ---------------- wajah generik ----------------
const face = (p: Pen, o: { expr: Expr; blink: number; lookDown: number; lookSide: number; lookUp: number; skin: string; old?: boolean; lashes?: boolean }) => {
  const { expr, blink, lookDown, lookSide, lookUp, skin, old, lashes } = o;
  const lid = clamp(blink, 0, 1);
  const eyeY = 330 + lookDown * 8 - lookUp * 10;
  const eyeRx = 18, eyeRy = Math.max(2.5, eyeRx * (1 - 0.85 * lid));
  for (const side of [-1, 1]) {
    const ex = 300 + side * 47, ix = ex + lookSide * 5;
    p.ell(ex, eyeY, eyeRx, eyeRy, "#f5efe4", 4);
    p.ell(ix, eyeY + lookDown * 4 - lookUp * 4, 8.5, Math.max(2, eyeRy * 0.5), "#2a1a12", 0);
    p.ell(ix - 2, eyeY - 3 + lookDown * 4 - lookUp * 4, 3.2, 3.2, "#fff8e0", 0);
    if (lashes) {
      p.stroke([[ex - 13, 308], [ex - 19, 298]], 4, HAIR_D);
      p.stroke([[ex + 13, 308], [ex + 19, 298]], 4, HAIR_D);
    }
  }
  const browCol = old ? GREY : HAIR_D;
  const browY = expr === "khawatir" || expr === "sakit" ? -10 : expr === "haru" ? -7 : -3;
  for (const side of [-1, 1]) {
    const ex = 300 + side * 47;
    const tilt = expr === "khawatir" || expr === "sakit" ? side * 6 : 0;
    p.stroke([[ex - 19, 292 + browY + tilt], [ex + 19, 292 + browY - tilt]], old ? 8 : 6, browCol);
  }
  if (old && (expr === "haru" || expr === "khawatir")) p.stroke([[268, 272], [332, 272]], 3, shade(skin, 0.75));
  p.stroke([[295, 352], [301, 364], [309, 352]], 5, shade(skin, 0.8));
  const my = 408;
  if (old) p.poly([[272, 384], [300, 376], [328, 384], [322, 397], [300, 393], [278, 397]], "#b8b4ac", 3);
  if (expr === "khawatir" || expr === "sakit") p.ell(300, my + 4, 10, 13, "#4a2018", 4);
  else if (expr === "haru") p.arc(300, my - 14, 27, 18, 15, 165, 8, INK);
  else if (expr === "senyum") p.arc(300, my - 12, 25, 17, 15, 165, 7, INK);
  else p.arc(300, my - 8, 16, 11, 15, 165, 6, INK);
  if (expr === "haru") { p.ell(360, 354, 5, 9, "#bfe0f0", 0); p.ell(240, 354, 5, 9, "#bfe0f0", 0); }
  if (expr === "senyum" || expr === "haru") {
    p.ell(238, 372, 14, 9, "rgba(232,120,90,0.35)", 0);
    p.ell(362, 372, 14, 9, "rgba(232,120,90,0.35)", 0);
  }
  if (expr === "sakit") { p.ell(238, 372, 16, 10, "rgba(232,80,60,0.5)", 0); p.ell(362, 372, 16, 10, "rgba(232,80,60,0.5)", 0); }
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
const legs = (p: Pen, col: string) => {
  p.poly([[266, 798], [296, 798], [292, 942], [264, 942]], col, 4);
  p.poly([[304, 798], [334, 798], [336, 942], [308, 942]], col, 4);
};
const head = (p: Pen, o: { seed: number; skin: string; skinD: string; light: number; thick: number; ang: number; hair: "greySides" | "dark" | "darkShort" | "bun" }) => {
  const H = headBlob(o.seed, 122, 0), hc = 340, chin = hc + H.b;
  p.poly([[278, 448], [322, 448], [322, 486], [278, 486]], o.skinD, 5);
  p.rot = o.ang ? [rad(o.ang), 300, chin] : null;
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, o.skin, o.skinD, o.light, H.a);
  p.clip(hp, () => {
    if (o.hair === "greySides") {
      p.poly([[184, 296], [208, 296], [208, 366], [184, 366]], GREY, 0);
      p.poly([[392, 296], [416, 296], [416, 366], [392, 366]], GREY, 0);
    } else {
      p.poly([[184, 224], [416, 224], [416, 294], [372, 268], [300, 256], [228, 268], [184, 294]], HAIR_D, 0);
    }
  });
  p.inkRing(hp, 11, o.thick);
  if (o.hair === "bun") p.ell(300, 210, 30, 22, HAIR_D, 5);
  for (const side of [-1, 1]) p.ell(300 + side * 117, hc + 12, 12, 16, o.skin, 5);
  return { chin, ang: o.ang };
};

// ---------------- PAK WIRYO (tukang parkir tua) ----------------
export const drawWiryo = (p: Pen, o: CharOpts = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    wipe = 0, pat = 0, wave = 0, lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120) } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  legs(p, TROUSERS);
  // kemeja teal + rompi oranye reflektif (penanda tukang parkir)
  const top = blobPts(300, 640, { a: 124, b: 172, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 41 });
  p.gradFill(top, SHIRT_W, SHIRT_W_D, light);
  p.clip(top, () => {
    // rompi: dua panel oranye + garis reflektif terang
    p.poly([[196, 486], [286, 486], [286, 806], [196, 806]], VEST, 0);
    p.poly([[314, 486], [404, 486], [404, 806], [314, 806]], VEST, 0);
    p.poly([[196, 610], [286, 610], [286, 646], [196, 646]], VEST_STRIPE, 0);
    p.poly([[314, 610], [404, 610], [404, 646], [314, 646]], VEST_STRIPE, 0);
    p.poly([[196, 716], [286, 716], [286, 744], [196, 744]], VEST_STRIPE, 0);
    p.poly([[314, 716], [404, 716], [404, 744], [314, 744]], VEST_STRIPE, 0);
    p.stroke([[300, 486], [300, 806]], 4, SHIRT_W_D);
  });
  p.inkRing(top, 11, thick);
  p.poly([[272, 478], [300, 506], [328, 478], [300, 460]], "#e8e4d8", 4);
  // peluit di dada (tali + peluit kecil)
  p.stroke([[282, 500], [300, 560], [318, 500]], 4, "#2a2a2e");
  p.ell(300, 572, 12, 9, "#c8ccd2", 3);
  // lengan kiri di sisi tubuh
  p.line([[212, 520], [200, 640], [226, 738]], SHIRT_W_D, 20);
  hand(p, 226, 738, SKIN_OLD);
  // lengan kanan: mengelap / menepuk / melambai / istirahat
  const shR: [number, number] = [388, 520];
  if (wipe > 0.01) {
    const hx = 452, hy = 560;
    p.line([shR, [436, 520], [hx, hy]], SHIRT_W, 20);
    // kain lap kuning di tangan
    p.poly([[hx - 34, hy - 44], [hx + 38, hy - 30], [hx + 30, hy + 34], [hx - 28, hy + 26]], "#f2c84a", 5);
    p.stroke([[hx - 20, hy - 28], [hx + 22, hy + 16]], 4, "#d8a82e");
    hand(p, hx, hy, SKIN_OLD);
  } else if (pat > 0.01) {
    const hx = 448, hy = 620;
    p.line([shR, [432, 580], [hx, hy]], SHIRT_W, 20);
    hand(p, hx, hy, SKIN_OLD, 14);
  } else if (wave > 0.01) {
    const hx = 424, hy = 428;
    p.line([shR, [434, 480], [hx, hy]], SHIRT_W, 20);
    hand(p, hx, hy, SKIN_OLD);
    for (let i = -1; i <= 1; i++) p.stroke([[hx, hy], [hx + 4 + i * 10, hy - 22]], 4, SKIN_OLD);
  } else {
    p.line([shR, [400, 620], [354, 736]], SHIRT_W, 20);
    hand(p, 354, 736, SKIN_OLD);
  }
  const hd = head(p, { seed: 23, skin: SKIN_OLD, skinD: SKIN_OLD_D, light, thick, ang: bodyAng + headTilt, hair: "greySides" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_OLD, old: true });
  // topi parkir teal + lidah topi
  p.rot = hd.ang ? [rad(hd.ang), 300, hd.chin] : null;
  const capTop = blobPts(300, 216, { a: 120, b: 46, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.004, seed: 37 });
  p.gradFill(capTop, CAP, CAP_D, light);
  p.inkRing(capTop, 8, thick);
  p.poly([[238, 260], [362, 260], [374, 282], [226, 282]], CAP_D, 4);
  p.dot(300, 232, 9, VEST);
  p.rot = null;
};

// ---------------- DOKTER ARMAN (jas putih + stetoskop) ----------------
export const drawDoctor = (p: Pen, o: CharOpts = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    carry = 0, wave = 0, lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120) } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  legs(p, "#2e3a4a");
  // jas putih panjang di atas scrubs teal
  const top = blobPts(300, 656, { a: 126, b: 196, nTop: 2.0, nBot: 2.3, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 53 });
  p.gradFill(top, COAT, COAT_D, light);
  p.clip(top, () => {
    p.poly([[258, 478], [342, 478], [330, 700], [270, 700]], SCRUB, 0);
    p.poly([[258, 478], [300, 540], [270, 700], [240, 700]], COAT, 0);
    p.poly([[342, 478], [300, 540], [330, 700], [360, 700]], COAT, 0);
    p.stroke([[300, 700], [300, 850]], 4, COAT_D);
    p.poly([[214, 640], [256, 640], [256, 690], [214, 690]], COAT, 3);
    p.poly([[344, 640], [386, 640], [386, 690], [344, 690]], COAT, 3);
  });
  p.inkRing(top, 11, thick);
  // stetoskop: selang melingkar di leher + diafragma bulat di dada
  p.arc(300, 520, 52, 58, 20, 160, 7, "#2a2a32");
  p.stroke([[348, 548], [356, 620]], 7, "#2a2a32");
  p.ell(358, 640, 17, 17, "#8a94a2", 4);
  p.ell(358, 640, 9, 9, "#c8d2dc", 0);
  p.stroke([[252, 548], [246, 596]], 7, "#2a2a32");
  p.ell(246, 606, 8, 12, "#8a94a2", 3);
  if (carry > 0.01) {
    // kedua lengan ke depan menggendong (anak digambar sebagai kartu terpisah di depannya)
    p.line([[212, 520], [226, 620], [300, 690]], COAT_D, 20);
    p.line([[388, 520], [374, 620], [300, 690]], COAT, 20);
    hand(p, 268, 692, SKIN_Y); hand(p, 332, 692, SKIN_Y);
  } else if (wave > 0.01) {
    p.line([[212, 520], [200, 640], [226, 738]], COAT_D, 20);
    hand(p, 226, 738, SKIN_Y);
    p.line([[388, 520], [434, 480], [424, 428]], COAT, 20);
    hand(p, 424, 428, SKIN_Y);
    for (let i = -1; i <= 1; i++) p.stroke([[424, 428], [428 + i * 10, 406]], 4, SKIN_Y);
  } else {
    p.line([[212, 520], [200, 640], [226, 738]], COAT_D, 20);
    hand(p, 226, 738, SKIN_Y);
    p.line([[388, 520], [400, 620], [354, 736]], COAT, 20);
    hand(p, 354, 736, SKIN_Y);
  }
  const hd = head(p, { seed: 61, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: "dark" });
  void hd;
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y });
  p.rot = null;
};

// ---------------- DIMAS KECIL (piyama) / DIMAS DEWASA ----------------
export const drawDimas = (p: Pen, o: CharOpts & { adult?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    holdFlower = 0, wave = 0, lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120), adult = false } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, adult ? "#2a2a2e" : "#d86a4a");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  legs(p, adult ? "#2e3a4a" : "#7ab8d8");
  const shirt = adult ? "#4a7ab8" : "#a8d8f0", shirtD = adult ? "#325a8a" : "#7ab8d8";
  const top = blobPts(300, 640, { a: 120, b: 170, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 67 });
  p.gradFill(top, shirt, shirtD, light);
  p.clip(top, () => {
    p.stroke([[300, 486], [300, 806]], 3, shirtD);
    if (!adult) for (const y of [560, 640, 720]) p.dot(300, y, 6, "#f5f2e8");
  });
  p.inkRing(top, 11, thick);
  p.poly([[272, 478], [300, 506], [328, 478], [300, 460]], "#f5f2e8", 4);
  p.line([[212, 520], [200, 640], [226, 738]], shirtD, 20);
  hand(p, 226, 738, SKIN_Y);
  if (holdFlower > 0.01) {
    const hx = 392, hy = 680;
    p.line([[388, 520], [408, 600], [hx, hy]], shirt, 20);
    // buket bunga: tangkai hijau + bunga merah/kuning/putih
    p.stroke([[hx, hy], [hx - 16, hy - 96]], 6, "#3a7a32");
    p.stroke([[hx, hy], [hx + 4, hy - 108]], 6, "#3a7a32");
    p.stroke([[hx, hy], [hx + 24, hy - 92]], 6, "#3a7a32");
    for (const [fx, fy, c] of [[hx - 20, hy - 112, "#d8352c"], [hx + 4, hy - 128, "#f2c84a"], [hx + 28, hy - 108, "#f5f2e8"], [hx - 2, hy - 96, "#e86aa8"]] as const) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        p.ell(fx + Math.cos(a) * 13, fy + Math.sin(a) * 13, 11, 11, c, 3);
      }
      p.dot(fx, fy, 7, "#f2c84a");
    }
    hand(p, hx, hy, SKIN_Y);
  } else if (wave > 0.01) {
    p.line([[388, 520], [434, 480], [424, 428]], shirt, 20);
    hand(p, 424, 428, SKIN_Y);
    for (let i = -1; i <= 1; i++) p.stroke([[424, 428], [428 + i * 10, 406]], 4, SKIN_Y);
  } else {
    p.line([[388, 520], [400, 620], [354, 736]], shirt, 20);
    hand(p, 354, 736, SKIN_Y);
  }
  head(p, { seed: 71, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: "dark" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y });
  p.rot = null;
};

// ---------------- PENGUNJUNG (figuran bertanya) ----------------
export const drawVisitor = (p: Pen, o: CharOpts & { coat?: string; coatDark?: string; female?: boolean } = {}) => {
  const { expr = "tenang", blink = 0, lookDown = 0, lookSide = 0, lookUp = 0,
    point = 0, lean = 0, sway = 0, headTilt = 0, bob = 0, light = rad(-120),
    coat = "#7a5aa8", coatDark = "#543e7a", female = true } = o;
  const thick = thickAngle(light), lid = clamp(blink, 0, 1);
  shoes(p, "#2a2a2e");
  const bodyAng = sway + lean;
  p.rot = bodyAng || bob ? [rad(bodyAng), 300, 800, 0, -bob] : null;
  if (female) {
    const skirt = blobPts(300, 706, { a: 112, b: 244, nTop: 2.0, nBot: 2.6, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: 83 });
    p.gradFill(skirt, coatDark, shade(coatDark, 0.7), light);
    p.inkRing(skirt, 11, thick);
  } else legs(p, "#2e2e36");
  const top = blobPts(300, 640, { a: 120, b: 170, nTop: 2.0, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0.006, seed: 89 });
  p.gradFill(top, coat, coatDark, light);
  p.inkRing(top, 11, thick);
  p.poly([[272, 478], [300, 506], [328, 478], [300, 460]], "#f5f2e8", 4);
  p.line([[212, 520], [200, 640], [226, 738]], coatDark, 20);
  hand(p, 226, 738, SKIN_Y);
  if (point > 0.01) {
    const hx = 452, hy = 540;
    p.line([[388, 520], [428, 528], [hx, hy]], coat, 20);
    hand(p, hx, hy, SKIN_Y);
    p.stroke([[hx, hy], [hx + 26, hy - 6]], 5, SKIN_Y);
  } else {
    p.line([[388, 520], [400, 620], [354, 736]], coat, 20);
    hand(p, 354, 736, SKIN_Y);
  }
  head(p, { seed: 97, skin: SKIN_Y, skinD: SKIN_Y_D, light, thick, ang: bodyAng + headTilt, hair: female ? "bun" : "dark" });
  face(p, { expr, blink: lid, lookDown, lookSide, lookUp, skin: SKIN_Y, lashes: female });
  p.rot = null;
};
