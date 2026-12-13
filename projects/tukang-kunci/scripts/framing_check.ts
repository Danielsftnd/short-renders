import { camAt, slametPos, sariPos, putriPos, tetanggaPos, SHOT_BOUNDS, PADLOCK, PADLOCK_R } from "../src/videos/kunci/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/kunci/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala slamet .98 sari/putri .92 tetangga .94, SU .00216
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
      if (p.x > 90) return;
      list.push(...checkCharacter(`${nm} s${id}f${f}`, { x: p.x, y: headY(p.y, sc), z: p.z }, headR(sc),
        { x: p.x, y: p.y, z: p.z }, p.y, bodyH(sc), cam));
      faces.push([nm, p, sc]);
    };
    add("slamet", slametPos(id, f), 0.98);
    add("sari", sariPos(id), 0.92);
    add("putri", putriPos(id, f), 0.92);
    add("tetangga", tetanggaPos(id, f), 0.94);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      // gembok hero + tiang kait + tiang pagar + papan kunci + pohon vs wajah
      if (id !== 4) list.push(...checkPropVsFace("gembok-hero", { x: PADLOCK[0], y: PADLOCK[1], z: PADLOCK[2] }, PADLOCK_R, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("tiang-kait", { x: 1.82, y: 0.8, z: -3.05 }, 0.11, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("tiang-pagar-l", { x: -0.62, y: 0.8, z: -3.05 }, 0.11, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("papan-kunci", { x: -1.42, y: 1.52, z: -3.6 }, 0.35, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pohon-r", { x: 3.15, y: 1.2, z: -3.65 }, 0.16, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("tiang-tenda", { x: -0.74, y: 1.2, z: -2.76 }, 0.05, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
