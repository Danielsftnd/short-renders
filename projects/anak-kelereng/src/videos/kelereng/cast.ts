// Flat 2D cartoon cast "Anak dan Kelereng Terakhir di Halaman Sekolah",
// gaya Broughton: Raka + kakak (kilas balik) + Bimo + teman-teman sekolah
// digambar di kanvas (pos.ts) pada kartu billboard yaw-only, diarsir
// cardShade() + contact blob di tanah halaman.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawKid, CharOpts } from "./pos";
import { FPS, rakaPos, kakakPos, bimoPos, friendPos, shotU } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m (same as Broughton)
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

/** lit flat character: cardShade() material, receives shadows, drawn after the contact blobs. */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design] */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- blinks ----------------
const LID = [0.5, 1, 1, 0.5]; // kedip 4 frame @30fps
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < LID.length) return LID[k];
    s += Math.round(75 + 95 * hh(i * 31 + n, 13)); // tiap 2,5-5,7 detik @30fps
  }
  return 0;
};

// ---------------- contact blobs ----------------
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
  const len = Math.min(1.05, Math.max(0.45, 1.0 / Math.tan(el))) * sc, h = len + 0.42 * sc, c = 0.28 * h;
  const tc = hexOf(TAIL, k);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
    w: 0.58 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


export type Stage = { places: Place[]; fx: FxPlace[] };

export const RAKA_SCALE = 0.86;
export const KAKAK_SCALE = 1.0;
export const BIMO_SCALE = 0.84;
export const FRIEND_SCALE = 0.74;

type KidOpts = CharOpts & { shirt?: string; shirtD?: string; girl?: boolean; pants?: string; backpack?: string; uniform?: boolean; capCol?: string; skinTone?: string };
const place = (cam: CamInfo, tag: string, x: number, y: number, z: number, o: KidOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: KidOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => drawKid(p, opts), size: [w, h, k] };
};
const RAKA_LOOK: KidOpts = { uniform: true, shirt: "#f6f2e8", shirtD: "#d8d0bc", pants: "#c8322a" };
const BIMO_LOOK: KidOpts = { uniform: true, shirt: "#f6f2e8", shirtD: "#d8d0bc", pants: "#c8322a", capCol: "#2a6a9a", skinTone: "#e8b98a" };

/** Raka: duduk menyendiri menggenggam kelereng (1), kecil menerima
 *  kelereng dari kakak (2), mengusap takut kehilangan (3), menatap
 *  Bimo (4), berani memasang kelereng terakhir (5), menjentik (6),
 *  menang lalu memberi ke Bimo (7), melambai CTA (8).
 *  Ekspresi berubah >=2x pada shot emosional (audit B3). */
export const stageRaka = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = rakaPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.8);
  const base = { blink: lidAt(t, 0), sway: 0.9 * breathe, bob: 1.6 * breathe };
  let o: KidOpts;
  if (id === 1) {
    o = { ...base, ...RAKA_LOOK, seatedKid: true, holdMarble: 1,
      expr: u < 0.4 ? "sedih" : u < 0.78 ? "khawatir" : "sedih",
      lookSide: 0.85, lookDown: 0.55, headTilt: 6, lean: 3 };
  } else if (id === 2) {
    o = { ...base, ...RAKA_LOOK, backpack: undefined, holdMarble: u > 0.5 ? 1 : 0,
      expr: u < 0.38 ? "kaget" : u < 0.76 ? "senyum" : "haru",
      lookSide: 0.9, lookUp: 0.25, headTilt: -4, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 4.2)) * 2 };
  } else if (id === 3) {
    o = { ...base, ...RAKA_LOOK, rubMarble: t * 3.2,
      expr: u < 0.4 ? "khawatir" : u < 0.78 ? "sedih" : "khawatir",
      lookSide: 0.4, lookDown: 0.75, headTilt: 7, lean: 4 };
  } else if (id === 4) {
    o = { ...base, ...RAKA_LOOK, holdMarble: 1,
      expr: u < 0.35 ? "kaget" : u < 0.72 ? "khawatir" : "haru",
      lookSide: 0.95, headTilt: -3, lean: 2 };
  } else if (id === 5) {
    const walking = u > 0.35 && u < 0.85;
    o = { ...base, ...RAKA_LOOK,
      holdMarble: u < 0.55 ? 1 : 0, flickMarble: u < 0.55 ? -99 : t * 2.2,
      expr: u < 0.35 ? "khawatir" : u < 0.72 ? "haru" : "tenang",
      lookSide: 0.5, lookDown: u < 0.55 ? 0.6 : 0.85, headTilt: 5, lean: u < 0.55 ? 2 : 7,
      bob: base.bob + (walking ? Math.abs(Math.sin(t * 5.6)) * 3 : 0) };
  } else if (id === 6) {
    o = { ...base, ...RAKA_LOOK, flickMarble: t * 3.6,
      expr: u < 0.34 ? "khawatir" : u < 0.62 ? "sedih" : "tenang",
      lookSide: 0.75, lookDown: 0.8, headTilt: 6, lean: 8 };
  } else if (id === 7) {
    o = { ...base, ...RAKA_LOOK,
      clap: u < 0.55 || u > 0.85 ? 1 : 0, giveMarble: u >= 0.55 && u <= 0.85 ? 1 : 0,
      armSwing: Math.sin(t * 6.2) * 9,
      expr: u < 0.35 ? "kaget" : u < 0.72 ? "senyum" : "haru",
      lookSide: 0.8, headTilt: -3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 5.4)) * 3 };
  } else {
    o = { ...base, ...RAKA_LOOK, wave: 1, armSwing: Math.sin(t * 5.2) * 12,
      expr: u < 0.4 ? "haru" : "senyum",
      lookSide: 0.25, headTilt: 3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 5.2)) * 2.5 };
  }
  const sc = id === 2 ? 0.74 : RAKA_SCALE;
  out.places.push(place(cam, "R", pos.x, pos.y, pos.z, o, sc));
  blob(out, pos.x, pos.y, pos.z, sc);
  return out;
};

/** Kakak (kilas balik shot 2): menyodorkan kelereng biru ke Raka kecil. */
export const stageKakak = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 2) return out;
  const pos = kakakPos(id);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.6 + 1);
  const o: KidOpts = { blink: lidAt(t, 1), sway: 1.0 * breathe, bob: 2 * breathe,
    shirt: "#2a8a7a", shirtD: "#1e6a5c", pants: "#3a3a44",
    giveMarble: u < 0.45 ? 1 : 0, wave: u < 0.45 ? 0 : 1, armSwing: Math.sin(t * 4.6) * 10,
    expr: u < 0.4 ? "senyum" : u < 0.78 ? "haru" : "senyum",
    lookSide: -0.9, lookDown: 0.3, headTilt: 4, lean: -4 };
  out.places.push(place(cam, "K", pos.x, pos.y, pos.z, o, KAKAK_SCALE, true));
  blob(out, pos.x, pos.y, pos.z, KAKAK_SCALE);
  return out;
};

/** Bimo anak baru: menangis mengusap air mata (4), menonton harap
 *  (5,6), menerima kelereng (7), tersenyum melambai (8). */
export const stageBimo = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![4, 5, 6, 7, 8].includes(id)) return out;
  const pos = bimoPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 2.0 + 2);
  const base = { blink: lidAt(t, 2), sway: 1.1 * breathe, bob: 2 * breathe };
  let o: KidOpts;
  if (id === 4) {
    o = { ...base, ...BIMO_LOOK, wipeTears: t * 4.4,
      expr: u < 0.4 ? "sedih" : u < 0.78 ? "khawatir" : "sedih",
      lookSide: -0.5, lookDown: 0.7, headTilt: 8, lean: -3,
      sway: base.sway + Math.sin(t * 6.5) * 0.6 };
  } else if (id === 5) {
    o = { ...base, ...BIMO_LOOK, shyHands: undefined,
      expr: u < 0.35 ? "sedih" : u < 0.72 ? "khawatir" : "haru",
      lookSide: -0.9, lookDown: 0.3, headTilt: 4, lean: -2 };
  } else if (id === 6) {
    o = { ...base, ...BIMO_LOOK, clap: u > 0.62 ? 1 : 0, armSwing: Math.sin(t * 6.0) * 8,
      expr: u < 0.34 ? "khawatir" : u < 0.62 ? "sedih" : "haru",
      lookSide: -0.85, lookDown: 0.55, headTilt: 5, lean: -2 };
  } else if (id === 7) {
    o = { ...base, ...BIMO_LOOK, holdMarble: u > 0.85 ? 1 : 0, clap: u > 0.85 ? 0 : 1,
      armSwing: Math.sin(t * 6.4) * 9,
      expr: u < 0.35 ? "kaget" : u < 0.72 ? "senyum" : "haru",
      lookSide: -0.8, headTilt: -3, lean: -2,
      bob: base.bob + Math.abs(Math.sin(t * 5.8)) * 3 };
  } else {
    o = { ...base, ...BIMO_LOOK, wave: 1, armSwing: Math.sin(t * 5.6 + 1) * 11,
      expr: u < 0.4 ? "haru" : "senyum",
      lookSide: -0.3, headTilt: -3, lean: -1,
      bob: base.bob + Math.abs(Math.sin(t * 5.6)) * 2.5 };
  }
  out.places.push(place(cam, "B", pos.x, pos.y, pos.z, o, BIMO_SCALE, true));
  blob(out, pos.x, pos.y, pos.z, BIMO_SCALE);
  return out;
};

/** Teman-teman sekolah di latar lingkaran: bermain ramai (1,3),
 *  menonton (5,6,7), tepuk tangan penutup (8). Di samping tokoh
 *  utama, tidak menutupi wajah utama. */
export const stageFriends = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![1, 3, 5, 6, 7, 8].includes(id)) return out;
  const u = shotU(id, f);
  const looks: KidOpts[] = [
    { uniform: true, shirt: "#f6f2e8", shirtD: "#d8d0bc", pants: "#c8322a", girl: true, skinTone: "#f7cfa8" },
    { uniform: true, shirt: "#f6f2e8", shirtD: "#d8d0bc", pants: "#c8322a", capCol: "#c8322a" },
  ];
  for (let i = 0; i < 2; i++) {
    const pos = friendPos(id, i);
    if (pos.x > 90) continue;
    const playing = id === 1 || id === 3;
    const o: KidOpts = { ...looks[i], blink: lidAt(t, 6 + i),
      expr: id >= 7 ? "senyum" : playing ? "senyum" : u < 0.5 ? "tenang" : "haru",
      flickMarble: playing && i === 0 ? t * 3.4 : -99,
      clap: id === 8 || (id === 7) || (playing && i === 1) ? 1 : 0,
      armSwing: Math.sin(t * 6.4 + i * 2) * 8,
      sway: Math.sin(t * 1.9 + i * 1.7) * 1.1, bob: 2 * Math.sin(t * 1.9 + i * 1.7),
      lookSide: i === 0 ? -0.6 : -0.8, lookDown: playing ? 0.6 : 0.2, headTilt: playing ? 5 : 2,
      lean: playing && i === 0 ? 7 : 2 };
    out.places.push(place(cam, `F${i}`, pos.x, pos.y, pos.z, o, FRIEND_SCALE, i === 1));
    blob(out, pos.x, pos.y, pos.z, FRIEND_SCALE);
  }
  return out;
};
