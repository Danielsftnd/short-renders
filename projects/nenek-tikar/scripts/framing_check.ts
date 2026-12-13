import { camAt, nenekPos, darmiPos, ibuPos, SHOT_BOUNDS, EMPTY_X, TIKAR_Y } from "../src/videos/tikar/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/tikar/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala nenek/darmi .86 ibu .84 jamaah .79, SU .00216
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
    add("nenek", nenekPos(id, f), 0.86);
    if (id === 2 || id === 7) add("darmi", darmiPos(id), 0.86);
    if ([5, 6, 8].includes(id)) add("ibu", ibuPos(id, f), 0.84);
    if ([3, 4, 6, 8].includes(id)) add("jamaah-l", { x: -0.8, y: 0.32, z: -2.98 }, 0.79);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      // tikar hero (pusat + ujung kosong) vs wajah
      list.push(...checkPropVsFace("tikar-pusat", { x: -0.08, y: TIKAR_Y, z: -2.24 }, 0.3, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("ujung-kosong", { x: EMPTY_X, y: TIKAR_Y, z: -2.08 }, 0.2, nm, face, headR(sc), cam));
      // pilar + lampu gantung + pagar bambu vs wajah
      list.push(...checkPropVsFace("pilar-l", { x: -1.32, y: 1.6, z: -3.02 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pilar-r", { x: 1.62, y: 1.6, z: -3.02 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("lampu-tengah", { x: 0, y: 2.72, z: -3.28 }, 0.09, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-l", { x: -1.34, y: 0.6, z: -1.3 }, 0.08, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-r", { x: 1.34, y: 0.6, z: -1.3 }, 0.08, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
