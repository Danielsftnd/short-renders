// Flat 2D cartoon cast "Nenek dan Tikar Pandan untuk Pengajian", gaya Broughton:
// Nek Warti + Mbok Darmi (kilas balik) + ibu muda berbayi + jamaah pengajian
// digambar di kanvas (pos.ts) pada kartu billboard yaw-only, diarsir
// cardShade() + contact blob di panggung/lantai.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawNenek, drawDarmi, drawMother, drawJamaah, CharOpts } from "./pos";
import { FPS, nenekPos, darmiPos, ibuPos, shotU, smooth, STAGE_TOP } from "./story";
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


const NENEK_SCALE = 0.86;
const DARMI_SCALE = 0.86;
const IBU_SCALE = 0.84;
const JAMAAH_SCALE = 0.79;

type DrawFn = (p: Pen, o: CharOpts) => void;
const place = (cam: CamInfo, tag: string, drawFn: DrawFn, x: number, y: number, z: number, o: CharOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: CharOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => drawFn(p, opts), size: [w, h, k] };
};

/** Nek Warti: menggelar+mengelap tikar (1), menganyam muda (2),
 *  tasbih menatap ujung kosong (3), menoleh ke pintu (4), kaget-haru
 *  melihat ibu muda (5), menepuk tempat kosong (6), mendengar pesan
 *  Mbok Darmi muda (7), melambai CTA (8).
 *  Ekspresi berubah >=2x pada shot emosional (audit B3). */
export const stageNenek = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = nenekPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.5);
  const base = { blink: lidAt(t, 0), sway: 0.9 * breathe, bob: 1.6 * breathe };
  let o: CharOpts & { young?: boolean };
  if (id === 1) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "senyum" : "haru",
      spreadTikar: t * 2.4, lookSide: 0.85, lookDown: 0.65, headTilt: 5, lean: 5 };
  } else if (id === 2) {
    o = { ...base, expr: u < 0.38 ? "senyum" : u < 0.76 ? "haru" : "senyum", young: true,
      weaveTikar: t * 2.8, lookSide: 0.7, lookDown: 0.55, headTilt: 4, lean: 4 };
  } else if (id === 3) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "khawatir" : "sedih",
      holdTasbih: 1, lookSide: 0.85, lookDown: 0.45, headTilt: 6, lean: 3,
      sway: base.sway + Math.sin(t * 9) * 0.2 };
  } else if (id === 4) {
    o = { ...base, expr: u < 0.35 ? "sedih" : u < 0.72 ? "tenang" : "khawatir",
      holdTasbih: 1, lookSide: 0.95, lookUp: 0.15, headTilt: -3, lean: 2 };
  } else if (id === 5) {
    o = { ...base, expr: u < 0.35 ? "kaget" : u < 0.72 ? "khawatir" : "haru",
      holdTasbih: u < 0.4 ? 1 : 0, hug: u < 0.4 ? 0 : 1,
      lookSide: 0.95, headTilt: -3, lean: 2 };
  } else if (id === 6) {
    o = { ...base, expr: u < 0.35 ? "haru" : u < 0.72 ? "senyum" : "haru",
      patTikar: t * 3.4, lookSide: 0.9, lookDown: 0.3, headTilt: 3, lean: 5 };
  } else if (id === 7) {
    o = { ...base, expr: u < 0.35 ? "tenang" : u < 0.72 ? "haru" : "senyum", young: true,
      hug: 1, lookSide: 0.9, headTilt: -3, lean: 2 };
  } else {
    o = { ...base, expr: u < 0.4 ? "haru" : "senyum",
      wave: 1, armSwing: Math.sin(t * 5.2) * 12,
      lookSide: 0.3, headTilt: 3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 5.2)) * 2.5 };
  }
  out.places.push(place(cam, "N", (p, oo) => drawNenek(p, { ...oo, young: o.young }), pos.x, pos.y, pos.z, o, NENEK_SCALE));
  blob(out, pos.x, pos.y, pos.z, NENEK_SCALE);
  return out;
};

/** Mbok Darmi (kilas balik): menganyam bersama (2), berpesan sambil
 *  menunjuk tikar lebar (7). */
export const stageDarmi = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (id !== 2 && id !== 7) return out;
  const pos = darmiPos(id);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.7 + 1);
  const o: CharOpts = id === 2
    ? { blink: lidAt(t, 1), sway: 1.0 * breathe, bob: 2 * breathe,
        expr: u < 0.4 ? "senyum" : u < 0.78 ? "haru" : "senyum",
        weaveTikar: t * 2.8 + 1.6, lookSide: -0.7, lookDown: 0.55, headTilt: 4, lean: -4 }
    : { blink: lidAt(t, 1), sway: 1.0 * breathe, bob: 2 * breathe,
        expr: u < 0.35 ? "senyum" : u < 0.72 ? "haru" : "senyum",
        pointTikar: 1, armSwing: t * 2.2, lookSide: -0.85, headTilt: -3, lean: -2 };
  out.places.push(place(cam, "D", (p, oo) => drawDarmi(p, oo), pos.x, pos.y, pos.z, o, DARMI_SCALE));
  blob(out, pos.x, pos.y, pos.z, DARMI_SCALE);
  return out;
};

/** Ibu muda pendatang menggendong bayi: basah ragu di pintu (5),
 *  melangkah haru ke ujung tikar (6), tersenyum di tempat kosong (8). */
export const stageIbu = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![5, 6, 8].includes(id)) return out;
  const pos = ibuPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.9 + 2);
  const base = { blink: lidAt(t, 2), sway: 1.1 * breathe, bob: 2 * breathe };
  let o: CharOpts;
  if (id === 5) {
    o = { ...base, expr: u < 0.4 ? "khawatir" : u < 0.78 ? "sedih" : "khawatir",
      lookSide: -0.6, lookDown: 0.7, headTilt: 7, lean: -2,
      sway: base.sway + Math.sin(t * 6) * 0.5 };
  } else if (id === 6) {
    const walking = u > 0.25 && u < 0.8;
    o = { ...base, expr: u < 0.35 ? "kaget" : u < 0.72 ? "haru" : "senyum",
      lookSide: -0.85, lookDown: walking ? 0.35 : 0.1, headTilt: walking ? 4 : -3, lean: -2,
      bob: base.bob + (walking ? Math.abs(Math.sin(t * 5.4)) * 3.2 : 0) };
  } else {
    o = { ...base, expr: u < 0.4 ? "haru" : "senyum",
      lookSide: -0.35, headTilt: -3, lean: -1,
      bob: base.bob + Math.abs(Math.sin(t * 3.4)) * 2 };
  }
  out.places.push(place(cam, "I", (p, oo) => drawMother(p, { ...oo, hijab: "#4a7ab8" }), pos.x, pos.y, pos.z, o, IBU_SCALE));
  blob(out, pos.x, pos.y, pos.z, IBU_SCALE);
  return out;
};

/** Jamaah ibu-ibu pengajian di latar panggung (3,4,6,8): diam iba,
 *  lalu ikut tersenyum + tepuk tangan penutup. Di samping tokoh utama,
 *  tidak menutupi wajah utama, tidak terbelah furnitur. */
export const stageCrowd = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![3, 4, 6, 8].includes(id)) return out;
  const u = shotU(id, f);
  const adult = (tag: string, x: number, z: number, o: CharOpts,
    c: { hijab: string; hijabD: string; top: string; topD: string }) => {
    out.places.push(place(cam, tag, (p, oo) => drawJamaah(p, { ...oo, ...c }),
      x, STAGE_TOP, z, o, JAMAAH_SCALE));
    blob(out, x, STAGE_TOP, z, JAMAAH_SCALE);
  };
  const mk = (i: number): CharOpts => ({ blink: lidAt(t, 6 + i),
    expr: id >= 6 ? "senyum" : u < 0.5 ? "tenang" : "haru",
    clap: id === 8 ? 1 : 0, armSwing: Math.sin(t * 6.4 + i) * 8,
    holdTasbih: id === 3 || id === 4 ? 1 : 0,
    sway: Math.sin(t * 1.6 + i * 1.7) * 1.1, bob: 2 * Math.sin(t * 1.6 + i * 1.7),
    lookSide: i === 0 ? 0.6 : -0.6, headTilt: 2 });
  adult("J0", -0.8, -2.98, mk(0), { hijab: "#b8cce0", hijabD: "#8aa4c0", top: "#3a6a8a", topD: "#274a62" });
  void smooth;
  return out;
};
