// Timeline "Penjaga Sekolah dan Bel untuk Kelas Terakhir"
// 1800 frame, 30 fps, 60 detik, 1080x1920, render GPU Colab full saja
// (draft/preview dilewati). SHOT_BOUNDS dari timing beat narasi Aria
// speed 143 (59,91 dtk, words.json): beat mulai 0 / 7,60 / 14,44 /
// 20,88 / 27,74 / 36,06 / 43,46 / 52,74 detik -> frame @30fps.
// Twist: hari terakhir sebelum pensiun, alumni yang dulu ditunggunya di
// gerbang kembali; gedung jadi ruang belajar kampung dan bel kuningan
// Pak Wiryo tidak ikut pensiun.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 228, 433, 626, 832, 1082, 1304, 1582, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Satu set: HALAMAN + FASAD SEKOLAH menghadap kamera. Dinding kelas
// z=-3,85, koridor berpilar z=-3,05, gerbang besi foreground z=-0,85
// (pilar di tepi, jauh dari wajah), tiang bendera kiri belakang,
// pohon kanan belakang, meja guru + papan tulis di pintu kelas tengah.
export const WALL_Z = -3.85;
export const DESK_POS: V3 = [0.55, 0, -2.8];
export const HOOK_POS: V3 = [0.66, 1.72, -3.72];
export const GATE_Z = -1.5;

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const LIGHTS_BY_SHOT: Light[] = [
  "dawn", "day", "day", "golden", "golden", "golden", "day", "day",
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

export const gateOpen = (id: number, f: number): number => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return 0.25 + 0.75 * smooth(u / 0.45);
    case 6: return 0.15 + 0.85 * smooth(u / 0.4);
    default: return 1;
  }
};
export const classDoorOpen = (id: number, f: number): number => {
  const u = shotU(id, f);
  if (id === 4) return smooth(u / 0.25);
  if (id === 8) return 1;
  if (id === 2) return 0.7;
  return 0.25;
};
export const leafLevel = (id: number): number =>
  id === 3 ? 0.7 : id === 5 ? 0.55 : id === 4 ? 0.35 : 0.2;

export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

export const wiryoPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: -0.34, y: 0, z: -2.3 };
    case 2: return { x: -0.42, y: 0, z: -2.3 };
    case 3: { const k = smooth(u); return { x: -0.3 + k * 0.18, y: 0, z: -2.42 }; }
    case 4: return { x: 0.12, y: 0, z: -2.38 };
    case 5: return { x: -0.3, y: 0, z: -2.3 };
    case 6: { const k = smooth(u / 0.5); return { x: -0.44 + k * 0.1, y: 0, z: -2.3 }; }
    case 7: return { x: -0.4, y: 0, z: -2.32 };
    default: return { x: -0.38, y: 0, z: -2.3 };
  }
};
export const ratnaPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 6: { const k = smooth((u - 0.25) / 0.6); return { x: 0.6 - k * 0.1, y: 0, z: -2.18 - k * 0.12 }; }
    case 7: return { x: 0.48, y: 0, z: -2.32 };
    case 8: return { x: 0.5, y: 0, z: -2.34 };
    default: return OFF;
  }
};

// BEL KUNINGAN HERO: origin = titik genggam gagang, badan menggantung.
// Tangan kanan kartu (design 600x1000, SU .00216, skala Wiryo .88):
// ring (452,438)->dx .289 dy 1.021; hold (392,700)->dx .175 dy .523;
// wipe (440,560)->dx .266 dy .790; hug (392,640)->dx .175 dy .637.
export const bellState = (id: number, f: number): {
  x: number; y: number; z: number; tilt: number; ring: number; amp: number;
} => {
  const u = shotU(id, f), t = f / FPS;
  const w = wiryoPos(id, f);
  switch (id) {
    case 1: { const ph = t * 7.5; return { x: w.x + 0.289 + Math.sin(ph) * 0.045, y: 1.03, z: w.z + 0.24, tilt: Math.sin(ph) * 0.38, ring: ph, amp: 1 }; }
    case 2: { const ph = t * 8.2; return { x: w.x + 0.289 + Math.sin(ph) * 0.045, y: 1.03, z: w.z + 0.24, tilt: Math.sin(ph) * 0.4, ring: ph, amp: 1 }; }
    case 3: return { x: HOOK_POS[0], y: HOOK_POS[1], z: HOOK_POS[2] + 0.1, tilt: Math.sin(t * 1.4) * 0.05, ring: 0, amp: 0 };
    case 4: return { x: DESK_POS[0] - 0.12, y: 1.19, z: DESK_POS[2] + 0.18, tilt: Math.sin(t * 2.2) * 0.06, ring: 0, amp: 0 };
    case 5: {
      const ph = t * 4.2, amp = 0.55 * (1 - smooth(u)) + 0.12;
      return { x: w.x + 0.289 + Math.sin(ph) * 0.045 * amp + Math.sin(t * 23) * 0.004, y: 1.03 - smooth(u) * 0.1, z: w.z + 0.24, tilt: Math.sin(ph) * 0.38 * amp, ring: ph, amp };
    }
    case 6: return { x: w.x + 0.175, y: 0.62, z: w.z + 0.24, tilt: Math.sin(t * 2) * 0.05, ring: 0, amp: 0 };
    case 7: return { x: w.x + 0.19, y: 0.66, z: w.z + 0.27, tilt: -0.08 + Math.sin(t * 1.8) * 0.03, ring: 0, amp: 0 };
    default: {
      const k = smooth((u - 0.66) / 0.2), ph = t * 9.0;
      return {
        x: lerp(w.x + 0.289 + Math.sin(ph) * 0.05, w.x + 0.175, k),
        y: lerp(1.05, 0.62, k), z: w.z + 0.24,
        tilt: Math.sin(ph) * 0.32 * (1 - k), ring: ph, amp: 1 - k,
      };
    }
  }
};
export const broomState = (id: number, f: number) => {
  const t = f / FPS, w = wiryoPos(id, f);
  return { x: w.x + 0.4 + Math.sin(t * 3.4) * 0.09, y: 0.6, z: w.z + 0.3, tilt: 0.16 + Math.sin(t * 3.4) * 0.09, visible: id === 3 };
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
  1: () => [{ f: shotStart(1), s: (f) => dolly([-0.2, 1.58, 2.55], [-0.18, 1.24, -2.45], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => dolly([0.02, 1.6, 2.95], [0.0, 1.26, -2.5], pushK(f, 2, 0.008)) }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([-0.08, 1.56, 2.6], [-0.06, 1.22, -2.55], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([0.22, 1.58, 2.6], [0.2, 1.22, -2.55], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([-0.18, 1.58, 2.7], [-0.16, 1.24, -2.45], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.12, 1.6, 3.1], [0.1, 1.26, -2.5], pushK(f, 6, 0.008)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([0.08, 1.6, 2.9], [0.06, 1.27, -2.5], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.1, 1.6, 3.0], [0.08, 1.27, -2.5], pushK(f, 8, 0.007)) }],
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
