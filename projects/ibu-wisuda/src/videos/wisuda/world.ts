// Dunia three.js "Ibu dan Foto Wisuda yang Belum Terpasang":
// ruang tamu rumah kontrakan kecil menghadap kamera — deretan BINGKAI FOTO
// keluarga abstrak di dinding dengan SATU tempat kosong di tengah (bekas paku
// + bayangan bekas bingkai), BINGKAI FOTO WISUDA HERO (foto abstrak toga,
// tanpa tulisan) disimpan terbungkus kain di laci bufet, jendela musim di
// kiri, pintu kanan, meja teh di samping ibu, bak cucian + gelang emas
// (kilas balik), lampu gantung, rak, tanaman foreground, debu cahaya + uap.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: furnitur di samping/belakang kartu (tidak membelah badan),
// bingkai hero selalu ditopang tangan/laci/dinding+paku (tidak melayang),
// kaki di lantai papan.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, lampLevel, rainLevel, leafLevel, doorOpen, drawerOpen,
  shotU, smooth, FRAME_WALL, BUFET_POS, BASIN_POS, TABLE_POS, LAMP_POS, DOOR_X,
  dimasPos, frameState,
} from "./story";
import { Pool, Actor, Fx, stageIbu, stageDimas, stageCrowd } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("wisDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("wisMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("wisWall", 512, 512, (g, r) => {
  g.fillStyle = "#e8d5ae"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(175,145,100,0.13)" : "rgba(255,248,228,0.15)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
  // pola bunga dinding samar (tanpa tulisan)
  for (let i = 0; i < 26; i++) {
    const x = r() * 512, y = r() * 512;
    g.fillStyle = "rgba(190,120,90,0.20)";
    for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.26) * 7, y + Math.sin(k * 1.26) * 7, 5, 8, k * 1.26, 0, 7); g.fill(); }
    g.fillStyle = "rgba(220,180,90,0.35)"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
  }
});
/** Foto keluarga ABSTRAK (tanpa tulisan): latar langit/taman + figur-figur
 *  bulat sederhana; variasi warna/figur per bingkai galeri dinding. */
const familyTex = (key: string, sky: string, ground: string, figs: [number, string, number][]) =>
  ctex(key, 320, 400, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 400);
    gr.addColorStop(0, sky); gr.addColorStop(1, "#f2e4bc");
    g.fillStyle = gr; g.fillRect(0, 0, 320, 400);
    g.fillStyle = "#f6d878"; g.beginPath(); g.arc(268, 62, 30, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.9)";
    g.beginPath(); g.ellipse(70, 66, 44, 17, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(112, 78, 32, 13, 0, 0, 7); g.fill();
    g.fillStyle = ground; g.beginPath(); g.ellipse(160, 430, 260, 130, 0, Math.PI, 0); g.fill();
    for (const [cx, col, sc] of figs) {
      g.fillStyle = col; g.beginPath(); g.ellipse(cx, 400 - 72 * sc, 34 * sc, 64 * sc, 0, 0, 7); g.fill();
      g.fillStyle = "#f2c49a"; g.beginPath(); g.arc(cx, 400 - 162 * sc, 29 * sc, 0, 7); g.fill();
      g.fillStyle = "#2a1a12"; g.beginPath(); g.ellipse(cx, 400 - 178 * sc, 31 * sc, 17 * sc, 0, Math.PI, 0); g.fill();
    }
  });
/** Foto wisuda HERO abstrak (tanpa tulisan): Dimas bertoga hitam + topi
 *  mortarboard + selempang emas memegang gulungan ijazah, latar biru studio. */
const gradTex = () => ctex("wisGradPhoto", 384, 480, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 480);
  gr.addColorStop(0, "#7ab0d8"); gr.addColorStop(0.7, "#b8d8ec"); gr.addColorStop(1, "#e8dcbc");
  g.fillStyle = gr; g.fillRect(0, 0, 384, 480);
  g.fillStyle = "rgba(255,255,255,0.55)";
  for (const [x, y, r] of [[52, 70, 30], [330, 96, 24], [300, 46, 16]] as const) {
    g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.55, 0, 0, 7); g.fill();
  }
  // gedung kampus abstrak jauh
  g.fillStyle = "rgba(120,90,70,0.5)"; g.fillRect(18, 300, 84, 120); g.fillRect(288, 288, 78, 132);
  g.fillStyle = "rgba(90,60,44,0.55)";
  g.beginPath(); g.moveTo(10, 302); g.lineTo(60, 268); g.lineTo(110, 302); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(280, 290); g.lineTo(327, 256); g.lineTo(374, 290); g.closePath(); g.fill();
  g.fillStyle = "#8ab86a"; g.fillRect(0, 420, 384, 60);
  // figur wisuda tengah
  g.fillStyle = "#23232c"; g.beginPath(); g.ellipse(192, 480, 96, 150, 0, Math.PI, 0); g.fill(); // toga
  g.fillStyle = "#e8c45a";
  g.beginPath(); g.moveTo(158, 330); g.lineTo(192, 330); g.lineTo(226, 470); g.lineTo(192, 470); g.closePath(); g.fill();
  g.fillStyle = "#c89a3a";
  g.beginPath(); g.moveTo(192, 330); g.lineTo(226, 330); g.lineTo(192, 470); g.lineTo(158, 470); g.closePath(); g.fill();
  g.fillStyle = "#f2c49a"; g.beginPath(); g.arc(192, 252, 58, 0, 7); g.fill(); // wajah
  g.fillStyle = "#2a1a12";
  g.beginPath(); g.ellipse(170, 246, 8, 11, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(214, 246, 8, 11, 0, 0, 7); g.fill();
  g.strokeStyle = "#2a1a12"; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.ellipse(192, 268, 22, 14, 0, 0.25, Math.PI - 0.25); g.stroke(); // senyum
  g.fillStyle = "rgba(232,120,90,0.4)";
  g.beginPath(); g.ellipse(146, 272, 13, 8, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(238, 272, 13, 8, 0, 0, 7); g.fill();
  // topi mortarboard + kuncir emas
  g.fillStyle = "#1c1c24";
  g.beginPath(); g.moveTo(96, 196); g.lineTo(192, 152); g.lineTo(288, 196); g.lineTo(192, 238); g.closePath(); g.fill();
  g.fillRect(150, 210, 84, 34);
  g.strokeStyle = "#e8c45a"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(288, 196); g.lineTo(296, 262); g.stroke();
  g.fillStyle = "#e8c45a"; g.beginPath(); g.ellipse(297, 276, 10, 17, 0, 0, 7); g.fill();
  // gulungan ijazah putih berpita merah di tangan
  g.save(); g.translate(268, 398); g.rotate(-0.5);
  g.fillStyle = "#fdf8ec"; g.fillRect(-16, -58, 32, 116);
  g.fillStyle = "#e8dcc0"; g.beginPath(); g.ellipse(0, -58, 16, 7, 0, 0, 7); g.fill();
  g.fillStyle = "#c8322a"; g.fillRect(-16, -8, 32, 16);
  g.restore();
  g.fillStyle = "#f2c49a"; g.beginPath(); g.arc(252, 428, 17, 0, 7); g.fill();
});
/** Pemandangan luar jendela: langit, bukit, pohon, rumah jauh (ditint per musim). */
const windowTex = () => ctex("wisWindow", 384, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "#a8d4f0"); gr.addColorStop(0.55, "#d8ecf4"); gr.addColorStop(1, "#f2e4bc");
  g.fillStyle = gr; g.fillRect(0, 0, 384, 512);
  g.fillStyle = "#f6d878"; g.beginPath(); g.arc(300, 92, 40, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,0.9)";
  for (const [x, y, s] of [[80, 80, 1], [200, 130, 0.7], [320, 180, 0.8]] as const) {
    g.beginPath(); g.ellipse(x, y, 46 * s, 18 * s, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + 34 * s, y + 6 * s, 34 * s, 14 * s, 0, 0, 7); g.fill();
  }
  g.fillStyle = "#7aa86a"; g.beginPath(); g.ellipse(40, 470, 260, 130, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#5a8a52"; g.beginPath(); g.ellipse(360, 500, 280, 150, 0, Math.PI, 0); g.fill();
  // rumah tetangga jauh
  g.fillStyle = "#e8d8b8"; g.fillRect(236, 330, 92, 66);
  g.fillStyle = "#a85a3e"; g.beginPath(); g.moveTo(226, 332); g.lineTo(282, 292); g.lineTo(338, 332); g.closePath(); g.fill();
  g.fillStyle = "#f6c86a"; g.fillRect(258, 350, 20, 24); g.fillRect(292, 350, 20, 24);
  // pohon besar kiri
  g.fillStyle = "#5a4028"; g.fillRect(66, 300, 16, 130);
  g.fillStyle = "#3e7a3a";
  for (const [x, y, r] of [[74, 250, 74], [26, 300, 48], [124, 296, 52], [74, 196, 50]] as const) {
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.fillStyle = "#e88a3e";
  for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(20 + (i * 53) % 130, 190 + (i * 37) % 150, 5, 0, 7); g.fill(); }
  g.fillStyle = "#8ab86a"; g.fillRect(0, 452, 384, 60);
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
  private lampBulbMat: THREE.MeshBasicMaterial;
  private lampGlow: THREE.Sprite; private lampLight: THREE.PointLight;
  private fillLight: THREE.PointLight;
  private windowMat: THREE.MeshBasicMaterial;
  private moon: THREE.Sprite;
  private shaftMat: THREE.MeshBasicMaterial;
  private gradPhotoMat: THREE.MeshBasicMaterial;
  private heroFrame: THREE.Group; private wrapMat: THREE.MeshBasicMaterial;
  private drawerGroup: THREE.Group; private basinGroup: THREE.Group; private bracelet: THREE.Group;
  private doorGroup: THREE.Group; private doorGlowMat: THREE.MeshBasicMaterial;
  private bag: THREE.Group;
  private rain: THREE.Points; private rainMat: THREE.PointsMaterial; private rainBase: Float32Array;
  private leaves: THREE.Points; private leafMat: THREE.PointsMaterial; private leafBase: Float32Array;
  private motes: THREE.Points; private moteBase: Float32Array; private moteMat: THREE.PointsMaterial;
  private steam: THREE.Points; private steamBase: Float32Array; private steamMat: THREE.PointsMaterial;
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

    M.floor = lam("wisFloor", () => ({ color: "#a87e50", map: rep(planks(), 5, 3) }));
    M.wall = lam("wisWallMat", () => ({ color: "#f2e2c0", map: rep(wallTex(), 3, 2) }));
    M.wallSide = lam("wisWallSide", () => ({ color: "#e2cda2", map: rep(wallTex(), 2, 2) }));
    M.brickMat = lam("wisBrick", () => ({ color: "#b8705a", map: rep(brick(), 5, 1) }));
    M.woodDark = lam("wisWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("wisWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("wisWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("wisCream", () => ({ color: "#efe4cc" }));
    M.redCloth = lam("wisRed", () => ({ color: "#a8323a" }));
    M.goldCloth = lam("wisGold", () => ({ color: "#e0b84e" }));
    M.teal = lam("wisTeal", () => ({ color: "#2e7a8a" }));
    M.green = lam("wisGreen", () => ({ color: "#3e7a5a" }));
    M.curtain = lam("wisCurtain", () => ({ color: "#c86a8a" }));
    M.doorMat = lam("wisDoor", () => ({ color: "#3e6a5a" }));
    M.iron = lam("wisIron", () => ({ color: "#3a3a42" }));
    M.leaf = lam("wisLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("wisLeafDark", () => ({ color: "#2a5a28" }));
    M.stone = lam("wisStone", () => ({ color: "#9a9284" }));
    M.rug = lam("wisRug", () => ({ color: "#9a4a4a" }));
    M.bagMat = lam("wisBag", () => ({ color: "#5a6a8a" }));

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

    // ================= RUANGAN: lantai, karpet, dinding, langit-langit =================
    {
      const fl = new THREE.Mesh(quadUp(-3.6, 3.6, -3.5, 2.6, 0), M.floor);
      fl.receiveShadow = true; R.add(fl);
      const rug = new THREE.Mesh(new THREE.CircleGeometry(1.15, 36), M.rug);
      rug.rotation.x = -Math.PI / 2; rug.position.set(-0.15, 0.012, -1.95); rug.scale.set(1.25, 0.8, 1);
      rug.receiveShadow = true; R.add(rug);
      const rugRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.05, 36), M.goldCloth);
      rugRing.rotation.x = -Math.PI / 2; rugRing.position.set(-0.15, 0.016, -1.95); rugRing.scale.set(1.25, 0.8, 1);
      rugRing.receiveShadow = true; R.add(rugRing);
      box(M.wall, 7.2, 3.7, 0.16, 0, 1.85, -3.53);                              // dinding belakang
      box(M.brickMat, 7.2, 0.42, 0.05, 0, 0.21, -3.43);                        // bata bawah
      box(M.woodDark, 7.2, 0.09, 0.06, 0, 0.46, -3.43);                        // lis dinding
      for (const sx of [-1, 1]) box(M.wallSide, 0.16, 3.7, 6.2, sx * 2.85, 1.85, -0.5); // dinding sisi
      box(M.woodLight, 7.2, 0.1, 6.4, 0, 3.62, -0.5);                          // langit-langit papan
      for (const bz of [-3.1, -1.7, -0.3]) box(M.woodDark, 7.2, 0.16, 0.14, 0, 3.48, bz); // balok
    }

    // ================= JENDELA MUSIM (kiri) =================
    {
      const wx = -1.58, wy = 2.02;
      box(M.woodDark, 1.18, 1.62, 0.09, wx, wy, -3.44);
      this.windowMat = new THREE.MeshBasicMaterial({ map: windowTex() });
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.46), this.windowMat);
      win.position.set(wx, wy, -3.39); win.layers.set(NOINK); R.add(win);
      box(M.woodDark, 0.05, 1.46, 0.04, wx, wy, -3.37);
      box(M.woodDark, 1.02, 0.05, 0.04, wx, wy, -3.37);
      for (const sx of [-1, 1]) {
        const cur = box(M.curtain, 0.17, 1.58, 0.06, wx + sx * 0.55, wy + 0.02, -3.34);
        cur.rotation.z = sx * 0.05;
        box(M.goldCloth, 0.19, 0.07, 0.07, wx + sx * 0.55, wy - 0.72, -3.34);
      }
      box(M.woodMid, 1.34, 0.07, 0.3, wx, wy - 0.85, -3.36);                   // ambang
      cyl(M.redCloth, 0.11, 0.08, 0.17, wx - 0.38, wy - 0.73, -3.34);          // pot bunga ambang
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), M.leaf);
      fl.position.set(wx - 0.38, wy - 0.54, -3.34); fl.scale.y = 0.75; fl.castShadow = true; R.add(fl);
      for (let i = 0; i < 6; i++) {
        const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), i % 2 ? M.goldCloth : M.redCloth);
        f2.position.set(wx - 0.38 + (rnd() - 0.5) * 0.26, wy - 0.5 + rnd() * 0.1, -3.26); R.add(f2);
      }
      this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.4, 1.35, 1.15), fog: false, depthWrite: false, transparent: true, opacity: 0 }));
      this.moon.position.set(wx + 0.3, wy + 0.45, -3.36); this.moon.scale.setScalar(0.34); this.moon.layers.set(NOINK); R.add(this.moon);
      // berkas cahaya jendela (god-ray miring, aditif)
      this.shaftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.95, 0.6), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 3.4), this.shaftMat);
      shaft.position.set(wx + 0.55, 1.35, -2.75); shaft.rotation.set(0.5, 0.25, 0.42);
      shaft.layers.set(NOINK); R.add(shaft);
    }

    // ================= GALERI BINGKAI + TEMPAT KOSONG + BINGKAI HERO =================
    const makeFrame = (w: number, h: number, photoMat: THREE.Material, frameMat: THREE.Material) => {
      const g = new THREE.Group();
      box(frameMat, w + 0.07, h + 0.07, 0.045, 0, 0, -0.025, g);               // papan + bingkai luar
      box(M.cream, w + 0.015, h + 0.015, 0.02, 0, 0, 0.002, g);               // mat putih
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), photoMat);
      photo.position.z = 0.014; photo.layers.set(NOINK); g.add(photo);
      for (const [bx, by, bw, bh] of [[0, h / 2 + 0.018, w + 0.09, 0.055], [0, -h / 2 - 0.018, w + 0.09, 0.055],
        [-w / 2 - 0.018, 0, 0.055, h + 0.09], [w / 2 + 0.018, 0, 0.055, h + 0.09]] as const)
        box(frameMat, bw, bh, 0.06, bx, by, 0.01, g);                          // lis bingkai menonjol
      return g;
    };
    {
      // deretan bingkai keluarga di dinding (kiri + kanan tempat kosong)
      const gallery: [number, number, number, number, THREE.Material, string, string, [number, string, number][]][] = [
        [-0.82, 2.12, 0.46, 0.58, M.woodMid, "#a8d4f0", "#7ab85a", [[110, "#7a3a6e", 1], [200, "#2e5a8a", 0.92]]],
        [-0.78, 1.34, 0.38, 0.46, M.goldCloth, "#f2c8a8", "#8ab86a", [[160, "#a8323a", 1]]],
        [1.14, 2.22, 0.46, 0.58, M.woodDark, "#b8d8e8", "#5a8a52", [[100, "#3e7a5a", 0.95], [185, "#c86a3e", 0.8], [248, "#2e7a8a", 0.62]]],
        [1.18, 1.42, 0.38, 0.46, M.woodMid, "#d8c8ec", "#7aa86a", [[120, "#2e5a8a", 1], [205, "#c86a8a", 0.85]]],
        [-1.62, 2.95, 0.34, 0.42, M.woodDark, "#a8d4f0", "#7ab85a", [[160, "#6a4a2e", 1]]],
      ];
      gallery.forEach(([gx, gy, gw, gh, fm, sky, ground, figs], i) => {
        const fr = makeFrame(gw, gh, new THREE.MeshBasicMaterial({ map: familyTex("wisFam" + i, sky, ground, figs) }), fm);
        fr.position.set(gx, gy, -3.4);
        fr.rotation.z = (i % 2 ? -1 : 1) * 0.008;
        R.add(fr);
        const nail = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), M.iron);
        nail.position.set(gx, gy + gh / 2 + 0.09, -3.42); R.add(nail);
      });
      // TEMPAT KOSONG tengah: bayangan bekas bingkai lebih terang + bekas paku tua
      const ghost = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.98, 0.9, 0.74), transparent: true, opacity: 0.2, fog: false }));
      ghost.position.set(FRAME_WALL[0], FRAME_WALL[1], -3.44); ghost.layers.set(NOINK); R.add(ghost);
      const ghostEdge = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.465, 4),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.72, 0.58, 0.4), transparent: true, opacity: 0.6, fog: false }));
      ghostEdge.position.set(FRAME_WALL[0], FRAME_WALL[1], -3.435);
      ghostEdge.rotation.z = Math.PI / 4; ghostEdge.scale.set(0.82, 1.02, 1);
      ghostEdge.layers.set(NOINK); R.add(ghostEdge);
      const oldNail = cyl(M.iron, 0.014, 0.014, 0.09, FRAME_WALL[0], FRAME_WALL[1] + 0.52, -3.4, R, 8);
      oldNail.rotation.x = Math.PI / 2 - 0.35;                                 // paku tua menonjol miring
      const nailHead = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), M.iron);
      nailHead.position.set(FRAME_WALL[0], FRAME_WALL[1] + 0.545, -3.365); R.add(nailHead);

      // BINGKAI FOTO WISUDA HERO (bergerak: laci -> dada ibu -> dinding)
      this.gradPhotoMat = new THREE.MeshBasicMaterial({ map: gradTex() });
      this.heroFrame = makeFrame(0.58, 0.74, this.gradPhotoMat, M.goldCloth);
      // kain pembungkus krem (memudar saat dibuka shot 7)
      this.wrapMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, fog: false,
        map: ctex("wisWrapCloth", 320, 400, (g, r) => {
          g.fillStyle = "#e8d8ae"; g.fillRect(0, 0, 320, 400);
          for (let i = 0; i < 260; i++) {
            g.fillStyle = r() < 0.5 ? "rgba(180,150,95,0.20)" : "rgba(255,248,225,0.25)";
            g.fillRect(r() * 320, r() * 400, 12 + r() * 26, 4 + r() * 7);
          }
          g.strokeStyle = "rgba(150,115,70,0.55)"; g.lineWidth = 5;
          for (let x = 32; x < 320; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 18, 400); g.stroke(); }
          // pita pengikat silang merah
          g.fillStyle = "#a8323a"; g.fillRect(146, 0, 28, 400); g.fillRect(0, 186, 320, 28);
          g.fillStyle = "#c84a52"; g.beginPath(); g.ellipse(160, 200, 30, 20, 0.5, 0, 7); g.fill();
          g.beginPath(); g.ellipse(160, 200, 30, 20, -0.5, 0, 7); g.fill();
          g.fillStyle = "#8a2830"; g.beginPath(); g.arc(160, 200, 13, 0, 7); g.fill();
        }) });
      const wrap = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.82), this.wrapMat);
      wrap.position.z = 0.045; wrap.layers.set(NOINK); this.heroFrame.add(wrap);
      R.add(this.heroFrame);
    }

    // ================= BUFET BERLACI (penyimpanan bingkai) =================
    {
      const [bx, , bz] = BUFET_POS;
      box(M.woodMid, 1.08, 0.72, 0.46, bx, 0.42, bz);                         // badan bufet
      box(M.woodLight, 1.16, 0.05, 0.52, bx, 0.805, bz);                      // daun atas
      box(M.woodDark, 1.12, 0.07, 0.5, bx, 0.035, bz);                        // plinth bawah
      for (const dx of [-0.28, 0.28]) {                                        // pintu kabinet bawah
        box(M.woodDark, 0.46, 0.34, 0.03, bx + dx, 0.27, bz + 0.24);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), M.goldCloth);
        knob.position.set(bx + dx * 0.35, 0.27, bz + 0.275); R.add(knob);
      }
      // laci atas yang bisa ditarik keluar (+z)
      this.drawerGroup = new THREE.Group();
      this.drawerGroup.position.set(bx, 0, bz);
      box(M.woodDark, 0.94, 0.2, 0.035, 0, 0.66, 0.245, this.drawerGroup);    // muka laci
      box(M.woodLight, 0.86, 0.03, 0.42, 0, 0.575, 0.02, this.drawerGroup);   // dasar laci
      for (const dx of [-0.415, 0.415]) box(M.woodLight, 0.03, 0.16, 0.42, dx, 0.65, 0.02, this.drawerGroup);
      box(M.woodLight, 0.86, 0.16, 0.03, 0, 0.65, -0.19, this.drawerGroup);   // belakang laci
      const pull = cyl(M.goldCloth, 0.016, 0.016, 0.3, 0, 0.66, 0.29, this.drawerGroup, 10);
      pull.rotation.z = Math.PI / 2;
      R.add(this.drawerGroup);
      // vas + bunga kering di atas bufet (samping kiri, jauh dari bingkai)
      cyl(M.teal, 0.055, 0.075, 0.2, bx + 0.44, 0.93, bz - 0.08, R, 12);
      for (let i = 0; i < 5; i++) {
        const bh = 0.3 + (i % 3) * 0.09;
        const stem = cyl(M.leafDark, 0.01, 0.014, bh, bx + 0.44 + (i - 2) * 0.03, 1.0 + bh / 2, bz - 0.08, R, 6);
        stem.rotation.z = (i - 2) * 0.2;
        const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), i % 2 ? M.redCloth : M.goldCloth);
        bud.position.set(bx + 0.44 + (i - 2) * 0.085, 1.04 + bh, bz - 0.08); R.add(bud);
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.leaf);
        leaf.position.set(bx + 0.44 + (i - 2) * 0.06, 1.12 + bh * 0.4, bz - 0.04);
        leaf.scale.set(1.3, 0.55, 0.7); R.add(leaf);
      }
    }

    // ================= BAK CUCIAN + GELANG EMAS (kilas balik shot 2) =================
    {
      this.basinGroup = new THREE.Group();
      const [px, , pz] = BASIN_POS;
      this.basinGroup.position.set(px, 0, pz);
      const basin = cyl(M.teal, 0.42, 0.32, 0.34, 0, 0.17, 0, this.basinGroup, 22);
      basin.scale.z = 0.82;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 28), M.teal);
      rim.rotation.x = Math.PI / 2; rim.position.y = 0.345; rim.scale.set(1, 0.82, 1);
      rim.castShadow = true; this.basinGroup.add(rim);
      const water = cyl(lam("wisWater", () => ({ color: "#a8d4e8" })), 0.39, 0.39, 0.03, 0, 0.32, 0, this.basinGroup, 22);
      water.scale.z = 0.82;
      // tumpukan pakaian warna-warni + busa
      const clothCols = ["#c86a8a", "#7ab8d8", "#e8c45a", "#8ab86a"];
      clothCols.forEach((c, i) => {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(0.15 - i * 0.015, 10, 8),
          lam("wisCloth" + i, () => ({ color: c })));
        cl.position.set(-0.14 + i * 0.1, 0.36 + (i % 2) * 0.05, -0.05 + (i % 3) * 0.07);
        cl.scale.y = 0.55; cl.castShadow = true; this.basinGroup.add(cl);
      });
      for (let i = 0; i < 9; i++) {
        const bub = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (i % 3) * 0.014, 8, 6), M.cream);
        bub.position.set(-0.28 + (i * 37 % 56) / 100, 0.42 + (i % 2) * 0.04, -0.14 + (i * 23 % 28) / 100);
        this.basinGroup.add(bub);
      }
      // ember + gayung di samping bak
      cyl(M.redCloth, 0.17, 0.13, 0.3, 0.58, 0.15, 0.12, this.basinGroup, 16);
      cyl(lam("wisWater2", () => ({ color: "#a8d4e8" })), 0.155, 0.155, 0.02, 0.58, 0.29, 0.12, this.basinGroup, 16);
      const dipper = cyl(M.goldCloth, 0.07, 0.055, 0.09, 0.58, 0.36, 0.12, this.basinGroup, 12);
      dipper.rotation.z = 0.5;
      // tumpukan pakaian bersih terlipat di bangku kecil kiri bak
      box(M.woodMid, 0.44, 0.05, 0.34, -1.02, 0.34, 0.3, this.basinGroup);
      for (const dx of [-0.18, 0.18]) for (const dz of [-0.12, 0.12])
        box(M.woodDark, 0.045, 0.34, 0.045, -1.02 + dx, 0.17, 0.3 + dz, this.basinGroup);
      clothCols.forEach((c, i) => {
        box(lam("wisFold" + i, () => ({ color: c })), 0.34, 0.055, 0.26, -1.02, 0.395 + i * 0.057, 0.3, this.basinGroup);
      });
      this.basinGroup.visible = false;
      R.add(this.basinGroup);
      // gelang emas terakhir di atas meja teh (akan dijual, shot 2 saja)
      this.bracelet = new THREE.Group();
      this.bracelet.position.set(TABLE_POS[0] + 0.3, 0.72, TABLE_POS[2] + 0.26);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 10, 28),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.12, 0.86, 0.3), fog: false }));
      band.rotation.x = -0.35; band.layers.set(NOINK); this.bracelet.add(band);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.32, 0.28), fog: false }));
      gem.position.set(0.06, 0.035, 0.05); gem.layers.set(NOINK); this.bracelet.add(gem);
      this.bracelet.visible = false;
      R.add(this.bracelet);
    }

    // ================= PINTU KANAN =================
    {
      box(M.woodDark, 1.06, 2.42, 0.1, DOOR_X, 1.21, -3.46);
      this.doorGlowMat = emissive(0.35, 0.42, 0.55);
      const opening = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.28), this.doorGlowMat);
      opening.position.set(DOOR_X, 1.14, -3.44); opening.layers.set(NOINK); R.add(opening);
      this.doorGroup = new THREE.Group();
      this.doorGroup.position.set(DOOR_X - 0.46, 0, -3.4);
      box(M.doorMat, 0.92, 2.28, 0.07, 0.46, 1.14, 0, this.doorGroup);
      box(M.woodDark, 0.62, 0.78, 0.03, 0.46, 1.68, 0.045, this.doorGroup);
      box(M.woodDark, 0.62, 0.78, 0.03, 0.46, 0.62, 0.045, this.doorGroup);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.goldCloth);
      knob.position.set(0.8, 1.08, 0.08); this.doorGroup.add(knob);
      R.add(this.doorGroup);
      box(M.redCloth, 0.95, 0.025, 0.5, DOOR_X - 0.1, 0.013, -3.05);            // keset
    }

    // ================= MEJA TEH + KURSI + RAK DAPUR + DEKOR =================
    {
      const [tx, , tz] = TABLE_POS;
      box(M.redCloth, 0.92, 0.05, 0.68, tx, 0.65, tz);                          // taplak
      box(M.woodMid, 0.86, 0.05, 0.62, tx, 0.6, tz);
      for (const dx of [-0.38, 0.38]) for (const dz of [-0.25, 0.25])
        box(M.woodDark, 0.06, 0.6, 0.06, tx + dx, 0.3, tz + dz);
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), M.green); // teko enamel
      pot.scale.y = 0.82; pot.position.set(tx - 0.18, 0.79, tz - 0.08); pot.castShadow = true; R.add(pot);
      cyl(M.green, 0.04, 0.055, 0.08, tx - 0.18, 0.93, tz - 0.08);
      const spout = cyl(M.green, 0.025, 0.04, 0.18, tx - 0.33, 0.84, tz - 0.08, R, 10);
      spout.rotation.z = 0.8;
      for (const [cx, cz] of [[tx + 0.2, tz + 0.12], [tx + 0.2, tz - 0.18]] as const) { // dua cangkir teh
        cyl(M.cream, 0.065, 0.048, 0.09, cx, 0.72, cz, R, 14);
        cyl(lam("wisTea", () => ({ color: "#b8763e" })), 0.058, 0.058, 0.012, cx, 0.765, cz, R, 14);
        cyl(M.cream, 0.09, 0.07, 0.018, cx, 0.685, cz, R, 14);
      }
      cyl(M.cream, 0.16, 0.12, 0.03, tx - 0.05, 0.69, tz + 0.18, R, 18);       // piring camilan
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.goldCloth);
        s.position.set(tx - 0.05 + (rnd() - 0.5) * 0.16, 0.74, tz + 0.18 + (rnd() - 0.5) * 0.14);
        s.scale.y = 0.7; s.castShadow = true; R.add(s);
      }
      const makeChair = (cx: number, cz: number, cushion: THREE.Material) => {
        box(M.woodMid, 0.66, 0.06, 0.56, cx, 0.47, cz);
        box(cushion, 0.58, 0.06, 0.48, cx, 0.53, cz);
        for (const dx of [-0.28, 0.28]) for (const dz of [-0.22, 0.22])
          box(M.woodDark, 0.055, 0.47, 0.055, cx + dx, 0.235, cz + dz);
        for (const dx of [-0.28, 0.28]) box(M.woodDark, 0.055, 0.8, 0.055, cx + dx, 0.87, cz - 0.26);
        box(M.woodMid, 0.62, 0.15, 0.045, cx, 1.2, cz - 0.26);
        box(M.woodMid, 0.62, 0.11, 0.045, cx, 0.92, cz - 0.26);
      };
      makeChair(-1.72, -2.72, M.redCloth);                                       // kursi di bawah jendela
      // kabinet dapur bawah jendela + stoples
      box(M.woodMid, 1.25, 0.82, 0.5, -1.58, 0.41, -3.16);
      box(M.woodLight, 1.33, 0.05, 0.56, -1.58, 0.85, -3.16);
      for (const dx of [-0.3, 0.3]) box(M.woodDark, 0.5, 0.6, 0.03, -1.58 + dx, 0.42, -2.9);
      const jarCols = ["#c86a3e", "#e0b84e", "#7ab85a", "#c86a8a"];
      jarCols.forEach((c, i) => {
        cyl(lam("wisJar" + i, () => ({ color: c })), 0.075, 0.085, 0.24, -2.02 + i * 0.3, 1.0, -3.22, R, 12);
        cyl(M.woodDark, 0.08, 0.08, 0.035, -2.02 + i * 0.3, 1.14, -3.22, R, 12);
      });
      // rak dinding + anyaman (antara jendela dan galeri bingkai)
      box(M.woodMid, 0.85, 0.05, 0.24, -0.72, 2.62, -3.34);
      for (let i = 0; i < 4; i++)
        box(lam("wisBook" + i, () => ({ color: jarCols[i] })), 0.09, 0.3 + (i % 2) * 0.05, 0.16, -1.02 + i * 0.13, 2.8, -3.34);
      cyl(M.teal, 0.07, 0.09, 0.2, -0.42, 2.75, -3.34, R, 12);
      for (const [ax, ay, ar] of [[1.62, 2.78, 0.24], [2.08, 2.5, 0.17]] as const) { // anyaman dinding kanan atas
        const weave = cyl(M.woodLight, ar, ar, 0.035, ax, ay, -3.42, R, 24);
        weave.rotation.x = Math.PI / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(ar * 0.7, 0.02, 6, 28), M.woodMid);
        ring.position.set(ax, ay, -3.39); R.add(ring);
      }
      // tas duffel Dimas (mengikuti Dimas shot 6, lalu di dekat pintu)
      this.bag = new THREE.Group();
      const duffel = cyl(M.bagMat, 0.15, 0.15, 0.5, 0, 0.16, 0, this.bag, 14);
      duffel.rotation.z = Math.PI / 2;
      box(M.woodDark, 0.06, 0.33, 0.33, -0.15, 0.16, 0, this.bag);
      box(M.woodDark, 0.06, 0.33, 0.33, 0.15, 0.16, 0, this.bag);
      box(M.iron, 0.24, 0.035, 0.05, 0, 0.35, 0, this.bag);
      R.add(this.bag);
      // tanaman foreground sudut (kedalaman, jauh dari wajah)
      for (const [px, pz, s] of [[-1.95, -0.55, 1.1], [2.0, -0.6, 1.0]] as const) {
        cyl(M.redCloth, 0.26 * s, 0.18 * s, 0.4 * s, px, 0.2 * s, pz, R, 14);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.44 * s, 12, 10), M.leaf);
        bush.position.set(px, 0.68 * s, pz); bush.scale.y = 0.85; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 7; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), i % 2 ? M.goldCloth : M.redCloth);
          fl.position.set(px + (rnd() - 0.5) * 0.7 * s, 0.68 * s + (rnd() - 0.3) * 0.45 * s, pz + 0.34 * s); R.add(fl);
        }
      }
      // tanaman gantung kanan atas
      cyl(M.redCloth, 0.14, 0.1, 0.2, 1.85, 3.05, -2.2);
      const hb = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), M.leafDark);
      hb.position.set(1.85, 3.28, -2.2); hb.scale.y = 0.8; hb.castShadow = true; R.add(hb);
      for (let i = 0; i < 5; i++) {
        const vine = cyl(M.leafDark, 0.018, 0.028, 0.45 + rnd() * 0.3, 1.85 + (rnd() - 0.5) * 0.36, 2.8, -2.18, R, 6);
        vine.rotation.z = (rnd() - 0.5) * 0.35;
      }
    }

    // ================= LAMPU GANTUNG =================
    {
      const [lx, ly, lz] = LAMP_POS;
      cyl(M.iron, 0.015, 0.015, 0.72, lx, ly + 0.48, lz, R, 8);
      cyl(M.green, 0.05, 0.23, 0.18, lx, ly + 0.17, lz, R, 20);
      this.lampBulbMat = emissive(1.6, 1.05, 0.5);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), this.lampBulbMat);
      bulb.position.set(lx, ly, lz); bulb.layers.set(NOINK); R.add(bulb);
      this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.35, 0.88, 0.42), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.36 }));
      this.lampGlow.position.set(lx, ly, lz); this.lampGlow.scale.setScalar(1.9); this.lampGlow.layers.set(NOINK); R.add(this.lampGlow);
      this.lampLight = new THREE.PointLight("#ffb86a", 30, 14, 1.8);
      this.lampLight.position.set(lx, ly - 0.1, lz + 0.35); R.add(this.lampLight);
      this.fillLight = new THREE.PointLight("#ffe8c8", 5, 12, 1.6);
      this.fillLight.position.set(-0.1, 2.0, 0.8); R.add(this.fillLight);
    }

    // ================= PARTIKEL: hujan jendela, daun, debu, uap teh =================
    const makePoints = (n: number, mat: THREE.PointsMaterial) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false; pts.layers.set(NOINK); R.add(pts);
      return pts;
    };
    {
      const N = 420; this.rainBase = new Float32Array(N * 3);
      let s3 = 8209; const r3 = () => (s3 = (s3 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.rainBase[i * 3] = -2.06 + r3() * 0.96;
        this.rainBase[i * 3 + 1] = r3() * 1.5;
        this.rainBase[i * 3 + 2] = -3.36 + r3() * 0.03;
      }
      this.rainMat = new THREE.PointsMaterial({ color: "#e8f4fc", size: 0.034, transparent: true, opacity: 0, depthWrite: false });
      this.rain = makePoints(N, this.rainMat);
    }
    {
      const N = 110; this.leafBase = new Float32Array(N * 3);
      let s4 = 6151; const r4 = () => (s4 = (s4 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.leafBase[i * 3] = -2.06 + r4() * 0.96;
        this.leafBase[i * 3 + 1] = r4() * 1.5;
        this.leafBase[i * 3 + 2] = -3.35 + r4() * 0.03;
      }
      this.leafMat = new THREE.PointsMaterial({ color: "#e89a3e", size: 0.04, transparent: true, opacity: 0, depthWrite: false });
      this.leaves = makePoints(N, this.leafMat);
    }
    {
      const N = 240; this.moteBase = new Float32Array(N * 3);
      let s5 = 3313; const r5 = () => (s5 = (s5 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.moteBase[i * 3] = -2.2 + r5() * 4.4;
        this.moteBase[i * 3 + 1] = 0.3 + r5() * 2.7;
        this.moteBase[i * 3 + 2] = -3.3 + r5() * 2.6;
      }
      this.moteMat = new THREE.PointsMaterial({ map: moteTex(), color: "#ffe9b0", size: 0.07, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending });
      this.motes = makePoints(N, this.moteMat);
    }
    {
      const N = 90; this.steamBase = new Float32Array(N * 3);
      let s6 = 991; const r6 = () => (s6 = (s6 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        const cup = i % 2 === 0 ? [TABLE_POS[0] + 0.2, TABLE_POS[2] + 0.12] : [TABLE_POS[0] + 0.2, TABLE_POS[2] - 0.18];
        this.steamBase[i * 3] = cup[0] + (r6() - 0.5) * 0.07;
        this.steamBase[i * 3 + 1] = r6();
        this.steamBase[i * 3 + 2] = cup[1] + (r6() - 0.5) * 0.07;
      }
      this.steamMat = new THREE.PointsMaterial({ map: moteTex(), color: "#ffffff", size: 0.07, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
      this.steam = makePoints(N, this.steamMat);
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
    const u = shotU(id, f);
    const lightKey = lightAt(f);
    const L: LightPreset = LIGHTS[lightKey], K = LOOK[lightKey];
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0); cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = lightKey === "night" || lightKey === "rain"
      ? new THREE.Vector3(-0.35, 0.85, 0.35).normalize()
      : new THREE.Vector3(-0.45, 0.8, 0.4).normalize();
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 26, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = L.normalBias * (Rr / 12) * 3.2; this.sun.shadow.radius = 2;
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

    // ---- lampu + jendela musim + berkas cahaya ----
    const lvl = Math.max(0, lampLevel(id, f));
    this.lampBulbMat.color.setRGB(0.16 + 1.5 * lvl, 0.13 + 0.95 * lvl, 0.1 + 0.42 * lvl);
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = 0.36 * Math.min(1, lvl);
    this.lampGlow.scale.setScalar(1.7 + 0.7 * Math.min(1, lvl));
    this.lampLight.intensity = 30 * lvl;
    this.fillLight.intensity = lightKey === "night" || lightKey === "warm" || lightKey === "rain" ? 7 : 3.5;
    const winTint: Record<string, [number, number, number]> = {
      day: [1.05, 1.05, 1.0], golden: [1.15, 0.85, 0.55], warm: [0.95, 0.72, 0.5],
      dawn: [1.05, 0.8, 0.62], rain: [0.42, 0.52, 0.68], night: [0.16, 0.22, 0.42], storm: [0.4, 0.48, 0.62],
    };
    const wt = winTint[lightKey];
    this.windowMat.color.setRGB(wt[0], wt[1], wt[2]);
    (this.moon.material as THREE.SpriteMaterial).opacity = lightKey === "night" ? 0.9 : 0;
    this.shaftMat.opacity = lightKey === "day" || lightKey === "golden" || lightKey === "dawn" ? 0.07 : lightKey === "warm" ? 0.04 : 0.01;

    // ---- bingkai hero + laci + bak cucian/gelang + pintu + tas ----
    const pageDim = lightKey === "rain" ? 0.9 : 1;
    this.gradPhotoMat.color.setScalar(pageDim);
    const fs = frameState(id, f);
    this.heroFrame.visible = fs.visible;
    this.heroFrame.position.set(fs.x, fs.y, fs.z);
    this.heroFrame.rotation.set(0, 0, fs.tilt);
    this.heroFrame.scale.setScalar(fs.scale);
    this.wrapMat.opacity = fs.wrap;
    this.drawerGroup.position.z = BUFET_POS[2] + drawerOpen(id, f) * 0.34;
    this.basinGroup.visible = id === 2;
    this.bracelet.visible = id === 2;
    this.doorGroup.rotation.y = -doorOpen(id, f) * 1.3;
    const dg = lightKey === "rain" ? [0.4, 0.5, 0.65] : lightKey === "golden" ? [1.0, 0.72, 0.42] : [0.5, 0.55, 0.65];
    this.doorGlowMat.color.setRGB(dg[0], dg[1], dg[2]);
    {
      const dp = dimasPos(id, f);
      if (id === 6) this.bag.position.set(dp.x + 0.44, 0, dp.z + 0.12);
      else if (id >= 7) this.bag.position.set(1.55, 0, -2.85);
      else this.bag.position.set(99, 0, 99);
      this.bag.rotation.y = 0.25;
    }

    // ---- partikel musim + debu + uap ----
    const rainK = rainLevel(id, f);
    this.rainMat.opacity = 0.85 * rainK;
    this.rain.visible = rainK > 0.02;
    if (this.rain.visible) {
      const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 420; i++) {
        const bx = this.rainBase[i * 3], by = this.rainBase[i * 3 + 1], bz = this.rainBase[i * 3 + 2];
        const fall = ((by - t * 1.9) % 1.5 + 1.5) % 1.5;
        pos.setXYZ(i, bx + fall * 0.05, 1.32 + fall, bz);
      }
      pos.needsUpdate = true;
    }
    const leafK = leafLevel(id);
    this.leafMat.opacity = 0.9 * leafK;
    this.leaves.visible = leafK > 0.02;
    if (this.leaves.visible) {
      const pos = this.leaves.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 110; i++) {
        const bx = this.leafBase[i * 3], by = this.leafBase[i * 3 + 1], bz = this.leafBase[i * 3 + 2];
        const fall = ((by - t * 0.32) % 1.5 + 1.5) % 1.5;
        pos.setXYZ(i, bx + Math.sin(t * 1.6 + i * 2.1) * 0.06, 1.32 + fall, bz);
      }
      pos.needsUpdate = true;
    }
    {
      const pos = this.motes.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 240; i++) {
        const bx = this.moteBase[i * 3], by = this.moteBase[i * 3 + 1], bz = this.moteBase[i * 3 + 2];
        pos.setXYZ(i, bx + Math.sin(t * 0.4 + i * 1.7) * 0.3, by + Math.sin(t * 0.6 + i * 2.3) * 0.18, bz + Math.cos(t * 0.32 + i * 1.3) * 0.24);
      }
      pos.needsUpdate = true;
      this.moteMat.opacity = lightKey === "night" || lightKey === "warm" ? 0.5 : 0.26;
    }
    {
      const pos = this.steam.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 90; i++) {
        const bx = this.steamBase[i * 3], by = this.steamBase[i * 3 + 1], bz = this.steamBase[i * 3 + 2];
        const rise = (by + t * 0.22) % 1;
        pos.setXYZ(i, bx + Math.sin(t * 2.2 + i * 1.9 + rise * 5) * 0.035 * rise, 0.8 + rise * 0.38, bz);
      }
      pos.needsUpdate = true;
      this.steamMat.opacity = id === 4 ? 0.08 : 0.15; // teh mendingin di shot 4: uap lebih tipis
    }
    void smooth;

    // karakter kartu 2D
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const camInfo = { pos: cam.position, right };
    const stages = [stageIbu(id, t, f, camInfo), stageDimas(id, t, f, camInfo), stageCrowd(id, t, f, camInfo)];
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
