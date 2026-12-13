// framing.ts — helper anti-cacat untuk short 3D vertikal (audit 2026-12-12).
// Masalah yang dicegah (bukti di QUALITY_AUDIT_2026-12-12.md):
//  1. Karakter utama kecil & tenggelam di foreground kosong / zona bawah Shorts.
//  2. Prop menutupi/membelah wajah (tiang payung, layang-layang, pagar, meja).
//  3. Karakter terpotong tepi frame saat kamera bergerak.
//  4. Kaki melayang / menembus tanah karena tidak ada cek kontak tanah.
//
// Cara pakai: panggil assertShotFraming() di mode dev (still diagnostik) untuk
// tiap shot pada beberapa frame sampel (awal, tengah, akhir, transisi).
// Semua fungsi murni matematika; terima objek {x,y,z} apa pun (Vector3 cocok).

export interface V3 { x: number; y: number; z: number }
export interface CameraSpec {
  position: V3;
  lookAt: V3;
  fovDeg: number;      // vertikal
  aspect?: number;     // default 1080/1920
}

// Zona aman Shorts (fraksi frame): atas 8%, kanan 16%, bawah 25%, kiri 4%.
export const SAFE = { top: 0.08, right: 0.16, bottom: 0.25, left: 0.04 };

const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: V3, b: V3): V3 => ({
  x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x,
});
const norm = (a: V3): V3 => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };

/** Proyeksikan titik dunia ke koordinat frame ternormalisasi (0..1, y ke bawah). */
export function project(p: V3, cam: CameraSpec): { u: number; v: number; depth: number } {
  const aspect = cam.aspect ?? 1080 / 1920;
  const fwd = norm(sub(cam.lookAt, cam.position));
  const right = norm(cross(fwd, { x: 0, y: 1, z: 0 }));
  const up = cross(right, fwd);
  const d = sub(p, cam.position);
  const depth = dot(d, fwd);
  const tanV = Math.tan((cam.fovDeg * Math.PI) / 360);
  const xNdc = dot(d, right) / (depth * tanV * aspect);
  const yNdc = dot(d, up) / (depth * tanV);
  return { u: (xNdc + 1) / 2, v: (1 - yNdc) / 2, depth };
}

export interface FramingIssue { kind: string; detail: string }

/**
 * Cek satu karakter utama pada satu frame.
 * head: pusat kepala dunia; headRadius: radius kepala dunia;
 * feetY: y telapak kaki; groundY: y permukaan tanah di posisi karakter;
 * bodyHeight: tinggi total karakter (untuk cek ukuran di frame).
 */
export function checkCharacter(
  name: string,
  head: V3, headRadius: number,
  feet: V3, groundY: number,
  bodyHeight: number,
  cam: CameraSpec,
): FramingIssue[] {
  const issues: FramingIssue[] = [];
  const h = project(head, cam);
  const f = project(feet, cam);
  if (h.depth <= 0) { issues.push({ kind: 'behind-camera', detail: `${name}: kepala di belakang kamera` }); return issues; }

  // 1) Kepala harus utuh di dalam zona aman (dengan margin radius kepala).
  const aspect = cam.aspect ?? 1080 / 1920;
  const tanV = Math.tan((cam.fovDeg * Math.PI) / 360);
  const rV = headRadius / (h.depth * tanV) / 2;          // radius kepala, fraksi tinggi frame
  const rU = headRadius / (h.depth * tanV * aspect) / 2; // fraksi lebar frame
  if (h.u - rU < SAFE.left) issues.push({ kind: 'edge-cut', detail: `${name}: kepala terpotong tepi kiri (u=${h.u.toFixed(2)})` });
  if (h.u + rU > 1 - SAFE.right) issues.push({ kind: 'edge-cut', detail: `${name}: kepala masuk zona kanan Shorts (u=${h.u.toFixed(2)})` });
  if (h.v - rV < SAFE.top) issues.push({ kind: 'edge-cut', detail: `${name}: kepala masuk zona atas Shorts (v=${h.v.toFixed(2)})` });
  if (h.v > 1 - SAFE.bottom) issues.push({ kind: 'safe-zone', detail: `${name}: wajah di zona bawah Shorts (v=${h.v.toFixed(2)} > 0.75)` });

  // 2) Ukuran karakter di frame: target tinggi badan 25–55% frame untuk shot
  //    naratif; di bawah 18% wajah tidak terbaca di HP (pola cacat audit).
  const heightFrac = Math.abs(f.v - (h.v - rV));
  if (heightFrac < 0.18) issues.push({ kind: 'too-small', detail: `${name}: tinggi hanya ${(heightFrac * 100).toFixed(0)}% frame (<18%, wajah tak terbaca)` });
  if (heightFrac > 0.75) issues.push({ kind: 'too-big', detail: `${name}: tinggi ${(heightFrac * 100).toFixed(0)}% frame (>75%, rawan terpotong)` });

  // 3) Kontak tanah: kaki harus menempel (toleransi 2% tinggi badan).
  const gap = feet.y - groundY;
  if (gap > bodyHeight * 0.02) issues.push({ kind: 'floating', detail: `${name}: kaki melayang ${gap.toFixed(2)} di atas tanah` });
  if (gap < -bodyHeight * 0.02) issues.push({ kind: 'sunk', detail: `${name}: kaki menembus tanah ${(-gap).toFixed(2)}` });
  return issues;
}

/**
 * Cek prop tidak menutupi wajah: prop dimodelkan sebagai bola (pusat+radius).
 * Gagal bila bola prop, diproyeksikan, tumpang tindih cakram wajah DAN prop
 * lebih dekat ke kamera daripada wajah. Tiang tipis (payung/bendera/pagar):
 * pakai radius kecil tapi tetap gagal bila garisnya melewati cakram wajah.
 */
export function checkPropVsFace(
  propName: string, propCenter: V3, propRadius: number,
  faceName: string, faceCenter: V3, faceRadius: number,
  cam: CameraSpec,
): FramingIssue[] {
  const p = project(propCenter, cam);
  const f = project(faceCenter, cam);
  if (p.depth <= 0 || f.depth <= 0 || p.depth >= f.depth) return []; // prop di belakang wajah: aman
  const aspect = cam.aspect ?? 1080 / 1920;
  const tanV = Math.tan((cam.fovDeg * Math.PI) / 360);
  // jarak antar pusat dalam satuan "fraksi tinggi frame" (koreksi aspek utk u)
  const du = (p.u - f.u) * aspect;
  const dv = p.v - f.v;
  const dist = Math.hypot(du, dv);
  const rProp = propRadius / (p.depth * tanV) / 2;
  const rFace = faceRadius / (f.depth * tanV) / 2;
  if (dist < rProp + rFace * 0.7) {
    return [{ kind: 'face-covered', detail: `${propName} menutupi/membelah wajah ${faceName} (jarak proyeksi ${dist.toFixed(3)} < ${(rProp + rFace * 0.7).toFixed(3)})` }];
  }
  return [];
}

/** Gabungkan semua cek satu shot; lempar error di dev bila ada cacat keras. */
export function assertShotFraming(shot: string, issues: FramingIssue[], strict = false): FramingIssue[] {
  if (issues.length) {
    const msg = `[framing] ${shot}:\n` + issues.map((i) => `  - ${i.kind}: ${i.detail}`).join('\n');
    if (strict) throw new Error(msg);
    console.warn(msg);
  }
  return issues;
}

// Preset kamera anti-foreground-kosong (pola cacat #1 audit):
// kamera rendah sejajar mata karakter + lookAt di dada/kepala, BUKAN dari atas
// jauh. Jarak dipilih agar tinggi badan ~35% frame.
export function eyeLevelCamera(subject: V3, bodyHeight: number, fovDeg = 42, azimuthDeg = 0): CameraSpec {
  const dist = bodyHeight / (2 * 0.35 * Math.tan((fovDeg * Math.PI) / 360));
  const az = (azimuthDeg * Math.PI) / 180;
  return {
    position: {
      x: subject.x + Math.sin(az) * dist,
      y: subject.y + bodyHeight * 0.62, // sejajar dada-kepala, bukan bird-eye
      z: subject.z + Math.cos(az) * dist,
    },
    lookAt: { x: subject.x, y: subject.y + bodyHeight * 0.55, z: subject.z },
    fovDeg,
  };
}
