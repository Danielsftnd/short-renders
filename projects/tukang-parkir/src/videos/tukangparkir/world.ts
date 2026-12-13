// Dunia three.js "Tukang Parkir dan Mobil yang Tak Pernah Dijemput":
// lahan parkir rumah sakit — sedan biru tua pahlawan, mobil-mobil lain, garis parkir,
// pos jaga + palang, lampu parkir, gedung rumah sakit berlambang palang merah, pohon.
// Karakter kartu 2D gaya Broughton (cast.ts). update(id, f, camera) murni fungsi id + f.
import * as THREE from "three";
import { V, lam, Kit } from "./build";
import { ctex, rep } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { FPS, camAt, lightAt, HERO_CAR, GUARD_POS, LAMP_POS, HOSPITAL_Z, passingCarX, carShine } from "./story";
import { Pool, Actor, Fx, stageWiryo, stageVisitor, stageDoctor, stageChild, stageDimas } from "./cast";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 40, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moteTex = () => ctex("mote", 64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,244,200,1)"); gr.addColorStop(0.4, "rgba(255,230,160,0.55)"); gr.addColorStop(1, "rgba(255,230,160,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const asphaltTex = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#5c5c64"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(70,70,80,0.45)" : "rgba(140,140,150,0.3)";
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 7, 2 + r() * 5, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "rgba(40,40,48,0.28)";
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 24 + r() * 60, 14 + r() * 34, r() * Math.PI, 0, Math.PI * 2); g.fill();
  }
});
const grassTex = () => ctex("parkGrass", 512, 512, (g, r) => {
  g.fillStyle = "#5d8a46"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(44,76,32,0.4)" : "rgba(98,132,64,0.35)";
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 70, 16 + r() * 46, r() * Math.PI, 0, Math.PI * 2); g.fill();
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

/** Sedan kartun terbaca dari samping: bodi + kabin + jendela + roda + lampu. Panjang sumbu x. */
function makeCar(M: Mats, bodyMat: THREE.Material, darkMat: THREE.Material, opts: { shine?: boolean } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.58, 1.66), bodyMat);
  body.position.y = 0.56; body.castShadow = true; g.add(body);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.6), bodyMat);
  hood.position.set(1.42, 0.84, 0); hood.rotation.z = -0.13; hood.castShadow = true; g.add(hood);
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 1.6), bodyMat);
  trunk.position.set(-1.55, 0.86, 0); trunk.rotation.z = 0.08; g.add(trunk);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.48, 1.5), bodyMat);
  cabin.position.set(-0.16, 1.05, 0); cabin.castShadow = true; g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.54), darkMat);
  roof.position.set(-0.16, 1.32, 0); roof.castShadow = true; g.add(roof);
  // jendela samping (menghadap kamera +z) + kaca depan/belakang miring
  for (const [wx, ww] of [[-0.55, 0.62], [0.22, 0.66]] as const) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.36), M.carGlass);
    win.position.set(wx, 1.1, 0.76); g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.06, 0.42, 0.02), darkMat);
    frame.position.set(wx, 1.1, 0.745); g.add(frame);
    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.36), M.carGlass);
    win2.position.set(wx, 1.1, 0.765); g.add(win2);
  }
  // pilar miring kaca depan/belakang (siluet sedan, bukan van)
  for (const [px, rz] of [[0.78, -0.62], [-1.08, 0.58]] as const) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 1.46), bodyMat);
    pillar.position.set(px, 1.08, 0); pillar.rotation.z = rz; g.add(pillar);
    const glassSlope = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.3), M.carGlass);
    glassSlope.position.set(px, 1.1, 0); glassSlope.rotation.z = rz; g.add(glassSlope);
  }
  // garis pintu + gagang di sisi kamera
  for (const dx of [-0.95, -0.08, 0.78]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.52, 0.02), darkMat);
    line.position.set(dx, 0.58, 0.84); g.add(line);
  }
  for (const dx of [-0.62, 0.28]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.03), M.chrome);
    handle.position.set(dx, 0.78, 0.85); g.add(handle);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.07, 0.02), M.chrome);
  stripe.position.set(0, 0.42, 0.84); g.add(stripe);
  // roda + dop
  for (const wx of [-1.28, 1.28]) {
    for (const wz of [-0.78, 0.78]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 18), M.tire);
      wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.34, wz); wheel.castShadow = true; g.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 14), M.chrome);
      hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.34, wz); g.add(hub);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.055, 8, 18, Math.PI), darkMat);
    arch.position.set(wx, 0.36, 0.84); g.add(arch);
  }
  // lampu depan (kanan) + belakang (kiri) + bemper + spion
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.42), emissive(1.5, 1.35, 0.8));
  head.position.set(1.92, 0.66, 0.48); head.layers.set(NOINK); g.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.4), M.tailRed);
  tail.position.set(-1.92, 0.68, 0.48); g.add(tail);
  for (const bx of [-1.98, 1.98]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 1.7), M.chrome);
    bumper.position.set(bx, 0.36, 0); g.add(bumper);
  }
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.24), darkMat);
  mirror.position.set(0.86, 1.02, 0.92); g.add(mirror);
  let shineMat: THREE.MeshBasicMaterial | null = null;
  if (opts.shine) {
    shineMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false, fog: false });
    for (const [sx, sy, len] of [[-0.4, 0.72, 1.5], [0.55, 1.2, 0.9]] as const) {
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.09), shineMat);
      streak.position.set(sx, sy, 0.87); streak.rotation.z = -0.32; streak.layers.set(NOINK); g.add(streak);
    }
  }
  return { group: g, shineMat };
}

export class World {
  root = new THREE.Group();
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private lampGlow: THREE.Sprite;
  private guardGlow: THREE.Sprite;
  private heroShine: THREE.MeshBasicMaterial | null;
  private passing = new THREE.Group();
  private flower = new THREE.Group();
  private clouds: THREE.Group[] = [];
  private motes: THREE.Points; private moteBase: Float32Array; private moteMat: THREE.PointsMaterial;
  private lampLight: THREE.PointLight; private guardLight: THREE.PointLight;
  private birds: THREE.Group[] = [];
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

    M.asphalt = lam("asphalt", () => ({ color: "#d8d8de", map: rep(asphaltTex(), 11, 11) }));
    M.grass = lam("parkGrass", () => ({ color: "#7aa85e", map: rep(grassTex(), 4, 2) }));
    M.lineWhite = lam("lineWhite", () => ({ color: "#f2f0e4" }));
    M.lineYellow = lam("lineYellow", () => ({ color: "#f2c84a" }));
    M.curb = lam("curb", () => ({ color: "#a89e92" }));
    M.heroBlue = lam("heroBlue", () => ({ color: "#2e5a9a" }));
    M.heroDark = lam("heroDark", () => ({ color: "#1e3e6a" }));
    M.carRed = lam("carRed", () => ({ color: "#b83a32" }));
    M.carRedD = lam("carRedD", () => ({ color: "#7e261f" }));
    M.carGrey = lam("carGrey", () => ({ color: "#9aa2ac" }));
    M.carGreyD = lam("carGreyD", () => ({ color: "#646c76" }));
    M.carGreen = lam("carGreen", () => ({ color: "#3a7a52" }));
    M.carGreenD = lam("carGreenD", () => ({ color: "#265238" }));
    M.carCream = lam("carCream", () => ({ color: "#e8dcc0" }));
    M.carCreamD = lam("carCreamD", () => ({ color: "#b8a888" }));
    M.carGlass = lam("carGlass", () => ({ color: "#9fc4dc" }));
    M.chrome = lam("chrome", () => ({ color: "#d2d8de" }));
    M.tire = lam("tire", () => ({ color: "#1e1e22" }));
    M.tailRed = lam("tailRed", () => ({ color: "#c82e2e" }));
    M.wallHosp = lam("wallHosp", () => ({ color: "#e8e2d4" }));
    M.wallHospD = lam("wallHospD", () => ({ color: "#c8bfa8" }));
    M.hospBlue = lam("hospBlue", () => ({ color: "#2e6a9a" }));
    M.crossRed = lam("crossRed", () => ({ color: "#d8352c" }));
    M.windowLit = lam("windowLit", () => ({ color: "#f5d98a" }));
    M.windowDark = lam("windowDark", () => ({ color: "#3a546e" }));
    M.woodDark = lam("woodDark", () => ({ color: "#4a3220" }));
    M.woodLight = lam("woodLight", () => ({ color: "#8a6238" }));
    M.roofTerra = lam("roofTerra", () => ({ color: "#a84a28" }));
    M.metal = lam("metal", () => ({ color: "#3a3a42" }));
    M.metalLight = lam("metalLight", () => ({ color: "#8a8a92" }));
    M.trunk = lam("trunk", () => ({ color: "#4a3220" }));
    M.leaf = lam("leaf", () => ({ color: "#3a7a32" }));
    M.leafLight = lam("leafLight", () => ({ color: "#4a9a42" }));
    M.leafDark = lam("leafDark", () => ({ color: "#2a5a28" }));
    M.coneOrange = lam("coneOrange", () => ({ color: "#e86a1e" }));
    M.bucket = lam("bucket", () => ({ color: "#2e7a9a" }));
    M.cloud = lam("cloudWhite", () => ({ color: "#f4f6fa" }));
    M.puddle = lam("puddle", () => ({ color: "#8fb8d4" }));
    M.planter = lam("planter", () => ({ color: "#a84a28" }));
    M.benchWood = lam("benchWood", () => ({ color: "#7a5a38" }));
    M.binGreen = lam("binGreen", () => ({ color: "#2e6a4a" }));
    M.ambWhite = lam("ambWhite", () => ({ color: "#f4f6f8" }));
    M.ambRed = lam("ambRed", () => ({ color: "#d8352c" }));
    M.leafFall = lam("leafFall", () => ({ color: "#d89a3a" }));

    // ================= TANAH: aspal parkir + rumput tepi + garis petak =================
    {
      const asphalt = new THREE.Mesh(quadUp(-16, 16, -12, 9, 0), M.asphalt);
      asphalt.receiveShadow = true; R.add(asphalt);
      const grassBack = new THREE.Mesh(quadUp(-30, 30, -30, -12, -0.02), M.grass);
      grassBack.receiveShadow = false; R.add(grassBack);
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(quadUp(sx * 8.5, sx * 30, -12, 9, -0.02), M.grass);
        side.receiveShadow = false; R.add(side);
      }
      // garis petak parkir (putih) untuk deretan sedan di z -4,1 dan deretan belakang z -7,4
      for (const rowZ of [-4.1, -7.4]) {
        for (let i = -3; i <= 3; i++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.015, 2.6), M.lineWhite);
          line.position.set(i * 2.55 + 0.55, 0.012, rowZ); R.add(line);
        }
        const back = new THREE.Mesh(new THREE.BoxGeometry(17, 0.015, 0.09), M.lineWhite);
        back.position.set(0.55, 0.012, rowZ - 1.3); R.add(back);
      }
      // garis kuning jalur masuk di depan
      const yellow = new THREE.Mesh(new THREE.BoxGeometry(17, 0.015, 0.14), M.lineYellow);
      yellow.position.set(0, 0.012, -1.55); R.add(yellow);
      // trotoar + kerb di depan gedung
      const walk = new THREE.Mesh(quadUp(-14, 14, -10.2, -8.9, 0.05), M.curb);
      walk.receiveShadow = false; R.add(walk);
      // kerucut parkir oranye
      for (const [cx, cz] of [[-3.4, -1.9], [3.6, -1.9], [2.9, -5.9]] as const) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.46, 12), M.coneOrange);
        cone.position.set(cx, 0.23, cz); cone.castShadow = true; R.add(cone);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.1, 12), M.lineWhite);
        band.position.set(cx, 0.26, cz); R.add(band);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), M.coneOrange);
        base.position.set(cx, 0.02, cz); R.add(base);
      }
      // ember + kain lap di dekat sedan pahlawan
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.34, 14), M.bucket);
      bucket.position.set(-1.85, 0.17, -2.95); bucket.castShadow = true; R.add(bucket);
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), M.carGlass);
      water.rotation.x = -Math.PI / 2; water.position.set(-1.85, 0.335, -2.95); R.add(water);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.24), M.lineYellow);
      cloth.position.set(-1.55, 0.03, -2.7); cloth.rotation.y = 0.5; R.add(cloth);
    }


    // ================= PROPERTI PADAT LAHAN PARKIR (kualitas GPU) =================
    {
      // wheel stops di tiap petak deretan utama
      for (let i = -3; i <= 3; i++) {
        for (const dx of [-0.62, 0.62]) {
          const stop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.13, 0.16), M.curb);
          stop.position.set(i * 2.55 + 0.55 + dx, 0.065, -5.05); stop.castShadow = true; R.add(stop);
        }
      }
      // speed bump bergaris kuning-hitam di jalur depan
      for (let i = 0; i < 9; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.3), i % 2 ? M.metal : M.lineYellow);
        seg.position.set(-2.7 + i * 0.62, 0.03, -1.28); seg.castShadow = true; R.add(seg);
      }
      // genangan memantulkan langit
      for (const [px, pz, sx, sz] of [[-2.2, -1.15, 1.5, 0.8], [2.6, -2.15, 1.25, 0.7], [0.4, 0.7, 1.9, 0.95]] as const) {
        const pud = new THREE.Mesh(new THREE.CircleGeometry(0.5, 22), M.puddle);
        pud.rotation.x = -Math.PI / 2; pud.scale.set(sx, sz, 1); pud.position.set(px, 0.018, pz); R.add(pud);
      }
      // daun gugur berserakan
      let seed = 913;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 46; i++) {
        const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.035 + rnd() * 0.035, 7), i % 3 ? M.leafFall : M.leafDark);
        leaf.rotation.x = -Math.PI / 2; leaf.rotation.z = rnd() * Math.PI;
        leaf.position.set(-5.5 + rnd() * 11, 0.02, -6.4 + rnd() * 7.4); R.add(leaf);
      }
      // pot bunga di trotoar gedung + bangku + tempat sampah
      for (const px of [-3.4, -1.9, 1.9, 3.4]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 12), M.planter);
        pot.position.set(px, 0.23, -8.55); pot.castShadow = true; R.add(pot);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), M.leaf);
        bush.position.set(px, 0.55, -8.55); bush.castShadow = true; R.add(bush);
        for (let i = 0; i < 5; i++) {
          const bl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), lam("potBloom" + (i % 3), () => ({ color: ["#d8352c", "#f2c84a", "#e86aa8"][i % 3] })));
          bl.position.set(px + Math.cos(i * 1.7) * 0.22, 0.68 + (i % 2) * 0.09, -8.42); R.add(bl);
        }
      }
      for (const bx of [-2.65, 2.65]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.42), M.benchWood);
        seat.position.set(bx, 0.46, -8.5); seat.castShadow = true; R.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.06), M.benchWood);
        back.position.set(bx, 0.78, -8.72); R.add(back);
        for (const lx of [-0.5, 0.5]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.38), M.metal);
          leg.position.set(bx + lx, 0.23, -8.5); R.add(leg);
        }
      }
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.58, 12), M.binGreen);
      bin.position.set(-3.15, 0.29, -2.6); bin.castShadow = true; R.add(bin);
      const binLid = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 12), M.metal);
      binLid.position.set(-3.15, 0.62, -2.6); R.add(binLid);
      // mesin tiket parkir di dekat pos
      const ticket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.34), M.hospBlue);
      ticket.position.set(-1.55, 0.58, -3.55); ticket.castShadow = true; R.add(ticket);
      const ticketScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.34), M.windowLit);
      ticketScreen.position.set(-1.55, 0.88, -3.37); R.add(ticketScreen);
      const ticketSlot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.03), M.metal);
      ticketSlot.position.set(-1.55, 0.58, -3.37); R.add(ticketSlot);
      // pagar rendah di tepi belakang lahan
      for (let i = -7; i <= 7; i++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 7), M.metalLight);
        post.position.set(i * 1.05, 0.43, -8.95); R.add(post);
      }
      for (const ry of [0.45, 0.8]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 15.2, 7), M.metalLight);
        rail.rotation.z = Math.PI / 2; rail.position.set(0, ry, -8.95); R.add(rail);
      }
      // ambulans putih berpalang merah di deretan belakang kanan
      const amb = new THREE.Group();
      const ambBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 1.55), M.ambWhite);
      ambBody.position.set(-0.45, 0.95, 0); ambBody.castShadow = true; amb.add(ambBody);
      const ambCab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.5), M.ambWhite);
      ambCab.position.set(1.3, 0.75, 0); ambCab.castShadow = true; amb.add(ambCab);
      const ambWin = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), M.carGlass);
      ambWin.position.set(1.32, 0.95, 0.76); amb.add(ambWin);
      const ambStripe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 0.03), M.ambRed);
      ambStripe.position.set(0.05, 0.72, 0.79); amb.add(ambStripe);
      const ambCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.03), M.ambRed);
      ambCrossV.position.set(-0.55, 1.18, 0.79); amb.add(ambCrossV);
      const ambCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.03), M.ambRed);
      ambCrossH.position.set(-0.55, 1.18, 0.79); amb.add(ambCrossH);
      for (const wx of [-1.15, 1.25]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 16), M.tire);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.33, 0.72); amb.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 12), M.chrome);
        hub.rotation.x = Math.PI / 2; hub.position.set(wx, 0.33, 0.72); amb.add(hub);
      }
      const ambLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), emissive(1.8, 0.35, 0.3));
      ambLight.position.set(1.3, 1.3, 0); ambLight.layers.set(NOINK); amb.add(ambLight);
      amb.position.set(5.6, 0, -7.45); amb.scale.setScalar(0.86);
      R.add(amb);
    }

    // ================= SEDAN PAHLAWAN + MOBIL LAIN =================
    {
      const hero = makeCar(M, M.heroBlue, M.heroDark, { shine: true });
      hero.group.position.set(HERO_CAR[0], 0, HERO_CAR[2]);
      hero.group.scale.setScalar(0.86);
      hero.group.rotation.y = -0.06;
      R.add(hero.group);
      this.heroShine = hero.shineMat;
      const parked: [number, number, string, string, number][] = [
        [-3.7, -4.35, "carRed", "carRedD", 0.82],
        [4.8, -4.35, "carGrey", "carGreyD", 0.82],
        [-2.6, -7.5, "carGreen", "carGreenD", 0.9],
        [2.9, -7.5, "carCream", "carCreamD", 0.9],
        [-6.4, -7.5, "carGrey", "carGreyD", 0.9],
        [6.8, -7.5, "carRed", "carRedD", 0.9],
      ];
      for (const [cx, cz, b, d, s] of parked) {
        const car = makeCar(M, M[b], M[d]);
        car.group.position.set(cx, 0, cz);
        car.group.scale.setScalar(s);
        R.add(car.group);
      }
      const passing = makeCar(M, M.carCream, M.carCreamD);
      this.passing.add(passing.group);
      this.passing.position.set(-7, 0, -5.72);
      this.passing.scale.setScalar(0.78);
      this.passing.visible = false;
      R.add(this.passing);
    }

    // ================= BUNGA DI KAP SEDAN (shot 7-8) =================
    {
      const g = this.flower;
      for (let i = 0; i < 5; i++) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), M.leafDark);
        stem.position.set((i - 2) * 0.05, 0.08, 0); stem.rotation.z = (i - 2) * 0.16; g.add(stem);
        const cols = ["#d8352c", "#f2c84a", "#f5f2e8", "#e86aa8", "#d8352c"];
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lam("bloom" + i, () => ({ color: cols[i] })));
        bloom.position.set((i - 2) * 0.09, 0.22, 0); g.add(bloom);
      }
      g.position.set(1.28, 0.84, -3.34);
      g.visible = false;
      R.add(g);
    }

    // ================= POS JAGA + PALANG =================
    {
      const g = new THREE.Group();
      const booth = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.05, 1.15), M.wallHosp);
      booth.position.y = 1.03; booth.castShadow = true; g.add(booth);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.45), M.roofTerra);
      roof.position.y = 2.14; roof.rotation.z = 0.04; roof.castShadow = true; g.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.72), M.windowLit);
      win.position.set(0, 1.42, 0.59); g.add(win);
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.04), M.woodDark);
      winFrame.position.set(0, 1.42, 0.575); g.add(winFrame);
      const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.72), M.windowLit);
      win2.position.set(0, 1.42, 0.6); g.add(win2);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.25, 0.05), M.hospBlue);
      door.position.set(0, 0.63, 0.59); g.add(door);
      this.guardGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.3, 0.95, 0.5), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0 }));
      this.guardGlow.position.set(0, 1.42, 0.75); this.guardGlow.scale.setScalar(0.9);
      this.guardGlow.layers.set(NOINK); g.add(this.guardGlow);
      g.position.set(GUARD_POS[0], 0, GUARD_POS[2]);
      R.add(g);
      // palang parkir bergaris merah-putih di samping pos
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.22), M.metalLight);
      post.position.set(-3.75, 0.48, -2.05); post.castShadow = true; R.add(post);
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.06), i % 2 ? M.lineWhite : M.crossRed);
        seg.position.set(-3.75 + 0.32 + i * 0.44, 0.98, -2.05); seg.castShadow = true; R.add(seg);
      }
    }

    // ================= LAMPU PARKIR =================
    {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 3.6, 8), M.metal);
      pole.position.y = 1.8; pole.castShadow = true; g.add(pole);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), M.metal);
      arm.rotation.z = Math.PI / 2; arm.position.set(-0.45, 3.55, 0); g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.2), M.metalLight);
      head.position.set(-0.9, 3.5, 0); g.add(head);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), emissive(1.7, 1.2, 0.55));
      bulb.position.set(-0.9, 3.4, 0); bulb.layers.set(NOINK); g.add(bulb);
      this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.4, 1.0, 0.55), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, opacity: 0 }));
      this.lampGlow.position.set(-0.9, 3.4, 0); this.lampGlow.scale.setScalar(1.5);
      this.lampGlow.layers.set(NOINK); g.add(this.lampGlow);
      g.position.set(LAMP_POS[0], 0, LAMP_POS[2]);
      R.add(g);
    }

    // ================= GEDUNG RUMAH SAKIT (latar) =================
    {
      const g = new THREE.Group();
      const main = new THREE.Mesh(new THREE.BoxGeometry(15, 5.6, 1.2), M.wallHosp);
      main.position.y = 2.8; main.receiveShadow = true; g.add(main);
      const band = new THREE.Mesh(new THREE.BoxGeometry(15.1, 0.7, 1.25), M.hospBlue);
      band.position.y = 5.25; g.add(band);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.28, 1.7), M.wallHospD);
      roof.position.y = 5.75; g.add(roof);
      // lambang palang merah besar di tengah atas (tanpa tulisan)
      const signBg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.1), M.lineWhite);
      signBg.position.set(0, 4.05, 0.66); g.add(signBg);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.16, 0.12), M.crossRed);
      crossV.position.set(0, 4.05, 0.68); g.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.12), M.crossRed);
      crossH.position.set(0, 4.05, 0.68); g.add(crossH);
      // jendela-jendela (sebagian menyala hangat)
      for (let r = 0; r < 3; r++) {
        for (let i = -6; i <= 6; i++) {
          if (r === 2 && Math.abs(i) <= 1) continue;
          const lit = (i * 7 + r * 13) % 4 === 0;
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.85), lit ? M.windowLit : M.windowDark);
          win.position.set(i * 1.12, 1.55 + r * 1.35, 0.62); g.add(win);
        }
      }
      // pintu masuk + kanopi
      const entrance = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.9, 0.1), M.windowDark);
      entrance.position.set(0, 0.95, 0.62); g.add(entrance);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.14, 1.1), M.hospBlue);
      canopy.position.set(0, 2.05, 1.0); canopy.castShadow = true; g.add(canopy);
      for (const px of [-1.35, 1.35]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.05, 8), M.metalLight);
        post.position.set(px, 1.02, 1.45); g.add(post);
      }
      g.position.set(0, 0, HOSPITAL_Z);
      R.add(g);
    }

    // ================= POHON + SEMAK + AWAN =================
    {
      for (const [tx, tz, s] of [[-5.6, -6.2, 1.25], [5.9, -6.0, 1.15], [-7.2, -2.6, 1.4], [7.4, -2.4, 1.3], [-4.9, -9.2, 1.1], [5.2, -9.2, 1.2]] as const) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.9 * s, 8), M.trunk);
        trunk.position.set(tx, 0.95 * s, tz); trunk.castShadow = true; R.add(trunk);
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 12, 10), M.leaf);
        c1.position.set(tx, 2.5 * s, tz); c1.castShadow = true; R.add(c1);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.68 * s, 10, 8), M.leafLight);
        c2.position.set(tx + 0.58 * s, 1.9 * s, tz + 0.2); c2.castShadow = true; R.add(c2);
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.52 * s, 10, 8), M.leafDark);
        c3.position.set(tx - 0.52 * s, 2.0 * s, tz - 0.15); R.add(c3);
      }
      for (const [bx, bz, s] of [[-4.3, -8.6, 1.0], [4.4, -8.6, 0.9], [-6.8, -5.2, 0.8], [7.0, -5.0, 0.85]] as const) {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45 * s, 10, 8), M.leafDark);
        bush.scale.y = 0.6; bush.position.set(bx, 0.2 * s, bz); bush.castShadow = true; R.add(bush);
      }
      for (const [cx, cy, cz, s] of [[-20, 24, -65, 2.2], [10, 28, -75, 2.8], [28, 22, -58, 1.8], [-8, 30, -85, 3.2]] as const) {
        const cl = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.9 * s * (0.7 + (i % 3) * 0.25), 10, 8), M.cloud);
          puff.position.set((i - 1.5) * 1.1 * s, (i % 2) * 0.4 * s, 0);
          puff.scale.y = 0.55;
          cl.add(puff);
        }
        cl.position.set(cx, cy, cz);
        cl.traverse((o) => { o.layers.set(NOINK); });
        this.clouds.push(cl);
        R.add(cl);
      }
    }
    // lampu titik hangat (malam/senja) + partikel debu/kunang + burung latar
    this.lampLight = new THREE.PointLight("#ffb86a", 0, 9, 1.6);
    this.lampLight.position.set(LAMP_POS[0] - 0.9, 3.35, LAMP_POS[2] + 0.4);
    R.add(this.lampLight);
    this.guardLight = new THREE.PointLight("#ffc98a", 0, 6, 1.6);
    this.guardLight.position.set(GUARD_POS[0], 1.5, GUARD_POS[2] + 0.9);
    R.add(this.guardLight);
    {
      const N = 260;
      this.moteBase = new Float32Array(N * 3);
      let seed = 517;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        this.moteBase[i * 3] = -6 + rnd() * 12;
        this.moteBase[i * 3 + 1] = 0.25 + rnd() * 3.4;
        this.moteBase[i * 3 + 2] = -8 + rnd() * 11;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.moteMat = new THREE.PointsMaterial({ map: moteTex(), color: "#ffe9b0", size: 0.09, transparent: true, opacity: 0.5, fog: false, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending });
      this.motes = new THREE.Points(geo, this.moteMat);
      this.motes.frustumCulled = false; this.motes.layers.set(NOINK);
      R.add(this.motes);
    }
    for (let i = 0; i < 5; i++) {
      const bird = new THREE.Group();
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.1), M.metal);
        wing.position.x = side * 0.17; wing.rotation.z = side * 0.5; bird.add(wing);
      }
      bird.position.set(-14 + i * 6.5, 7.5 + (i % 3) * 1.3, -26 - i * 3);
      bird.traverse((o) => { o.layers.set(NOINK); });
      this.birds.push(bird);
      R.add(bird);
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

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
    const sunDir = lightKey === "night"
      ? new THREE.Vector3(0.35, 0.85, 0.35).normalize()
      : new THREE.Vector3(0.45, 0.8, 0.4).normalize();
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
    // lampu parkir + jendela pos menyala malam/senja
    const glow = lightKey === "night" ? 0.4 : lightKey === "golden" || lightKey === "dawn" ? 0.16 : 0;
    (this.lampGlow.material as THREE.SpriteMaterial).opacity = glow;
    (this.guardGlow.material as THREE.SpriteMaterial).opacity = glow * 0.8;
    this.lampLight.intensity = lightKey === "night" ? 26 : lightKey === "golden" || lightKey === "dawn" ? 9 : 0;
    this.guardLight.intensity = lightKey === "night" ? 12 : lightKey === "golden" || lightKey === "dawn" ? 5 : 0;
    // partikel: debu emas siang, kunang-kunang malam
    {
      const pos = this.motes.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 260; i++) {
        const bx = this.moteBase[i * 3], by = this.moteBase[i * 3 + 1], bz = this.moteBase[i * 3 + 2];
        pos.setXYZ(i,
          bx + Math.sin(t * 0.35 + i * 1.7) * 0.45,
          by + Math.sin(t * 0.55 + i * 2.3) * 0.28,
          bz + Math.cos(t * 0.28 + i * 1.3) * 0.35);
      }
      pos.needsUpdate = true;
      this.moteMat.opacity = lightKey === "night" ? 0.85 : lightKey === "golden" || lightKey === "dawn" ? 0.65 : 0.38;
      this.moteMat.size = lightKey === "night" ? 0.13 : 0.085;
    }
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.position.x += 0.012 + i * 0.0015;
      b.position.y += Math.sin(t * 2.2 + i * 1.9) * 0.004;
      if (b.position.x > 20) b.position.x = -20;
      b.children.forEach((w, wi) => { w.rotation.z = (wi ? 1 : -1) * (0.35 + Math.sin(t * 7 + i) * 0.35); });
    }
    // kilau sedan + bunga di kap + mobil melintas shot 3
    if (this.heroShine) this.heroShine.opacity = 0.18 + 0.3 * carShine(f);
    this.flower.visible = f >= 1328;
    if (id === 3) {
      this.passing.visible = true;
      this.passing.position.x = passingCarX(f);
    } else this.passing.visible = false;
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].position.x += 0.0012;
      if (this.clouds[i].position.x > 44) this.clouds[i].position.x = -44;
    }
    // karakter kartu 2D
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const camInfo = { pos: cam.position, right };
    const stages = [
      stageWiryo(id, t, f, camInfo),
      stageVisitor(id, t, f, camInfo),
      stageDoctor(id, t, f, camInfo),
      stageChild(id, t, f, camInfo),
      stageDimas(id, t, f, camInfo),
    ];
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
