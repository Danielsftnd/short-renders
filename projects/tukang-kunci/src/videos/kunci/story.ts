// Timeline "Tukang Kunci dan Gembok Rumah Kosong"
// 1800 frame, 30 fps, 60 detik, 1080x1920, render GPU Colab full saja
// (draft/preview dilewati). SHOT_BOUNDS dari timing beat narasi Aria
// speed 134 (58,67 dtk, words.json): beat mulai 0 / 7,84 / 14,82 /
// 21,98 / 29,20 / 37,26 / 44,06 / 50,26 detik -> frame @30fps.
// Twist: rumah kosong itu dulu rumah Pak Slamet bersama Sari, dijual
// untuk biaya pengobatan Sari; pembeli merantau dan menitipkan kunci,
// jadi membuka gembok tiap pagi adalah caranya pulang. Anaknya
// diam-diam membeli kembali rumah itu dan menyerahkan kuncinya.
export const FPS = 30;
export const TOTAL = 1800;
export const D0 = 0;
export type V3 = [number, number, number];

export const SHOT_BOUNDS = [0, 235, 445, 659, 876, 1118, 1322, 1508, 1800];
export const shotStart = (id: number) => SHOT_BOUNDS[id - 1];
export const shotEnd = (id: number) => SHOT_BOUNDS[id];
export const shotT = (id: number, f: number) => Math.max(0, f - shotStart(id)) / FPS;
export const shotU = (id: number, f: number) =>
  Math.max(0, Math.min(1, (f - shotStart(id)) / Math.max(1, shotEnd(id) - shotStart(id))));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// Satu set: GANG KAMPUNG menghadap kamera. Lapak tukang kunci kiri
// (gerobak + tenda terpal + papan kunci, x~-1,7), rumah kosong
// tengah-kanan (dinding z=-4,3, teras, jendela berdaun), pagar besi +
// gerbang z=-3,05, GEMBOK KUNINGAN HERO di kait gerbang
// (1,62 / y1,12 / -3,0), pot melati sepanjang pagar, pohon kanan.
export const WALL_Z = -4.3;
export const GATE_Z = -3.05;
export const PADLOCK: V3 = [1.48, 1.12, -2.98];
export const PADLOCK_R = 0.15;

export type Light = "day" | "golden" | "night" | "warm" | "storm" | "dawn" | "rain";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const LIGHTS_BY_SHOT: Light[] = [
  "dawn", "day", "golden", "golden", "day", "dawn", "day", "golden",
];
export const SHOTS: ShotDef[] = LIGHTS_BY_SHOT.map((light, i) => ({
  id: i + 1, a: SHOT_BOUNDS[i], b: SHOT_BOUNDS[i + 1], light, tau: (t: number) => t,
}));
export const XFADE: Record<number, number> = {};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (f: number): Light => shotAt(f).light;
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// kelopak melati beterbangan: kuat di kilas balik + pagi pulang
export const petalLevel = (id: number): number =>
  id === 4 ? 0.7 : id === 6 ? 0.65 : id === 8 ? 0.55 : id === 1 ? 0.4 : 0.22;

export type Place = { x: number; y: number; z: number };
export const OFF: Place = { x: 99, y: 0, z: 99 };

// Pak Slamet: membuka gembok (1), menyapu+menyiram+mengelap (2),
// mengunci sore (3), muda bersama Sari (4), mengikir kunci di lapak
// (5), membuka gembok = pulang (6), terkejut anaknya datang (7),
// menerima kunci + melambai CTA (8). Di samping gerbang/lapak,
// tidak terbelah furnitur.
export const slametPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return { x: 0.98, y: 0, z: -2.42 };
    case 2: {
      // menyapu tengah halaman -> geser ke gerbang mengelap gembok
      const k = smooth((u - 0.5) / 0.22);
      return { x: lerp(0.1, 0.98, k), y: 0, z: -2.42 };
    }
    case 3: return { x: 0.98, y: 0, z: -2.42 };
    case 4: return { x: -0.28, y: 0, z: -2.45 };
    case 5: return { x: -0.5, y: 0, z: -2.42 };
    case 6: return { x: 0.98, y: 0, z: -2.42 };
    case 7: return { x: -0.35, y: 0, z: -2.42 };
    default: return { x: -0.18, y: 0, z: -2.42 };
  }
};
// Sari hanya kilas balik shot 4, melambai di teras rumah yang hidup.
export const sariPos = (id: number): Place =>
  id === 4 ? { x: 0.62, y: 0, z: -2.5 } : OFF;
// Anak perempuan: menangis di gerbang (7), menyerahkan kunci (8).
export const putriPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  if (id === 7) return { x: 0.66, y: 0, z: -2.45 };
  if (id === 8) {
    const k = smooth((u - 0.08) / 0.3);
    return { x: lerp(0.66, 0.58, k), y: 0, z: -2.45 };
  }
  return OFF;
};
// Tetangga lewat menoleh (3), ikut melambai jauh di kiri (8).
export const tetanggaPos = (id: number, f: number): Place => {
  const u = shotU(id, f);
  if (id === 3) return { x: lerp(-0.36, -0.18, smooth(u / 0.8)), y: 0, z: -2.62 };
  if (id === 8) return { x: -0.6, y: 0, z: -2.58 };
  return OFF;
};

// GEMBOK KUNINGAN HERO 3D di kait gerbang: shackle 0 terkunci..1
// terbuka, kunci kuningan tertancap + berputar saat membuka/mengunci,
// glow kilau saat mengelap / penutup hangat. Selalu bertumpu kait
// gerbang (penopang visual), tidak menutupi wajah (jauh di kanan).
export type PadlockState = {
  visible: boolean; shackle: number; keyIn: number; keyTurn: number; glow: number;
};
export const padlockState = (id: number, f: number): PadlockState => {
  const u = shotU(id, f);
  switch (id) {
    case 1: // pagi: kunci masuk, berputar, gembok terbuka
      return { visible: true, shackle: smooth((u - 0.48) / 0.2),
        keyIn: smooth((u - 0.08) / 0.18), keyTurn: smooth((u - 0.28) / 0.2), glow: 0.35 };
    case 2: // terbuka tergantung, berkilau setelah dilap di akhir
      return { visible: true, shackle: 1, keyIn: 0, keyTurn: 0,
        glow: 0.25 + 0.65 * smooth((u - 0.8) / 0.18) };
    case 3: // sore: dikunci lagi hati-hati
      return { visible: true, shackle: 1 - smooth((u - 0.5) / 0.2),
        keyIn: smooth((u - 0.62) / 0.14) * (1 - smooth((u - 0.9) / 0.09)),
        keyTurn: smooth((u - 0.72) / 0.16), glow: 0.3 };
    case 4: // kilas balik: rumah hidup, belum ada gembok
      return { visible: false, shackle: 1, keyIn: 0, keyTurn: 0, glow: 0 };
    case 5: // terkunci di latar saat ia mengikir di lapak
      return { visible: true, shackle: 0, keyIn: 0, keyTurn: 0, glow: 0.15 };
    case 6: // membuka gembok = caranya pulang, kilau hangat
      return { visible: true, shackle: smooth((u - 0.42) / 0.22),
        keyIn: smooth((u - 0.06) / 0.16), keyTurn: smooth((u - 0.24) / 0.18),
        glow: 0.4 + 0.5 * smooth((u - 0.64) / 0.3) };
    case 7: // sudah terbuka pagi anaknya datang
      return { visible: true, shackle: 1, keyIn: 0, keyTurn: 0, glow: 0.5 };
    default: // tak pernah terkunci lagi
      return { visible: true, shackle: 1, keyIn: 0, keyTurn: 0, glow: 0.85 };
  }
};
// Sudut gerbang (rad, 0 tertutup, positif membuka ke halaman).
export const gateAngle = (id: number, f: number): number => {
  const u = shotU(id, f);
  switch (id) {
    case 1: return 0.85 * smooth((u - 0.68) / 0.28);
    case 2: return 0.85;
    case 3: return 0.85 * (1 - smooth((u - 0.1) / 0.3));
    case 4: return 0.95;
    case 5: return 0;
    case 6: return 0.85 * smooth((u - 0.66) / 0.3);
    case 7: return 0.55;
    default: return 0.95;
  }
};
// Cahaya jendela rumah: hidup di kilas balik + penutup, gelap saat kosong.
export const windowGlow = (id: number, f: number): number => {
  const u = shotU(id, f);
  if (id === 4) return 1;
  if (id === 8) return 0.35 + 0.65 * smooth(u / 0.4);
  if (id === 7) return 0.3;
  return 0;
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

// Kamera sejajar mata (audit B1): pos y~1,52 look y~1,14, tokoh
// utama 32-42% tinggi frame, gang + pot melati foreground bercerita.
const CAMS: Record<number, () => Key[]> = {
  1: () => [{ f: shotStart(1), s: (f) => dolly([0.6, 1.56, 2.95], [0.6, 1.38, -2.45], pushK(f, 1, 0.008)) }],
  2: () => [{ f: shotStart(2), s: (f) => { const px = 0.42 + 0.2 * smooth((shotU(2, f) - 0.5) / 0.25); return dolly([px, 1.54, 3.00], [px, 1.36, -2.45], pushK(f, 2, 0.008)); } }],
  3: () => [{ f: shotStart(3), s: (f) => dolly([0.52, 1.54, 3.00], [0.52, 1.36, -2.45], pushK(f, 3, 0.008)) }],
  4: () => [{ f: shotStart(4), s: (f) => dolly([0.16, 1.54, 3.00], [0.16, 1.36, -2.48], pushK(f, 4, 0.008)) }],
  5: () => [{ f: shotStart(5), s: (f) => dolly([-0.42, 1.54, 2.95], [-0.42, 1.36, -2.45], pushK(f, 5, 0.008)) }],
  6: () => [{ f: shotStart(6), s: (f) => dolly([0.6, 1.56, 2.90], [0.6, 1.38, -2.45], pushK(f, 6, 0.009)) }],
  7: () => [{ f: shotStart(7), s: (f) => dolly([0.3, 1.54, 3.00], [0.3, 1.36, -2.45], pushK(f, 7, 0.008)) }],
  8: () => [{ f: shotStart(8), s: (f) => dolly([0.22, 1.56, 3.10], [0.22, 1.38, -2.48], pushK(f, 8, 0.007)) }],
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
