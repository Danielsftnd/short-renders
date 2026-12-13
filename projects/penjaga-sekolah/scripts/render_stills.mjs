// Diagnostic stills: bundle once, render each requested frame as PNG at scale 0.5.
// Usage: node scripts/render_stills.mjs 120 320 590 ...
import fs from "node:fs";
import path from "node:path";
const TMP = process.env.REMOTION_TMP || (await import("node:os")).tmpdir();
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const frames = process.argv.slice(2).map(Number);
const browserExecutable = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
log("bundled");
const composition = await selectComposition({ serveUrl, id: "PenjagaSekolah", browserExecutable, chromiumOptions });
for (const frame of frames) {
  const out = `out/smoke-f${frame}.png`;
  await renderStill({ composition, serveUrl, frame, scale: 0.5, output: out, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000 });
  log("still", frame, out);
}
log("DONE");
