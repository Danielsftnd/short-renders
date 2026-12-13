import { camAt, kakekPos, istriPos, anakPos, SHOT_BOUNDS, sarungState } from "../src/videos/sarung/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/sarung/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala kakek .88 istri .86 anak .66/.58, SU .00216
const headY = (feetY: number, scale: number) => feetY + (975 - 340) * 0.00216 * scale;
const headR = (scale: number) => 122 * 0.00216 * scale;
const bodyH = (scale: number) => (975 - 190) * 0.00216 * scale;
let issues = 0;
for (let id = 1; id <= 8; id++) {
  for (const frac of [0.02, 0.5, 0.98]) {
    const f = Math.round(SHOT_BOUNDS[id - 1] + frac * (SHOT_BOUNDS[id] - SHOT_BOUNDS[id - 1]));
    const c = camAt(id, f);
    const cam = { position: { x: c.pos[0], y: c.pos[1], z: c.pos[2] }, lookAt: { x: c.look[0], y: c.look[1], z: c.look[2] }, fovDeg: c.fov };
    const list: { detail: string }[] = [];
    const faces: [string, { x: number; y: number; z: number }, number][] = [];
    const add = (nm: string, p: { x: number; y: number; z: number }, sc: number) => {
      list.push(...checkCharacter(`${nm} s${id}f${f}`, { x: p.x, y: headY(p.y, sc), z: p.z }, headR(sc),
        { x: p.x, y: p.y, z: p.z }, p.y, bodyH(sc), cam));
      faces.push([nm, p, sc]);
    };
    add("kakek", kakekPos(id, f), 0.88);
    if (id === 2) { add("istri", istriPos(id), 0.86); add("anak-kecil", anakPos(id, f), 0.58); }
    if ([5, 6, 7, 8].includes(id)) add("anak", anakPos(id, f), 0.66);
    const ss = sarungState(id, f);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      // sarung hero (pusat kain) vs wajah
      list.push(...checkPropVsFace("sarung-hero", { x: ss.x, y: ss.y, z: ss.z }, 0.24, nm, face, headR(sc), cam));
      // pilar teras + menara + pagar bambu vs wajah
      list.push(...checkPropVsFace("pilar-l", { x: -1.05, y: 1.6, z: -3.02 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pilar-r", { x: 1.05, y: 1.6, z: -3.02 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("menara", { x: 2.35, y: 2.0, z: -3.7 }, 0.2, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-l", { x: -1.22, y: 0.6, z: -1.38 }, 0.08, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-r", { x: 1.22, y: 0.6, z: -1.38 }, 0.08, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
