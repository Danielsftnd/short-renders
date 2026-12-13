// Diagnostic: render a few frames with full browser logging to find where video mode stalls.
// Usage: node scripts/render_test.mjs <range> <scale> <concurrency>
import fs from "node:fs";
import path from "node:path";
const TMP = process.env.REMOTION_TMP || (await import("node:os")).tmpdir();
fs.mkdirSync(TMP, { recursive: true }); process.env.TEMP = process.env.TMP = TMP;
const { bundle } = await import("@remotion/bundler");
const { renderMedia, selectComposition } = await import("@remotion/renderer");
const [rangeArg, scaleArg, concArg, modeArg, outArg] = process.argv.slice(2);
const MODES = {
  nopost: { ink: false, lens: false, pre: false, bloom: false, grade: false, grain: false },
  nolens: { ink: true, lens: false, pre: false, bloom: true, grade: true, grain: false },
};
const inputProps = MODES[modeArg] ? { post: MODES[modeArg] } : {};
const range = rangeArg.split("-").map(Number);
const browserExecutable = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const chromiumOptions = { gl: process.env.REMOTION_GL || "swangle" };
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
log("bundled");
const composition = await selectComposition({ serveUrl, id: "TukangParkir", browserExecutable, chromiumOptions });
log("composition selected");
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 20, scale: Number(scaleArg),
  outputLocation: outArg || "out/test-diag.mp4", browserExecutable, chromiumOptions,
  timeoutInMilliseconds: 300000, concurrency: Number(concArg), frameRange: range, inputProps,
  onBrowserLog: (l) => { log("[browser]", l.type, l.text.slice(0, 300)); },
  onProgress: ({ progress, renderedFrames, encodedFrames }) => {
    log(`progress ${Math.round(progress * 100)}% rendered=${renderedFrames} encoded=${encodedFrames}`);
  },
});
log("DONE");
