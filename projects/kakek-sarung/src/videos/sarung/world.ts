// Dunia three.js "Kakek dan Sarung Kotak-Kotak untuk Salat Jumat":
// teras rumah kayu (kiri) + masjid kampung (kanan, kubah hijau, menara
// kecil, pintu lengkung tanpa tulisan) menghadap kamera, bale-bale
// lipat, saf sajadah foreground, pagar bambu tepi, pohon rindang,
// SARUNG BIRU KOTAK-KOTAK HERO (terlipat + flap melipat + tersampir
// di bahu anak), daun jatuh + debu cahaya.
// update(id, f, camera) murni fungsi id + f (deterministik).
// Anti-cacat: furnitur di samping kartu, sarung selalu ditopang
// tangan/bale/sajadah/bahu, kaki di paving teras, pagar di tepi frame.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep, planks, brick, roof } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import {
  FPS, camAt, lightAt, leafLevel, shotU,
  BALE_POS, BALE_TOP, DOOR_X, sarungState,
} from "./story";
import { Pool, Actor, Fx, stageKakek, stageIstri, stageAnak, stageCrowd } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sarungDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("sarungMote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const wallTex = () => ctex("sarungWall", 512, 512, (g, r) => {
  g.fillStyle = "#f2e8ce"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(185,160,110,0.12)" : "rgba(255,250,232,0.16)";
    g.fillRect(r() * 512, r() * 512, 10 + r() * 26, 4 + r() * 8);
  }
});
/** Sarung kotak-kotak HERO: biru tua, garis putih + kuning, tepi kain. */
const sarungTex = () => ctex("sarungHero", 512, 512, (g) => {
  g.fillStyle = "#2a62c0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "rgba(18,44,96,0.55)" : "rgba(70,130,210,0.4)";
    g.fillRect(i * 64, 0, 32, 512); g.fillRect(0, i * 64, 512, 32);
  }
  g.strokeStyle = "rgba(246,242,228,0.95)"; g.lineWidth = 7;
  for (let i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
  }
  g.strokeStyle = "rgba(240,196,80,0.9)"; g.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    g.beginPath(); g.moveTo(i * 64 + 32, 0); g.lineTo(i * 64 + 32, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 64 + 32); g.lineTo(512, i * 64 + 32); g.stroke();
  }
  g.fillStyle = "#16386e"; g.fillRect(0, 0, 512, 26); g.fillRect(0, 486, 512, 26);
  g.fillStyle = "#f0c450"; g.fillRect(0, 26, 512, 6); g.fillRect(0, 480, 512, 6);
});
/** Sajadah saf: merah marun, lengkung mihrab + garis saf (tanpa tulisan). */
const matTex = (key: string, base: string, accent: string) => ctex(key, 256, 384, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(14, 14, 228, 356);
  g.lineWidth = 5; g.strokeRect(34, 34, 188, 316);
  g.beginPath();
  g.moveTo(58, 350); g.lineTo(58, 150); g.quadraticCurveTo(58, 52, 128, 44);
  g.quadraticCurveTo(198, 52, 198, 150); g.lineTo(198, 350);
  g.strokeStyle = accent; g.lineWidth = 8; g.stroke();
  g.beginPath(); g.arc(128, 150, 30, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(128, 196); g.lineTo(128, 300); g.stroke();
  for (const [x, y] of [[58, 58], [198, 58], [58, 330], [198, 330]] as const) {
    g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = accent; g.fill();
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

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private fillLight: THREE.PointLight;
  private sarung: THREE.Group; private folded: THREE.Mesh; private flap: THREE.Group;
  private drape: THREE.Mesh; private sarungShadow: THREE.Mesh;
  private pavingMat: THREE.MeshBasicMaterial;
  private baleGroup: THREE.Group; private chairGroup: THREE.Group;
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

    this.pavingMat = new THREE.MeshBasicMaterial({ color: "#e8dcc0", map: rep(ctex("sarungPave", 512, 512, (g, r) => {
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
    M.wall = lam("sarungWallMat", () => ({ color: "#ffffff", map: rep(wallTex(), 3, 2) }));
    M.woodWall = lam("sarungWoodWall", () => ({ color: "#e8cf9e", map: rep(planks(), 3, 2) }));
    M.greenTrim = lam("sarungGreenTrim", () => ({ color: "#2e7a5a" }));
    M.dome = lam("sarungDome", () => ({ color: "#2e8a6a" }));
    M.domeDark = lam("sarungDomeDark", () => ({ color: "#1e6a4e" }));
    M.brickMat = lam("sarungBrick", () => ({ color: "#b8705a", map: rep(brick(), 6, 1) }));
    M.roofMat = lam("sarungRoof", () => ({ color: "#9a5238", map: rep(roof("#9a5238"), 6, 2) }));
    M.woodDark = lam("sarungWoodDark", () => ({ color: "#4a3220" }));
    M.woodMid = lam("sarungWoodMid", () => ({ color: "#7a5636" }));
    M.woodLight = lam("sarungWoodLight", () => ({ color: "#a87e50", map: rep(planks(), 3, 2) }));
    M.cream = lam("sarungCream", () => ({ color: "#efe4cc" }));
    M.doorMat = lam("sarungDoor", () => ({ color: "#2e6a5a" }));
    M.bamboo = lam("sarungBamboo", () => ({ color: "#c8a85a" }));
    M.leaf = lam("sarungLeaf", () => ({ color: "#3a7a32" }));
    M.leafDark = lam("sarungLeafDark", () => ({ color: "#2a5a28" }));
    M.trunk = lam("sarungTrunk", () => ({ color: "#5a4028" }));
    M.stone = lam("sarungStone", () => ({ color: "#9a9284" }));
    M.red = lam("sarungRed", () => ({ color: "#c8322a" }));
    M.white = lam("sarungWhite", () => ({ color: "#f6f2e8" }));
    M.curtain = lam("sarungCurtain", () => ({ color: "#e8c45a" }));
    M.gold = lam("sarungGold", () => ({ color: "#e8c45a" }));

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

    // ================= HALAMAN: paving, rumput, saf sajadah =================
    {
      const yard = new THREE.Mesh(quadUp(-4.2, 4.2, -3.9, 3.2, 0), M.paving);
      yard.receiveShadow = true; R.add(yard);
      for (const sx of [-1, 1]) {
        const gr = new THREE.Mesh(quadUp(sx < 0 ? -4.2 : 2.0, sx < 0 ? -2.0 : 4.2, -3.9, 1.6, 0.012), M.grass);
        gr.receiveShadow = true; R.add(gr);
      }
      // saf sajadah foreground (foreground bercerita, rendah, tak memotong kaki)
      const mats: [number, string, string, string][] = [
        [-0.62, "sarungMat1", "#7a2436", "#e8c45a"],
        [0.02, "sarungMat2", "#24565a", "#e8dcc0"],
        [0.66, "sarungMat3", "#7a2436", "#e8c45a"],
      ];
      for (const [mx, key, base, accent] of mats) {
        const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.92),
          new THREE.MeshBasicMaterial({ map: matTex(key, base, accent) }));
        mat.rotation.x = -Math.PI / 2; mat.rotation.z = Math.PI;
        mat.position.set(mx, 0.02, -1.92); mat.receiveShadow = true; mat.layers.set(NOINK); R.add(mat);
        box(M.cream, 0.58, 0.012, 0.94, mx, 0.008, -1.92);
      }
    }

    // ================= RUMAH KAYU (kiri) + MASJID (kanan) =================
    {
      // dinding: rumah kayu kiri, masjid krem kanan
      box(M.woodWall, 4.2, 3.3, 0.18, -2.1, 1.65, -3.94);
      box(M.wall, 4.2, 3.3, 0.18, 2.1, 1.65, -3.94);
      box(M.greenTrim, 4.2, 0.85, 0.06, 2.1, 0.425, -3.83);                 // lis hijau masjid
      box(M.brickMat, 8.4, 0.3, 0.06, 0, 0.15, -3.82);                      // bata pondasi
      box(M.woodDark, 8.4, 0.1, 0.08, 0, 3.32, -3.82);
      box(M.greenTrim, 4.2, 0.16, 0.07, 2.1, 3.14, -3.82);                  // lis atas masjid
      // atap genteng miring bersama + bubungan
      const roofM = box(M.roofMat, 8.8, 0.1, 2.0, 0, 3.95, -3.75);
      roofM.rotation.x = 0.42;
      const roofB = box(M.roofMat, 8.8, 0.1, 1.6, 0, 4.12, -4.55);
      roofB.rotation.x = -0.42;
      box(M.woodDark, 8.8, 0.12, 0.18, 0, 4.32, -4.18);
      // kubah hijau masjid di atas kanan + finial bulan sabit emas
      const domeBase = cyl(M.cream, 0.78, 0.86, 0.34, 1.35, 3.62, -4.05, R, 24);
      domeBase.castShadow = true;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), M.dome);
      dome.position.set(1.35, 3.72, -4.05); dome.scale.y = 1.18; dome.castShadow = true; R.add(dome);
      const domeRing = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.045, 8, 36), M.domeDark);
      domeRing.rotation.x = Math.PI / 2; domeRing.position.set(1.35, 3.78, -4.05); R.add(domeRing);
      cyl(M.gold, 0.02, 0.02, 0.34, 1.35, 4.78, -4.05, R, 8);
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 8, 24, Math.PI * 1.45),
        emissive(1.25, 0.95, 0.4));
      crescent.position.set(1.35, 5.02, -4.05); crescent.rotation.z = Math.PI * 0.78;
      crescent.layers.set(NOINK); R.add(crescent);
      // menara kecil tepi kanan belakang
      cyl(M.cream, 0.17, 0.22, 3.1, 2.35, 1.55, -3.7, R, 14);
      cyl(M.greenTrim, 0.24, 0.24, 0.14, 2.35, 2.6, -3.7, R, 14);
      const minaretRoof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 14), M.dome);
      minaretRoof.position.set(2.35, 3.42, -3.7); minaretRoof.castShadow = true; R.add(minaretRoof);
      const fin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), emissive(1.2, 0.9, 0.4));
      fin.position.set(2.35, 3.82, -3.7); fin.layers.set(NOINK); R.add(fin);
      // teras bersama: lantai + plafon + pilar
      box(M.stone, 8.4, 0.09, 1.05, 0, 0.045, -3.32);
      box(M.woodLight, 8.4, 0.08, 1.15, 0, 3.08, -3.3);
      for (const px of [-3.1, -2.05, -1.05, 1.05, 2.05, 3.1]) {
        cyl(M.cream, 0.085, 0.1, 3.0, px, 1.55, -3.02, R, 12);
        box(px > 0 ? M.greenTrim : M.woodMid, 0.26, 0.5, 0.26, px, 0.28, -3.02);
        box(M.woodDark, 0.24, 0.09, 0.24, px, 3.0, -3.02);
      }
      // lampu teras hangat tergantung (glow, tanpa tulisan)
      for (const lx of [-1.55, 1.55]) {
        cyl(M.woodDark, 0.014, 0.014, 0.3, lx, 2.92, -3.28, R, 6);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), emissive(1.35, 1.05, 0.6));
        bulb.position.set(lx, 2.72, -3.28); bulb.layers.set(NOINK); R.add(bulb);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(),
          color: new THREE.Color(1.2, 0.95, 0.55), fog: false, depthWrite: false,
          transparent: true, blending: THREE.AdditiveBlending, opacity: 0.35 }));
        glow.position.set(lx, 2.72, -3.26); glow.scale.setScalar(0.4); glow.layers.set(NOINK);
        R.add(glow); this.lampGlows.push(glow);
      }
      // jendela rumah kayu kiri: cahaya hangat + tirai
      const makeWindow = (wx: number, warm: boolean) => {
        box(M.woodDark, 0.92, 1.24, 0.08, wx, 1.98, -3.84);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.1),
          new THREE.MeshBasicMaterial({ map: ctex("sarungWin" + wx, 192, 256, (g) => {
            const gr = g.createLinearGradient(0, 0, 0, 256);
            if (warm) { gr.addColorStop(0, "#f0c478"); gr.addColorStop(1, "#c87a3a"); }
            else { gr.addColorStop(0, "#8ab8d8"); gr.addColorStop(1, "#d8e8d0"); }
            g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
            g.fillStyle = warm ? "rgba(122,72,32,0.85)" : "rgba(58,122,50,0.8)";
            g.beginPath(); g.ellipse(30, 256, 90, 60, 0, Math.PI, 0); g.fill();
            g.beginPath(); g.ellipse(170, 256, 80, 74, 0, Math.PI, 0); g.fill();
            if (!warm) {
              g.fillStyle = "rgba(255,255,255,0.85)";
              g.beginPath(); g.ellipse(60, 52, 36, 13, 0, 0, 7); g.fill();
              g.beginPath(); g.ellipse(140, 84, 28, 11, 0, 0, 7); g.fill();
            }
          }) }));
        gl.position.set(wx, 1.98, -3.79); gl.layers.set(NOINK); R.add(gl);
        box(M.woodDark, 0.045, 1.1, 0.04, wx, 1.98, -3.77);
        box(M.woodDark, 0.78, 0.045, 0.04, wx, 1.98, -3.77);
        for (const sx of [-1, 1]) box(M.curtain, 0.15, 1.14, 0.05, wx + sx * 0.42, 2.0, -3.75);
        box(M.woodMid, 1.04, 0.06, 0.22, wx, 1.32, -3.78);
        cyl(M.red, 0.09, 0.065, 0.15, wx - 0.3, 1.43, -3.76, R, 10);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.leaf);
        bush.position.set(wx - 0.3, 1.6, -3.76); bush.scale.y = 0.75; bush.castShadow = true; R.add(bush);
      };
      makeWindow(-1.62, true);
      makeWindow(-2.62, false);
      // jendela lengkung masjid (kaca hijau muda, tanpa tulisan)
      for (const wx of [0.3]) {
        box(M.greenTrim, 0.62, 1.5, 0.08, wx, 2.0, -3.84);
        const arch = new THREE.Mesh(new THREE.CircleGeometry(0.31, 24, 0, Math.PI),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.48, 0.7, 0.64), fog: false }));
        arch.position.set(wx, 2.62, -3.79); arch.layers.set(NOINK); R.add(arch);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.24),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.48, 0.7, 0.64), fog: false }));
        gl.position.set(wx, 2.0, -3.79); gl.layers.set(NOINK); R.add(gl);
        box(M.greenTrim, 0.04, 1.24, 0.04, wx, 2.0, -3.77);
        box(M.greenTrim, 0.5, 0.04, 0.04, wx, 2.0, -3.77);
      }
      // pintu rumah kayu kiri
      box(M.woodDark, 0.94, 2.3, 0.08, -0.62, 1.24, -3.84);
      box(M.woodMid, 0.8, 2.16, 0.06, -0.62, 1.17, -3.8);
      box(M.woodDark, 0.56, 0.72, 0.03, -0.62, 1.72, -3.76);
      box(M.woodDark, 0.56, 0.72, 0.03, -0.62, 0.68, -3.76);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.gold);
      knob.position.set(-0.32, 1.12, -3.74); R.add(knob);
    }

    // ================= PINTU LENGKUNG MASJID (anak ragu di sini) =================
    {
      const dx = DOOR_X;
      box(M.greenTrim, 0.88, 2.56, 0.1, dx, 1.36, -3.84);
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 24, 1, false, 0, Math.PI), M.greenTrim);
      archTop.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      archTop.position.set(dx, 2.64, -3.84); archTop.castShadow = true; R.add(archTop);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 2.42),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.26, 0.33, 0.29), fog: false }));
      inner.position.set(dx, 1.3, -3.83); inner.layers.set(NOINK); R.add(inner);
      const innerArch = new THREE.Mesh(new THREE.CircleGeometry(0.37, 24, 0, Math.PI),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.26, 0.33, 0.29), fog: false }));
      innerArch.position.set(dx, 2.51, -3.83); innerArch.layers.set(NOINK); R.add(innerArch);
      // daun pintu hijau terbuka rata ke dinding dalam (jauh dari wajah)
      box(M.doorMat, 0.34, 2.3, 0.04, dx - 0.52, 1.24, -3.8);
      box(M.doorMat, 0.34, 2.3, 0.04, dx + 0.52, 1.24, -3.8);
      box(M.woodDark, 0.22, 0.7, 0.03, dx - 0.52, 1.72, -3.77);
      box(M.woodDark, 0.22, 0.7, 0.03, dx + 0.52, 1.72, -3.77);
      // cahaya hangat + lampu gantung samar di dalam masjid
      const innerGlow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24),
        emissive(0.85, 0.68, 0.4, { transparent: true, opacity: 0.5 }));
      innerGlow.position.set(dx, 1.95, -3.82); innerGlow.layers.set(NOINK); R.add(innerGlow);
      box(M.greenTrim, 0.84, 0.02, 0.36, dx, 0.1, -3.58);                    // keset pintu
      // bedug kecil di samping pintu (penanda masjid kampung)
      const drum = cyl(M.woodMid, 0.21, 0.21, 0.52, 1.62, 0.62, -3.45, R, 16);
      drum.rotation.z = Math.PI / 2;
      for (const sx of [-1, 1]) {
        const skin = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), M.cream);
        skin.position.set(1.62 + sx * 0.27, 0.62, -3.45);
        skin.rotation.y = sx * Math.PI / 2; R.add(skin);
        box(M.woodDark, 0.06, 0.5, 0.06, 1.62 + sx * 0.2, 0.25, -3.45);
      }
    }

    // ================= BALE-BALE LIPAT + KURSI KOSONG =================
    this.baleGroup = new THREE.Group(); R.add(this.baleGroup);
    this.chairGroup = new THREE.Group(); R.add(this.chairGroup);
    {
      const [bx, , bz] = BALE_POS;
      const BG = this.baleGroup, CG = this.chairGroup;
      box(M.woodLight, 1.1, 0.07, 0.62, bx, BALE_TOP - 0.035, bz, BG);          // permukaan bale
      box(M.woodMid, 1.0, 0.05, 0.52, bx, BALE_TOP - 0.1, bz, BG);
      for (const ox of [-0.48, 0.48]) for (const oz of [-0.24, 0.24])
        box(M.woodDark, 0.07, BALE_TOP - 0.07, 0.07, bx + ox, (BALE_TOP - 0.07) / 2, bz + oz, BG);
      // tikar pandan di atas bale (di bawah sarung)
      const tikar = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.52),
        new THREE.MeshBasicMaterial({ map: ctex("sarungTikar", 256, 128, (g) => {
          g.fillStyle = "#d8c088"; g.fillRect(0, 0, 256, 128);
          for (let x = 0; x < 256; x += 16) { g.fillStyle = x % 32 ? "rgba(150,115,60,0.35)" : "rgba(255,240,200,0.35)"; g.fillRect(x, 0, 8, 128); }
          for (let y = 0; y < 128; y += 16) { g.fillStyle = "rgba(120,90,45,0.25)"; g.fillRect(0, y, 256, 3); }
        }) }));
      tikar.rotation.x = -Math.PI / 2; tikar.position.set(bx, BALE_TOP + 0.004, bz);
      tikar.layers.set(NOINK); BG.add(tikar);
      // sarung hijau kedua terlipat di ujung bale (pasangan dua sarung)
      const green = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.3),
        lam("sarungHijau", () => ({ color: "#2e6a4a", map: rep(ctex("sarungHijauTex", 256, 256, (g) => {
          g.fillStyle = "#2e6a4a"; g.fillRect(0, 0, 256, 256);
          g.strokeStyle = "rgba(240,230,190,0.8)"; g.lineWidth = 5;
          for (let i = 0; i <= 4; i++) {
            g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
            g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
          }
        }), 1, 1) })));
      green.position.set(bx + 0.3, BALE_TOP + 0.045, bz - 0.02);
      green.rotation.y = 0.08; green.castShadow = true; green.receiveShadow = true; BG.add(green);
      // kursi kayu kosong di kiri (tempat istri dulu duduk)
      const cx = -1.08, cz = -2.5;
      box(M.woodMid, 0.5, 0.05, 0.44, cx, 0.46, cz, CG);
      for (const ox of [-0.21, 0.21]) for (const oz of [-0.18, 0.18])
        box(M.woodDark, 0.05, 0.46, 0.05, cx + ox, 0.23, cz + oz, CG);
      for (const ox of [-0.21, 0.21]) box(M.woodDark, 0.05, 0.62, 0.05, cx + ox, 0.78, cz - 0.2, CG);
      box(M.woodMid, 0.48, 0.12, 0.04, cx, 1.04, cz - 0.2, CG);
      box(M.woodMid, 0.48, 0.09, 0.04, cx, 0.8, cz - 0.2, CG);
    }

    // ================= PAGAR BAMBU FOREGROUND TEPI + POHON + SEMAK =================
    {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const px = side * (1.22 + i * 0.24);
          cyl(M.bamboo, 0.028, 0.032, 0.86, px, 0.43, -1.38, R, 8);
        }
        const rail1 = cyl(M.bamboo, 0.022, 0.022, 1.15, side * 1.7, 0.74, -1.38, R, 8);
        rail1.rotation.z = Math.PI / 2;
        const rail2 = cyl(M.bamboo, 0.022, 0.022, 1.15, side * 1.7, 0.36, -1.38, R, 8);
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
      tree(2.5, -3.3, 0.8);
      for (const [px, pz, s] of [[-1.34, -2.2, 0.72], [1.36, -2.25, 0.72], [-1.62, -3.0, 0.66], [1.66, -3.05, 0.66]] as const) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.42 * s, 12, 10), M.leafDark);
        bush.position.set(px, 0.34 * s, pz); bush.scale.y = 0.72; bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 5; i++) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? M.curtain : M.red);
          fl.position.set(px + (rnd() - 0.5) * 0.65 * s, 0.34 * s + (rnd() - 0.2) * 0.3 * s, pz + 0.32 * s); R.add(fl);
        }
      }
      for (const px of [-1.42, 1.42]) {
        cyl(M.red, 0.17, 0.12, 0.28, px, 0.23, -2.95, R, 12);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), M.leaf);
        bush.position.set(px, 0.55, -2.95); bush.scale.y = 0.8; bush.castShadow = true; R.add(bush);
      }
      // sandal-sandal jamaah di tepi teras (detail cerita, rendah)
      for (const [sx, sz, c] of [[-1.02, -1.34, "#7a4a2a"], [1.04, -1.36, "#2e5a6a"], [0.36, -1.32, "#8a3a3a"]] as const) {
        const sm = lam("sarungSandal" + c, () => ({ color: c }));
        for (const ox of [-0.07, 0.07]) {
          const s = box(sm, 0.09, 0.025, 0.26, sx + ox, 0.018, sz);
          s.rotation.y = ox * 1.4;
        }
      }
    }

    // ================= SARUNG BIRU KOTAK-KOTAK HERO =================
    {
      this.sarung = new THREE.Group();
      const clothMat = new THREE.MeshLambertMaterial({ map: sarungTex(), side: THREE.DoubleSide });
      // terlipat rapi: balok kain + garis lipatan
      this.folded = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.32), clothMat);
      this.folded.castShadow = true; this.folded.receiveShadow = true;
      this.sarung.add(this.folded);
      const foldLine = new THREE.Mesh(new THREE.BoxGeometry(0.445, 0.02, 0.05),
        lam("sarungFoldLine", () => ({ color: "#16386e" })));
      foldLine.position.set(0, 0.045, 0); this.sarung.add(foldLine);
      // flap kain yang melipat di atas bale (engsel di tepi kanan)
      this.flap = new THREE.Group();
      this.flap.position.set(0.22, 0.05, 0);
      const flapMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.3), clothMat);
      flapMesh.position.set(-0.21, 0.009, 0); flapMesh.castShadow = true;
      this.flap.add(flapMesh);
      this.sarung.add(this.flap);
      // tersampir di bahu: bidang kain bergelombang menjuntai
      const drapeGeo = new THREE.PlaneGeometry(0.36, 0.66, 12, 16);
      const posAttr = drapeGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i), y = posAttr.getY(i);
        const v = (0.33 - y) / 0.66;                                  // 0 atas, 1 bawah
        posAttr.setZ(i, Math.sin(x * 22) * 0.018 * (0.3 + v) + v * v * 0.05);
        posAttr.setX(i, x * (1 + v * 0.16));
      }
      drapeGeo.computeVertexNormals();
      this.drape = new THREE.Mesh(drapeGeo, clothMat);
      this.drape.castShadow = true;
      this.sarung.add(this.drape);
      // rumbai ujung sarung tersampir
      for (let i = 0; i < 7; i++) {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.07, 0.008),
          lam("sarungRumbai", () => ({ color: "#f0c450" })));
        fr.position.set(-0.17 + i * 0.057, -0.36, 0.05);
        this.drape.add(fr);
      }
      R.add(this.sarung);
      // contact shadow sarung saat di bale/sajadah
      this.sarungShadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24),
        new THREE.MeshBasicMaterial({ color: "#3a2c1c", transparent: true, opacity: 0.32, depthWrite: false }));
      this.sarungShadow.rotation.x = -Math.PI / 2;
      this.sarungShadow.scale.set(1, 0.72, 1);
      this.sarungShadow.renderOrder = 0.4;
      R.add(this.sarungShadow);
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

    this.baleGroup.visible = id <= 3;      // bale hanya di teras rumah (1-3)
    this.chairGroup.visible = id === 1 || id === 3; // kursi kosong istri
    // ---- sarung hero: terlipat / flap melipat / tersampir ----
    const ss = sarungState(id, f);
    this.sarung.position.set(ss.x, ss.y, ss.z);
    const draping = ss.mode === "drape" || ss.mode === "shoulder";
    const dk = ss.mode === "shoulder" ? 1 : ss.mode === "drape" ? ss.k : 0;
    this.folded.visible = dk < 0.55;
    this.folded.scale.setScalar(1 - dk * 0.55);
    this.flap.visible = ss.mode === "fold";
    if (ss.mode === "fold") this.flap.rotation.z = -0.06 - (ss.flap * 0.5 + 0.5) * 0.42;
    this.drape.visible = dk > 0.3;
    if (this.drape.visible) {
      const grow = Math.min(1, (dk - 0.3) / 0.7);
      this.drape.scale.set(0.7 + grow * 0.3, grow, 1);
      this.drape.position.y = 0.33 * (1 - grow) + 0.0;
      this.drape.rotation.z = Math.sin(t * 1.9) * 0.03 * dk;
      this.drape.rotation.x = Math.sin(t * 1.4 + 1) * 0.025 * dk;
    }
    this.sarung.rotation.y = ss.mode === "mat" ? 0.1 : ss.mode === "fold" ? -0.05 : 0;
    this.sarung.rotation.z = draping ? 0 : Math.sin(t * 1.6) * 0.012;
    // contact shadow hanya saat sarung bertumpu bale/sajadah
    const grounded = ss.mode === "fold" || ss.mode === "mat";
    this.sarungShadow.visible = grounded;
    if (grounded) {
      this.sarungShadow.position.set(ss.x, (ss.mode === "fold" ? BALE_TOP : 0.03) + 0.012, ss.z);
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
    const stages = [stageKakek(id, t, f, camInfo), stageIstri(id, t, f, camInfo),
      stageAnak(id, t, f, camInfo), stageCrowd(id, t, f, camInfo)];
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
