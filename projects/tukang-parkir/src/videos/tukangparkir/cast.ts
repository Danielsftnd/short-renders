// Flat 2D cartoon cast untuk Tukang Parkir dan Mobil yang Tak Pernah Dijemput, gaya Broughton:
// Pak Wiryo + Dokter Arman + Dimas + pengunjung digambar di kanvas (pos.ts) pada kartu
// billboard yaw-only, diarsir cardShade() dan diberi contact blob di lantai.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawWiryo, drawDoctor, drawDimas, drawVisitor, CharOpts } from "./pos";
import { FPS, wiryoPos, visitorPos, doctorPos, childPos, dimasPos } from "./story";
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
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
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
  const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
  const tc = hexOf(TAIL, k);
  out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
    w: 0.72 * sc, h, flat: true, rot });
  const cc = hexOf(CONTACT, k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


// ---------------- Pak Wiryo / Dokter / Dimas / pengunjung ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

const WIRYO_SCALE = 0.76;
const DOCTOR_SCALE = 0.78;
const DIMAS_SCALE = 0.77;
const CHILD_SCALE = 0.44;
const VISITOR_SCALE = 0.75;

type DrawFn = (p: Pen, o: CharOpts) => void;
const place = (cam: CamInfo, tag: string, drawFn: DrawFn, x: number, y: number, z: number, o: CharOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: CharOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => drawFn(p, opts), size: [w, h, k] };
};

export const stageWiryo = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = wiryoPos(id, f);
  const breathe = Math.sin(t * 1.5);
  const base = { blink: lidAt(t, 0), sway: 1.0 * breathe, bob: 2 * breathe };
  const wipeSwing = Math.sin(t * 3.2) * 3;
  if (id === 1) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", wipe: 1, lean: 4 + wipeSwing, lookSide: 0.5, lookDown: 0.3 }, WIRYO_SCALE));
  else if (id === 2) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", wipe: 1, lean: 3 + wipeSwing, lookSide: -0.5, headTilt: 2 }, WIRYO_SCALE));
  else if (id === 3) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", wipe: 1, lean: 5 + wipeSwing, lookSide: 0.5, lookDown: 0.4 }, WIRYO_SCALE));
  else if (id === 4) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", pat: 1, lookSide: 0.5, lookDown: 0.2, headTilt: 3 }, WIRYO_SCALE));
  else if (id === 5) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "khawatir", lean: 4, lookSide: 0.6, headTilt: 3 }, WIRYO_SCALE));
  else if (id === 6) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", lookSide: 0.5, headTilt: 2 }, WIRYO_SCALE));
  else if (id === 7) out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "haru", pat: 1, lookSide: 0.5, lookDown: 0.2, headTilt: 3 }, WIRYO_SCALE));
  else out.places.push(place(cam, "W", drawWiryo, pos.x, pos.y, pos.z, { ...base, expr: "senyum", wave: 1, lookSide: 0.3 }, WIRYO_SCALE));
  blob(out, pos.x, pos.y, pos.z, WIRYO_SCALE);
  return out;
};

export const stageVisitor = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 2) return out;
  void f;
  const pos = visitorPos(id);
  const breathe = Math.sin(t * 1.7);
  out.places.push(place(cam, "V", (p, o) => drawVisitor(p, { ...o, coat: "#7a5aa8", coatDark: "#543e7a", female: true }),
    pos.x, pos.y, pos.z, { blink: lidAt(t, 3), sway: breathe, bob: 2 * breathe, expr: "tenang", point: 1, lookSide: 0.6, headTilt: 2 }, VISITOR_SCALE));
  blob(out, pos.x, pos.y, pos.z, VISITOR_SCALE);
  return out;
};

export const stageDoctor = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 5 && id !== 6) return out;
  void f;
  const pos = doctorPos(id);
  const breathe = Math.sin(t * 1.6);
  const base = { blink: lidAt(t, 1), sway: breathe, bob: 2 * breathe };
  if (id === 5) out.places.push(place(cam, "D", drawDoctor, pos.x, pos.y, pos.z, { ...base, expr: "khawatir", carry: 1, lean: 3, lookDown: 0.5 }, DOCTOR_SCALE));
  else out.places.push(place(cam, "D", drawDoctor, pos.x, pos.y, pos.z, { ...base, expr: "senyum", wave: 1, lookSide: -0.4 }, DOCTOR_SCALE));
  blob(out, pos.x, pos.y, pos.z, DOCTOR_SCALE);
  return out;
};

export const stageChild = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 5 && id !== 6) return out;
  void f;
  const pos = childPos(id);
  const breathe = Math.sin(t * 1.9);
  const base = { blink: lidAt(t, 2), sway: breathe, bob: 1.5 * breathe };
  if (id === 5) out.places.push(place(cam, "C", (p, o) => drawDimas(p, { ...o, adult: false }), pos.x, pos.y, pos.z, { ...base, expr: "sakit", lean: 14, lookDown: 0.4, headTilt: 4 }, CHILD_SCALE));
  else {
    out.places.push(place(cam, "C", (p, o) => drawDimas(p, { ...o, adult: false }), pos.x, pos.y, pos.z, { ...base, expr: "senyum", wave: 1, lookSide: -0.3 }, CHILD_SCALE + 0.08));
    blob(out, pos.x, pos.y, pos.z, CHILD_SCALE + 0.08);
  }
  return out;
};

export const stageDimas = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 8) return out;
  void f;
  const pos = dimasPos(id);
  const breathe = Math.sin(t * 1.6);
  out.places.push(place(cam, "A", (p, o) => drawDimas(p, { ...o, adult: true }), pos.x, pos.y, pos.z,
    { blink: lidAt(t, 4), sway: breathe, bob: 2 * breathe, expr: "haru", holdFlower: 1, lookSide: -0.4, headTilt: 2 }, DIMAS_SCALE));
  blob(out, pos.x, pos.y, pos.z, DIMAS_SCALE);
  return out;
};
