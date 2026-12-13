// Timeline "Anak dan Kelereng Terakhir di Halaman Sekolah"
// 1800 frame, 30 fps, 60 detik, 1080x1920, render GPU Colab full saja
// (draft/preview dilewati). SHOT_BOUNDS dari timing beat narasi Aria
// speed 140 (59,82 dtk, words.json): beat mulai 0 / 6,68 / 14,84 /
// 22,08 / 28,22 / 36,62 / 43,88 / 51,58 detik -> frame @30fps.
// Twist: yang selama ini Raka simpan bukanlah kelereng biru pemberian
// kakaknya, melainkan rasa takut kehilangan; setelah berani memasang
// kelereng terakhirnya demi Bimo, ia tak pernah duduk sendirian lagi.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 200, 445, 662, 847, 1099, 1316, 1547, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Satu set: HALAMAN SEKOLAH menghadap kamera. Gedung kelas z=-4,3,
// veranda pilar z=-3,5, lingkaran tanah kelereng foreground tengah
// (pusat 0,12 / z=-1,72), pohon besar kanan, pohon kecil kiri.
export const WALL_Z = -4.3;
export const CIRCLE: V3 = [0.12, 0, -1.72];   // pusat lingkaran tanah
export const CIRCLE_R = 0.62;
export const MARBLE_R = 0.085;                // kelereng hero diperbesar agar terbaca

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const LIGHTS_BY_SHOT: Light[] = [
  "day", "golden", "day", "warm", "day", "day", "golden", "golden",
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

export const leafLevel = (id: number): number =>
  id === 2 ? 0.55 : id === 8 ? 0.5 : id === 4 ? 0.4 : 0.22;

export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

// Raka: duduk menyendiri kiri (1), kecil kilas balik (2), mengusap
// kelereng (3), menatap Bimo (4), masuk lingkaran (5), menjentik (6),
// menang+memberi (7), melambai CTA di tengah teman (8).
export const rakaPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: -0.58, y: 0, z: -2.3 };
    case 2: return { x: -0.48, y: 0, z: -2.38 };
    case 3: return { x: -0.42, y: 0, z: -2.36 };
    case 4: return { x: -0.58, y: 0, z: -2.34 };
    case 5: { const k = smooth((u - 0.35) / 0.5); return { x: lerp(-0.5, -0.34, k), y: 0, z: lerp(-2.36, -2.28, k) }; }
    case 6: return { x: -0.36, y: 0, z: -2.3 };
    case 7: return { x: -0.38, y: 0, z: -2.32 };
    default: return { x: -0.18, y: 0, z: -2.34 };
  }
};
// Kakak hanya kilas balik shot 2, menyodorkan kelereng biru.
export const kakakPos = (id: number): Place =>
  id === 2 ? { x: 0.42, y: 0, z: -2.42 } : OFF;
// Bimo anak baru: menangis di bawah pohon kanan (4), menonton harap
// (5,6), menerima kelereng (7), tersenyum di samping Raka (8).
export const bimoPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 4: return { x: 0.46, y: 0, z: -2.36 };
    case 5: return { x: 0.5, y: 0, z: -2.4 };
    case 6: return { x: 0.52, y: 0, z: -2.42 };
    case 7: { const k = smooth((u - 0.55) / 0.4); return { x: lerp(0.52, 0.42, k), y: 0, z: -2.4 }; }
    case 8: return { x: 0.4, y: 0, z: -2.36 };
    default: return OFF;
  }
};
// Teman-teman bermain di lingkaran latar kanan/kiri (bukan tokoh utama).
export const friendPos = (id: number, i: number): Place => {
  if (id === 1) return i === 0 ? { x: 0.12, y: 0, z: -2.9 } : { x: 0.52, y: 0, z: -2.72 };
  if (id === 3) return i === 0 ? { x: 0.16, y: 0, z: -2.92 } : { x: 0.58, y: 0, z: -2.72 };
  if (id === 5 || id === 6) return i === 0 ? { x: -0.86, y: 0, z: -2.84 } : OFF;
  if (id === 7) return i === 0 ? { x: -0.86, y: 0, z: -2.82 } : OFF;
  if (id === 8) return i === 0 ? { x: -0.7, y: 0, z: -2.58 } : OFF;
  return OFF;
};

// KELERENG BIRU HERO 3D. mode hand = digambar di kartu tangan (3D
// disembunyikan), ground = terpasang di tanah, roll = menggelinding.
// Posisi selalu bertumpu tanah (y=MARBLE_R) saat 3D tampil.
export type MarbleState = { visible: boolean; x: number; y: number; z: number; spin: number; glow: number };
export const marbleState = (id: number, f: number): MarbleState => {
  const u = shotU(id, f);
  const hidden: MarbleState = { visible: false, x: 0, y: MARBLE_R, z: -1.72, spin: 0, glow: 0 };
  switch (id) {
    case 1: case 2: case 3: case 4:
      return hidden; // di genggaman kartu Raka / tangan kakak
    case 5: {
      // dipasang di tepi lingkaran menjelang akhir shot
      const k = smooth((u - 0.62) / 0.3);
      return { visible: k > 0.02, x: lerp(-0.18, -0.3, k), y: MARBLE_R + (1 - k) * 0.35, z: -1.98, spin: k * 2, glow: 0.3 };
    }
    case 6: {
      // jentikan pertama meleset ke kanan, menggelinding kembali ke
      // titik bidik (diambil lagi), lalu dibidik ulang di akhir shot
      if (u < 0.34) {
        const k = easeOut(u / 0.34);
        return { visible: true, x: lerp(-0.3, 0.58, k), y: MARBLE_R, z: lerp(-1.98, -1.35, k) + Math.sin(k * Math.PI) * 0.1, spin: k * 9, glow: 0.2 };
      }
      if (u < 0.62) {
        const k = smooth((u - 0.34) / 0.28);
        return { visible: true, x: lerp(0.58, -0.3, k), y: MARBLE_R, z: lerp(-1.35, -1.98, k) + Math.sin(k * Math.PI) * 0.5, spin: 9 - k * 9, glow: 0.2 };
      }
      return { visible: true, x: -0.3, y: MARBLE_R, z: -1.98, spin: 0, glow: 0.35 };
    }
    case 7: {
      // menggelinding membentur kelereng lawan, berhenti di tengah
      const k = easeOut(Math.min(1, u / 0.42));
      return { visible: true, x: lerp(-0.3, CIRCLE[0], k), y: MARBLE_R, z: lerp(-1.98, CIRCLE[2], k), spin: k * 7, glow: 0.4 + k * 0.4 };
    }
    default:
      // shot 8: kelereng biru beristirahat di tengah lingkaran, bercahaya hangat
      return { visible: true, x: CIRCLE[0], y: MARBLE_R, z: CIRCLE[2], spin: 7, glow: 0.75 };
  }
};
// Kelereng lawan di lingkaran: tersebar saat benturan shot 7.
export const targetScatter = (id: number, f: number): number =>
  id === 7 ? smooth((shotU(id, f) - 0.4) / 0.25) : id === 8 ? 1 : 0;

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

// Kamera sejajar mata anak (audit B1): pos y~1,42 look y~1,08, Raka
// 32-42% tinggi frame, lingkaran kelereng foreground bercerita.
const CAMS: Record<number, () => Key[]> = {
  1: () => [{ f: shotStart(1), s: (f) => dolly([-0.12, 1.44, 3.23], [-0.1, 1.06, -2.4], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => dolly([0.0, 1.46, 3.33], [0.0, 1.08, -2.45], pushK(f, 2, 0.008)) }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([-0.08, 1.44, 3.28], [-0.06, 1.06, -2.42], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([0.02, 1.44, 3.33], [0.02, 1.06, -2.42], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([0.04, 1.44, 3.33], [0.04, 1.06, -2.42], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.06, 1.42, 3.28], [0.06, 1.04, -2.4], pushK(f, 6, 0.008)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([0.02, 1.44, 3.33], [0.02, 1.06, -2.42], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.04, 1.46, 3.43], [0.04, 1.08, -2.45], pushK(f, 8, 0.007)) }],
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
