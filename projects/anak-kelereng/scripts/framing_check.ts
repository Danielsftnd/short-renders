import { camAt, rakaPos, kakakPos, bimoPos, friendPos, marbleState, SHOT_BOUNDS, CIRCLE, MARBLE_R } from "../src/videos/kelereng/story";
import { checkCharacter, checkPropVsFace } from "../src/videos/kelereng/framing";
// Kepala kartu: design head center y340/1000, kaki 975; skala raka .86 (kecil .74) kakak 1.0 bimo .84 teman .74, SU .00216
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
    add("raka", rakaPos(id, f), id === 2 ? 0.74 : 0.86);
    if (id === 2) add("kakak", kakakPos(id), 1.0);
    if ([4, 5, 6, 7, 8].includes(id)) add("bimo", bimoPos(id, f), 0.84);
    if ([1, 3, 5, 6, 7, 8].includes(id)) {
      const p0 = friendPos(id, 0); if (p0.x < 90) add("teman0", p0, 0.74);
      const p1 = friendPos(id, 1); if (p1.x < 90) add("teman1", p1, 0.74);
    }
    const ms = marbleState(id, f);
    for (const [nm, fp, sc] of faces) {
      const face = { x: fp.x, y: headY(fp.y, sc), z: fp.z };
      // kelereng hero (bila 3D tampil) + pusat lingkaran vs wajah
      if (ms.visible) list.push(...checkPropVsFace("kelereng-hero", { x: ms.x, y: ms.y, z: ms.z }, MARBLE_R, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("lingkaran", { x: CIRCLE[0], y: 0.02, z: CIRCLE[2] }, 0.3, nm, face, headR(sc), cam));
      // pilar veranda + batang pohon + pagar rendah vs wajah
      list.push(...checkPropVsFace("pilar-l", { x: -1.62, y: 1.55, z: -3.52 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pilar-r", { x: 1.72, y: 1.55, z: -3.52 }, 0.1, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pohon-r", { x: 2.05, y: 1.2, z: -3.15 }, 0.16, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pohon-l", { x: -2.2, y: 1.1, z: -3.3 }, 0.15, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-l", { x: -1.58, y: 0.45, z: -1.05 }, 0.08, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("pagar-r", { x: 1.58, y: 0.45, z: -1.05 }, 0.08, nm, face, headR(sc), cam));
      list.push(...checkPropVsFace("bunting", { x: 0, y: 2.8, z: -3.42 }, 0.14, nm, face, headR(sc), cam));
    }
    if (list.length) { issues += list.length; console.log(list.map((i) => i.detail).join("\n")); }
    else console.log(`shot ${id} f${f} OK`);
  }
}
console.log(issues === 0 ? "FRAMING_OK" : `FRAMING_ISSUES=${issues}`);
