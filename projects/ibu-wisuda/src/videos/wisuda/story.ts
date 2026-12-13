// Timeline "Ibu dan Foto Wisuda yang Belum Terpasang"
// FORMAT BARU user 2026-12-13: 1800 frame, 30 fps, 60 detik, 1080x1920,
// render GPU Colab full saja (draft/preview dilewati).
// SHOT_BOUNDS dari timing beat narasi final Aria speed 146 (59,11 dtk,
// words.json): beat mulai 0 / 8,96 / 15,58 / 21,90 / 29,06 / 37,12 /
// 43,62 / 52,02 detik -> frame @30fps di bawah.
// Twist: foto wisuda tak pernah dipasang karena rumah masih kontrakan dan
// janji Dimas memasangnya di dinding rumah sendiri; Dimas diam-diam
// menabung bertahun-tahun dan membeli rumah itu, lalu mereka memasangnya
// berdua di tengah dinding.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 269, 467, 657, 872, 1114, 1309, 1561, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- posisi dunia ----------------
// Satu set: RUANG TAMU rumah kontrakan kecil menghadap kamera. Dinding
// belakang z=-3,45 dengan deretan bingkai foto keluarga abstrak; SATU
// tempat kosong di tengah (bekas paku + bayangan bekas bingkai) di
// FRAME_WALL, jendela musim kiri (x=-1,55), pintu kanan (x=1,82), bufet
// berlaci di bawah tempat kosong (x=0,78) tempat foto wisuda disimpan,
// meja teh kecil di samping kiri (tidak membelah badan), lampu gantung
// kiri-atas menjauh dari wajah.
export const WALL_Z = -3.45;
export const FRAME_WALL: V3 = [0.3, 2.0, -3.36];   // tempat kosong tengah dinding
export const BUFET_POS: V3 = [0.78, 0, -3.02];     // bufet berlaci
export const TABLE_POS: V3 = [-1.18, 0, -2.05];
export const LAMP_POS: V3 = [-0.92, 2.78, -2.35];
export const DOOR_X = 1.82;
export const BASIN_POS: V3 = [0.08, 0, -1.92];     // bak cucian shot 2

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
// Colour script: pagi kini dawn -> kilas balik pengorbanan warm -> wisuda
// golden -> tahun berlalu rain -> tetangga day -> pulang hujan rain ->
// twist warm -> penutup day cerah.
const LIGHTS_BY_SHOT: Light[] = [
  "dawn",   // 1 tempat kosong di dinding, ibu menyentuh bekas paku
  "warm",   // 2 kilas balik: gelang emas + mencuci pakaian tetangga
  "golden", // 3 hari wisuda, Dimas berjanji sambil memegang bingkai
  "rain",   // 4 tahun berganti, mengelap bingkai lalu menyimpannya lagi
  "day",    // 5 tetangga bertanya, ibu menjawab tersenyum
  "rain",   // 6 sore hujan, Dimas pulang menggenggam kunci rumah
  "warm",   // 7 twist: rumah sudah dibeli, laci dibuka gemetar
  "day",    // 8 foto digantung berdua di tengah dinding + CTA
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** Hujan di luar jendela per shot. */
export const rainLevel = (id: number, f: number): number => {
  const u = shotU(id, f);
  switch (id) {
    case 4: return 0.55;
    case 6: return 0.95 - 0.3 * smooth(u);
    case 7: return 0.25 * (1 - smooth(u));
    default: return 0;
  }
};
/** Daun jatuh di luar jendela (musim berganti). */
export const leafLevel = (id: number): number =>
  id === 4 ? 0.6 : id === 5 ? 0.35 : id === 8 ? 0.3 : 0;
/** Lampu gantung: menyala sore/hujan/fajar, redup siang. */
export const lampLevel = (id: number, f: number): number => {
  const t = f / FPS;
  const flick = 1 + 0.03 * Math.sin(t * 13.7) + 0.02 * Math.sin(t * 29.1 + 1.3);
  switch (id) {
    case 5: case 8: return 0.18 * flick;
    case 3: return 0.35 * flick;
    case 2: case 7: return 0.55 * flick;
    default: return flick;
  }
};
/** Pintu kanan terbuka: shot 6 Dimas tiba, lalu tertutup lagi. */
export const doorOpen = (id: number, f: number): number => {
  const u = shotU(id, f);
  if (id === 6) return smooth(u / 0.22) * (1 - smooth((u - 0.72) / 0.25));
  return 0;
};
/** Laci bufet terbuka 0..1: shot 4 (menyimpan lagi), shot 7-8 (dibuka). */
export const drawerOpen = (id: number, f: number): number => {
  const u = shotU(id, f);
  if (id === 4) return smooth(u / 0.2) * (1 - smooth((u - 0.78) / 0.2));
  if (id === 7) return smooth((u - 0.4) / 0.25);
  if (id === 8) return 1 - smooth((u - 0.12) / 0.28);
  return 0;
};

// ---------------- staging ----------------
export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

export const ibuPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: -0.3, y: 0, z: -2.35 };                       // menyentuh bekas paku
    case 2: return { x: -0.45, y: 0, z: -2.1 };                        // mencuci di samping bak
    case 3: return { x: -0.44, y: 0, z: -2.35 };                       // mendengar janji Dimas
    case 4: return { x: 0.04, y: 0, z: -2.4 };                        // mengelap bingkai di bufet
    case 5: return { x: 0.02, y: 0, z: -2.35 };                        // menjawab tetangga
    case 6: { const k = smooth(u / 0.35); return { x: -0.3 - k * 0.14, y: 0, z: -2.35 }; }
    case 7: return { x: -0.16, y: 0, z: -2.35 };                       // membuka laci gemetar
    default: return { x: -0.42, y: 0, z: -2.35 };                      // menggantung berdua + CTA
  }
};
/** Dimas: wisuda berjanji (3), pulang bawa kunci (6), twist (7), pasang foto (8). */
export const dimasPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 3: return { x: 0.44, y: 0, z: -2.32 };
    case 6: { const k = smooth((u - 0.12) / 0.6); return { x: 0.8 - k * 0.22, y: 0, z: -2.92 + k * 0.55 }; }
    case 7: return { x: 0.56, y: 0, z: -2.32 };
    case 8: return { x: 0.6, y: 0, z: -2.35 };
    default: return OFF;
  }
};
/** Tetangga perempuan bertanya (shot 5), di kiri dekat meja. */
export const tetanggaPos = (id: number, _f: number): Place =>
  id === 5 ? { x: -0.55, y: 0, z: -1.82 } : OFF;

/** Bingkai foto wisuda HERO: satu grup, tanpa muncul-hilang di dalam shot.
 *  Di laci (1,2,5,6 tak terlihat), dipegang Dimas (3), di atas bufet
 *  terbungkus kain (4), keluar laci ke dada ibu + kain dibuka (7),
 *  digantung ke tengah dinding (8). wrap 1=terbungkus kain penuh. */
export const frameState = (id: number, f: number): {
  x: number; y: number; z: number; tilt: number; visible: boolean; wrap: number; scale: number;
} => {
  const u = shotU(id, f);
  const hidden = { x: BUFET_POS[0], y: 0.55, z: BUFET_POS[2], tilt: 0, visible: false, wrap: 1, scale: 1 };
  switch (id) {
    case 3: { // dipegang Dimas di depan dada, foto menghadap kamera
      const d = dimasPos(id, f);
      return { x: d.x - 0.3, y: 0.8, z: d.z + 0.26, tilt: -0.03, visible: true, wrap: 0, scale: 0.74 };
    }
    case 4: { // terbungkus kain di atas bufet, dielap ibu; akhir shot masuk laci
      const k = smooth((u - 0.78) / 0.2);
      return {
        x: BUFET_POS[0], y: lerp(1.19, 0.6, k), z: lerp(-2.98, -2.9, k),
        tilt: 0.04 * (1 - k), visible: k < 0.92, wrap: 1, scale: 0.9,
      };
    }
    case 7: { // keluar dari laci ke dada ibu, kain dibuka perlahan
      const k = smooth((u - 0.48) / 0.34);
      const ibu = ibuPos(id, f);
      return {
        x: lerp(BUFET_POS[0], ibu.x + 0.46, k),
        y: lerp(0.62, 0.72, k),
        z: lerp(-2.78, ibu.z + 0.28, k),
        tilt: lerp(0.05, -0.02, k), visible: u > 0.42,
        wrap: 1 - smooth((u - 0.62) / 0.26), scale: lerp(0.9, 0.95, k),
      };
    }
    case 8: { // digantung berdua ke tengah dinding, lalu berayun kecil menetap
      const k = smooth(u / 0.42);
      const ibu = ibuPos(id, f);
      const sway = u > 0.42 ? Math.sin((u - 0.42) * 22) * 0.02 * (1 - smooth((u - 0.42) / 0.3)) : 0;
      return {
        x: lerp(ibu.x + 0.42, FRAME_WALL[0], k),
        y: lerp(0.72, FRAME_WALL[1], k),
        z: lerp(ibu.z + 0.28, FRAME_WALL[2], k),
        tilt: sway, visible: true, wrap: 0, scale: lerp(0.95, 1.12, k),
      };
    }
    default: return hidden;
  }
};

// ---------------- camera ----------------
// Kamera sejajar mata (y~1,55), ibu 35-45% frame (audit B1), tempat kosong
// + bingkai hero terbaca di dinding kanan ibu, jendela musim kiri.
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
  1: () => [{ f: shotStart(1), s: (f) => dolly([-0.14, 1.58, 2.5], [-0.12, 1.26, -2.5], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => dolly([-0.3, 1.56, 2.45], [-0.28, 1.2, -2.3], pushK(f, 2, 0.008)) }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([0.05, 1.6, 2.85], [0.03, 1.28, -2.5], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([0.12, 1.58, 2.55], [0.1, 1.24, -2.55], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([-0.24, 1.6, 2.85], [-0.22, 1.26, -2.5], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.2, 1.58, 3.25], [0.18, 1.26, -2.55], pushK(f, 6, 0.008)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([0.14, 1.58, 2.8], [0.12, 1.26, -2.55], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.16, 1.6, 2.9], [0.14, 1.3, -2.55], pushK(f, 8, 0.007)) }],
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
