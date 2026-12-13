// Flat 2D cartoon cast "Tukang Kunci dan Gembok Rumah Kosong",
// gaya Broughton: Pak Slamet + Sari (kilas balik) + putrinya +
// tetangga digambar di kanvas (pos.ts) pada kartu billboard yaw-only,
// diarsir cardShade() + contact blob di tanah gang.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawSlamet, drawIstri, drawPutri, drawVillager, CharOpts } from "./pos";
import { FPS, slametPos, sariPos, putriPos, tetanggaPos, shotU } from "./story";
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

type AnyOpts = CharOpts & { young?: boolean; shirt?: string; shirtD?: string; female?: boolean; peci?: boolean };
const place = (cam: CamInfo, tag: string, x: number, y: number, z: number,
  draw: (p: Pen, o: AnyOpts) => void, o: AnyOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: AnyOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => draw(p, opts), size: [w, h, k] };
};

export const SLAMET_SCALE = 0.98;
export const SARI_SCALE = 0.92;
export const PUTRI_SCALE = 0.92;
export const TETANGGA_SCALE = 0.94;

/** Pak Slamet: membuka gembok pagi (1), menyapu+menyiram+mengelap
 *  gembok (2), mengunci sore sambil tersenyum ke tetangga (3), muda
 *  bersama Sari (4), mengikir kunci di lapak (5), membuka gembok =
 *  pulang (6), terkejut-harau anaknya datang (7), menerima kunci,
 *  memeluk, melambai CTA (8). Ekspresi berubah >=2x shot emosional. */
export const stageSlamet = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = slametPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.7);
  const base = { blink: lidAt(t, 0), sway: 0.9 * breathe, bob: 1.6 * breathe };
  let o: AnyOpts;
  if (id === 1) {
    o = { ...base, unlockGate: 1,
      expr: u < 0.4 ? "sedih" : u < 0.75 ? "tenang" : "haru",
      lookSide: 0.85, lookDown: 0.5, headTilt: 5, lean: 4 };
  } else if (id === 2) {
    o = u < 0.32
      ? { ...base, sweepYard: t * 3.4, expr: u < 0.16 ? "tenang" : "sedih",
          lookSide: 0.6, lookDown: 0.7, headTilt: 6, lean: 6 }
      : u < 0.7
      ? { ...base, waterPlant: t * 2.6, expr: u < 0.5 ? "sedih" : "haru",
          lookSide: 0.8, lookDown: 0.55, headTilt: 4, lean: 4 }
      : { ...base, wipeLock: t * 4.2, expr: u < 0.86 ? "haru" : "senyum",
          lookSide: 0.85, lookDown: 0.45, headTilt: 4, lean: 4 };
  } else if (id === 3) {
    o = u < 0.42
      ? { ...base, expr: u < 0.2 ? "kaget" : "senyum", lookSide: -0.9, headTilt: -3, lean: -2,
          wave: 1, armSwing: Math.sin(t * 4.8) * 9 }
      : { ...base, unlockGate: 1, expr: u < 0.72 ? "tenang" : "sedih",
          lookSide: 0.85, lookDown: 0.55, headTilt: 6, lean: 4 };
  } else if (id === 4) {
    o = { ...base, young: true, clap: u > 0.55 ? 1 : 0, armSwing: Math.sin(t * 5.6) * 9,
      holdKey: u > 0.55 ? 0 : 1,
      expr: u < 0.38 ? "senyum" : u < 0.74 ? "haru" : "senyum",
      lookSide: 0.9, headTilt: -3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 4.6)) * 2.5 };
  } else if (id === 5) {
    o = { ...base, fileKey: t * 5.2,
      expr: u < 0.38 ? "sedih" : u < 0.74 ? "khawatir" : "sedih",
      lookSide: 0.7, lookDown: 0.75, headTilt: 7, lean: 6 };
  } else if (id === 6) {
    o = u < 0.68
      ? { ...base, unlockGate: 1, expr: u < 0.35 ? "sedih" : "haru",
          lookSide: 0.85, lookDown: 0.5, headTilt: 5, lean: 4 }
      : { ...base, holdPadlock: 1, expr: u < 0.85 ? "haru" : "senyum",
          lookSide: 0.35, lookDown: 0.6, headTilt: 4, lean: 3 };
  } else if (id === 7) {
    o = { ...base, hug: u > 0.6 ? 1 : 0,
      expr: u < 0.36 ? "kaget" : u < 0.72 ? "haru" : "senyum",
      lookSide: 0.95, headTilt: -3, lean: 3,
      bob: base.bob + Math.abs(Math.sin(t * 4.8)) * 2 };
  } else {
    o = u < 0.34
      ? { ...base, holdPadlock: 1, expr: u < 0.17 ? "kaget" : "haru",
          lookSide: 0.9, lookDown: 0.35, headTilt: 3, lean: 3 }
      : u < 0.62
      ? { ...base, hug: 1, expr: "haru", lookSide: 0.9, headTilt: 4, lean: 5 }
      : { ...base, wave: 1, armSwing: Math.sin(t * 5.2) * 12,
          expr: u < 0.82 ? "haru" : "senyum", lookSide: 0.25, headTilt: 3, lean: 2,
          bob: base.bob + Math.abs(Math.sin(t * 5.2)) * 2.5 };
  }
  out.places.push(place(cam, "S", pos.x, pos.y, pos.z, drawSlamet, o, SLAMET_SCALE));
  blob(out, pos.x, pos.y, pos.z, SLAMET_SCALE);
  return out;
};

/** Sari (kilas balik shot 4): melambai + tepuk tangan di rumah yang hidup. */
export const stageSari = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 4) return out;
  const pos = sariPos(id);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.9 + 1);
  const o: AnyOpts = { blink: lidAt(t, 1), sway: 1.0 * breathe,
    wave: u < 0.55 ? 1 : 0, clap: u < 0.55 ? 0 : 1, armSwing: Math.sin(t * 5.4) * 11,
    expr: u < 0.4 ? "senyum" : u < 0.76 ? "haru" : "senyum",
    lookSide: -0.9, headTilt: 3, lean: -3,
    bob: 2 * breathe + Math.abs(Math.sin(t * 5.0)) * 2.5 };
  out.places.push(place(cam, "A", pos.x, pos.y, pos.z, drawIstri, o, SARI_SCALE, true));
  blob(out, pos.x, pos.y, pos.z, SARI_SCALE);
  return out;
};

/** Putri: menangis di gerbang (7), menyerahkan kunci + memeluk +
 *  melambai CTA (8). Kartu dicerminkan agar sodoran kunci ke ayah. */
export const stagePutri = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 7 && id !== 8) return out;
  const pos = putriPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 2.0 + 2);
  const base = { blink: lidAt(t, 2), sway: 1.0 * breathe, bob: 2 * breathe };
  let o: AnyOpts;
  if (id === 7) {
    o = u < 0.58
      ? { ...base, wipeTears: t * 4.4, expr: u < 0.3 ? "sedih" : "khawatir",
          lookSide: 0.5, lookDown: 0.65, headTilt: 7, lean: -3,
          sway: base.sway + Math.sin(t * 6.2) * 0.6 }
      : { ...base, holdKey: 1, expr: u < 0.8 ? "haru" : "senyum",
          lookSide: 0.9, headTilt: 3, lean: -3 };
  } else {
    o = u < 0.34
      ? { ...base, giveKey: 1, expr: u < 0.17 ? "haru" : "senyum",
          lookSide: 0.9, headTilt: 3, lean: -4 }
      : u < 0.62
      ? { ...base, hug: 1, expr: "haru", lookSide: 0.9, headTilt: 4, lean: -5 }
      : { ...base, wave: 1, armSwing: Math.sin(t * 5.6 + 1) * 11,
          expr: u < 0.82 ? "haru" : "senyum", lookSide: -0.25, headTilt: -3, lean: -1,
          bob: base.bob + Math.abs(Math.sin(t * 5.6)) * 2.5 };
  }
  out.places.push(place(cam, "P", pos.x, pos.y, pos.z, drawPutri, o, PUTRI_SCALE, true));
  blob(out, pos.x, pos.y, pos.z, PUTRI_SCALE);
  return out;
};

/** Tetangga: lewat menoleh heran (3), melambai dari kiri (8). */
export const stageTetangga = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 3 && id !== 8) return out;
  const pos = tetanggaPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.8 + 3);
  const o: AnyOpts = id === 3
    ? { blink: lidAt(t, 6), sway: 1.1 * breathe, bob: 2 * breathe + Math.abs(Math.sin(t * 5.8)) * 2.2,
        shirt: "#8a4a6a", shirtD: "#68364e", female: true,
        expr: u < 0.45 ? "kaget" : "tenang", lookSide: 0.95, headTilt: -4, lean: 2 }
    : { blink: lidAt(t, 6), sway: 1.1 * breathe, bob: 2 * breathe,
        shirt: "#8a4a6a", shirtD: "#68364e", female: true,
        clap: 1, armSwing: Math.sin(t * 6.0) * 9,
        expr: "senyum", lookSide: 0.7, headTilt: 2, lean: 1 };
  out.places.push(place(cam, "T", pos.x, pos.y, pos.z, drawVillager, o, TETANGGA_SCALE));
  blob(out, pos.x, pos.y, pos.z, TETANGGA_SCALE);
  return out;
};
