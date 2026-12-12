// Render satu chunk short (three.js + Remotion) di CPU.
// Pola sama dengan scripts/render_test.mjs di proyek shorts nyata, digeneralisasi
// untuk repo GitHub Actions: proyek tinggal di projects/<nama>/, dependensi
// bersama di root repo.
//
// Usage:
//   node scripts/render_test.mjs <project> <compositionId> <range> <scale> <concurrency> <mode> <out>
// Contoh:
//   node scripts/render_test.mjs ibu-wisuda IbuWisuda 0-299 1 4 full out/ibu-wisuda/gpu-part01.mp4
//
// Env:
//   CHROME_PATH   path Chrome/Chromium (workflow mengisinya dari setup-chrome)
//   REMOTION_GL   renderer GL; di CPU runner pakai "swangle" (software ANGLE)
import fs from "node:fs";
import path from "node:path";

const [project, compositionId, rangeArg, scaleArg, concArg, modeArg, outArg] =
  process.argv.slice(2);
if (!project || !compositionId || !rangeArg) {
  console.error(
    "Usage: node scripts/render_test.mjs <project> <compositionId> <range> [scale] [concurrency] [mode] [out]",
  );
  process.exit(2);
}

const projectDir = path.resolve("projects", project);
const entryPoint = path.join(projectDir, "src", "index.ts");
if (!fs.existsSync(entryPoint)) {
  console.error(`Entry tidak ditemukan: ${entryPoint}`);
  process.exit(2);
}
const publicDir = path.join(projectDir, "public");

// Mode post-processing, sama seperti proyek shorts: "full" = post penuh
// (props kosong -> default komposisi), sisanya untuk diagnostik.
const MODES = {
  nopost: { ink: false, lens: false, pre: false, bloom: false, grade: false, grain: false },
  nolens: { ink: true, lens: false, pre: false, bloom: true, grade: true, grain: false },
};
const inputProps = MODES[modeArg] ? { post: MODES[modeArg] } : {};

const range = rangeArg.split("-").map(Number);
if (range.length !== 2 || range.some((n) => !Number.isInteger(n)) || range[1] < range[0]) {
  console.error(`Range tidak valid: ${rangeArg} (format: awal-akhir, inklusif)`);
  process.exit(2);
}

const browserExecutable = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };
const outputLocation = path.resolve(
  outArg || path.join("out", project, `chunk-${range[0]}-${range[1]}.mp4`),
);
fs.mkdirSync(path.dirname(outputLocation), { recursive: true });

const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);

const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");

log(`project=${project} composition=${compositionId} frames=${range[0]}-${range[1]} gl=${chromiumOptions.gl} chrome=${browserExecutable}`);
const serveUrl = await bundle({
  entryPoint,
  ...(fs.existsSync(publicDir) ? { publicDir } : {}),
});
log("bundled");

const composition = await selectComposition({
  serveUrl,
  id: compositionId,
  browserExecutable,
  chromiumOptions,
  inputProps,
});
log(`composition selected: ${composition.width}x${composition.height} ${composition.fps}fps ${composition.durationInFrames} frame`);

await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  crf: 20,
  scale: Number(scaleArg || 1),
  outputLocation,
  browserExecutable,
  chromiumOptions,
  timeoutInMilliseconds: 300000,
  concurrency: Number(concArg || 4),
  frameRange: range,
  inputProps,
  onBrowserLog: (l) => {
    if (l.type === "error" || l.type === "warning") log("[browser]", l.type, l.text.slice(0, 300));
  },
  onProgress: ({ progress, renderedFrames, encodedFrames }) => {
    log(`progress ${Math.round(progress * 100)}% rendered=${renderedFrames} encoded=${encodedFrames}`);
  },
});
log(`DONE ${outputLocation}`);
