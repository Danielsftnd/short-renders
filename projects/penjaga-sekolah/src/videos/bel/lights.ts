// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<"day" | "golden" | "night" | "warm" | "under" | "storm" | "dawn" | "studio" | "rain", LightPreset> = {
  storm: {
    az: 120, el: 35,
    lit: [0.5, 0.6, 1.0], shade: [0.08, 0.1, 0.2], lift: [0.02, 0.03, 0.08], lambert: 0.35, sideK: 0.85, term: 0.2,
    charTint: [0.9, 0.92, 1.05], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.88, 0.9, 1.0],
    blob: [0.25, 0.28, 0.4], actorShadow: false,
    top: "#070d1f", hor: "#16233f", skyCurve: [0.0, 0.5, 0.6], fog: "#0d1526", fogNear: 20, fogFar: 140, sunDisc: "#dfe8ff",
    sunCol: "#a8b8e8", sunI: 1.2, sky: "#0a1226", ground: "#141a28", hemiI: 0.4,
    bias: -0.00025, normalBias: 0.015,
  },
  dawn: {
    az: 60, el: 18,
    lit: [1.5, 1.0, 0.7], shade: [0.2, 0.16, 0.22], lift: [0.06, 0.05, 0.07], lambert: 0.4, sideK: 0.8, term: 0.15,
    charTint: [1.0, 0.9, 0.78], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.88, 0.85],
    blob: [0.5, 0.45, 0.45], actorShadow: false,
    top: "#4a3a5a", hor: "#e8a878", skyCurve: [0.0, 0.5, 0.6], fog: "#c89878", fogNear: 30, fogFar: 260, sunDisc: "#ffd0a0",
    sunCol: "#ffb88a", sunI: 2.0, sky: "#8a6a7a", ground: "#4a3a3a", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.02,
  },
  /** studio radio kilas balik (Nenek): lampu tungsten hangat dari atas, dinding hijau-teal */
  studio: {
    az: 90, el: 55,
    lit: [1.5, 1.05, 0.6], shade: [0.2, 0.16, 0.18], lift: [0.05, 0.04, 0.05], lambert: 0.4, sideK: 0.8, term: 0.15,
    charTint: [1.0, 0.9, 0.75], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.88, 0.8],
    blob: [0.4, 0.38, 0.35], actorShadow: false,
    top: "#2a1c12", hor: "#5a4028", skyCurve: [0.0, 0.5, 0.6], fog: "#3a2a1a", fogNear: 15, fogFar: 120, sunDisc: "#ffcf9e",
    sunCol: "#ffbe78", sunI: 2.0, sky: "#4a3520", ground: "#2a1c12", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.02,
  },
  under: {
    az: 75, el: 55,
    lit: [0.35, 0.55, 0.7], shade: [0.03, 0.08, 0.14], lift: [0.02, 0.05, 0.08], lambert: 0.35, sideK: 0.85, term: 0.2,
    charTint: [0.8, 0.9, 1.0], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.85, 0.9, 1.0],
    blob: [0.1, 0.2, 0.3], actorShadow: false,
    top: "#06283f", hor: "#0a4a6a", skyCurve: [0.0, 0.5, 0.6], fog: "#0a3a55", fogNear: 2, fogFar: 32, sunDisc: "#bfe8ff",
    sunCol: "#9fd4ef", sunI: 1.2, sky: "#0a3a55", ground: "#06283f", hemiI: 0.45,
    bias: -0.00025, normalBias: 0.015,
  },
  night: {
    az: 120, el: 35,
    lit: [0.55, 0.65, 1.05], shade: [0.1, 0.12, 0.22], lift: [0.03, 0.04, 0.09], lambert: 0.35, sideK: 0.85, term: 0.2,
    charTint: [0.95, 0.95, 1.05], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.9, 0.92, 1.0],
    blob: [0.3, 0.32, 0.45], actorShadow: false,
    top: "#0a1230", hor: "#1b2a52", skyCurve: [0.0, 0.5, 0.6], fog: "#16223f", fogNear: 30, fogFar: 320, sunDisc: "#dfe8ff",
    sunCol: "#b9c8ff", sunI: 1.6, sky: "#0d1730", ground: "#1a2030", hemiI: 0.62,
    bias: -0.00025, normalBias: 0.015,
  },
  warm: {
    az: 60, el: 30,
    lit: [1.6, 1.1, 0.55], shade: [0.18, 0.14, 0.2], lift: [0.05, 0.04, 0.06], lambert: 0.4, sideK: 0.8, term: 0.15,
    charTint: [1.0, 0.88, 0.7], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.88, 0.8],
    blob: [0.5, 0.45, 0.4], actorShadow: false,
    top: "#3a2a1a", hor: "#6b4a2a", skyCurve: [0.0, 0.5, 0.6], fog: "#4a3520", fogNear: 15, fogFar: 120, sunDisc: "#ffcf9e",
    sunCol: "#ffbe78", sunI: 2.2, sky: "#5a4028", ground: "#3a2a1a", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.02,
  },
  day: {
    az: 75, el: 48,
    lit: [1.58, 1.5, 1.33], shade: [0.3, 0.29, 0.36], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    // PANAS KERING (Si Penjual Hujan, shot 1-6): matahari terik tinggi, langit pucat panas, bukan senja.
    az: 60, el: 55,
    lit: [1.6, 1.2, 0.75], shade: [0.25, 0.22, 0.25], lift: [0.06, 0.05, 0.08], lambert: 0.35, sideK: 0.82, term: 0.15,
    charTint: [1.0, 0.9, 0.75], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.9, 0.85],
    blob: [0.6, 0.55, 0.5], actorShadow: true,
    top: "#e8c898", hor: "#f2d8a8", skyCurve: [0.05, 0.6, 1.0], fog: "#e8c898", fogNear: 30, fogFar: 260, sunDisc: "#ffdf9e",
    sunCol: "#ffd9a0", sunI: 3.0, sky: "#ffe8c0", ground: "#b08a5a", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.02,
  },
  rain: {
    // HUJAN (Ibu dan Payung Merah di Halte): langit kelabu biru, matahari tertutup, cahaya redup merata.
    // Diterangkan dari preset asli (Si Penjual Hujan) agar jalan basah + wajah tetap terbaca di grade hujan.
    az: 120, el: 50,
    lit: [1.1, 1.2, 1.4], shade: [0.28, 0.3, 0.42], lift: [0.06, 0.07, 0.12], lambert: 0.35, sideK: 0.85, term: 0.2,
    charTint: [0.92, 0.94, 1.05], charShade: 0.9, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.88, 0.9, 1.0],
    blob: [0.25, 0.28, 0.4], actorShadow: false,
    top: "#2a3648", hor: "#6a7688", skyCurve: [0.0, 0.5, 0.6], fog: "#7a8898", fogNear: 20, fogFar: 200, sunDisc: "#dfe8ff",
    sunCol: "#c8d4e4", sunI: 1.6, sky: "#7a8a9c", ground: "#565e68", hemiI: 0.7,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<"day" | "golden" | "night" | "warm" | "under" | "storm" | "dawn" | "studio" | "rain", WorldLook> = {
  storm: {
    sky: { c: ["#16233f", "#101a30", "#0b1226", "#080e1e", "#030510"], e: [0, 3, 8, 16, 40] },
    water: { near: "#0a1428", mid: "#0d1a34", far: "#14264a", crest: "#3a4a72", trough: "#05080f", glint: "#8fa2d8", shade: [0.28, 0.32, 0.5] },
    cloud: { lit: "#6a7494", mid: "#454e68", shade: "#232a40" },
    bounce: [0.02, 0.02, 0.05],
    sat: 1.0,
  },
  dawn: {
    sky: { c: ["#e8a878", "#d88a7a", "#a86a8a", "#6a4a72", "#3a2a4a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#3a4a6a", mid: "#5a5a7a", far: "#c89878", crest: "#e8b898", trough: "#2a3450", glint: "#ffd0a0", shade: [0.45, 0.42, 0.6] },
    cloud: { lit: "#ffd0b0", mid: "#d89a8a", shade: "#8a6a8a" },
    bounce: [0.04, 0.02, 0.02],
    sat: 1.05,
  },
  studio: {
    sky: { c: ["#5a4028", "#4a3520", "#3a2a1a", "#2a1c11", "#150e08"], e: [0, 3, 8, 16, 40] },
    water: { near: "#3a2a1a", mid: "#4a3520", far: "#5a4028", crest: "#8a6a48", trough: "#221710", glint: "#ffcf9e", shade: [0.4, 0.36, 0.3] },
    cloud: { lit: "#c8a878", mid: "#8a6a48", shade: "#4a3826" },
    bounce: [0.05, 0.03, 0.01],
    sat: 1.05,
  },
  under: {
    sky: { c: ["#0a4a6a", "#083a55", "#062a40", "#04202f", "#02141f"], e: [0, 3, 8, 16, 40] },
    water: { near: "#0a4a6a", mid: "#083a55", far: "#062a40", crest: "#3a8ab8", trough: "#02141f", glint: "#bfe8ff", shade: [0.3, 0.4, 0.55] },
    cloud: { lit: "#7fb8d8", mid: "#3a7a9a", shade: "#1a4a66" },
    bounce: [0.01, 0.03, 0.05],
    sat: 0.95,
  },
  night: {
    sky: { c: ["#1b2a52", "#131f42", "#0d1530", "#0a1026", "#04060f"], e: [0, 3, 8, 16, 40] },
    water: { near: "#0a1230", mid: "#0d1a3a", far: "#16244a", crest: "#2a3a6a", trough: "#060a18", glint: "#8fa2d8", shade: [0.3, 0.34, 0.5] },
    cloud: { lit: "#8a94b8", mid: "#5a6488", shade: "#2e3552" },
    bounce: [0.02, 0.02, 0.05],
    sat: 1.0,
  },
  warm: {
    sky: { c: ["#6b4a2a", "#54371f", "#3d2a1c", "#2a1c11", "#150e08"], e: [0, 3, 8, 16, 40] },
    water: { near: "#3a2a1a", mid: "#4a3520", far: "#5a4028", crest: "#8a6a48", trough: "#221710", glint: "#ffcf9e", shade: [0.4, 0.36, 0.3] },
    cloud: { lit: "#c8a878", mid: "#8a6a48", shade: "#4a3826" },
    bounce: [0.05, 0.03, 0.01],
    sat: 1.05,
  },
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // panas kering, bukan senja: horizon pucat #f2d8a8, langit atas #c89878 (grade menambah biru ke bayangan, jadi ini condong hangat)
    sky: { c: ["#f2d8a8", "#ecc89a", "#e0b47e", "#d8a868", "#c89878"], e: [0, 4, 10, 20, 40] },
    water: { near: "#8a6a48", mid: "#a8825a", far: "#d8b088", crest: "#e8c898", trough: "#6a4a2a", glint: "#ffe2b0", shade: [0.42, 0.4, 0.5] },
    cloud: { lit: "#ffe8c0", mid: "#e8c098", shade: "#c8a078" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.05,
  },
  rain: {
    // hujan deras: langit kelabu biru, awan gelap
    sky: { c: ["#8a94a8", "#6a7688", "#4a5468", "#333c4e", "#1e2432"], e: [0, 3, 8, 16, 40] },
    water: { near: "#3a4a5a", mid: "#4a5a6a", far: "#5a6a7a", crest: "#8a9ab0", trough: "#2a3444", glint: "#c8dcf0", shade: [0.35, 0.4, 0.5] },
    cloud: { lit: "#9aa4b8", mid: "#6a7488", shade: "#3a4256" },
    bounce: [0.02, 0.02, 0.04],
    sat: 0.95,
  },
};
