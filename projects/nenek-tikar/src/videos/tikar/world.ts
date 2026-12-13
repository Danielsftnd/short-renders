// Dunia three.js "Nenek dan Tikar Pandan untuk Pengajian":
// ruang pengajian / teras musholla kampung menghadap kamera (dinding
// krem lis hijau, kubah kecil + bulan sabit, jendela lengkung hangat,
// pintu lengkung kanan, pilar, lampu gantung, rak mukena, meja teh),
// panggung kayu rendah + TIKAR PANDAN HERO bermotif anyaman hijau-
// kuning (tergelar, ujung curl merata shot 1, setengah anyaman di bale
// kilas balik 2+7, denyut tepukan shot 6), bantal penanda tempat
// kosong, pagar bambu tepi, pohon, hujan shot 5, daun + debu cahaya.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: furnitur di samping kartu, tikar selalu bertumpu
// panggung/bale, kaki di panggung/lantai, pagar di tepi frame.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick, roof } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, leafLevel, rainLevel, shotU,
  BALE_POS, BALE_TOP, DOOR_X, STAGE_TOP, TIKAR_Y, EMPTY_X, tikarState,
} from "./story";
import { Pool, Actor, Fx, stageNenek, stageDarmi, stageIbu, stageCrowd } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("tikarDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("tikarMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("tikarWall", 512, 512, (g, r) => {
  g.fillStyle = "#f2e8ce"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(185,160,110,0.12)" : "rgba(255,250,232,0.16)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
});
/** Tikar pandan HERO: anyaman belah ketupat hijau-kuning-krem + tepi
 *  hijau tua bergaris emas (tanpa tulisan). */
const tikarTex = () => ctex("tikarHero", 1024, 512, (g) => {
  g.fillStyle = "#e8d49a"; g.fillRect(0, 0, 1024, 512);
  const cols = ["#3e8a4a", "#e8c45a", "#f2e2b0", "#57a85e"];
  const cw = 64, ch = 64;
  for (let y = 0; y < 512 / ch; y++) for (let x = 0; x < 1024 / cx0(cw); x++) {
    const cx = x * cw + cw / 2, cy = y * ch + ch / 2;
    g.fillStyle = cols[(x + y) % 4];
    g.beginPath();
    g.moveTo(cx, cy - ch / 2); g.lineTo(cx + cw / 2, cy); g.lineTo(cx, cy + ch / 2); g.lineTo(cx - cw / 2, cy);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(90,64,28,0.35)";
    g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
  }
  function cx0(v: number) { return v; }
  // garis anyaman halus
  g.strokeStyle = "rgba(120,90,45,0.28)"; g.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  for (let y = 0; y <= 512; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  // tepi hijau tua + garis emas
  g.fillStyle = "#1e5a44";
  g.fillRect(0, 0, 1024, 30); g.fillRect(0, 482, 1024, 30);
  g.fillRect(0, 0, 30, 512); g.fillRect(994, 0, 30, 512);
  g.fillStyle = "#e8c45a";
  g.fillRect(0, 34, 1024, 6); g.fillRect(0, 472, 1024, 6);
  g.fillRect(34, 0, 6, 512); g.fillRect(984, 0, 6, 512);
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
  private tikar: THREE.Group; private tikarFlat: THREE.Mesh; private tikarCurl: THREE.Group;
  private patRing: THREE.Mesh; private tikarGlow: THREE.Mesh;
  private pavingMat: THREE.MeshBasicMaterial;
  private baleGroup: THREE.Group; private stageGroup: THREE.Group;
  private rain: THREE.Points; private rainMat: THREE.PointsMaterial; private rainBase: Float32Array;
  private lampGlows: THREE.Sprite[] = [];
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

    this.pavingMat = new THREE.MeshBasicMaterial({ color: "#e8dcc0", map: rep(ctex("tikarPave", 512, 512, (g, r) => {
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
    M.wall = lam("tikarWallMat", () => ({ color: "#ffffff", map: rep(wallTex(), 3, 2) }));
    M.woodWall = lam("tikarWoodWall", () => ({ color: "#e8cf9e", map: rep(planks(), 3, 2) }));
    M.greenTrim = lam("tikarGreenTrim", () => ({ color: "#256a4e" }));
    M.dome = lam("tikarDome", () => ({ color: "#2e8a6a" }));
    M.domeDark = lam("tikarDomeDark", () => ({ color: "#1e6a4e" }));
    M.brickMat = lam("tikarBrick", () => ({ color: "#b8705a", map: rep(brick(), 6, 1) }));
    M.roofMat = lam("tikarRoof", () => ({ color: "#9a5238", map: rep(roof("#9a5238"), 6, 2) }));
    M.woodDark = lam("tikarWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("tikarWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("tikarWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("tikarCream", () => ({ color: "#efe4cc" }));
    M.doorMat = lam("tikarDoor", () => ({ color: "#2e6a5a" }));
    M.bamboo = lam("tikarBamboo", () => ({ color: "#c8a85a" }));
    M.leaf = lam("tikarLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("tikarLeafDark", () => ({ color: "#2a5a28" }));
    M.trunk = lam("tikarTrunk", () => ({ color: "#5a4028" }));
    M.stone = lam("tikarStone", () => ({ color: "#9a9284" }));
    M.red = lam("tikarRed", () => ({ color: "#c8322a" }));
    M.white = lam("tikarWhite", () => ({ color: "#f6f2e8" }));
    M.curtain = lam("tikarCurtain", () => ({ color: "#e8c45a" }));
    M.gold = lam("tikarGold", () => ({ color: "#e8c45a" }));

    const box = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 14) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    let seed = 733;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ================= LANTAI: paving teras + rumput tepi =================
    {
      const yard = new THREE.Mesh(quadUp(-4.2, 4.2, -3.9, 3.2, 0), M.paving);
      yard.receiveShadow = true; R.add(yard);
      for (const sx of [-1, 1]) {
        const gr = new THREE.Mesh(quadUp(sx < 0 ? -4.2 : 2.0, sx < 0 ? -2.0 : 4.2, -3.9, 1.6, 0.012), M.grass);
        gr.receiveShadow = true; R.add(gr);
      }
    }

    // ================= FASAD MUSHOLLA / RUANG PENGAJIAN =================
    {
      box(M.wall, 8.4, 3.3, 0.18, 0, 1.65, -3.94);
      box(M.greenTrim, 8.4, 0.55, 0.06, 0, 0.275, -3.83);                  // lis hijau bawah
      box(M.brickMat, 8.4, 0.3, 0.06, 0, 0.15, -3.82);                      // bata pondasi
      box(M.woodDark, 8.4, 0.1, 0.08, 0, 3.32, -3.82);
      box(M.greenTrim, 8.4, 0.16, 0.07, 0, 3.14, -3.82);                    // lis atas
      const roofM = box(M.roofMat, 8.8, 0.1, 2.0, 0, 3.95, -3.75);
      roofM.rotation.x = 0.42;
      const roofB = box(M.roofMat, 8.8, 0.1, 1.6, 0, 4.12, -4.55);
      roofB.rotation.x = -0.42;
      box(M.woodDark, 8.8, 0.12, 0.18, 0, 4.32, -4.18);
      // teras: lantai + plafon + pilar (pilar jauh dari wajah utama)
      box(M.stone, 8.4, 0.09, 1.05, 0, 0.045, -3.32);
      box(M.woodLight, 8.4, 0.08, 1.15, 0, 3.08, -3.3);
      for (const px of [-3.1, -2.05, -1.32, 1.62, 2.35, 3.1]) {
        cyl(M.cream, 0.085, 0.1, 3.0, px, 1.55, -3.02, R, 12);
        box(M.greenTrim, 0.26, 0.5, 0.26, px, 0.28, -3.02);
        box(M.woodDark, 0.24, 0.09, 0.24, px, 3.0, -3.02);
      }
      // lampu gantung hangat (glow, tanpa tulisan)
      for (const lx of [-1.55, 0, 1.55]) {
        cyl(M.woodDark, 0.014, 0.014, 0.3, lx, 2.92, -3.28, R, 6);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), emissive(1.35, 1.05, 0.6));
        bulb.position.set(lx, 2.72, -3.28); bulb.layers.set(NOINK); R.add(bulb);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),
          color: new THREE.Color(1.2, 0.95, 0.55), fog: false, depthWrite: false,
          transparent: true, blending: THREE.AdditiveBlending, opacity: 0.35 }));
        glow.position.set(lx, 2.72, -3.26); glow.scale.setScalar(0.4); glow.layers.set(NOINK);
        R.add(glow); this.lampGlows.push(glow);
      }
      // jendela lengkung kiri: cahaya hangat + tirai + pot bunga di kusen
      for (const wx of [-1.72, -0.62]) {
        box(M.greenTrim, 0.66, 1.54, 0.08, wx, 2.02, -3.84);
        const arch = new THREE.Mesh(new THREE.CircleGeometry(0.33, 24, 0, Math.PI),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.88, 0.62, 0.34), fog: false }));
        arch.position.set(wx, 2.66, -3.79); arch.layers.set(NOINK); R.add(arch);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.28),
          new THREE.MeshBasicMaterial({ map: ctex("tikarWin" + wx, 160, 256, (g) => {
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, "#f0c478"); gr.addColorStop(1, "#c87a3a");
            g.fillStyle = gr; g.fillRect(0, 0, 160, 256);
            g.fillStyle = "rgba(122,72,32,0.8)";
            g.beginPath(); g.ellipse(24, 256, 76, 56, 0, Math.PI, 0); g.fill();
            g.beginPath(); g.ellipse(142, 256, 68, 70, 0, Math.PI, 0); g.fill();
          }) }));
        gl.position.set(wx, 2.02, -3.79); gl.layers.set(NOINK); R.add(gl);
        box(M.greenTrim, 0.04, 1.28, 0.04, wx, 2.02, -3.77);
        box(M.greenTrim, 0.54, 0.04, 0.04, wx, 2.02, -3.77);
        for (const sx of [-1, 1]) box(M.curtain, 0.13, 1.2, 0.05, wx + sx * 0.36, 2.04, -3.75);
        box(M.woodMid, 0.84, 0.06, 0.22, wx, 1.22, -3.78);
      }
      cyl(M.red, 0.09, 0.065, 0.15, -1.98, 1.33, -3.76, R, 10);
      const bushW = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.leaf);
      bushW.position.set(-1.98, 1.5, -3.76); bushW.scale.y = 0.75; bushW.castShadow = true; R.add(bushW);
      // rak mukena dinding kecil di kiri: papan + tumpukan kain warna
      box(M.woodMid, 0.72, 0.05, 0.24, -1.72, 1.06, -3.7);
      for (let cI = 0; cI < 3; cI++) {
        const cols = ["#f2e8d0", "#b8cce0", "#e8c8d8"];
        const fold = box(lam("tikarMukena" + cI, () => ({ color: cols[cI] })),
          0.19, 0.14, 0.19, -1.94 + cI * 0.22, 1.16, -3.7);
        fold.rotation.y = (cI - 1) * 0.07;
      }
    }

    // ================= PINTU LENGKUNG KANAN (ibu muda masuk) =================
    {
      const dx = DOOR_X;
      box(M.greenTrim, 0.13, 2.56, 0.1, dx - 0.42, 1.36, -3.84);
      box(M.greenTrim, 0.13, 2.56, 0.1, dx + 0.42, 1.36, -3.84);
      box(M.greenTrim, 0.97, 0.14, 0.1, dx, 2.6, -3.84);
      const archTop = new THREE.Mesh(new THREE.CircleGeometry(0.44, 24, 0, Math.PI), M.greenTrim);
      archTop.position.set(dx, 2.64, -3.85); R.add(archTop);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 2.42),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.33, 0.22), fog: false }));
      inner.position.set(dx, 1.3, -3.83); inner.layers.set(NOINK); R.add(inner);
      const innerArch = new THREE.Mesh(new THREE.CircleGeometry(0.37, 24, 0, Math.PI),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 0.33, 0.22), fog: false }));
      innerArch.position.set(dx, 2.51, -3.83); innerArch.layers.set(NOINK); R.add(innerArch);
      box(M.woodMid, 0.34, 2.3, 0.04, dx - 0.52, 1.24, -3.8);
      box(M.woodMid, 0.34, 2.3, 0.04, dx + 0.52, 1.24, -3.8);
      box(M.woodDark, 0.22, 0.7, 0.03, dx - 0.52, 1.72, -3.77);
      box(M.woodDark, 0.22, 0.7, 0.03, dx + 0.52, 1.72, -3.77);
      const innerGlow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24),
        emissive(0.85, 0.68, 0.4, { transparent: true, opacity: 0.5 }));
      innerGlow.position.set(dx, 1.95, -3.82); innerGlow.layers.set(NOINK); R.add(innerGlow);
      box(M.greenTrim, 0.84, 0.02, 0.36, dx, 0.1, -3.58);
      // bedug kecil di samping pintu (penanda musholla kampung)
      const drum = cyl(M.woodMid, 0.2, 0.2, 0.5, 1.78, 0.6, -3.45, R, 16);
      drum.rotation.z = Math.PI / 2;
      for (const sx of [-1, 1]) {
        const skin = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16), M.cream);
        skin.position.set(1.78 + sx * 0.26, 0.6, -3.45);
        skin.rotation.y = sx * Math.PI / 2; R.add(skin);
        box(M.woodDark, 0.06, 0.48, 0.06, 1.78 + sx * 0.19, 0.24, -3.45);
      }
    }

    // ================= PANGGUNG PENGAJIAN + BALE ANYAM =================
    this.stageGroup = new THREE.Group(); R.add(this.stageGroup);
    this.baleGroup = new THREE.Group(); R.add(this.baleGroup);
    {
      const SG = this.stageGroup;
      // panggung kayu rendah: permukaan + lis + kaki + tangga kecil kanan
      box(M.woodLight, 2.7, 0.07, 1.25, 0, STAGE_TOP - 0.035, -2.28, SG);
      box(M.woodMid, 2.78, 0.06, 1.33, 0, STAGE_TOP - 0.1, -2.28, SG);
      for (const ox of [-1.26, -0.42, 0.42, 1.26]) for (const oz of [-2.82, -1.74])
        box(M.woodDark, 0.09, STAGE_TOP - 0.07, 0.09, ox, (STAGE_TOP - 0.07) / 2, oz, SG);
      box(M.woodMid, 0.56, 0.09, 0.34, 1.02, 0.16, -1.52, SG);            // anak tangga
      box(M.woodDark, 0.56, 0.05, 0.38, 1.02, 0.05, -1.44, SG);
      // meja teh kecil di ujung kiri panggung: teko + gelas (di samping tokoh)
      box(M.woodMid, 0.52, 0.05, 0.4, -0.98, STAGE_TOP + 0.3, -2.62, SG);
      for (const ox of [-0.22, 0.22]) for (const oz of [-0.15, 0.15])
        box(M.woodDark, 0.05, 0.3, 0.05, -0.98 + ox, STAGE_TOP + 0.15, -2.62 + oz, SG);
      const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10),
        lam("tikarTeko", () => ({ color: "#3e7a5a" })));
      teapot.position.set(-1.06, STAGE_TOP + 0.41, -2.62); teapot.scale.y = 0.82;
      teapot.castShadow = true; SG.add(teapot);
      cyl(M.woodDark, 0.025, 0.025, 0.07, -1.06, STAGE_TOP + 0.52, -2.62, SG, 8);
      for (const gx of [-0.86, -0.76]) {
        cyl(M.cream, 0.04, 0.032, 0.09, gx, STAGE_TOP + 0.37, -2.56, SG, 10);
        cyl(lam("tikarTeh", () => ({ color: "#b8763e" })), 0.034, 0.034, 0.012, gx, STAGE_TOP + 0.415, -2.56, SG, 10);
      }
      // bantal duduk kecil penanda ujung tikar yang selalu kosong
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.27),
        lam("tikarBantal", () => ({ color: "#8a4a6a" })));
      pillow.position.set(0.7, TIKAR_Y + 0.055, -2.06); pillow.rotation.y = -0.12;
      pillow.castShadow = true; pillow.receiveShadow = true; SG.add(pillow);
      const pillowTrim = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.03, 0.28),
        lam("tikarBantalLis", () => ({ color: "#e8c45a" })));
      pillowTrim.position.set(0.7, TIKAR_Y + 0.02, -2.06); pillowTrim.rotation.y = -0.12; SG.add(pillowTrim);

      // bale anyam kilas balik (shot 2+7): meja rendah + gulungan daun pandan
      const [bx, , bz] = BALE_POS, BG = this.baleGroup;
      box(M.woodLight, 1.5, 0.07, 0.72, bx, BALE_TOP - 0.035, bz, BG);
      box(M.woodMid, 1.4, 0.05, 0.62, bx, BALE_TOP - 0.1, bz, BG);
      for (const ox of [-0.66, 0.66]) for (const oz of [-0.28, 0.28])
        box(M.woodDark, 0.07, BALE_TOP - 0.07, 0.07, bx + ox, (BALE_TOP - 0.07) / 2, bz + oz, BG);
      // ikat daun pandan hijau segar di ujung bale + helai lepas
      for (let i = 0; i < 7; i++) {
        const strip = box(lam("tikarPandan" + i, () => ({ color: i % 2 ? "#3e8a4a" : "#57a85e" })),
          0.5, 0.012, 0.045, bx - 0.52, BALE_TOP + 0.02 + i * 0.013, bz + 0.2, BG);
        strip.rotation.y = 0.16 + (i - 3) * 0.03;
      }
      const bundleTie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 18),
        lam("tikarTali", () => ({ color: "#c8a85a" })));
      bundleTie.position.set(bx - 0.52, BALE_TOP + 0.06, bz + 0.2);
      bundleTie.rotation.y = Math.PI / 2; BG.add(bundleTie);
      // keranjang anyam di lantai samping bale
      cyl(lam("tikarKeranjang", () => ({ color: "#b88a4e" })), 0.2, 0.15, 0.3, -0.94, 0.15, -2.1, BG, 14);
      for (let i = 0; i < 5; i++) {
        const leaf = box(lam("tikarDaun" + i, () => ({ color: "#4a9a52" })),
          0.045, 0.3, 0.012, -0.94 + (i - 2) * 0.05, 0.36, -2.1, BG);
        leaf.rotation.z = (i - 2) * 0.16;
      }
    }

    // ================= PAGAR BAMBU TEPI + POHON + SEMAK + SANDAL =================
    {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const px = side * (1.34 + i * 0.24);
          cyl(M.bamboo, 0.028, 0.032, 0.86, px, 0.43, -1.3, R, 8);
        }
        const rail1 = cyl(M.bamboo, 0.022, 0.022, 1.15, side * 1.82, 0.74, -1.3, R, 8);
        rail1.rotation.z = Math.PI / 2;
        const rail2 = cyl(M.bamboo, 0.022, 0.022, 1.15, side * 1.82, 0.36, -1.3, R, 8);
        rail2.rotation.z = Math.PI / 2;
      }
      const tree = (tx: number, tz: number, s: number) => {
        const trunk = cyl(M.trunk, 0.11 * s, 0.17 * s, 1.7 * s, tx, 0.85 * s, tz, R, 10);
        trunk.rotation.z = 0.06;
        for (const [ox, oy, r] of [[0, 2.15, 0.85], [-0.55, 1.8, 0.6], [0.55, 1.85, 0.62], [0.1, 2.6, 0.6]] as const) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), rnd() < 0.5 ? M.leaf : M.leafDark);
          c.position.set(tx + ox * s, oy * s, tz); c.scale.y = 0.82; c.castShadow = true; R.add(c);
        }
      };
      tree(-2.55, -3.35, 0.92);
      tree(2.55, -3.3, 0.8);
      for (const [px, pz, s] of [[-1.5, -2.1, 0.66], [1.52, -2.15, 0.66], [-1.74, -3.0, 0.6], [1.8, -3.05, 0.6]] as const) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), M.leafDark);
        bush.position.set(px, 0.34 * s, pz); bush.scale.y = 0.72; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 5; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? M.curtain : M.red);
          fl.position.set(px + (rnd() - 0.5) * 0.65 * s, 0.34 * s + (rnd() - 0.2) * 0.3 * s, pz + 0.32 * s); R.add(fl);
        }
      }
      for (const px of [-1.52, 1.52]) {
        cyl(M.red, 0.17, 0.12, 0.28, px, 0.23, -2.9, R, 12);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), M.leaf);
        bush.position.set(px, 0.55, -2.9); bush.scale.y = 0.8; bush.castShadow = true; R.add(bush);
      }
      // sandal jamaah di tepi panggung (detail cerita, rendah)
      for (const [sx, sz, c] of [[-1.14, -1.42, "#7a4a2a"], [1.18, -1.44, "#2e5a6a"]] as const) {
        const sm = lam("tikarSandal" + c, () => ({ color: c }));
        for (const ox of [-0.07, 0.07]) {
          const s = box(sm, 0.09, 0.025, 0.26, sx + ox, 0.018, sz);
          s.rotation.y = ox * 1.4;
        }
      }
      // genangan hujan di depan pintu (muncul bersama hujan shot 5-6)
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24),
        new THREE.MeshBasicMaterial({ color: "#7a9ab8", transparent: true, opacity: 0.4, depthWrite: false }));
      puddle.rotation.x = -Math.PI / 2; puddle.position.set(0.95, 0.016, -1.62);
      puddle.scale.set(1, 0.55, 1); puddle.layers.set(NOINK); R.add(puddle);
    }

    // ================= TIKAR PANDAN HERO =================
    {
      this.tikar = new THREE.Group();
      const tikarMat = new THREE.MeshBasicMaterial({ map: tikarTex(), side: THREE.DoubleSide });
      // bidang utama tergelar (2,3 x 1,02 m) di atas panggung
      this.tikarFlat = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.028, 1.02), tikarMat);
      this.tikarFlat.castShadow = true; this.tikarFlat.receiveShadow = true;
      this.tikar.add(this.tikarFlat);
      // ujung kanan melengkung (curl) yang merata saat digelar shot 1:
      // engsel di tepi kanan bidang utama, flap anyaman terangkat
      this.tikarCurl = new THREE.Group();
      this.tikarCurl.position.set(0, 0.01, 0.51);
      const curlMesh = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.024, 0.3), tikarMat);
      curlMesh.position.set(0, 0.012, 0.15); curlMesh.castShadow = true;
      this.tikarCurl.add(curlMesh);
      const curlRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.95, 14), tikarMat);
      curlRoll.rotation.z = Math.PI / 2; curlRoll.position.set(0, 0.05, 0.3);
      curlRoll.castShadow = true; this.tikarCurl.add(curlRoll);
      this.tikar.add(this.tikarCurl);
      R.add(this.tikar);
      // denyut tepukan di ujung kosong (shot 6) + cahaya hangat lembut di tikar
      this.patRing = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.17, 32),
        new THREE.MeshBasicMaterial({ color: "#ffe9b0", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      this.patRing.rotation.x = -Math.PI / 2;
      this.patRing.position.set(0.14, TIKAR_Y + 0.03, -2.02);
      this.patRing.layers.set(NOINK); R.add(this.patRing);
      this.tikarGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.2),
        new THREE.MeshBasicMaterial({ map: discTex(), color: new THREE.Color(1.1, 0.85, 0.45),
          transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.tikarGlow.rotation.x = -Math.PI / 2;
      this.tikarGlow.position.set(0, TIKAR_Y + 0.025, -2.24);
      this.tikarGlow.layers.set(NOINK); R.add(this.tikarGlow);
    }

    // ================= HUJAN (shot 5 deras, mereda shot 6) =================
    {
      const N = 420; this.rainBase = new Float32Array(N * 3);
      let s6 = 9176; const r6 = () => (s6 = (s6 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.rainBase[i * 3] = 0.1 + r6() * 2.3;
        this.rainBase[i * 3 + 1] = r6() * 3.4;
        this.rainBase[i * 3 + 2] = -3.2 + r6() * 2.4;
      }
      this.rainMat = new THREE.PointsMaterial({ color: "#bcd8f0", size: 0.02, transparent: true, opacity: 0, depthWrite: false });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      this.rain = new THREE.Points(geo, this.rainMat);
      this.rain.frustumCulled = false; this.rain.layers.set(NOINK); R.add(this.rain);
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
    for (const glow of this.lampGlows)
      (glow.material as THREE.SpriteMaterial).opacity = lightKey === "dawn" || lightKey === "golden" ? 0.28 : 0.1;

    const kilas = id === 2 || id === 7;
    this.baleGroup.visible = kilas;        // bale anyam hanya kilas balik
    this.stageGroup.visible = !kilas;      // panggung pengajian shot lain
    // ---- tikar pandan hero: tergelar di panggung / setengah anyaman di bale ----
    const ts = tikarState(id, f);
    if (ts.mode === "weave") {
      // miring di atas bale menghadap kamera, tangan menganyam di atasnya
      this.tikar.position.set(BALE_POS[0], BALE_TOP + 0.03, BALE_POS[2] + 0.04);
      this.tikar.rotation.set(-0.18, 0, 0.02);
      this.tikar.scale.setScalar(0.6);
      this.tikarCurl.visible = false;
    } else {
      this.tikar.position.set(-0.02, TIKAR_Y, -2.24);
      this.tikar.rotation.set(0, 0.015, 0);
      this.tikar.scale.setScalar(1);
      // curl ujung kanan merata perlahan saat digelar (shot 1), lalu rata
      this.tikarCurl.visible = ts.curl > 0.02;
      this.tikarCurl.rotation.x = -ts.curl * 0.95;
    }
    this.patRing.visible = ts.pat > 0.02;
    if (this.patRing.visible) {
      const pr = 0.7 + ts.pat * 0.7;
      this.patRing.scale.set(pr, pr, 1);
      (this.patRing.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - ts.pat * 0.6);
    }
    (this.tikarGlow.material as THREE.MeshBasicMaterial).opacity = 0.16 * ts.glow;
    this.tikarGlow.visible = !kilas;
    // ---- hujan shot 5-6 ----
    const rainK = rainLevel(id, f);
    this.rainMat.opacity = 0.55 * rainK;
    this.rain.visible = rainK > 0.02;
    if (this.rain.visible) {
      const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 420; i++) {
        const bx = this.rainBase[i * 3], by = this.rainBase[i * 3 + 1], bz = this.rainBase[i * 3 + 2];
        const fall = ((by - t * 2.6) % 3.4 + 3.4) % 3.4;
        pos.setXYZ(i, bx + fall * 0.06, 0.1 + fall, bz);
      }
      pos.needsUpdate = true;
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
    const stages = [stageNenek(id, t, f, camInfo), stageDarmi(id, t, f, camInfo),
      stageIbu(id, t, f, camInfo), stageCrowd(id, t, f, camInfo)];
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
