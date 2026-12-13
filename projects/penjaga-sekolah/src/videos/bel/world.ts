// Dunia three.js "Penjaga Sekolah dan Bel untuk Kelas Terakhir":
// halaman + fasad sekolah Indonesia menghadap kamera — deretan pintu/
// jendela kelas, koridor berpilar, atap genteng, gerbang besi foreground,
// tiang bendera merah-putih, pohon rindang, meja guru + papan tulis
// (tanpa tulisan), BEL KUNINGAN HERO (lathe + gagang kayu + bandul +
// cincin suara), sapu koridor, daun jatuh + debu cahaya.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: furnitur di samping/belakang kartu, bel selalu ditopang
// tangan/meja/gantungan, kaki di paving halaman, gerbang di tepi frame.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick, cobble, roof } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, gateOpen, classDoorOpen, leafLevel,
  shotU, DESK_POS, HOOK_POS, GATE_Z, bellState, broomState,
} from "./story";
import { Pool, Actor, Fx, stageWiryo, stageRatna, stageCrowd } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("belDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 128 - 128, 128, 128);
});
const moteTex = () => ctex("belMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("belWall", 512, 512, (g, r) => {
  g.fillStyle = "#f0e2c0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(185,155,105,0.12)" : "rgba(255,250,232,0.16)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
});
/** Papan tulis hijau: coretan kapur ABSTRAK (garis/gambar, tanpa tulisan terbaca). */
const boardTex = () => ctex("belBoard", 512, 320, (g, r) => {
  g.fillStyle = "#2e5a4a"; g.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = "rgba(255,255,255,0.05)";
    g.fillRect(r() * 512, r() * 320, 14 + r() * 30, 3 + r() * 6);
  }
  g.strokeStyle = "rgba(246,242,232,0.85)"; g.lineWidth = 5; g.lineCap = "round";
  // matahari + rumah + pohon kapur (gambar anak, bukan huruf)
  g.beginPath(); g.arc(92, 82, 34, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(92 + Math.cos(a) * 44, 82 + Math.sin(a) * 44);
    g.lineTo(92 + Math.cos(a) * 60, 82 + Math.sin(a) * 60); g.stroke();
  }
  g.strokeRect(210, 150, 120, 92);
  g.beginPath(); g.moveTo(196, 152); g.lineTo(270, 96); g.lineTo(344, 152); g.stroke();
  g.strokeRect(252, 192, 36, 50);
  g.beginPath(); g.arc(420, 130, 44, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(420, 174); g.lineTo(420, 244); g.stroke();
  g.beginPath(); g.moveTo(40, 268); g.lineTo(472, 268); g.stroke();
  for (const x of [70, 150, 360, 440]) { g.beginPath(); g.moveTo(x, 268); g.lineTo(x + 12, 244); g.lineTo(x + 24, 268); g.stroke(); }
});
/** Poster kelas abstrak: lingkaran warna + segitiga (tanpa tulisan). */
const posterTex = (key: string, cols: string[]) => ctex(key, 256, 320, (g) => {
  g.fillStyle = "#f6efdc"; g.fillRect(0, 0, 256, 320);
  cols.forEach((c, i) => {
    g.fillStyle = c;
    if (i % 3 === 0) { g.beginPath(); g.arc(64 + (i % 2) * 128, 70 + Math.floor(i / 2) * 92, 34, 0, 7); g.fill(); }
    else if (i % 3 === 1) { g.beginPath(); g.moveTo(64 + (i % 2) * 128, 36 + Math.floor(i / 2) * 92); g.lineTo(28 + (i % 2) * 128, 104 + Math.floor(i / 2) * 92); g.lineTo(100 + (i % 2) * 128, 104 + Math.floor(i / 2) * 92); g.closePath(); g.fill(); }
    else g.fillRect(34 + (i % 2) * 128, 42 + Math.floor(i / 2) * 92, 62, 62);
  });
});
function quadUp(x0: number, x1: number, z0: number, z1: number, y: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  return g;
}
const emissive = (r: number, g: number, b: number, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide, fog: false, ...extra });
type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private fillLight: THREE.PointLight;
  private bell: THREE.Group; private clapper: THREE.Group;
  private rings: THREE.Mesh[] = []; private ringMats: THREE.MeshBasicMaterial[] = [];
  private broom: THREE.Group; private deskGroup: THREE.Group; private pavingMat: THREE.MeshBasicMaterial;
  private gateL: THREE.Group; private gateR: THREE.Group;
  private classDoor: THREE.Group;
  private flag: THREE.Group;
  private leaves: THREE.Points; private leafMat: THREE.PointsMaterial; private leafBase: Float32Array;
  private motes: THREE.Points; private moteBase: Float32Array; private moteMat: THREE.PointsMaterial;
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private sph = new THREE.Sphere();
  private v = new THREE.Vector3();

  constructor(kit: Kit) {
    void kit;
    const R = this.root, M: Mats = {};
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.fillLight = new THREE.PointLight("#ffe8c8", 4, 12, 1.6);
    this.fillLight.position.set(-0.1, 2.0, 0.8); R.add(this.fillLight);

    this.pavingMat = new THREE.MeshBasicMaterial({ color: "#e8dcc0", map: rep(ctex("belPaveTex", 512, 512, (g, r) => {
      g.fillStyle = "#cbb894"; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = ["#d8c49c", "#cdb488", "#e0cca6", "#c4aa7c"][(x + y) % 4];
        g.fillRect(x * 128 + 4, y * 128 + 4, 120, 120);
        for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(140,115,75,0.18)"; g.fillRect(x * 128 + r() * 120, y * 128 + r() * 120, 8, 4); }
      }
      g.strokeStyle = "rgba(120,95,60,0.55)"; g.lineWidth = 5;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
    }), 5, 4) });
    M.paving = this.pavingMat;
    M.grass = new THREE.MeshBasicMaterial({ color: "#6a9a52" });
    M.wall = lam("belWallMat", () => ({ color: "#ffffff", map: rep(wallTex(), 4, 2) }));
    M.wallLow = lam("belWallLow", () => ({ color: "#7a9a6a" }));       // lis hijau sekolah
    M.brickMat = lam("belBrick", () => ({ color: "#b8705a", map: rep(brick(), 6, 1) }));
    M.roofMat = lam("belRoof", () => ({ color: "#a85a3e", map: rep(roof("#a85a3e"), 6, 2) }));
    M.woodDark = lam("belWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("belWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("belWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("belCream", () => ({ color: "#efe4cc" }));
    M.doorMat = lam("belDoor", () => ({ color: "#2e6a5a" }));
    M.doorMat2 = lam("belDoor2", () => ({ color: "#8a5a2e" }));
    M.iron = lam("belIron", () => ({ color: "#2e3a42" }));
    M.leaf = lam("belLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("belLeafDark", () => ({ color: "#2a5a28" }));
    M.trunk = lam("belTrunk", () => ({ color: "#5a4028" }));
    M.stone = lam("belStone", () => ({ color: "#9a9284" }));
    M.red = lam("belRed", () => ({ color: "#c8322a" }));
    M.white = lam("belWhite", () => ({ color: "#f6f2e8" }));
    M.glass = lam("belGlass", () => ({ color: "#a8d4e8" }));
    M.curtain = lam("belCurtain", () => ({ color: "#e8c45a" }));
    M.dark = lam("belDark", () => ({ color: "#2a2a30" }));

    const box = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 14) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    let seed = 911;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ================= HALAMAN: paving, rumput, jalur =================
    {
      const yard = new THREE.Mesh(quadUp(-4.2, 4.2, -3.9, 3.2, 0), M.paving);
      yard.receiveShadow = true; R.add(yard);
      for (const sx of [-1, 1]) {
        const gr = new THREE.Mesh(quadUp(sx < 0 ? -4.2 : 1.9, sx < 0 ? -1.9 : 4.2, -3.9, 1.6, 0.012), M.grass);
        gr.receiveShadow = true; R.add(gr);
      }
      // lingkaran upacara paving tengah halaman (foreground bercerita)
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.68, 40), M.cream);
      ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.015, -1.7); ring.receiveShadow = true; R.add(ring);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 32), M.red);
      ring2.rotation.x = -Math.PI / 2; ring2.position.set(0, 0.016, -1.7); ring2.receiveShadow = true; R.add(ring2);
    }

    // ================= FASAD SEKOLAH =================
    {
      box(M.wall, 8.4, 3.3, 0.18, 0, 1.65, -3.94);                          // dinding kelas
      box(M.wallLow, 8.4, 0.85, 0.06, 0, 0.425, -3.83);                    // lis hijau bawah
      box(M.brickMat, 8.4, 0.3, 0.06, 0, 0.15, -3.82);                     // bata pondasi
      box(M.woodDark, 8.4, 0.1, 0.08, 0, 3.32, -3.82);                     // lis atas
      // atap genteng miring + bubungan
      const roofM = box(M.roofMat, 8.8, 0.1, 2.0, 0, 3.95, -3.75);
      roofM.rotation.x = 0.42;
      const roofB = box(M.roofMat, 8.8, 0.1, 1.6, 0, 4.12, -4.55);
      roofB.rotation.x = -0.42;
      box(M.woodDark, 8.8, 0.12, 0.18, 0, 4.32, -4.18);
      // segitiga atap (gable) tengah
      const gable = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 1.35, 0.85, 3, 1), M.wall);
      gable.position.set(0, 3.62, -3.9); gable.rotation.set(0, Math.PI, 0); gable.scale.set(0.8, 0.68, 0.12);
      gable.castShadow = true; R.add(gable);
      // koridor: lantai teras + pilar + plafon koridor
      box(M.stone, 8.4, 0.09, 1.05, 0, 0.045, -3.32);
      box(M.woodLight, 8.4, 0.08, 1.15, 0, 3.08, -3.3);
      for (const px of [-3.1, -2.05, -1.02, 1.02, 2.05, 3.1]) {
        cyl(M.cream, 0.085, 0.1, 3.0, px, 1.55, -3.02, R, 12);
        box(M.wallLow, 0.26, 0.5, 0.26, px, 0.28, -3.02);
        box(M.woodDark, 0.24, 0.09, 0.24, px, 3.0, -3.02);
      }
      // gantungan bel di pilar kanan-tengah (shot 3)
      const hook = cyl(M.iron, 0.018, 0.018, 0.22, HOOK_POS[0], HOOK_POS[1] + 0.08, HOOK_POS[2] + 0.02, R, 8);
      hook.rotation.x = Math.PI / 2.4;
      // pintu kelas kiri/kanan (tertutup) + jendela berteralis tirai
      const makeDoor = (dx: number, mat: THREE.Material) => {
        box(M.woodDark, 0.94, 2.3, 0.08, dx, 1.24, -3.84);
        box(mat, 0.8, 2.16, 0.06, dx, 1.17, -3.8);
        box(M.woodDark, 0.56, 0.72, 0.03, dx, 1.72, -3.76);
        box(M.woodDark, 0.56, 0.72, 0.03, dx, 0.68, -3.76);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.cream);
        knob.position.set(dx + 0.3, 1.12, -3.74); R.add(knob);
        box(M.cream, 0.5, 0.34, 0.03, dx, 2.62, -3.82);                    // papan nama kelas polos
      };
      makeDoor(-1.62, M.doorMat);
      makeDoor(1.62, M.doorMat2);
      const makeWindow = (wx: number) => {
        box(M.woodDark, 0.92, 1.24, 0.08, wx, 1.98, -3.84);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.1),
          new THREE.MeshBasicMaterial({ map: ctex("belWin" + wx, 192, 256, (g) => {
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, "#8ab8d8"); gr.addColorStop(1, "#d8e8d0");
            g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
            g.fillStyle = "rgba(58,122,50,0.8)";
            g.beginPath(); g.ellipse(30, 256, 90, 60, 0, Math.PI, 0); g.fill();
            g.beginPath(); g.ellipse(170, 256, 80, 74, 0, Math.PI, 0); g.fill();
            g.fillStyle = "rgba(255,255,255,0.85)";
            g.beginPath(); g.ellipse(60, 52, 36, 13, 0, 0, 7); g.fill();
            g.beginPath(); g.ellipse(140, 84, 28, 11, 0, 0, 7); g.fill();
          }) }));
        gl.position.set(wx, 1.98, -3.79); gl.layers.set(NOINK); R.add(gl);
        box(M.woodDark, 0.045, 1.1, 0.04, wx, 1.98, -3.77);
        box(M.woodDark, 0.78, 0.045, 0.04, wx, 1.98, -3.77);
        for (const sx of [-1, 1]) box(M.curtain, 0.15, 1.14, 0.05, wx + sx * 0.42, 2.0, -3.75);
        box(M.woodMid, 1.04, 0.06, 0.22, wx, 1.32, -3.78);                 // ambang
        cyl(M.red, 0.09, 0.065, 0.15, wx - 0.3, 1.43, -3.76, R, 10);      // pot di ambang
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.leaf);
        bush.position.set(wx - 0.3, 1.6, -3.76); bush.scale.y = 0.75; bush.castShadow = true; R.add(bush);
      };
      makeWindow(-2.62); makeWindow(2.62); makeWindow(-0.82); makeWindow(0.82);
      // poster abstrak di dinding koridor (tanpa tulisan)
      const poster = (px: number, py: number, key: string, cols: string[]) => {
        box(M.woodMid, 0.44, 0.56, 0.03, px, py, -3.83);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.5),
          new THREE.MeshBasicMaterial({ map: posterTex(key, cols) }));
        pl.position.set(px, py, -3.81); pl.layers.set(NOINK); R.add(pl);
      };
      poster(-1.62, 2.92, "belPoster1", ["#c8322a", "#e8c45a", "#2e7a8a", "#3e7a5a", "#e86a1e", "#7a5aa8"]);
      poster(1.62, 2.92, "belPoster2", ["#2e7a8a", "#e86a1e", "#c8322a", "#e8c45a", "#7a5aa8", "#3e7a5a"]);
    }

    // ================= KELAS TENGAH: pintu terbuka + papan tulis =================
    {
      for (const [bx, by, bw, bh] of [[0, 2.48, 1.06, 0.1], [-0.51, 1.3, 0.08, 2.42], [0.51, 1.3, 0.08, 2.42]] as const)
        box(M.woodDark, bw, bh, 0.1, bx, by, -3.83);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 2.3),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.4, 0.34), fog: false }));
      inner.position.set(0, 1.24, -3.845); inner.layers.set(NOINK); R.add(inner);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.54),
        new THREE.MeshBasicMaterial({ map: boardTex() }));
      board.position.set(0, 1.86, -3.835); board.layers.set(NOINK); R.add(board);
      box(M.woodMid, 0.94, 0.05, 0.05, 0, 1.56, -3.82);
      // bangku kelas samar di dalam (siluet, di belakang ambang)
      for (const dx of [-0.26, 0.26]) {
        box(M.woodMid, 0.4, 0.05, 0.26, dx, 0.62, -3.8);
        box(M.woodDark, 0.36, 0.5, 0.04, dx, 0.34, -3.81);
      }
      this.classDoor = new THREE.Group();
      this.classDoor.position.set(-0.47, 0, -3.8);
      box(M.doorMat, 0.94, 2.3, 0.06, 0.47, 1.24, 0, this.classDoor);
      box(M.woodDark, 0.62, 0.8, 0.03, 0.47, 1.76, 0.04, this.classDoor);
      box(M.woodDark, 0.62, 0.8, 0.03, 0.47, 0.7, 0.04, this.classDoor);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.cream);
      knob.position.set(0.84, 1.16, 0.07); this.classDoor.add(knob);
      R.add(this.classDoor);
      box(M.red, 0.9, 0.02, 0.34, 0, 0.095, -3.55);                           // keset kelas
    }

    // ================= MEJA GURU (shot 4, di samping tokoh) =================
    this.deskGroup = new THREE.Group(); R.add(this.deskGroup);
    {
      const [dx, , dz] = DESK_POS;
      box(M.woodMid, 0.98, 0.06, 0.56, dx, 0.74, dz, this.deskGroup);
      box(M.woodLight, 0.9, 0.04, 0.5, dx, 0.78, dz, this.deskGroup);
      for (const ox of [-0.42, 0.42]) for (const oz of [-0.22, 0.22])
        box(M.woodDark, 0.06, 0.72, 0.06, dx + ox, 0.36, dz + oz, this.deskGroup);
      box(M.woodDark, 0.8, 0.16, 0.04, dx, 0.6, dz + 0.26, this.deskGroup);               // laci meja
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.cream);
      knob.position.set(dx, 0.6, dz + 0.3); this.deskGroup.add(knob);
      // tumpukan buku + tempat kapur di meja (jauh dari bel)
      const bookCols = ["#c8322a", "#2e7a8a", "#e8c45a"];
      bookCols.forEach((c, i) => {
        const b = box(lam("belBook" + i, () => ({ color: c })), 0.3, 0.045, 0.22, dx + 0.3, 0.825 + i * 0.047, dz - 0.08, this.deskGroup);
        b.rotation.y = (i - 1) * 0.14;
      });
      cyl(M.cream, 0.07, 0.055, 0.09, dx + 0.34, 0.845, dz + 0.16, this.deskGroup, 12);
      // kursi guru di belakang meja (tidak membelah tokoh)
      box(M.woodMid, 0.52, 0.05, 0.44, dx + 0.1, 0.46, dz - 0.52, this.deskGroup);
      for (const ox of [-0.22, 0.22]) for (const oz of [-0.18, 0.18])
        box(M.woodDark, 0.05, 0.46, 0.05, dx + 0.1 + ox, 0.23, dz - 0.52 + oz, this.deskGroup);
      for (const ox of [-0.22, 0.22]) box(M.woodDark, 0.05, 0.66, 0.05, dx + 0.1 + ox, 0.79, dz - 0.72, this.deskGroup);
      box(M.woodMid, 0.5, 0.13, 0.04, dx + 0.1, 1.06, dz - 0.72, this.deskGroup);
    }

    // ================= GERBANG BESI FOREGROUND =================
    const makeGate = (side: number) => {
      const g = new THREE.Group();
      g.position.set(side * 1.06, 0, GATE_Z);
      // pilar bata + bola batu
      box(M.brickMat, 0.34, 1.9, 0.34, 0, 0.95, 0, g);
      box(M.stone, 0.44, 0.1, 0.44, 0, 1.95, 0, g);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), M.stone);
      ball.position.set(0, 2.14, 0); ball.castShadow = true; g.add(ball);
      const leaf = new THREE.Group();
      leaf.position.set(-side * 0.17, 0, 0);
      const W = 0.82;
      box(M.iron, W, 0.06, 0.05, -side * W / 2, 1.62, 0, leaf);
      box(M.iron, W, 0.06, 0.05, -side * W / 2, 0.32, 0, leaf);
      box(M.iron, W, 0.05, 0.04, -side * W / 2, 0.97, 0, leaf);
      for (let i = 0; i < 5; i++) {
        const bx = -side * (0.1 + i * 0.14);
        cyl(M.iron, 0.022, 0.022, 1.42, bx, 0.97, 0, leaf, 8);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 8), M.iron);
        tip.position.set(bx, 1.74, 0); tip.castShadow = true; leaf.add(tip);
      }
      const diag = box(M.iron, W * 1.08, 0.05, 0.04, -side * W / 2, 0.97, 0.01, leaf);
      diag.rotation.z = side * 0.62;
      g.add(leaf);
      R.add(g);
      return leaf;
    };
    this.gateL = makeGate(-1);
    this.gateR = makeGate(1);
    // pagar samping rendah dari pilar gerbang ke tepi
    for (const side of [-1, 1]) {
      box(M.iron, 1.6, 0.05, 0.04, side * 1.95, 1.1, GATE_Z);
      box(M.iron, 1.6, 0.05, 0.04, side * 1.95, 0.35, GATE_Z);
      for (let i = 0; i < 6; i++) cyl(M.iron, 0.02, 0.02, 0.85, side * (1.3 + i * 0.27), 0.72, GATE_Z, R, 8);
      box(M.brickMat, 1.7, 0.28, 0.24, side * 1.95, 0.14, GATE_Z);
    }

    // ================= TIANG BENDERA + POHON + SEMAK =================
    {
      const fx = -1.3, fz = -2.85;
      cyl(M.stone, 0.3, 0.38, 0.32, fx, 0.16, fz, R, 16);
      cyl(M.white, 0.035, 0.05, 3.0, fx, 1.78, fz, R, 10);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8),
        emissive(1.1, 0.85, 0.35));
      fin.position.set(fx, 3.34, fz); fin.layers.set(NOINK); R.add(fin);
      this.flag = new THREE.Group();
      this.flag.position.set(fx + 0.04, 3.08, fz);
      box(M.red, 0.6, 0.2, 0.02, 0.3, -0.1, 0, this.flag);
      box(M.white, 0.6, 0.2, 0.02, 0.3, -0.3, 0, this.flag);
      R.add(this.flag);
      // pohon rindang kanan belakang + kiri jauh
      const tree = (tx: number, tz: number, s: number) => {
        const trunk = cyl(M.trunk, 0.11 * s, 0.17 * s, 1.7 * s, tx, 0.85 * s, tz, R, 10);
        trunk.rotation.z = 0.06;
        for (const [ox, oy, r] of [[0, 2.15, 0.85], [-0.55, 1.8, 0.6], [0.55, 1.85, 0.62], [0.1, 2.6, 0.6]] as const) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), rnd() < 0.5 ? M.leaf : M.leafDark);
          c.position.set(tx + ox * s, oy * s, tz); c.scale.y = 0.82; c.castShadow = true; R.add(c);
        }
        for (let i = 0; i < 8; i++) {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 8, 6), M.red);
          fr.position.set(tx + (rnd() - 0.5) * 1.5 * s, (1.7 + rnd() * 0.9) * s, tz + 0.55 * s); R.add(fr);
        }
      };
      tree(2.15, -3.4, 0.95);
      tree(-2.25, -3.4, 0.85);
      // semak + bunga tepi halaman (foreground rendah, jauh dari wajah)
      for (const [px, pz, s] of [[-1.12, -2.3, 0.8], [1.14, -2.35, 0.8], [-1.45, -3.0, 0.75], [1.5, -3.05, 0.75]] as const) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), M.leafDark);
        bush.position.set(px, 0.34 * s, pz); bush.scale.y = 0.72; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 5; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? M.curtain : M.red);
          fl.position.set(px + (rnd() - 0.5) * 0.65 * s, 0.34 * s + (rnd() - 0.2) * 0.3 * s, pz + 0.32 * s); R.add(fl);
        }
      }
      // pot tanaman koridor
      for (const px of [-1.35, 1.35]) {
        cyl(M.red, 0.17, 0.12, 0.28, px, 0.23, -2.95, R, 12);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), M.leaf);
        bush.position.set(px, 0.55, -2.95); bush.scale.y = 0.8; bush.castShadow = true; R.add(bush);
      }
    }

    // ================= BEL KUNINGAN HERO =================
    {
      this.bell = new THREE.Group();
      const brass = new THREE.MeshPhongMaterial({ color: "#c9973a", specular: "#ffe9b0", shininess: 90 });
      const brassDark = new THREE.MeshPhongMaterial({ color: "#9a7226", specular: "#ffd98a", shininess: 70 });
      // gagang kayu (titik genggam di origin, gagang ke atas)
      const grip = cyl(M.woodDark, 0.028, 0.034, 0.2, 0, 0.1, 0, this.bell, 12);
      grip.castShadow = true;
      const knobTop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), M.woodDark);
      knobTop.position.y = 0.21; knobTop.castShadow = true; this.bell.add(knobTop);
      const collar = cyl(brassDark, 0.055, 0.055, 0.045, 0, -0.02, 0, this.bell, 16);
      collar.castShadow = true;
      // badan bel lathe: mahkota -> bahu -> mulut melebar
      const pts: THREE.Vector2[] = [];
      const prof: [number, number][] = [
        [0.001, -0.04], [0.055, -0.04], [0.075, -0.08], [0.09, -0.14],
        [0.1, -0.2], [0.115, -0.26], [0.145, -0.32], [0.165, -0.36], [0.17, -0.385],
      ];
      for (const [x, y] of prof) pts.push(new THREE.Vector2(x, y));
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), brass);
      body.castShadow = true; this.bell.add(body);
      // cincin ukir + bibir mulut
      for (const [ry, rr] of [[-0.16, 0.096], [-0.27, 0.122]] as const) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 8, 36), brassDark);
        ring.rotation.x = Math.PI / 2; ring.position.y = ry; this.bell.add(ring);
      }
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 10, 36), brassDark);
      lip.rotation.x = Math.PI / 2; lip.position.y = -0.385; lip.castShadow = true; this.bell.add(lip);
      // bandul (clapper) berayun berlawanan
      this.clapper = new THREE.Group();
      this.clapper.position.y = -0.1;
      cyl(M.iron, 0.012, 0.012, 0.24, 0, -0.12, 0, this.clapper, 8);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), brassDark);
      ball.position.y = -0.27; ball.castShadow = true; this.clapper.add(ball);
      this.bell.add(this.clapper);
      // kilau hero kecil di bahu bel
      const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),
        color: new THREE.Color(1.5, 1.25, 0.7), fog: false, depthWrite: false,
        transparent: true, blending: THREE.AdditiveBlending, opacity: 0.5 }));
      glint.position.set(0.09, -0.14, 0.1); glint.scale.setScalar(0.22); glint.layers.set(NOINK);
      this.bell.add(glint);
      R.add(this.bell);
      // cincin suara mengembang saat dibunyikan
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.05, 0.55),
          transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 48), mat);
        ring.layers.set(NOINK); ring.visible = false; R.add(ring);
        this.rings.push(ring); this.ringMats.push(mat);
      }
    }

    // ================= SAPU KORIDOR =================
    {
      this.broom = new THREE.Group();
      const stick = cyl(M.woodMid, 0.022, 0.026, 1.05, 0, 0.2, 0, this.broom, 10);
      stick.castShadow = true;
      const headB = cyl(lam("belBroomHead", () => ({ color: "#c8a85a" })), 0.05, 0.16, 0.42, 0, -0.55, 0, this.broom, 14);
      headB.scale.z = 0.55; headB.castShadow = true;
      for (let i = 0; i < 5; i++) {
        const br = cyl(lam("belBroomBristle", () => ({ color: "#a8893e" })), 0.008, 0.014, 0.4,
          -0.11 + i * 0.037, -0.58, 0, this.broom, 6);
        br.rotation.z = -0.22 + i * 0.07;
      }
      const band = cyl(M.red, 0.062, 0.07, 0.07, 0, -0.36, 0, this.broom, 14);
      band.scale.z = 0.6;
      this.broom.visible = false;
      R.add(this.broom);
    }

    // ================= PARTIKEL: daun jatuh + debu cahaya =================
    const makePoints = (n: number, mat: THREE.PointsMaterial) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false; pts.layers.set(NOINK); R.add(pts);
      return pts;
    };
    {
      const N = 130; this.leafBase = new Float32Array(N * 3);
      let s4 = 6151; const r4 = () => (s4 = (s4 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.leafBase[i * 3] = -2.6 + r4() * 5.2;
        this.leafBase[i * 3 + 1] = r4() * 3.0;
        this.leafBase[i * 3 + 2] = -3.4 + r4() * 2.6;
      }
      this.leafMat = new THREE.PointsMaterial({ color: "#e89a3e", size: 0.045, transparent: true, opacity: 0, depthWrite: false });
      this.leaves = makePoints(N, this.leafMat);
    }
    {
      const N = 220; this.moteBase = new Float32Array(N * 3);
      let s5 = 3313; const r5 = () => (s5 = (s5 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.moteBase[i * 3] = -2.4 + r5() * 4.8;
        this.moteBase[i * 3 + 1] = 0.3 + r5() * 2.8;
        this.moteBase[i * 3 + 2] = -3.4 + r5() * 3.0;
      }
      this.moteMat = new THREE.PointsMaterial({ map: moteTex(), color: "#ffe9b0", size: 0.055, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
      this.motes = makePoints(N, this.moteMat);
    }
  }

  private actor(i: number): Actor {
    while (this.actors.length <= i) this.actors.push(new Actor(this.root));
    return this.actors[i];
  }
  private fx(i: number): Fx {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.root));
    return this.fxs[i];
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;
    void shotU(id, f);
    const lightKey = lightAt(f);
    const L: LightPreset = LIGHTS[lightKey], K = LOOK[lightKey];
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0); cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = new THREE.Vector3(-0.45, 0.8, 0.4).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12); this.sun.shadow.radius = 2;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    this.fillLight.intensity = lightKey === "dawn" || lightKey === "golden" ? 5 : 3;
    const paveTint: Record<string, [number, number, number]> = {
      dawn: [0.82, 0.68, 0.58], golden: [0.95, 0.8, 0.62], day: [0.92, 0.9, 0.84],
      warm: [0.8, 0.66, 0.5], night: [0.3, 0.34, 0.48], rain: [0.5, 0.56, 0.66], storm: [0.48, 0.54, 0.64],
    };
    const pt = paveTint[lightKey]; this.pavingMat.color.setRGB(pt[0], pt[1], pt[2]);

    // ---- gerbang + pintu kelas + bendera ----
    const go = gateOpen(id, f);
    this.gateL.rotation.y = -go * 1.85;   // daun gerbang membuka ke dalam halaman
    this.gateR.rotation.y = go * 1.85;
    this.classDoor.rotation.y = -classDoorOpen(id, f) * 1.9;
    this.flag.rotation.y = Math.sin(t * 1.7) * 0.22;
    this.flag.rotation.z = Math.sin(t * 2.3) * 0.05;
    this.flag.scale.x = 1 + Math.sin(t * 3.1) * 0.06;

    // ---- bel hero + bandul + cincin suara ----
    const bs = bellState(id, f);
    this.bell.position.set(bs.x, bs.y, bs.z);
    this.bell.rotation.set(0, 0, bs.tilt);
    this.clapper.rotation.z = bs.amp > 0.02 ? Math.sin(bs.ring - 0.7) * 0.55 * bs.amp : Math.sin(t * 1.4) * 0.04;
    for (let i = 0; i < 3; i++) {
      const ring = this.rings[i], mat = this.ringMats[i];
      if (bs.amp > 0.08) {
        const ph = ((t * 1.15 + i / 3) % 1);
        ring.visible = true;
        ring.position.set(bs.x, bs.y - 0.2, bs.z + 0.05);
        ring.quaternion.copy(cam.quaternion);
        const s = 0.2 + ph * 0.48;
        ring.scale.set(s, s, 1);
        mat.opacity = 0.3 * bs.amp * (1 - ph);
      } else ring.visible = false;
    }
    // ---- sapu ----
    const br = broomState(id, f);
    this.broom.visible = br.visible;
    this.deskGroup.visible = id === 4;
    if (br.visible) {
      this.broom.position.set(br.x, br.y, br.z);
      this.broom.rotation.set(0, 0, br.tilt);
    }

    // ---- partikel daun + debu ----
    const leafK = leafLevel(id);
    this.leafMat.opacity = 0.9 * leafK;
    this.leaves.visible = leafK > 0.02;
    if (this.leaves.visible) {
      const pos = this.leaves.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 130; i++) {
        const bx = this.leafBase[i * 3], by = this.leafBase[i * 3 + 1], bz = this.leafBase[i * 3 + 2];
        const fall = ((by - t * 0.3) % 3 + 3) % 3;
        pos.setXYZ(i, bx + Math.sin(t * 1.5 + i * 2.1) * 0.14, 0.12 + fall, bz);
      }
      pos.needsUpdate = true;
    }
    {
      const pos = this.motes.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 220; i++) {
        const bx = this.moteBase[i * 3], by = this.moteBase[i * 3 + 1], bz = this.moteBase[i * 3 + 2];
        pos.setXYZ(i, bx + Math.sin(t * 0.4 + i * 1.7) * 0.3, by + Math.sin(t * 0.6 + i * 2.3) * 0.18, bz + Math.cos(t * 0.32 + i * 1.3) * 0.24);
      }
      pos.needsUpdate = true;
      this.moteMat.opacity = lightKey === "dawn" || lightKey === "golden" ? 0.12 : 0.08;
    }

    // karakter kartu 2D
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const camInfo = { pos: cam.position, right };
    const stages = [stageWiryo(id, t, f, camInfo), stageRatna(id, t, f, camInfo), stageCrowd(id, t, f, camInfo)];
    const places = stages.flatMap((s) => s.places);
    const fxPlaces = stages.flatMap((s) => s.fx);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of fxPlaces) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
