import { camAt, ibuPos, dimasPos, tetanggaPos, SHOT_BOUNDS, FRAME_WALL, frameState } from "../src/videos/wisuda/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/wisuda/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala ibu .86 dimas .88 tetangga .80, SU .00216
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
    add("ibu", ibuPos(id, f), 0.86);
    if ([3, 6, 7, 8].includes(id)) add("dimas", dimasPos(id, f), 0.88);
    if (id === 5) add("tetangga", tetanggaPos(id, f), 0.8);
    // tempat kosong/tempat bingkai hero di dinding + bingkai hero bergerak vs wajah utama
    const fs = frameState(id, f);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      list.push(...checkPropVsFace("tempat-kosong", { x: FRAME_WALL[0], y: FRAME_WALL[1], z: FRAME_WALL[2] }, 0.42, nm, face, headR(sc), cam));
      if (fs.visible) list.push(...checkPropVsFace("bingkai-hero", { x: fs.x, y: fs.y, z: fs.z }, 0.4 * fs.scale, nm, face, headR(sc), cam));
      // tiang lampu gantung + kusen jendela vs wajah
      list.push(...checkPropVsFace("lampu", { x: -1.0, y: 2.78, z: -2.25 }, 0.14, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("kusen-jendela", { x: -1.58, y: 2.02, z: -3.37 }, 0.1, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
