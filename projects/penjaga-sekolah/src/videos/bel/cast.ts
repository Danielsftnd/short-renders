// Flat 2D cartoon cast "Ibu dan Foto Wisuda yang Belum Terpasang", gaya Broughton:
// Bu Lastri + Dimas + tetangga digambar di kanvas (pos.ts) pada kartu billboard yaw-only,
// diarsir cardShade() dan diberi contact blob di lantai dapur.
import * as THREE from "three";
import { Pen, fxShadow, fxContact } from "./toon";
import { drawWiryo, drawRatna, drawVillager, drawKid, CharOpts } from "./pos";
import { FPS, wiryoPos, ratnaPos, shotT, shotU, smooth } from "./story";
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

const WIRYO_SCALE = 0.88;
const RATNA_SCALE = 0.86;
const VILLAGER_SCALE = 0.8;
const KID_SCALE = 0.62;

type DrawFn = (p: Pen, o: CharOpts) => void;
const place = (cam: CamInfo, tag: string, drawFn: DrawFn, x: number, y: number, z: number, o: CharOpts, scale: number, mirror = false): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.9, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror);
  const opts: CharOpts = { ...o, light };
  return { key: `${tag}|${fkey(opts)}`, x, y, z, scale, mirror, draw: (p) => drawFn(p, opts), size: [w, h, k] };
};

/** Pak Wiryo: membuka gerbang+bel (1), kilas balik (2), menyapu (3),
 *  mengelap bel (4), bel perpisahan gemetar (5), kaget alumni (6),
 *  memeluk bel mendengar twist (7), membunyikan bel + lambai CTA (8).
 *  Ekspresi berubah >=2x pada shot emosional (audit B3). */
export const stageWiryo = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const pos = wiryoPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.5);
  const base = { blink: lidAt(t, 0), sway: 0.9 * breathe, bob: 1.6 * breathe };
  let o: CharOpts & { young?: boolean };
  if (id === 1) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "senyum" : "haru",
      ringBell: t * 7.5, gateArm: u < 0.5 ? 1 : 0, lookSide: 0.7, lookUp: 0.2, headTilt: -3, lean: 2 };
  } else if (id === 2) {
    o = { ...base, expr: u < 0.38 ? "senyum" : u < 0.76 ? "haru" : "senyum", young: true,
      ringBell: t * 8.2, lookSide: 0.85, headTilt: -3, lean: 2,
      bob: base.bob + Math.abs(Math.sin(t * 4.2)) * 2 };
  } else if (id === 3) {
    o = { ...base, expr: u < 0.4 ? "tenang" : u < 0.78 ? "khawatir" : "sedih",
      sweep: t * 3.4, lookSide: 0.6, lookDown: 0.6, headTilt: 5, lean: 4 };
  } else if (id === 4) {
    o = { ...base, expr: u < 0.4 ? "sedih" : u < 0.78 ? "tenang" : "haru",
      wipe: t * 2.2, lookSide: 0.85, lookDown: 0.3, headTilt: 3, lean: 2.5 };
  } else if (id === 5) {
    o = { ...base, expr: u < 0.35 ? "tenang" : u < 0.72 ? "sedih" : "haru",
      ringBell: t * 4.2, lookSide: 0.55, lookUp: 0.15, headTilt: -2, lean: 1.5,
      sway: base.sway + Math.sin(t * 23) * 0.25 }; // gemetar halus
  } else if (id === 6) {
    const k = smooth(u / 0.45);
    o = { ...base, expr: k < 0.35 ? "kaget" : k < 0.75 ? "haru" : "senyum",
      holdBell: 1, lookSide: 0.9, headTilt: -3, lean: 1,
      bob: base.bob + (k > 0.75 ? Math.abs(Math.sin(t * 5)) * 2 : 0) };
  } else if (id === 7) {
    o = { ...base, expr: u < 0.35 ? "kaget" : u < 0.72 ? "haru" : "senyum",
      hug: 1, lookSide: 0.9, headTilt: -3, lean: 2 };
  } else {
    const k = smooth((u - 0.66) / 0.2);
    o = k < 0.5
      ? { ...base, expr: u < 0.35 ? "haru" : "senyum", ringBell: t * 9.0,
          lookSide: 0.6, lookUp: 0.2, headTilt: -3, lean: 2,
          bob: base.bob + Math.abs(Math.sin(t * 5.4)) * 2.5 }
      : { ...base, expr: "senyum", holdBell: 1, waveLeft: 1, armSwing: Math.sin(t * 5.2) * 12,
          lookSide: 0.25, headTilt: 3, lean: 2,
          bob: base.bob + Math.abs(Math.sin(t * 5.2)) * 2.5 };
  }
  out.places.push(place(cam, "W", (p, oo) => drawWiryo(p, { ...oo, young: o.young }), pos.x, pos.y, pos.z, o, WIRYO_SCALE));
  blob(out, pos.x, pos.y, pos.z, WIRYO_SCALE);
  return out;
};

/** Bu Ratna: masuk bersama alumni (6), menyampaikan twist (7), merayakan (8). */
export const stageRatna = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  if (![6, 7, 8].includes(id)) return out;
  const pos = ratnaPos(id, f);
  const u = shotU(id, f);
  const breathe = Math.sin(t * 1.7 + 1);
  const base = { blink: lidAt(t, 1), sway: 1.0 * breathe, bob: 2 * breathe };
  let o: CharOpts;
  if (id === 6) {
    const walk = u > 0.25 && u < 0.85;
    o = { ...base, expr: u < 0.45 ? "haru" : u < 0.8 ? "senyum" : "haru",
      hug: 1, lookSide: -0.85, headTilt: 3, lean: -2,
      sway: base.sway + (walk ? Math.sin(t * 6) * 2 : 0),
      bob: base.bob + (walk ? Math.abs(Math.sin(t * 6)) * 4.5 : 0) };
  } else if (id === 7) {
    o = { ...base, expr: u < 0.38 ? "haru" : u < 0.75 ? "senyum" : "haru",
      point: u < 0.6 ? 1 : 0, hug: u >= 0.6 ? 1 : 0,
      lookSide: -0.9, headTilt: 3, lean: -2 };
  } else {
    const k = smooth((u - 0.55) / 0.2);
    o = k < 0.5
      ? { ...base, expr: "senyum", clap: 1, armSwing: Math.sin(t * 7) * 9,
          lookSide: -0.7, headTilt: 3, lean: -2, bob: base.bob + Math.abs(Math.sin(t * 7)) * 2 }
      : { ...base, expr: "senyum", wave: 1, armSwing: Math.sin(t * 5.2 + 1) * 12,
          lookSide: -0.25, headTilt: -3, lean: -1.5, bob: base.bob + Math.abs(Math.sin(t * 5.2 + 1)) * 2.5 };
  }
  out.places.push(place(cam, "R", (p, oo) => drawRatna(p, oo), pos.x, pos.y, pos.z, o, RATNA_SCALE));
  blob(out, pos.x, pos.y, pos.z, RATNA_SCALE);
  return out;
};

/** Anak-anak + alumni: kilas balik berlari (2), kelas terakhir pergi (5),
 *  alumni berbaris (6-7), perayaan anak+alumni (8). Di samping/belakang
 *  tokoh utama, tidak menutupi wajah, tidak terpotong parah. */
export const stageCrowd = (id: number, t: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const u = shotU(id, f);
  const kid = (tag: string, x: number, z: number, o: CharOpts, shirt: string, girl = false, bp = "#c83a3a") => {
    out.places.push(place(cam, tag, (p, oo) => drawKid(p, { ...oo, shirt, shirtD: "#d8d2c2", girl, pants: "#a83a3a", backpack: bp }),
      x, 0, z, o, KID_SCALE));
    blob(out, x, 0, z, KID_SCALE);
  };
  const adult = (tag: string, x: number, z: number, o: CharOpts, shirt: string, shirtD: string, female = false) => {
    out.places.push(place(cam, tag, (p, oo) => drawVillager(p, { ...oo, shirt, shirtD, female }),
      x, 0, z, o, VILLAGER_SCALE));
    blob(out, x, 0, z, VILLAGER_SCALE);
  };
  if (id === 2) {
    // anak berseragam putih-merah berlari masuk (bob + ayun), di kanan Wiryo
    const run = (i: number) => ({ blink: lidAt(t, 4 + i), expr: "senyum" as const,
      sway: Math.sin(t * 7 + i * 2) * 3, bob: Math.abs(Math.sin(t * 7 + i * 2)) * 7,
      armSwing: Math.sin(t * 7 + i * 2) * 10, wave: i === 0 ? 1 : 0, clap: i === 1 ? 1 : 0,
      lookSide: -0.6, headTilt: -2 });
    kid("K0", 0.5, -2.5, run(0), "#f6f2e8");
    kid("K1", 0.78, -2.95, run(1), "#f6f2e8", true, "#2e7a8a");
    kid("K2", -0.8, -2.85, run(2), "#f6f2e8", false, "#e8a83e");
  } else if (id === 5) {
    // dua anak terakhir berjalan pergi ke kanan belakang (punggung, kecil)
    const k = smooth(u);
    const walk = (i: number) => ({ blink: 0, expr: "tenang" as const, back: true,
      sway: Math.sin(t * 5 + i * 2) * 2, bob: Math.abs(Math.sin(t * 5 + i * 2)) * 4, lookSide: 0 });
    kid("K0", 0.35 + k * 0.35, -3.0, walk(0), "#f6f2e8");
    kid("K1", 0.72 + k * 0.2, -3.15, walk(1), "#f6f2e8", true, "#2e7a8a");
  } else if (id === 6 || id === 7) {
    // alumni dewasa berbaris di belakang kanan/kiri, tersenyum menahan tangis
    const k = id === 6 ? smooth((u - 0.2) / 0.65) : 1;
    const mk = (i: number): CharOpts => ({ blink: lidAt(t, 6 + i),
      expr: u < 0.5 ? "haru" : "senyum", clap: id === 7 && u > 0.6 ? 1 : 0,
      armSwing: Math.sin(t * 6.4 + i) * 8,
      sway: Math.sin(t * 1.6 + i * 1.7) * 1.1, bob: 2 * Math.sin(t * 1.6 + i * 1.7),
      lookSide: -0.7, headTilt: 2 });
    adult("A0", 0.84 - k * 0.04, -3.18, mk(0), "#3a6a8a", "#274a62");
    adult("A1", -0.82 + k * 0.04, -3.12, mk(1), "#a85a7a", "#7c3e58", true);
    adult("A2", -0.1 - k * 0.04, -3.35, mk(2), "#3e7a5a", "#2a5a40");
  } else if (id === 8) {
    const mk = (i: number): CharOpts => ({ blink: lidAt(t, 6 + i), expr: "senyum",
      clap: 1, armSwing: Math.sin(t * 7 + i * 1.3) * 9,
      sway: Math.sin(t * 2 + i) * 1.4, bob: Math.abs(Math.sin(t * 5 + i)) * 3,
      lookSide: -0.5, headTilt: 2 });
    adult("A0", 0.84, -3.18, mk(0), "#3a6a8a", "#274a62");
    adult("A1", -0.82, -3.12, mk(1), "#a85a7a", "#7c3e58", true);
    const run = (i: number) => ({ blink: lidAt(t, 4 + i), expr: "senyum" as const,
      sway: Math.sin(t * 7 + i * 2) * 3, bob: Math.abs(Math.sin(t * 7 + i * 2)) * 7,
      armSwing: Math.sin(t * 7 + i * 2) * 10, wave: 1, lookSide: -0.6, headTilt: -2 });
    kid("K0", -0.82, -2.45, run(0), "#f6f2e8");
    kid("K1", 0.84, -2.5, run(1), "#f6f2e8", true, "#2e7a8a");
  }
  return out;
};
