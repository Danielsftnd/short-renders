// Dunia three.js "Anak dan Kelereng Terakhir di Halaman Sekolah":
// halaman sekolah kampung menghadap kamera (gedung kelas krem lis
// merah, atap genteng, jendela + tirai, pintu kelas, pilar veranda,
// bunting warna), tanah + lingkaran kapur kelereng foreground,
// KELERENG KACA BIRU HERO 3D (di genggaman kartu shot 1-4, terpasang
// + menggelinding + berhenti di tengah lingkaran shot 5-8), kelereng
// lawan warna-warni yang tersebar saat benturan, pohon besar, semak
// bunga, pagar rendah tepi, daun jatuh + debu cahaya.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: pilar/pohon/pagar jauh dari wajah, kelereng selalu
// bertumpu tanah + contact shadow, kaki di tanah halaman.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick, roof } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, leafLevel, CIRCLE, CIRCLE_R, MARBLE_R,
  marbleState, targetScatter,
} from "./story";
import { Pool, Actor, Fx, stageRaka, stageKakak, stageBimo, stageFriends } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("kelerengDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("kelerengMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("kelerengWall", 512, 512, (g, r) => {
  g.fillStyle = "#f4ead0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(190,165,115,0.12)" : "rgba(255,252,235,0.16)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
});
const dirtTex = () => ctex("kelerengDirt", 512, 512, (g, r) => {
  g.fillStyle = "#b08a5e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ["rgba(140,105,65,0.35)", "rgba(205,170,120,0.3)", "rgba(110,82,50,0.3)"][i % 3];
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); g.fill();
  }
});
/** Kelereng kaca biru HERO: pusaran putih-kuning di dalam kaca biru. */
const marbleTex = () => ctex("kelerengHero", 512, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#5ab2f0"); gr.addColorStop(0.5, "#1e6ad8"); gr.addColorStop(1, "#144a9a");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.lineCap = "round";
  for (const [col, w, ph] of [["#ffffff", 26, 0], ["#e8c45a", 15, 2.1], ["#a8dcff", 11, 4.2]] as const) {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = 128 + Math.sin(x / 512 * Math.PI * 4 + ph) * 62;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.beginPath(); g.arc((i * 67) % 512, (i * 41) % 256, 2.2, 0, 7); g.fill();
  }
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

const TARGETS: { x: number; z: number; col: string; dx: number; dz: number }[] = [
  { x: 0.02, z: -1.8, col: "#d83a2e", dx: -0.3, dz: -0.16 },
  { x: 0.24, z: -1.62, col: "#2ea85a", dx: 0.34, dz: 0.14 },
  { x: 0.1, z: -1.56, col: "#e8b82a", dx: 0.08, dz: 0.3 },
  { x: -0.06, z: -1.62, col: "#8a4ad8", dx: -0.36, dz: 0.12 },
  { x: 0.28, z: -1.86, col: "#e8762a", dx: 0.3, dz: -0.2 },
];

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private fillLight: THREE.PointLight;
  private marble: THREE.Group; private marbleBall: THREE.Mesh;
  private marbleGlow: THREE.Mesh; private marbleShadow: THREE.Mesh;
  private targets: THREE.Mesh[] = [];
  private targetShadows: THREE.Mesh[] = [];
  private dirtMat: THREE.MeshBasicMaterial;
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

    this.dirtMat = new THREE.MeshBasicMaterial({ color: "#e2cdaa", map: rep(dirtTex(), 4, 3) });
    M.dirt = this.dirtMat;
    M.grass = new THREE.MeshBasicMaterial({ color: "#5f9a4a" });
    M.wall = lam("kelerengWallMat", () => ({ color: "#ffffff", map: rep(wallTex(), 3, 2) }));
    M.redTrim = lam("kelerengRedTrim", () => ({ color: "#b83a30" }));
    M.brickMat = lam("kelerengBrick", () => ({ color: "#b8705a", map: rep(brick(), 6, 1) }));
    M.roofMat = lam("kelerengRoof", () => ({ color: "#9a4a34", map: rep(roof("#9a4a34"), 6, 2) }));
    M.woodDark = lam("kelerengWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("kelerengWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("kelerengWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("kelerengCream", () => ({ color: "#efe4cc" }));
    M.doorMat = lam("kelerengDoor", () => ({ color: "#2e6a8a" }));
    M.leaf = lam("kelerengLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("kelerengLeafDark", () => ({ color: "#2a5a28" }));
    M.trunk = lam("kelerengTrunk", () => ({ color: "#5a4028" }));
    M.stone = lam("kelerengStone", () => ({ color: "#9a9284" }));
    M.red = lam("kelerengRed", () => ({ color: "#c8322a" }));
    M.white = lam("kelerengWhite", () => ({ color: "#f6f2e8" }));
    M.curtain = lam("kelerengCurtain", () => ({ color: "#7ab8d8" }));
    M.chalk = new THREE.MeshBasicMaterial({ color: "#fdf6e0" });

    const box = (mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const cyl = (mat: THREE.Material, r0: number, r1: number, h: number, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 14) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    let seed = 841;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // ================= TANAH HALAMAN: rumput + tanah + lingkaran kapur =================
    {
      const grass = new THREE.Mesh(quadUp(-5, 5, -4.4, 3.4, -0.012), M.grass);
      grass.receiveShadow = true; R.add(grass);
      const yard = new THREE.Mesh(quadUp(-2.5, 2.5, -4.4, 1.8, 0), M.dirt);
      yard.receiveShadow = true; R.add(yard);
      // petak tanah lingkaran kelereng (lebih gelap, rata) + garis kapur
      const patch = new THREE.Mesh(new THREE.CircleGeometry(CIRCLE_R + 0.24, 40),
        new THREE.MeshBasicMaterial({ color: "#9a7448", map: rep(dirtTex(), 2, 2) }));
      patch.rotation.x = -Math.PI / 2; patch.position.set(CIRCLE[0], 0.008, CIRCLE[2]);
      patch.receiveShadow = true; R.add(patch);
      const ring = new THREE.Mesh(new THREE.RingGeometry(CIRCLE_R - 0.028, CIRCLE_R + 0.028, 56), M.chalk);
      ring.rotation.x = -Math.PI / 2; ring.position.set(CIRCLE[0], 0.016, CIRCLE[2]);
      ring.layers.set(NOINK); R.add(ring);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.185, 36), M.chalk);
      ring2.rotation.x = -Math.PI / 2; ring2.position.set(CIRCLE[0], 0.016, CIRCLE[2]);
      ring2.layers.set(NOINK); R.add(ring2);
      // batu kecil + rumpun rumput tepi + daun kering (detail tanah, rendah)
      for (let i = 0; i < 26; i++) {
        const px = -2.3 + rnd() * 4.6, pz = -3.6 + rnd() * 4.4;
        if (Math.hypot(px - CIRCLE[0], pz - CIRCLE[2]) < CIRCLE_R + 0.34) continue;
        const st = new THREE.Mesh(new THREE.SphereGeometry(0.03 + rnd() * 0.035, 8, 6), M.stone);
        st.position.set(px, 0.018, pz); st.scale.y = 0.55; st.castShadow = true; R.add(st);
      }
      for (let i = 0; i < 22; i++) {
        const px = (rnd() < 0.5 ? -1 : 1) * (1.9 + rnd() * 1.1), pz = -3.8 + rnd() * 4.6;
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 7), rnd() < 0.5 ? M.leaf : M.leafDark);
        tuft.position.set(px, 0.1, pz); tuft.castShadow = true; R.add(tuft);
      }
    }

    // ================= GEDUNG KELAS =================
    {
      box(M.wall, 9.2, 3.4, 0.18, 0, 1.7, -4.39);
      box(M.redTrim, 9.2, 0.5, 0.06, 0, 0.25, -4.28);
      box(M.brickMat, 9.2, 0.26, 0.06, 0, 0.13, -4.27);
      box(M.redTrim, 9.2, 0.16, 0.07, 0, 3.22, -4.28);
      const roofM = box(M.roofMat, 9.6, 0.1, 2.1, 0, 4.02, -4.2);
      roofM.rotation.x = 0.42;
      const roofB = box(M.roofMat, 9.6, 0.1, 1.7, 0, 4.2, -5.0);
      roofB.rotation.x = -0.42;
      box(M.woodDark, 9.6, 0.12, 0.18, 0, 4.42, -4.62);
      // veranda: lantai + atap datar + pilar jauh dari wajah utama
      box(M.stone, 9.2, 0.09, 1.0, 0, 0.045, -3.82);
      box(M.woodLight, 9.2, 0.08, 1.1, 0, 3.06, -3.8);
      for (const px of [-3.4, -2.45, -1.62, 1.72, 2.55, 3.4]) {
        cyl(M.cream, 0.085, 0.1, 3.0, px, 1.55, -3.52, R, 12);
        box(M.redTrim, 0.26, 0.46, 0.26, px, 0.26, -3.52);
        box(M.woodDark, 0.24, 0.09, 0.24, px, 2.98, -3.52);
      }
      // jendela kelas: bingkai + kaca hangat + tirai biru + pot bunga
      for (const wx of [-2.05, -0.95, 0.15, 2.15]) {
        box(M.woodMid, 0.78, 1.34, 0.08, wx, 2.06, -4.28);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.2),
          new THREE.MeshBasicMaterial({ map: ctex("kelerengWin" + wx, 160, 256, (g) => {
            const gr = g.createLinearGradient(0, 0, 0, 256);
            gr.addColorStop(0, "#bfe2f2"); gr.addColorStop(1, "#7ab8d8");
            g.fillStyle = gr; g.fillRect(0, 0, 160, 256);
            g.fillStyle = "rgba(90,140,90,0.75)";
            g.beginPath(); g.ellipse(26, 256, 78, 54, 0, Math.PI, 0); g.fill();
            g.beginPath(); g.ellipse(140, 256, 70, 66, 0, Math.PI, 0); g.fill();
          }) }));
        gl.position.set(wx, 2.06, -4.23); gl.layers.set(NOINK); R.add(gl);
        box(M.woodMid, 0.04, 1.2, 0.04, wx, 2.06, -4.21);
        box(M.woodMid, 0.64, 0.04, 0.04, wx, 2.06, -4.21);
        for (const sx of [-1, 1]) box(M.curtain, 0.12, 1.14, 0.05, wx + sx * 0.42, 2.08, -4.2);
        box(M.woodMid, 0.92, 0.06, 0.2, wx, 1.34, -4.22);
      }
      cyl(M.red, 0.085, 0.06, 0.14, -1.28, 1.44, -4.2, R, 10);
      const bushW = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M.leaf);
      bushW.position.set(-1.28, 1.6, -4.2); bushW.scale.y = 0.75; bushW.castShadow = true; R.add(bushW);
      // pintu kelas kanan + anak tangga
      const dx = 1.18;
      box(M.woodMid, 0.92, 2.3, 0.09, dx, 1.24, -4.28);
      box(M.doorMat, 0.38, 2.14, 0.05, dx - 0.21, 1.2, -4.23);
      box(M.doorMat, 0.38, 2.14, 0.05, dx + 0.21, 1.2, -4.23);
      box(M.woodDark, 0.26, 0.6, 0.03, dx - 0.21, 1.66, -4.2);
      box(M.woodDark, 0.26, 0.6, 0.03, dx + 0.21, 1.66, -4.2);
      for (const sx of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), M.cream);
        knob.position.set(dx + sx * 0.07, 1.16, -4.18); R.add(knob);
      }
      box(M.stone, 1.1, 0.09, 0.5, dx, 0.05, -3.95);
      // bunting segitiga warna di bawah atap veranda (tanpa tulisan)
      const flagCols = ["#d83a2e", "#e8b82a", "#2ea85a", "#2a7ad8", "#e8762a"];
      for (let i = 0; i < 15; i++) {
        const fx = -2.8 + i * 0.4, fy = 2.92 - Math.sin(i / 14 * Math.PI) * 0.14;
        const tri = new THREE.BufferGeometry();
        tri.setAttribute("position", new THREE.Float32BufferAttribute(
          [fx - 0.13, fy, -3.42, fx + 0.13, fy, -3.42, fx, fy - 0.26, -3.42], 3));
        tri.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
        tri.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2));
        const fm = new THREE.Mesh(tri, lam("kelerengFlag" + i, () => ({ color: flagCols[i % 5], side: THREE.DoubleSide })));
        fm.castShadow = true; R.add(fm);
      }
    }

    // ================= POHON + SEMAK + PAGAR RENDAH TEPI =================
    {
      const tree = (tx: number, tz: number, s: number) => {
        const trunk = cyl(M.trunk, 0.13 * s, 0.2 * s, 2.0 * s, tx, 1.0 * s, tz, R, 10);
        trunk.rotation.z = 0.05;
        for (const [ox, oy, r] of [[0, 2.5, 0.95], [-0.62, 2.1, 0.66], [0.62, 2.15, 0.68], [0.1, 3.0, 0.66]] as const) {
          const c = new THREE.Mesh(new THREE.SphereGeometry(r * s, 14, 10), rnd() < 0.5 ? M.leaf : M.leafDark);
          c.position.set(tx + ox * s, oy * s, tz); c.scale.y = 0.82; c.castShadow = true; R.add(c);
        }
        // akar menyembul di pangkal (penopang visual, tidak melayang)
        for (let i = 0; i < 4; i++) {
          const root = box(M.trunk, 0.34 * s, 0.09 * s, 0.12 * s,
            tx + Math.cos(i * 1.7) * 0.24 * s, 0.04, tz + Math.sin(i * 1.7) * 0.24 * s);
          root.rotation.y = -i * 1.7;
        }
      };
      tree(2.4, -3.55, 0.85);
      tree(-2.55, -3.65, 0.74);
      for (const [px, pz, s] of [[-1.62, -2.5, 0.7], [1.66, -2.55, 0.7], [-1.9, -3.6, 0.62], [1.95, -3.65, 0.62]] as const) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), M.leafDark);
        bush.position.set(px, 0.34 * s, pz); bush.scale.y = 0.72; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 5; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6),
            i % 2 ? lam("kelerengFlY", () => ({ color: "#e8c45a" })) : M.red);
          fl.position.set(px + (rnd() - 0.5) * 0.65 * s, 0.34 * s + (rnd() - 0.2) * 0.3 * s, pz + 0.32 * s); R.add(fl);
        }
      }
      // pagar kayu rendah di tepi kiri-kanan foreground (jauh dari wajah)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const px = side * (1.58 + i * 0.26);
          box(M.woodLight, 0.07, 0.62, 0.05, px, 0.31, -1.05);
        }
        box(M.woodMid, 1.25, 0.06, 0.05, side * 2.1, 0.5, -1.03);
        box(M.woodMid, 1.25, 0.06, 0.05, side * 2.1, 0.24, -1.03);
      }
      // tas sekolah anak di bawah pohon kanan + botol minum (detail cerita)
      const bag = box(lam("kelerengBag", () => ({ color: "#2a6a9a" })), 0.3, 0.4, 0.18, 1.52, 0.2, -2.78);
      bag.rotation.y = 0.3;
      box(lam("kelerengBagFlap", () => ({ color: "#e8762a" })), 0.26, 0.18, 0.05, 1.5, 0.34, -2.66);
      cyl(lam("kelerengBottle", () => ({ color: "#7ac2f0" })), 0.045, 0.045, 0.2, 1.78, 0.1, -2.7, R, 10);
      cyl(M.red, 0.03, 0.03, 0.05, 1.78, 0.22, -2.7, R, 8);
      // awan lembut jauh di atas atap
      for (const [cx, cy, s] of [[-3.4, 6.2, 1.3], [0.6, 7.0, 1.6], [3.8, 6.4, 1.2]] as const) {
        for (const [ox, r] of [[0, 0.9], [-0.8, 0.62], [0.8, 0.66]] as const) {
          const cl = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 9),
            new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false, transparent: true, opacity: 0.92 }));
          cl.position.set(cx + ox * s, cy, -16); cl.scale.y = 0.55; cl.layers.set(NOINK); R.add(cl);
        }
      }
    }

    // ================= KELERENG HERO + KELERENG LAWAN =================
    {
      this.marble = new THREE.Group();
      this.marbleBall = new THREE.Mesh(new THREE.SphereGeometry(MARBLE_R, 28, 20),
        new THREE.MeshBasicMaterial({ map: marbleTex() }));
      this.marbleBall.castShadow = true;
      this.marble.add(this.marbleBall);
      const hi = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),
        color: new THREE.Color(1.3, 1.3, 1.25), fog: false, depthWrite: false,
        transparent: true, blending: THREE.AdditiveBlending, opacity: 0.55 }));
      hi.position.set(-MARBLE_R * 0.45, MARBLE_R * 0.55, MARBLE_R * 0.8);
      hi.scale.setScalar(0.075); hi.layers.set(NOINK);
      this.marble.add(hi);
      R.add(this.marble);
      this.marbleShadow = new THREE.Mesh(new THREE.CircleGeometry(MARBLE_R * 1.5, 24),
        new THREE.MeshBasicMaterial({ color: "#3a2a18", transparent: true, opacity: 0.42, depthWrite: false }));
      this.marbleShadow.rotation.x = -Math.PI / 2; this.marbleShadow.layers.set(NOINK);
      R.add(this.marbleShadow);
      this.marbleGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62),
        new THREE.MeshBasicMaterial({ map: discTex(), color: new THREE.Color(0.55, 0.8, 1.25),
          transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.marbleGlow.rotation.x = -Math.PI / 2; this.marbleGlow.layers.set(NOINK);
      R.add(this.marbleGlow);
      for (const tg of TARGETS) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14),
          lam("kelerengTarget" + tg.col, () => ({ color: tg.col })));
        m.position.set(tg.x, 0.052, tg.z); m.castShadow = true; R.add(m);
        this.targets.push(m);
        const sh = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18),
          new THREE.MeshBasicMaterial({ color: "#3a2a18", transparent: true, opacity: 0.35, depthWrite: false }));
        sh.rotation.x = -Math.PI / 2; sh.position.set(tg.x, 0.014, tg.z); sh.layers.set(NOINK);
        R.add(sh); this.targetShadows.push(sh);
      }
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
        this.leafBase[i * 3 + 2] = -3.6 + r4() * 2.8;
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
    this.fillLight.intensity = lightKey === "dawn" || lightKey === "golden" ? 5 : 3;
    const dirtTint: Record<string, [number, number, number]> = {
      dawn: [0.82, 0.68, 0.58], golden: [0.95, 0.8, 0.62], day: [0.92, 0.9, 0.84],
      warm: [0.8, 0.66, 0.5], night: [0.3, 0.34, 0.48], rain: [0.5, 0.56, 0.66], storm: [0.48, 0.54, 0.64],
    };
    const dt = dirtTint[lightKey]; this.dirtMat.color.setRGB(dt[0], dt[1], dt[2]);

    // ---- kelereng hero + lawan ----
    const ms = marbleState(id, f);
    this.marble.visible = ms.visible;
    this.marbleShadow.visible = ms.visible;
    this.marbleGlow.visible = ms.visible;
    if (ms.visible) {
      this.marble.position.set(ms.x, ms.y, ms.z);
      this.marbleBall.rotation.set(ms.spin * 0.7, ms.spin * 0.35, -ms.spin);
      this.marbleShadow.position.set(ms.x + 0.03, 0.018, ms.z + 0.02);
      const shK = Math.max(0.45, 1 - (ms.y - MARBLE_R) * 1.1);
      this.marbleShadow.scale.setScalar(shK);
      (this.marbleShadow.material as THREE.MeshBasicMaterial).opacity = 0.42 * shK;
      this.marbleGlow.position.set(ms.x, 0.02, ms.z);
      (this.marbleGlow.material as THREE.MeshBasicMaterial).opacity = 0.3 * ms.glow;
    }
    const scat = targetScatter(id, f);
    this.targets.forEach((m, i) => {
      const tg = TARGETS[i];
      m.position.set(tg.x + tg.dx * scat, 0.052, tg.z + tg.dz * scat);
      m.rotation.z = -scat * 5;
    });
    this.targetShadows.forEach((sh, i) => {
      const tg = TARGETS[i];
      sh.position.set(tg.x + tg.dx * scat + 0.02, 0.014, tg.z + tg.dz * scat + 0.015);
    });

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
    const stages = [stageRaka(id, t, f, camInfo), stageKakak(id, t, f, camInfo),
      stageBimo(id, t, f, camInfo), stageFriends(id, t, f, camInfo)];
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
