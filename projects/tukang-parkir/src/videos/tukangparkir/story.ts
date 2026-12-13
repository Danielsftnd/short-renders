// Timeline "Tukang Parkir dan Mobil yang Tak Pernah Dijemput" — 60 detik (1800 frame, 30 fps).
// Batas shot mengikuti timing narasi Aria terukur (words.json, naskah sedih 179 kata):
// 1:0-8,0s 2:8,0-16,1s 3:16,1-22,7s 4:22,7-29,7s 5:29,7-37,2s 6:37,2-44,3s 7:44,3-50,6s 8:50,6-60s.
// Dunia: lahan parkir rumah sakit; sedan biru tua pahlawan di (0,55,0,-4,1) membujur sumbu x,
// pos jaga kiri, lampu parkir kanan, gedung rumah sakit berlambang palang merah di latar.
// Twist: sedan milik Dokter Arman yang gugur; Pak Wiryo menjaganya karena dokter menyelamatkan Dimas.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const easeOutCubic = (u: number) => 1 - (1 - clamp01(u)) ** 3;

// ---------------- posisi dunia ----------------
export const HERO_CAR: V3 = [0.55, 0, -4.1];    // sedan biru tua (panjang sumbu x)
export const GUARD_POS: V3 = [-2.3, 0, -3.35];  // pos jaga parkir
export const LAMP_POS: V3 = [1.95, 0, -3.0];    // lampu parkir
export const HOSPITAL_Z = -12.5;

// mobil latar yang melintas di shot 3 (jalur belakang, z -7,2): x -7 -> 7
export const passingCarX = (f: number) => -7 + 14 * smooth((f - 520) / 150);
// kilau sedan: lebih berkilau setelah dilap (shot 3+) dan di kilas balik (masih baru)
export const carShine = (f: number) => (f >= 890 && f < 1328 ? 1 : f >= 483 ? 0.8 : 0.45);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night" | "dawn";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 239, light: "dawn", tau: (t) => t },       // wide parkir pagi: Wiryo mengelap sedan biru, pos jaga + mobil lain
  { id: 2, a: 239, b: 483, light: "day", tau: (t) => t },     // pengunjung bertanya sambil menunjuk; Wiryo tersenyum tetap mengelap
  { id: 3, a: 483, b: 682, light: "golden", tau: (t) => t },     // sedan berkilau; mobil lain melintas di jalur belakang
  { id: 4, a: 682, b: 890, light: "night", tau: (t) => t },   // malam: lampu parkir, Wiryo menepuk kap sedan
  { id: 5, a: 890, b: 1116, light: "dawn", tau: (t) => t },   // kilas balik: Dokter Arman menggendong Dimas kecil sakit
  { id: 6, a: 1116, b: 1328, light: "day", tau: (t) => t },   // kilas balik: Dimas sembuh melambai; dokter di samping sedan
  { id: 7, a: 1328, b: 1517, light: "golden", tau: (t) => t },// kini: Wiryo haru menyentuh sedan, bunga di kap
  { id: 8, a: 1517, b: 1800, light: "golden", tau: (t) => t },// wide senja: Wiryo + Dimas dewasa berbunga di samping sedan
];
// Crossfade masuk kilas balik (shot 5) dan kembali ke kini (shot 7).
export const XFADE: Record<number, number> = { 5: 18, 7: 18 };

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- staging ----------------
export type Place = { x: number; y: number; z: number };
const OFF: Place = { x: 99, y: 0, z: 99 };

export const wiryoPos = (id: number, f: number): Place => {
  if (id === 1) return { x: -0.95 + 0.2 * smooth(f / 239), y: 0, z: -2.55 };
  if (id === 2) return { x: -0.25, y: 0, z: -2.6 };
  if (id === 3) return { x: -1.05, y: 0, z: -2.6 };
  if (id === 4) return { x: -0.75, y: 0, z: -2.65 };
  if (id === 5) return { x: -0.95, y: 0, z: -2.9 };
  if (id === 6) return { x: -1.05, y: 0, z: -2.8 };
  if (id === 7) return { x: -0.65, y: 0, z: -2.6 };
  return { x: -1.05, y: 0, z: -2.6 }; // shot 8
};
export const visitorPos = (id: number): Place => (id === 2 ? { x: -1.42, y: 0, z: -2.45 } : OFF);
export const doctorPos = (id: number): Place => {
  if (id === 5) return { x: 0.42, y: 0, z: -3.15 };
  if (id === 6) return { x: 1.05, y: 0, z: -3.0 };
  return OFF;
};
export const childPos = (id: number): Place => {
  // shot 5: digendong di depan dada dokter (kartu kecil, kaki terangkat)
  if (id === 5) return { x: 0.74, y: 0.36, z: -2.82 };
  if (id === 6) return { x: -0.22, y: 0, z: -2.75 };
  return OFF;
};
export const dimasPos = (id: number): Place => (id === 8 ? { x: 0.55, y: 0, z: -2.55 } : OFF);

// ---------------- camera ----------------
// FOV vertikal 42-44° di 1080x1920 -> lebar frame ~0,43 x jarak. Kamera selalu z > -1.
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([-0.1, 1.95, 5.9], [0.1, 1.22, -3.55], pushK(f, 0, 0.0016), { fov: 44 }) },
    { f: 60, dur: 140, s: (f) => dolly([-0.1, 1.9, 5.2], [0.1, 1.22, -3.55], pushK(f, 60, 0.001), { fov: 42 }) },
  ],
  2: [
    { f: 239, s: (f) => dolly([-0.75, 1.8, 2.7], [-0.7, 1.2, -3.1], pushK(f, 239, 0.001), { fov: 44 }) },
  ],
  3: [
    { f: 483, s: (f) => dolly([0.1, 1.9, 3.7], [0.05, 1.18, -3.55], pushK(f, 483, 0.0009), { fov: 44 }) },
  ],
  4: [
    { f: 682, s: (f) => dolly([0.2, 1.85, 3.0], [0.15, 1.2, -3.5], pushK(f, 682, 0.001), { fov: 44 }) },
  ],
  5: [
    { f: 890, s: (f) => dolly([-0.1, 1.9, 3.5], [-0.05, 1.2, -3.3], pushK(f, 890, 0.0012), { fov: 44 }) },
  ],
  6: [
    { f: 1116, s: (f) => dolly([0.0, 1.95, 4.1], [0.0, 1.18, -3.5], pushK(f, 1116, 0.0009), { fov: 44 }) },
  ],
  7: [
    { f: 1328, s: (f) => dolly([-0.2, 1.8, 2.2], [0.0, 1.2, -3.4], pushK(f, 1328, 0.001), { fov: 44 }) },
  ],
  8: [
    { f: 1517, s: (f) => dolly([-0.1, 2.0, 5.2], [0.0, 1.2, -3.6], pushK(f, 1517, 0.001), { fov: 44 }) },
    { f: 1640, dur: 130, s: (f) => dolly([-0.1, 2.15, 6.2], [0.0, 1.2, -3.6], pushK(f, 1640, 0.0008), { fov: 42 }) },
  ],
};

export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
