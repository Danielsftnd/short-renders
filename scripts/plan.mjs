// Susun matrix chunk untuk workflow render-short.yml.
//
// Sumber antrean, urutan prioritas:
//   1. Input workflow_dispatch (env IN_PROJECT terisi) -> satu proyek saja.
//   2. queue.json di root repo -> semua entri "jobs".
//
// Output: baris `matrix=<json>` ke $GITHUB_OUTPUT (atau stdout bila lokal).
// Tiap item matrix = satu chunk:
//   { project, composition, fps, start, end, part, name }
// part = nomor chunk 1-based dari frame 0 (nama file gpu-partNN.mp4 sama
// dengan pola chunk Colab, jadi final_mix.sh proyek tinggal dipakai).
import fs from "node:fs";

function chunksFor(job) {
  const frames = Number(job.frames);
  const chunkSize = Number(job.chunk_size || 300);
  const startFrame = Number(job.start_frame || 0);
  if (!job.project || !job.composition || !frames || !chunkSize) {
    throw new Error(`Entri antrean tidak lengkap: ${JSON.stringify(job)}`);
  }
  const items = [];
  for (let start = startFrame; start < frames; start += chunkSize) {
    const end = Math.min(start + chunkSize, frames) - 1;
    const part = Math.floor(start / chunkSize) + 1;
    items.push({
      project: job.project,
      composition: job.composition,
      fps: Number(job.fps || 30),
      start,
      end,
      part,
      name: `${job.project}-part${String(part).padStart(2, "0")}`,
    });
  }
  return items;
}

let jobs;
if (process.env.IN_PROJECT) {
  jobs = [
    {
      project: process.env.IN_PROJECT,
      composition: process.env.IN_COMPOSITION,
      frames: process.env.IN_FRAMES,
      fps: process.env.IN_FPS,
      chunk_size: process.env.IN_CHUNK_SIZE,
      start_frame: process.env.IN_START_FRAME,
    },
  ];
} else {
  const queue = JSON.parse(fs.readFileSync("queue.json", "utf8"));
  jobs = queue.jobs || [];
}

const include = jobs.flatMap(chunksFor);
if (include.length === 0) {
  console.error("Antrean kosong, tidak ada chunk untuk dirender.");
  process.exit(1);
}
// Batas matrix GitHub Actions: 256 job per workflow run.
if (include.length > 256) {
  console.error(`Chunk ${include.length} melebihi batas matrix 256; perkecil antrean/chunk_size.`);
  process.exit(1);
}

const line = `matrix=${JSON.stringify({ include })}`;
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, line + "\n");
}
console.log(`${include.length} chunk dari ${jobs.length} proyek:`);
for (const c of include) console.log(`  ${c.name} frame ${c.start}-${c.end} (${c.composition})`);
if (!process.env.GITHUB_OUTPUT) console.log(line);
