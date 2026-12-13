import { camAt, wiryoPos, ratnaPos, SHOT_BOUNDS, bellState } from "../src/videos/bel/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/bel/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala Wiryo .88 Ratna .86, SU .00216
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
    add("wiryo", wiryoPos(id, f), 0.88);
    if ([6, 7, 8].includes(id)) add("ratna", ratnaPos(id, f), 0.86);
    const bs = bellState(id, f);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      // bel hero (pusat badan bel) vs wajah
      list.push(...checkPropVsFace("bel-hero", { x: bs.x, y: bs.y - 0.2, z: bs.z }, 0.17, nm, face, headR(sc), cam));
      // pilar koridor + tiang bendera + pilar gerbang vs wajah
      list.push(...checkPropVsFace("pilar", { x: 1.02, y: 1.6, z: -3.02 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("tiang-bendera", { x: -1.3, y: 2.0, z: -2.85 }, 0.05, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pilar-gerbang", { x: -1.06, y: 1.2, z: -1.5 }, 0.2, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pilar-gerbang-r", { x: 1.06, y: 1.2, z: -1.5 }, 0.2, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
