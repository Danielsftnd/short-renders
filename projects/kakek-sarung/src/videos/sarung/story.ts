// Timeline "Kakek dan Sarung Kotak-Kotak untuk Salat Jumat"
// 1800 frame, 30 fps, 60 detik, 1080x1920, render GPU Colab full saja
// (draft/preview dilewati). SHOT_BOUNDS dari timing beat narasi Aria
// speed 131 (59,77 dtk, words.json): beat mulai 0 / 8,72 / 15,70 /
// 23,54 / 30,22 / 37,18 / 45,08 / 52,50 detik -> frame @30fps.
// Twist: sarung biru kedua yang tiap Jumat dilipat untuk saf kosong
// bekas anaknya yang merantau, akhirnya disampirkan ke bahu anak kecil
// yang malu masuk masjid karena tak punya sarung layak.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 262, 471, 706, 907, 1115, 1352, 1575, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Satu set: TERAS RUMAH (kiri) + MASJID KAMPUNG (kanan) menghadap
// kamera. Dinding z=-3,85, pilar teras z=-3,0, bale-bale lipat di
// kanan kakek, saf sajadah foreground z=-2,0, pagar bambu tepi.
export const WALL_Z = -3.85;
export const BALE_POS: V3 = [0.34, 0, -2.42];       // bale-bale kayu, permukaan y=0,58
export const BALE_TOP = 0.58;
export const DOOR_X = 1.1;                          // pintu lengkung masjid
export const MAT_Y = 0.03;

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const LIGHTS_BY_SHOT: Light[] = [
  "golden", "golden", "dawn", "day", "day", "day", "golden", "golden",
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

export const leafLevel = (id: number): number =>
  id === 3 ? 0.65 : id === 1 ? 0.45 : id === 5 ? 0.35 : 0.2;

export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

export const kakekPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: -0.44, y: 0, z: -2.38 };
    case 2: return { x: -0.5, y: 0, z: -2.02 };
    case 3: return { x: -0.44, y: 0, z: -2.38 };
    case 4: { const k = smooth(u / 0.5); return { x: -0.5 + k * 0.08, y: 0, z: -2.36 }; }
    case 5: return { x: -0.42, y: 0, z: -2.36 };
    case 6: return { x: -0.4, y: 0, z: -2.36 };
    case 7: { const k = smooth(u / 0.4); return { x: -0.42 + k * 0.06, y: 0, z: -2.36 }; }
    default: return { x: -0.38, y: 0, z: -2.36 };
  }
};
export const istriPos = (id: number): Place =>
  id === 2 ? { x: 0.08, y: 0, z: -2.02 } : OFF;
export const anakPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 2: return { x: -0.84, y: 0, z: -2.05 };                    // anak mereka, kecil
    case 5: { const k = smooth(u); return { x: 0.62 - k * 0.08, y: 0, z: -2.52 }; } // ragu di pintu
    case 6: { const k = smooth(u / 0.6); return { x: 0.5 - k * 0.08, y: 0, z: -2.44 }; }
    case 7: return { x: 0.24, y: 0, z: -2.38 };
    case 8: return { x: 0.26, y: 0, z: -2.38 };
    default: return OFF;
  }
};

// SARUNG BIRU KOTAK-KOTAK HERO. mode: fold (di bale, flap melipat) /
// carry (terlipat di depan badan) / mat (terlipat di saf sebelah) /
// drape (transisi menyampirkan, k 0..1) / shoulder (tersampir di bahu
// anak). Tangan kartu kakek skala .88: fold (428/498,652/626) ->
// dx .24/.38 dy .61/.66; carry (272/336,672) -> dx -.05/.07 dy .58;
// drape (478,578) -> dx .34 dy .75. Anak skala .66 bahu kiri x-0,14.
export type SarungMode = "fold" | "carry" | "mat" | "drape" | "shoulder";
export const sarungState = (id: number, f: number): {
  x: number; y: number; z: number; mode: SarungMode; k: number; flap: number;
} => {
  const u = shotU(id, f), t = f / FPS;
  const kp = kakekPos(id, f);
  switch (id) {
    case 1: return { x: -0.02, y: BALE_TOP + 0.055, z: -2.38, mode: "fold", k: 0, flap: Math.sin(t * 2.6) };
    case 2: { const ip = istriPos(id); return { x: ip.x + 0.01, y: 0.62, z: ip.z + 0.26, mode: "carry", k: 0, flap: 0 }; }
    case 3: return { x: -0.02, y: BALE_TOP + 0.055, z: -2.38, mode: "fold", k: 0, flap: Math.sin(t * 1.7) * 0.7 };
    case 4: {
      const k = smooth((u - 0.38) / 0.38);                            // dibawa -> diletakkan di saf
      return {
        x: lerp(kp.x + 0.01, 0.1, k), y: lerp(0.62, MAT_Y + 0.055, k),
        z: lerp(kp.z + 0.26, -2.26, k), mode: k < 0.98 ? "carry" : "mat", k, flap: 0,
      };
    }
    case 5: case 6:
      return { x: id === 5 ? 0.1 : 0.02, y: MAT_Y + 0.055, z: -2.26, mode: "mat", k: 0, flap: 0 };
    case 7: {
      const k = smooth((u - 0.14) / 0.42);                           // diangkat -> disampirkan
      const ap = anakPos(id, f);
      const lift = Math.sin(k * Math.PI) * 0.34;
      return {
        x: lerp(0.02, ap.x - 0.14, k), y: lerp(MAT_Y + 0.055, 0.4, k) + lift,
        z: lerp(-2.26, ap.z + 0.24, k), mode: "drape", k, flap: 0,
      };
    }
    default: {
      const ap = anakPos(id, f);
      return { x: ap.x - 0.14, y: 0.4, z: ap.z + 0.24, mode: "shoulder", k: 1, flap: 0 };
    }
  }
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 44, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, id: number, ratePerSec: number) =>
  Math.exp(-ratePerSec * Math.max(0, (f - shotStart(id)) / FPS));
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const CAMS: Record<number, () => Key[]> = {
  1: () => [{ f: shotStart(1), s: (f) => dolly([-0.18, 1.56, 2.6], [-0.16, 1.22, -2.45], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => dolly([0.02, 1.6, 3.0], [0.0, 1.26, -2.5], pushK(f, 2, 0.008)) }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([-0.2, 1.56, 2.65], [-0.18, 1.22, -2.45], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([-0.05, 1.58, 2.85], [-0.03, 1.24, -2.5], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([0.08, 1.58, 2.95], [0.06, 1.24, -2.5], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.02, 1.56, 2.7], [0.0, 1.22, -2.45], pushK(f, 6, 0.008)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([-0.02, 1.56, 2.7], [0.0, 1.22, -2.45], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.02, 1.6, 3.0], [0.0, 1.26, -2.5], pushK(f, 8, 0.007)) }],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id](), f);

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
