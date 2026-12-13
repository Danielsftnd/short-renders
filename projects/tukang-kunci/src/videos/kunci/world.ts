// Dunia three.js "Tukang Kunci dan Gembok Rumah Kosong":
// gang kampung menghadap kamera (lapak tukang kunci kiri: gerobak +
// tenda terpal + papan kunci + gembok gantung; rumah kosong
// tengah-kanan: dinding krem pudar, atap genteng, teras, jendela
// berdaun yang menyala di kilas balik + penutup, pintu), pagar besi
// + gerbang yang membuka ke halaman, GEMBOK KUNINGAN HERO 3D di kait
// gerbang (belenggu terbuka/tertutup + kunci tertancap berputar),
// pot melati sepanjang pagar, pohon kanan, rumah tetangga tepi,
// kelopak melati + debu cahaya. Tanpa tulisan terbaca.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: gembok jauh di kanan wajah, tokoh di samping
// gerbang/gerobak (tidak terbelah), kaki di paving gang, gerbang
// membuka ke dalam halaman (tidak menyapu tokoh).
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick, roof, cobble } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, petalLevel, PADLOCK,
  padlockState, gateAngle, windowGlow,
} from "./story";
import { Pool, Actor, Fx, stageSlamet, stageSari, stagePutri, stageTetangga } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("kunciDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("kunciMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("kunciWall", 512, 512, (g, r) => {
  g.fillStyle = "#efe3c2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(180,155,105,0.13)" : "rgba(255,250,230,0.16)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
  // noda lembap bawah dinding rumah kosong
  const gr = g.createLinearGradient(0, 380, 0, 512);
  gr.addColorStop(0, "rgba(110,100,70,0)"); gr.addColorStop(1, "rgba(110,100,70,0.35)");
  g.fillStyle = gr; g.fillRect(0, 380, 512, 132);
});
function quadUp(x0: number, x1: number, z0: number, z1: number, y: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  return g;
}
type Mats = Record<string, THREE.Material>;

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private fillLight: THREE.PointLight;
  private padlock: THREE.Group; private shackle: THREE.Group; private keyGrp: THREE.Group;
  private padGlow: THREE.Sprite;
  private gate: THREE.Group;
  private winGlowMats: THREE.MeshBasicMaterial[] = [];
  private doorGlowMat: THREE.MeshBasicMaterial;
  private paveMat: THREE.MeshBasicMaterial;
  private petals: THREE.Points; private petalMat: THREE.PointsMaterial; private petalBase: Float32Array;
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
    this.fillLight.position.set(0.2, 2.0, 0.8); R.add(this.fillLight);

    this.paveMat = new THREE.MeshBasicMaterial({ color: "#d8c8a8", map: rep(cobble(), 5, 6) });
    M.pave = this.paveMat;
    M.grass = new THREE.MeshBasicMaterial({ color: "#5f8a48" });
    M.wall = lam("kunciWallMat", () => ({ color: "#ffffff", map: rep(wallTex(), 3, 2) }));
    M.wallBlue = lam("kunciWallBlue", () => ({ color: "#a8c4d4" }));
    M.wallPink = lam("kunciWallPink", () => ({ color: "#e0b8a8" }));
    M.trim = lam("kunciTrim", () => ({ color: "#8a5a3a" }));
    M.brickMat = lam("kunciBrick", () => ({ color: "#b8705a", map: rep(brick(), 6, 1) }));
    M.roofMat = lam("kunciRoof", () => ({ color: "#8a4630", map: rep(roof("#8a4630"), 6, 2) }));
    M.woodDark = lam("kunciWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("kunciWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("kunciWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("kunciCream", () => ({ color: "#efe4cc" }));
    M.doorMat = lam("kunciDoor", () => ({ color: "#5a6a4a" }));
    M.leaf = lam("kunciLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("kunciLeafDark", () => ({ color: "#2a5a28" }));
    M.trunk = lam("kunciTrunk", () => ({ color: "#5a4028" }));
    M.stone = lam("kunciStone", () => ({ color: "#9a9284" }));
    M.iron = lam("kunciIron", () => ({ color: "#3e4a4e" }));
    M.ironLight = lam("kunciIronLight", () => ({ color: "#5a6a6e" }));
    M.brass = lam("kunciBrass", () => ({ color: "#d8a83a" }));
    M.brassLight = lam("kunciBrassLight", () => ({ color: "#f0c860" }));
    M.steel = lam("kunciSteel", () => ({ color: "#b8bcc2" }));
    M.tarp = lam("kunciTarp", () => ({ color: "#2e7a8a", side: THREE.DoubleSide }));
    M.tarpStripe = lam("kunciTarpStripe", () => ({ color: "#e8e0c8", side: THREE.DoubleSide }));
    M.terra = lam("kunciTerra", () => ({ color: "#b85a38" }));
    M.melati = lam("kunciMelati", () => ({ color: "#fdf6e8" }));
    M.red = lam("kunciRed", () => ({ color: "#c8322a" }));

    const box = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 14) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    let seed = 913;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ================= TANAH: rumput tepi + paving gang + halaman =================
    {
      const grass = new THREE.Mesh(quadUp(-6, 6, -4.6, 3.4, -0.012), M.grass);
      grass.receiveShadow = true; R.add(grass);
      const gang = new THREE.Mesh(quadUp(-2.7, 2.7, -4.5, 2.4, 0), M.pave);
      gang.receiveShadow = true; R.add(gang);
      // petak halaman rumah di balik pagar (tanah + rumput tipis)
      const yard = new THREE.Mesh(quadUp(-0.6, 2.8, -4.4, -3.02, 0.006),
        new THREE.MeshBasicMaterial({ color: "#8aa860" }));
      yard.receiveShadow = true; R.add(yard);
      // batu + rumpun rumput tepi gang (rendah, tidak melayang)
      for (let i = 0; i < 20; i++) {
        const px = (rnd() < 0.5 ? -1 : 1) * (2.0 + rnd() * 0.9), pz = -3.8 + rnd() * 4.6;
        const st = new THREE.Mesh(new THREE.SphereGeometry(0.03 + rnd() * 0.035, 8, 6), M.stone);
        st.position.set(px, 0.018, pz); st.scale.y = 0.55; st.castShadow = true; R.add(st);
      }
      for (let i = 0; i < 18; i++) {
        const px = (rnd() < 0.5 ? -1 : 1) * (2.15 + rnd() * 0.8), pz = -3.9 + rnd() * 4.8;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 7), rnd() < 0.5 ? M.leaf : M.leafDark);
        tuft.position.set(px, 0.1, pz); tuft.castShadow = true; R.add(tuft);
      }
    }

    // ================= RUMAH KOSONG (tengah-kanan) + tetangga tepi =================
    {
      box(M.wall, 5.6, 3.3, 0.18, 0.55, 1.65, -4.39);
      box(M.brickMat, 5.6, 0.34, 0.06, 0.55, 0.17, -4.28);
      box(M.trim, 5.6, 0.14, 0.07, 0.55, 3.16, -4.28);
      const roofM = box(M.roofMat, 6.0, 0.1, 2.0, 0.55, 3.86, -4.15);
      roofM.rotation.x = 0.44;
      const roofB = box(M.roofMat, 6.0, 0.1, 1.6, 0.55, 4.04, -4.95);
      roofB.rotation.x = -0.44;
      box(M.woodDark, 6.0, 0.12, 0.18, 0.55, 4.26, -4.58);
      // teras: lantai + atap datar + pilar jauh dari wajah utama
      box(M.stone, 5.6, 0.09, 1.0, 0.55, 0.045, -3.85);
      box(M.woodLight, 5.6, 0.08, 1.05, 0.55, 2.92, -3.85);
      for (const px of [-1.95, 2.95]) {
        cyl(M.cream, 0.085, 0.1, 2.85, px, 1.47, -3.55, R, 12);
        box(M.trim, 0.26, 0.4, 0.26, px, 0.23, -3.55);
      }
      // jendela berdaun kayu: kaca gelap saat kosong, menyala hangat
      // di kilas balik + penutup (windowGlow)
      for (const wx of [-0.95, 2.05]) {
        box(M.woodMid, 0.86, 1.4, 0.08, wx, 1.98, -4.28);
        const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.85, 0.42),
          transparent: true, opacity: 0 });
        this.winGlowMats.push(glowMat);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.24), glowMat);
        gl.position.set(wx, 1.98, -4.225); gl.layers.set(NOINK); R.add(gl);
        const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.24),
          new THREE.MeshBasicMaterial({ color: "#4a5a62" }));
        dark.position.set(wx, 1.98, -4.235); dark.layers.set(NOINK); R.add(dark);
        box(M.woodMid, 0.04, 1.24, 0.04, wx, 1.98, -4.21);
        box(M.woodMid, 0.7, 0.04, 0.04, wx, 1.98, -4.21);
        // daun jendela terbuka menempel dinding
        for (const sx of [-1, 1]) {
          const shut = box(M.doorMat, 0.34, 1.3, 0.04, wx + sx * 0.62, 1.98, -4.24);
          shut.rotation.y = sx * 0.12;
          box(M.woodDark, 0.26, 0.05, 0.05, wx + sx * 0.62, 2.3, -4.21);
          box(M.woodDark, 0.26, 0.05, 0.05, wx + sx * 0.62, 1.66, -4.21);
        }
        box(M.woodMid, 1.0, 0.06, 0.2, wx, 1.24, -4.22);
      }
      // pintu rumah + celah cahaya bawah pintu saat rumah hidup lagi
      const dx = 0.55;
      box(M.woodMid, 0.98, 2.34, 0.09, dx, 1.26, -4.28);
      box(M.doorMat, 0.4, 2.18, 0.05, dx - 0.22, 1.22, -4.23);
      box(M.doorMat, 0.4, 2.18, 0.05, dx + 0.22, 1.22, -4.23);
      box(M.woodDark, 0.27, 0.62, 0.03, dx - 0.22, 1.72, -4.2);
      box(M.woodDark, 0.27, 0.62, 0.03, dx + 0.22, 1.72, -4.2);
      for (const sx of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.brass);
        knob.position.set(dx + sx * 0.08, 1.18, -4.18); R.add(knob);
      }
      this.doorGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.9, 0.45),
        transparent: true, opacity: 0 });
      const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.045), this.doorGlowMat);
      slit.position.set(dx, 0.13, -4.19); slit.layers.set(NOINK); R.add(slit);
      box(M.stone, 1.15, 0.09, 0.5, dx, 0.05, -3.98);
      // rumah tetangga tepi kiri (biru) + kanan (merah muda), sebagian
      box(M.wallBlue, 2.6, 3.0, 0.18, -3.55, 1.5, -4.5);
      const rL = box(M.roofMat, 2.9, 0.1, 1.7, -3.55, 3.45, -4.3); rL.rotation.x = 0.44;
      box(M.woodMid, 0.7, 1.1, 0.07, -3.3, 1.9, -4.39);
      box(M.wallPink, 2.6, 3.1, 0.18, 4.35, 1.55, -4.5);
      const rR = box(M.roofMat, 2.9, 0.1, 1.7, 4.35, 3.55, -4.3); rR.rotation.x = 0.44;
      box(M.woodMid, 0.7, 1.1, 0.07, 4.1, 1.95, -4.39);
    }

    // ================= PAGAR BESI + GERBANG + KAIT =================
    {
      const fenceSeg = (x0: number, x1: number, parent: THREE.Object3D = R, ox = 0) => {
        for (let x = x0; x <= x1 + 0.001; x += 0.145) {
          cyl(M.iron, 0.022, 0.022, 1.02, x - ox, 0.53, -3.05, parent, 8);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), M.ironLight);
          tip.position.set(x - ox, 1.09, -3.05); tip.castShadow = true; parent.add(tip);
        }
        box(M.iron, x1 - x0 + 0.06, 0.055, 0.05, (x0 + x1) / 2 - ox, 0.92, -3.05, parent);
        box(M.iron, x1 - x0 + 0.06, 0.055, 0.05, (x0 + x1) / 2 - ox, 0.3, -3.05, parent);
      };
      fenceSeg(-0.55, 0.58);
      fenceSeg(1.82, 2.75);
      // tiang pagar bata di ujung + tiang kait kanan
      for (const px of [-0.62, 1.82, 2.82]) {
        box(M.brickMat, 0.2, 1.18, 0.2, px, 0.59, -3.05);
        box(M.stone, 0.28, 0.08, 0.28, px, 1.22, -3.05);
      }
      // gerbang berengsel di x=0,62, membuka ke dalam halaman
      this.gate = new THREE.Group();
      this.gate.position.set(0.62, 0, 0);
      R.add(this.gate);
      fenceSeg(0.66, 1.74, this.gate, 0.62);
      box(M.ironLight, 0.16, 0.2, 0.05, 1.7 - 0.62, 1.12, -3.0, this.gate); // plat kait gerbang
      box(M.ironLight, 0.14, 0.2, 0.05, 1.8, 1.12, -3.0);                  // plat kait tiang
      const hasp = box(M.steel, 0.42, 0.055, 0.035, 1.62, 1.2, -2.96);
      hasp.rotation.z = 0.06;
    }

    // ================= GEMBOK KUNINGAN HERO + KUNCI =================
    {
      this.padlock = new THREE.Group();
      this.padlock.position.set(...PADLOCK);
      R.add(this.padlock);
      const body = box(M.brass, 0.25, 0.27, 0.1, 0, -0.05, 0, this.padlock);
      body.castShadow = true;
      box(M.brassLight, 0.25, 0.07, 0.105, 0, 0.055, 0, this.padlock);
      box(M.brassLight, 0.06, 0.27, 0.105, -0.085, -0.05, 0, this.padlock);
      const hole = cyl(lam("kunciHole", () => ({ color: "#3a2a10" })), 0.032, 0.032, 0.03, 0, -0.03, 0.055, this.padlock, 12);
      hole.rotation.x = Math.PI / 2;
      box(lam("kunciHole2", () => ({ color: "#3a2a10" })), 0.035, 0.09, 0.03, 0, -0.1, 0.055, this.padlock);
      // belenggu: torus setengah, poros di kaki kiri, berayun membuka
      this.shackle = new THREE.Group();
      this.shackle.position.set(-0.075, 0.08, 0);
      this.padlock.add(this.shackle);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.026, 10, 22, Math.PI), M.steel);
      arc.position.set(0.075, 0.02, 0); arc.castShadow = true;
      this.shackle.add(arc);
      cyl(M.steel, 0.026, 0.026, 0.09, 0, -0.02, 0, this.shackle, 10);
      cyl(M.steel, 0.026, 0.026, 0.09, 0.15, -0.02, 0, this.shackle, 10);
      // kunci kuningan tertancap di lubang, berputar saat membuka
      this.keyGrp = new THREE.Group();
      this.keyGrp.position.set(0, -0.05, 0.07);
      this.padlock.add(this.keyGrp);
      const stem = cyl(M.brassLight, 0.02, 0.02, 0.16, 0, 0, 0.05, this.keyGrp, 10);
      stem.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 20), M.brassLight);
      ring.position.set(0, -0.02, 0.16); ring.castShadow = true;
      this.keyGrp.add(ring);
      box(M.brassLight, 0.03, 0.07, 0.03, 0, -0.06, 0.1, this.keyGrp);
      // kilau hangat gembok (sprite aditif)
      this.padGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),
        color: new THREE.Color(1.2, 0.9, 0.45), fog: false, depthWrite: false,
        transparent: true, blending: THREE.AdditiveBlending, opacity: 0.25 }));
      this.padGlow.position.set(0, 0, 0.12);
      this.padGlow.scale.setScalar(0.75); this.padGlow.layers.set(NOINK);
      this.padlock.add(this.padGlow);
      // bayangan kontak di paving bawah kait
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20),
        new THREE.MeshBasicMaterial({ color: "#3a2a18", transparent: true, opacity: 0.35, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.set(PADLOCK[0], 0.014, -2.9);
      sh.layers.set(NOINK); R.add(sh);
    }

    // ================= LAPAK TUKANG KUNCI (kiri) =================
    {
      const lx = -1.42, lz = -3.18;
      // gerobak kayu: badan + meja kerja + roda + kaki + pegangan
      box(M.woodMid, 1.2, 0.62, 0.62, lx, 0.58, lz);
      box(M.woodLight, 1.32, 0.07, 0.74, lx, 0.93, lz);
      box(M.woodDark, 1.2, 0.1, 0.62, lx, 0.3, lz);
      for (const sx of [-1, 1]) {
        const wheel = cyl(M.woodDark, 0.27, 0.27, 0.07, lx + sx * 0.42, 0.27, lz + 0.36, R, 18);
        wheel.rotation.x = Math.PI / 2;
        const hub = cyl(M.brass, 0.06, 0.06, 0.09, lx + sx * 0.42, 0.27, lz + 0.36, R, 10);
        hub.rotation.x = Math.PI / 2;
        box(M.woodDark, 0.07, 0.34, 0.07, lx + sx * 0.5, 0.17, lz - 0.24);
      }
      // ragum mini + anak kunci blank + kikir di meja
      box(M.iron, 0.16, 0.14, 0.12, lx + 0.38, 1.03, lz + 0.12);
      box(M.steel, 0.05, 0.16, 0.1, lx + 0.32, 1.08, lz + 0.12);
      box(M.steel, 0.05, 0.16, 0.1, lx + 0.44, 1.08, lz + 0.12);
      for (let i = 0; i < 5; i++)
        box(i % 2 ? M.brassLight : M.steel, 0.16, 0.02, 0.045, lx - 0.35 + i * 0.1, 0.975, lz + 0.2);
      const file = box(M.steel, 0.3, 0.025, 0.04, lx - 0.05, 0.98, lz - 0.05);
      file.rotation.y = 0.5;
      box(M.woodDark, 0.12, 0.045, 0.055, lx + 0.1, 0.985, lz - 0.13);
      // kotak alat merah + ember di samping gerobak
      box(M.red, 0.42, 0.24, 0.26, lx - 0.15, 0.12, lz + 0.62);
      box(M.woodDark, 0.3, 0.05, 0.06, lx - 0.15, 0.27, lz + 0.62);
      cyl(M.ironLight, 0.15, 0.12, 0.26, lx + 0.62, 0.13, lz + 0.55, R, 14);
      // tenda terpal miring bergaris di atas lapak (4 tiang bambu)
      for (const [px, pz] of [[lx - 0.68, lz + 0.42], [lx + 0.68, lz + 0.42], [lx - 0.68, lz - 0.5], [lx + 0.68, lz - 0.5]] as const)
        cyl(M.woodLight, 0.032, 0.038, pz > lz ? 1.98 : 2.24, px, (pz > lz ? 1.98 : 2.24) / 2, pz, R, 8);
      const tarp = box(M.tarp, 1.62, 0.045, 1.3, lx, 2.12, lz - 0.04);
      tarp.rotation.x = 0.24;
      for (let i = -2; i <= 2; i++) {
        const stripe = box(M.tarpStripe, 0.16, 0.05, 1.3, lx + i * 0.34, 2.125, lz - 0.04);
        stripe.rotation.x = 0.24;
      }
      // papan kunci: papan kayu + deretan anak kunci + gembok gantung
      box(M.woodDark, 1.24, 0.92, 0.05, lx, 1.52, lz - 0.42);
      box(M.woodLight, 1.12, 0.8, 0.03, lx, 1.52, lz - 0.39);
      for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 6; c2++) {
        const kx = lx - 0.45 + c2 * 0.18, ky = 1.78 - r2 * 0.26;
        const kr = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 14),
          (r2 + c2) % 2 ? M.brassLight : M.steel);
        kr.position.set(kx, ky, lz - 0.36); R.add(kr);
        box((r2 + c2) % 2 ? M.brassLight : M.steel, 0.022, 0.11, 0.018, kx, ky - 0.085, lz - 0.36);
        box((r2 + c2) % 2 ? M.brassLight : M.steel, 0.045, 0.022, 0.018, kx + 0.016, ky - 0.125, lz - 0.36);
      }
      for (let i = 0; i < 4; i++) {
        const gx = lx - 0.45 + i * 0.3;
        box(i % 2 ? M.brass : M.ironLight, 0.13, 0.14, 0.05, gx, 1.08, lz - 0.36);
        const sh2 = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.013, 6, 14, Math.PI), M.steel);
        sh2.position.set(gx, 1.15, lz - 0.36); R.add(sh2);
      }
    }

    // ================= POHON + MELATI + TIANG + AWAN =================
    {
      const tree = (tx: number, tz: number, s: number) => {
        const trunk = cyl(M.trunk, 0.13 * s, 0.2 * s, 2.0 * s, tx, 1.0 * s, tz, R, 10);
        trunk.rotation.z = -0.04;
        for (const [ox, oy, r] of [[0, 2.5, 0.95], [-0.62, 2.1, 0.66], [0.62, 2.15, 0.68], [0.1, 3.0, 0.66]] as const) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), rnd() < 0.5 ? M.leaf : M.leafDark);
          c.position.set(tx + ox * s, oy * s, tz); c.scale.y = 0.82; c.castShadow = true; R.add(c);
        }
        for (let i = 0; i < 4; i++) {
          const root = box(M.trunk, 0.34 * s, 0.09 * s, 0.12 * s,
            tx + Math.cos(i * 1.7) * 0.24 * s, 0.04, tz + Math.sin(i * 1.7) * 0.24 * s);
          root.rotation.y = -i * 1.7;
        }
      };
      tree(3.15, -3.65, 0.72);
      tree(-3.25, -3.8, 0.6);
      // pot melati sepanjang pagar + teras: semak hijau + bunga putih
      const melatiPot = (px: number, pz: number, s: number) => {
        cyl(M.terra, 0.14 * s, 0.105 * s, 0.22 * s, px, 0.11 * s, pz, R, 12);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.21 * s, 12, 10), M.leafDark);
        bush.position.set(px, 0.34 * s, pz); bush.scale.y = 0.78; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 9; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.038 * s, 8, 6), M.melati);
          const a = rnd() * Math.PI * 2;
          fl.position.set(px + Math.cos(a) * 0.19 * s, 0.34 * s + (rnd() - 0.25) * 0.22 * s, pz + Math.abs(Math.sin(a)) * 0.17 * s);
          R.add(fl);
        }
      };
      melatiPot(0.3, -2.92, 0.95);
      melatiPot(2.2, -2.88, 1.0);
      melatiPot(-1.55, -3.6, 0.9);
      melatiPot(2.55, -3.62, 0.9);
      // tiang listrik jauh kiri (jauh dari wajah)
      cyl(M.woodDark, 0.06, 0.08, 4.4, -3.1, 2.2, -3.9, R, 8);
      box(M.woodDark, 0.9, 0.07, 0.07, -3.1, 4.05, -3.9);
      // awan lembut jauh
      for (const [cx, cy, s] of [[-3.4, 6.2, 1.3], [0.6, 7.0, 1.6], [3.8, 6.4, 1.2]] as const) {
        for (const [ox, r] of [[0, 0.9], [-0.8, 0.62], [0.8, 0.66]] as const) {
          const cl = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 9),
            new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false, transparent: true, opacity: 0.92 }));
          cl.position.set(cx + ox * s, cy, -16); cl.scale.y = 0.55; cl.layers.set(NOINK); R.add(cl);
        }
      }
    }

    // ================= PARTIKEL: kelopak melati + debu cahaya =================
    const makePoints = (n: number, mat: THREE.PointsMaterial) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false; pts.layers.set(NOINK); R.add(pts);
      return pts;
    };
    {
      const N = 130; this.petalBase = new Float32Array(N * 3);
      let s4 = 6151; const r4 = () => (s4 = (s4 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.petalBase[i * 3] = -2.6 + r4() * 5.2;
        this.petalBase[i * 3 + 1] = r4() * 3.0;
        this.petalBase[i * 3 + 2] = -3.6 + r4() * 2.8;
      }
      this.petalMat = new THREE.PointsMaterial({ color: "#fdf2e0", size: 0.042, transparent: true, opacity: 0, depthWrite: false });
      this.petals = makePoints(N, this.petalMat);
    }
    {
      const N = 220; this.moteBase = new Float32Array(N * 3);
      let s5 = 3313; const r5 = () => (s5 = (s5 * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N; i++) {
        this.moteBase[i * 3] = -2.4 + r5() * 4.8;
        this.moteBase[i * 3 + 1] = 0.3 + r5() * 2.8;
        this.moteBase[i * 3 + 2] = -3.6 + r5() * 3.2;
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
    const wg = windowGlow(id, f);
    this.fillLight.intensity = (lightKey === "dawn" || lightKey === "golden" ? 6.5 : 4.5) + wg * 2.5;
    const paveTint: Record<string, [number, number, number]> = {
      dawn: [0.82, 0.68, 0.58], golden: [0.95, 0.8, 0.62], day: [0.92, 0.9, 0.84],
      warm: [0.8, 0.66, 0.5], night: [0.3, 0.34, 0.48], rain: [0.5, 0.56, 0.66], storm: [0.48, 0.54, 0.64],
    };
    const dt = paveTint[lightKey]; this.paveMat.color.setRGB(dt[0], dt[1], dt[2]);

    // ---- gembok hero + gerbang + cahaya rumah ----
    const ps = padlockState(id, f);
    this.padlock.visible = ps.visible;
    if (ps.visible) {
      this.shackle.rotation.z = ps.shackle * 0.85;
      this.shackle.position.y = 0.08 + ps.shackle * 0.035;
      this.keyGrp.visible = ps.keyIn > 0.02;
      this.keyGrp.position.z = 0.07 + (1 - ps.keyIn) * 0.14;
      this.keyGrp.rotation.z = ps.keyTurn * 1.15;
      (this.padGlow.material as THREE.SpriteMaterial).opacity = 0.3 * ps.glow;
      this.padlock.rotation.z = Math.sin(t * 1.4) * 0.02 * ps.shackle;
    }
    this.gate.rotation.y = gateAngle(id, f);
    for (const m of this.winGlowMats) m.opacity = wg;
    this.doorGlowMat.opacity = wg;

    // ---- partikel kelopak + debu ----
    const petalK = petalLevel(id);
    this.petalMat.opacity = 0.9 * petalK;
    this.petals.visible = petalK > 0.02;
    if (this.petals.visible) {
      const pos = this.petals.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 130; i++) {
        const bx = this.petalBase[i * 3], by = this.petalBase[i * 3 + 1], bz = this.petalBase[i * 3 + 2];
        const fall = ((by - t * 0.26) % 3 + 3) % 3;
        pos.setXYZ(i, bx + Math.sin(t * 1.4 + i * 2.1) * 0.16, 0.12 + fall, bz);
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
    const stages = [stageSlamet(id, t, f, camInfo), stageSari(id, t, f, camInfo),
      stagePutri(id, t, f, camInfo), stageTetangga(id, t, f, camInfo)];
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
