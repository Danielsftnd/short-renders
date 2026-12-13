// Timeline "Nenek dan Tikar Pandan untuk Pengajian"
// 1800 frame, 30 fps, 60 detik, 1080x1920, render GPU Colab full saja
// (draft/preview dilewati). SHOT_BOUNDS dari timing beat narasi Aria
// speed 132 (59,74 dtk, words.json): beat mulai 0 / 7,70 / 15,70 /
// 22,24 / 29,08 / 37,34 / 44,04 / 51,82 detik -> frame @30fps.
// Twist: ujung tikar pandan yang tiap pengajian selalu dikosongkan
// bukan untuk menunggu sahabat yang tiada, melainkan pesan Mbok Darmi:
// anyam lebih lebar dari kebutuhan, supaya selalu ada tempat untuk
// orang lain yang datang dan membutuhkan (ibu muda pendatang + bayi).
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 231, 471, 667, 872, 1120, 1321, 1555, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Satu set: RUANG PENGAJIAN / teras musholla menghadap kamera.
// Dinding z=-3,85, pilar z=-3,0, panggung kayu rendah pengajian
// (permukaan y=0,32) tempat tikar pandan hero digelar, pintu
// lengkung kanan (ibu muda masuk), jendela lengkung kiri hangat.
export const WALL_Z = -3.85;
export const STAGE_TOP = 0.32;          // permukaan panggung pengajian
export const TIKAR_Y = STAGE_TOP + 0.02;
export const DOOR_X = 1.08;             // pintu lengkung kanan
export const BALE_POS: V3 = [-0.02, 0, -2.34]; // bale anyam kilas balik, permukaan y=0,56
export const BALE_TOP = 0.44;
export const EMPTY_X = 0.52;            // ujung tikar yang selalu kosong

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const LIGHTS_BY_SHOT: Light[] = [
  "golden", "day", "warm", "warm", "rain", "warm", "golden", "golden",
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

export const leafLevel = (id: number): number =>
  id === 2 ? 0.6 : id === 7 ? 0.5 : id === 1 ? 0.35 : id === 5 ? 0.1 : 0.2;
export const rainLevel = (id: number, f: number): number =>
  id === 5 ? Math.min(1, shotU(id, f) * 3) : id === 6 ? Math.max(0, 0.45 - shotU(id, f) * 0.45) : 0;

export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

// Nek Warti di atas panggung (y=STAGE_TOP) kecuali kilas balik anyam
// (2, 7) berdiri di lantai di samping bale anyam.
export const nenekPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: -0.46, y: STAGE_TOP, z: -2.42 };
    case 2: return { x: -0.52, y: 0, z: -2.36 };
    case 3: return { x: -0.44, y: STAGE_TOP, z: -2.42 };
    case 4: { const k = smooth((u - 0.3) / 0.4); return { x: -0.44 + k * 0.06, y: STAGE_TOP, z: -2.42 }; }
    case 5: return { x: -0.4, y: STAGE_TOP, z: -2.42 };
    case 6: { const k = smooth(u / 0.45); return { x: -0.34 + k * 0.1, y: STAGE_TOP, z: -2.42 }; }
    case 7: return { x: -0.52, y: 0, z: -2.36 };
    default: return { x: -0.36, y: STAGE_TOP, z: -2.42 };
  }
};
// Mbok Darmi hanya kilas balik (2 menganyam bersama, 7 berpesan).
export const darmiPos = (id: number): Place =>
  id === 2 || id === 7 ? { x: 0.42, y: 0, z: -2.36 } : OFF;
// Ibu muda pendatang + bayi: ragu di pintu (5, lantai), melangkah ke
// ujung tikar (6), duduk-berdiri di tempat kosong itu (8, panggung).
export const ibuPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 5: { const k = smooth(u); return { x: 0.48 - k * 0.02, y: 0, z: -1.56 }; }
    case 6: { const k = smooth((u - 0.25) / 0.55); return { x: lerp(0.46, EMPTY_X, k), y: lerp(0, STAGE_TOP, k), z: lerp(-1.56, -2.42, k) }; }
    case 8: return { x: EMPTY_X, y: STAGE_TOP, z: -2.42 };
    default: return OFF;
  }
};

// TIKAR PANDAN HERO. mode: spread (tergelar di panggung, ujung kanan
// curl melengkung yang merata di shot 1) / weave (setengah anyaman
// miring di bale kilas balik 2+7). pat = denyut tepukan shot 6.
export type TikarMode = "spread" | "weave";
export const tikarState = (id: number, f: number): {
  mode: TikarMode; curl: number; pat: number; glow: number;
} => {
  const u = shotU(id, f), t = f / FPS;
  if (id === 2 || id === 7) return { mode: "weave", curl: 0, pat: 0, glow: id === 7 ? 0.5 : 0.25 };
  const curl = id === 1 ? 1 - smooth((u - 0.08) / 0.62) : 0;
  const pat = id === 6 ? Math.abs(Math.sin(t * 3.4)) * smooth(u / 0.2) : 0;
  const glow = id === 8 ? 0.65 : id === 6 ? 0.4 : id === 1 ? 0.3 : 0.18;
  return { mode: "spread", curl, pat, glow };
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

// Kamera sejajar mata (audit B1): pos y~1,78 look y~1,48, tokoh utama
// 35-45% tinggi frame, tikar hero foreground bercerita di bawahnya.
const CAMS: Record<number, () => Key[]> = {
  1: () => [{ f: shotStart(1), s: (f) => dolly([-0.16, 1.83, 2.55], [-0.14, 1.51, -2.45], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => dolly([-0.02, 1.77, 2.75], [0.0, 1.43, -2.45], pushK(f, 2, 0.008)) }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([-0.14, 1.83, 2.6], [-0.12, 1.51, -2.45], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([0.02, 1.83, 2.7], [0.04, 1.51, -2.45], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([0.14, 1.81, 2.8], [0.12, 1.49, -2.5], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.06, 1.83, 2.65], [0.08, 1.51, -2.45], pushK(f, 6, 0.008)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([0.04, 1.77, 2.7], [0.02, 1.43, -2.45], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.04, 1.85, 2.85], [0.02, 1.53, -2.45], pushK(f, 8, 0.007)) }],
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
