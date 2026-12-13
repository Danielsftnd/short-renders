// Flat 2D cartoon cast "Kakek dan Sarung Kotak-Kotak untuk Salat Jumat", gaya Broughton:
// Pak Kasan + istri (kilas balik) + anak kecil + jamaah digambar di kanvas (pos.ts)
// pada kartu billboard yaw-only, diarsir cardShade() + contact blob di lantai teras.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawKakek, drawIstri, drawAnak, drawVillager, CharOpts } from "./pos";
import { FPS, kakekPos, istriPos, anakPos, shotU, smooth } from "./story";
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

const KAKEK_SCALE = 0.88;
const ISTRI_SCALE = 0.86;
const ANAK_SCALE = 0.66;
const ANAK_KECIL_SCALE = 0.58;
const VILLAGER_SCALE = 0.8;

type DrawFn = (p: Pen, o: CharOpts) => void;
const place = (cam: CamInfo, tag: string, drawFn: DrawFn, x: number, y: number, z: number, o: CharOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: CharOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => drawFn(p, opts), size: [w, h, k] };
};

/** Pak Kasan: melipat dua sarung (1), kilas balik muda (2), melipat
 *  sendiri perlahan (3), meletakkan sarung di saf sebelah (4),
 *  menatap saf kosong (5), menoleh haru ke anak (6), menyampirkan
 *  sarung ke bahu anak (7), melambai CTA (8).
 *  Ekspresi berubah >=2x pada shot emosional (audit B3). */
export const stageKakek = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = kakekPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.5);
  const base = { blink: lidAt(t, 0), sway: 0.9 * breathe, bob: 1.6 * breathe };
  let o: CharOpts & { young?: boolean };
  if (id === 1) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "senyum" : "haru",
      foldSarung: t * 2.6, lookSide: 0.85, lookDown: 0.55, headTilt: 4, lean: 3 };
  } else if (id === 2) {
    o = { ...base, expr: u < 0.38 ? "senyum" : u < 0.76 ? "haru" : "senyum", young: true,
      carrySarung: 0, hug: 1, lookSide: 0.8, headTilt: -3, lean: 2 };
  } else if (id === 3) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "khawatir" : "sedih",
      foldSarung: t * 1.7, lookSide: 0.8, lookDown: 0.7, headTilt: 6, lean: 4,
      sway: base.sway + Math.sin(t * 9) * 0.2 };
  } else if (id === 4) {
    o = u < 0.45
      ? { ...base, expr: u < 0.25 ? "tenang" : "khawatir", carrySarung: 1,
          lookSide: 0.5, lookDown: 0.35, headTilt: 3, lean: 2,
          bob: base.bob + Math.abs(Math.sin(t * 5)) * 3 }
      : { ...base, expr: u < 0.75 ? "sedih" : "haru", foldSarung: t * 2.0,
          lookSide: 0.85, lookDown: 0.75, headTilt: 6, lean: 4 };
  } else if (id === 5) {
    o = { ...base, expr: u < 0.4 ? "sedih" : u < 0.78 ? "tenang" : "khawatir",
      hug: 1, lookSide: 0.65, lookDown: 0.6, headTilt: 5, lean: 2 };
  } else if (id === 6) {
    o = { ...base, expr: u < 0.35 ? "kaget" : u < 0.72 ? "haru" : "senyum",
      hug: 1, lookSide: 0.95, headTilt: -3, lean: 2 };
  } else if (id === 7) {
    o = { ...base, expr: u < 0.35 ? "haru" : u < 0.72 ? "senyum" : "haru",
      drapeSarung: 1, armSwing: t, lookSide: 0.9, lookDown: 0.25, headTilt: 2, lean: 3 };
  } else {
    o = { ...base, expr: u < 0.4 ? "haru" : "senyum",
      waveLeft: 1, armSwing: Math.sin(t * 5.2) * 12,
      lookSide: 0.25, headTilt: 3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 5.2)) * 2.5 };
  }
  out.places.push(place(cam, "K", (p, oo) => drawKakek(p, { ...oo, young: o.young }), pos.x, pos.y, pos.z, o, KAKEK_SCALE));
  blob(out, pos.x, pos.y, pos.z, KAKEK_SCALE);
  return out;
};

/** Istri Pak Kasan (kilas balik shot 2): menyiapkan sarung biru. */
export const stageIstri = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 2) return out;
  const pos = istriPos(id);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.7 + 1);
  const o: CharOpts = { blink: lidAt(t, 1), sway: 1.0 * breathe, bob: 2 * breathe,
    expr: u < 0.4 ? "senyum" : u < 0.78 ? "haru" : "senyum",
    carrySarung: 1, lookSide: -0.7, lookDown: 0.3, headTilt: 3, lean: -2 };
  out.places.push(place(cam, "I", (p, oo) => drawIstri(p, oo), pos.x, pos.y, pos.z, o, ISTRI_SCALE));
  blob(out, pos.x, pos.y, pos.z, ISTRI_SCALE);
  return out;
};

/** Anak: anak mereka kecil (2), anak kecil malu di pintu (5-6),
 *  menerima sarung di bahu (7), tersenyum melambai (8). */
export const stageAnak = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![2, 5, 6, 7, 8].includes(id)) return out;
  const pos = anakPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.9 + 2);
  const base = { blink: lidAt(t, 2), sway: 1.1 * breathe, bob: 2 * breathe };
  let o: CharOpts;
  let scale = ANAK_SCALE;
  if (id === 2) {
    scale = ANAK_KECIL_SCALE;
    o = { ...base, expr: u < 0.5 ? "senyum" : "haru", lookSide: -0.8, headTilt: -3,
      bob: base.bob + Math.abs(Math.sin(t * 4.5)) * 3 };
  } else if (id === 5) {
    o = { ...base, expr: u < 0.4 ? "khawatir" : u < 0.78 ? "sedih" : "khawatir",
      shyHands: t * 3.2, lookSide: -0.55, lookDown: 0.85, headTilt: 7, lean: -2,
      sway: base.sway + Math.sin(t * 6) * 0.5 };
  } else if (id === 6) {
    o = { ...base, expr: u < 0.4 ? "sedih" : u < 0.78 ? "khawatir" : "haru",
      shyHands: t * 2.6, lookSide: -0.7, lookDown: 0.65, headTilt: 6, lean: -2 };
  } else if (id === 7) {
    o = { ...base, expr: u < 0.35 ? "kaget" : u < 0.72 ? "haru" : "senyum",
      holdShoulder: u > 0.45 ? 1 : 0, shyHands: u > 0.45 ? -99 : t * 2.2,
      lookSide: -0.85, lookUp: 0.35, headTilt: -4, lean: -2 };
  } else {
    o = { ...base, expr: "senyum", holdShoulder: 1, wave: 1,
      armSwing: Math.sin(t * 5.2 + 1) * 12, lookSide: -0.25, headTilt: -3,
      bob: base.bob + Math.abs(Math.sin(t * 5.2 + 1)) * 3 };
  }
  out.places.push(place(cam, "A", (p, oo) => drawAnak(p, oo), pos.x, pos.y, pos.z, o, scale));
  blob(out, pos.x, pos.y, pos.z, scale);
  return out;
};

/** Jamaah masjid berpeci di latar (4-8): diam iba, lalu ikut tersenyum.
 *  Di samping/belakang tokoh utama, tidak menutupi wajah utama. */
export const stageCrowd = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![4, 5, 6, 7, 8].includes(id)) return out;
  const u = shotU(id, f);
  const adult = (tag: string, x: number, z: number, o: CharOpts, shirt: string, shirtD: string) => {
    out.places.push(place(cam, tag, (p, oo) => drawVillager(p, { ...oo, shirt, shirtD, peci: true }),
      x, 0, z, o, VILLAGER_SCALE));
    blob(out, x, 0, z, VILLAGER_SCALE);
  };
  const mk = (i: number): CharOpts => ({ blink: lidAt(t, 6 + i),
    expr: id >= 7 ? "senyum" : u < 0.5 ? "tenang" : "haru",
    clap: id === 8 ? 1 : 0, armSwing: Math.sin(t * 6.4 + i) * 8,
    sway: Math.sin(t * 1.6 + i * 1.7) * 1.1, bob: 2 * Math.sin(t * 1.6 + i * 1.7),
    lookSide: i === 0 ? 0.6 : -0.6, headTilt: 2 });
  adult("J0", -0.82, -2.92, mk(0), "#3e7a5a", "#2a5a40");
  adult("J1", 0.92, -2.92, mk(1), "#7a5a3a", "#5a3e26");
  if (id >= 6) adult("J2", 0.66, -3.4, mk(2), "#3a6a8a", "#274a62");
  return out;
};
