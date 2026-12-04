// Photorealistic Culinary Studio Generator for RainbowASMR001
// Zero neon, zero rainbow/toy colors. Every videoNumber (1, 2, 3...) generates
// a distinct, ultra-realistic architectural kitchen set (dark walnut, travertine,
// honed slate, natural oak, brushed concrete, olivewood) with cinematic 3-point
// warm/daylight studio lighting and authentic Damascus/forged steel blades.

import { Theme } from "./themes";
import { Knife, KNIVES, KnifeKey } from "./knives";
import { rng } from "./voxels";

export type BoardShape = "butcher-slab" | "chamfer-block" | "live-edge" | "rounded-pro" | "carving-board";

export type StudioVariant = {
  videoNumber: number;
  seed: number;
  brand: string;
  accentHex: string; // Subtle warm brass / champagne / brushed steel accent (never neon)
  secondaryHex: string;
  boardShape: BoardShape;
  boardStyle: "walnut-endgrain" | "teak-plank" | "acacia-burl" | "maple-butcher" | "smoked-oak";
  wallStyle: "venetian-plaster" | "microcement" | "fluted-oak" | "travertine-slab";
  stageYaw: number;
  camPos: [number, number, number];
  camLook: [number, number, number];
  camFov: number;
  theme: Theme;
  knife: Knife;
};

// Curated photorealistic architectural kitchen palettes (inspired by high-end food cinematography)
const REALISTIC_SETS = [
  {
    // 1. Moody Dark Walnut & Honed Nero Marquina Slate
    wallBase: "#24201d", wallMottle: "#151210",
    counterBase: "#2b2a29", counterSpeck: "#474440", counterCrack: "#171615",
    boardBase: "#5c3822", boardGrain: "#331c0e", boardEdge: "#422615",
    keyColor: "#fff3e2", keyInt: 3.3, fillSky: "#e6eef8", fillGround: "#3b2c20",
    accent: "#d4af7a", // brushed warm brass
  },
  {
    // 2. Warm Travertine Limestone & Golden Teak
    wallBase: "#4a4238", wallMottle: "#332d26",
    counterBase: "#b8afa2", counterSpeck: "#d9d2c7", counterCrack: "#877e72",
    boardBase: "#7c4b27", boardGrain: "#4a2912", boardEdge: "#5e371b",
    keyColor: "#fff6e8", keyInt: 3.0, fillSky: "#f4f7fb", fillGround: "#6b5c4c",
    accent: "#c89d66",
  },
  {
    // 3. Architectural Microcement Grey & Blonde Hard Maple
    wallBase: "#323538", wallMottle: "#202224",
    counterBase: "#595c5e", counterSpeck: "#7a7d80", counterCrack: "#383a3c",
    boardBase: "#b88b58", boardGrain: "#8a6236", boardEdge: "#996f40",
    keyColor: "#ffffff", keyInt: 2.9, fillSky: "#dce8f5", fillGround: "#484a4c",
    accent: "#e0c39a",
  },
  {
    // 4. Espresso Smoked Oak & Warm Concrete
    wallBase: "#2c221e", wallMottle: "#1a1310",
    counterBase: "#706a63", counterSpeck: "#948d84", counterCrack: "#47433e",
    boardBase: "#472d1e", boardGrain: "#24150c", boardEdge: "#331f14",
    keyColor: "#ffeed9", keyInt: 3.4, fillSky: "#e3ebf2", fillGround: "#3d312a",
    accent: "#cfa670",
  },
  {
    // 5. Olive Plaster & Rich Acacia Butcher Block
    wallBase: "#30332b", wallMottle: "#1d201a",
    counterBase: "#3d3f3b", counterSpeck: "#595c56", counterCrack: "#232421",
    boardBase: "#6e4223", boardGrain: "#381e0d", boardEdge: "#4f2e17",
    keyColor: "#fff4e4", keyInt: 3.2, fillSky: "#e8f0ec", fillGround: "#3a3830",
    accent: "#d9b88c",
  },
  {
    // 6. Terracotta Clay Plaster & Aged Chestnut
    wallBase: "#472c23", wallMottle: "#2b1913",
    counterBase: "#4f4a46", counterSpeck: "#6e6863", counterCrack: "#2e2b28",
    boardBase: "#633b20", boardGrain: "#361d0d", boardEdge: "#4a2b16",
    keyColor: "#fff1de", keyInt: 3.25, fillSky: "#f2e9e1", fillGround: "#422d24",
    accent: "#e2be8f",
  },
  {
    // 7. Charcoal Limewash & Blackened Ash Butcher Block
    wallBase: "#3a3733", wallMottle: "#242220",
    counterBase: "#31302e", counterSpeck: "#54524f", counterCrack: "#1c1b1a",
    boardBase: "#4a3225", boardGrain: "#291a12", boardEdge: "#38241a",
    keyColor: "#fff2e0", keyInt: 3.15, fillSky: "#dfe8f2", fillGround: "#332a24",
    accent: "#c9a878",
  },
  {
    // 8. Warm Sandstone Plaster & Honey Beech
    wallBase: "#5b5145", wallMottle: "#413a31",
    counterBase: "#a89c8b", counterSpeck: "#c9bdaa", counterCrack: "#7b7161",
    boardBase: "#9a7143", boardGrain: "#6d4d28", boardEdge: "#7d5a31",
    keyColor: "#fff8ec", keyInt: 2.95, fillSky: "#f2f6fb", fillGround: "#63584a",
    accent: "#d8bb8f",
  },
  {
    // 9. Deep Slate Blue Studio & Oiled Elm
    wallBase: "#2b3138", wallMottle: "#1a1f24",
    counterBase: "#4b5054", counterSpeck: "#6b7175", counterCrack: "#32373b",
    boardBase: "#6b4526", boardGrain: "#3f2713", boardEdge: "#52331c",
    keyColor: "#fff4e6", keyInt: 3.05, fillSky: "#d8e6f4", fillGround: "#2f3238",
    accent: "#d6c1a0",
  },
  {
    // 10. Cream Travertine & Smoked Cedar
    wallBase: "#6a6156", wallMottle: "#4c453b",
    counterBase: "#c3b9a8", counterSpeck: "#e0d7c8", counterCrack: "#968c7c",
    boardBase: "#7a4e2d", boardGrain: "#4c2c15", boardEdge: "#5e3a1f",
    keyColor: "#fff6e9", keyInt: 2.85, fillSky: "#f6f3ee", fillGround: "#6d6355",
    accent: "#e3c79d",
  },
];

const BOARD_SHAPES: BoardShape[] = [
  "butcher-slab",
  "chamfer-block",
  "carving-board",
  "rounded-pro",
  "live-edge",
  "butcher-slab",
  "rounded-pro",
];
const BOARD_STYLES: StudioVariant["boardStyle"][] = [
  "walnut-endgrain",
  "teak-plank",
  "acacia-burl",
  "maple-butcher",
  "smoked-oak",
];
const WALL_STYLES: StudioVariant["wallStyle"][] = [
  "venetian-plaster",
  "fluted-oak",
  "microcement",
  "travertine-slab",
  "microcement",
  "venetian-plaster",
  "fluted-oak",
];
const KNIFE_KEYS: KnifeKey[] = ["chef", "santoku", "yanagiba", "cleaver", "ceramic", "nakiri"];

/** Ten genuinely different hero framings: 3/4 hero, table-level macro, high top-down,
 *  tight crop, wide kitchen reveal... each set gets its own so no two uploads look alike. */
const CAM_PRESETS: { x: number; y: number; z: number; fov: number; look: number }[] = [
  { x: 0.00, y: 4.30, z: 4.95, fov: 34.0, look: 0.32 }, // standard cinematic 3/4
  { x: -0.55, y: 3.55, z: 4.45, fov: 37.5, look: 0.20 }, // low table-level macro
  { x: 0.62, y: 5.15, z: 4.20, fov: 31.5, look: 0.42 }, // high top-down
  { x: 0.30, y: 4.05, z: 3.95, fov: 39.0, look: 0.26 }, // tight crop push-in
  { x: -0.70, y: 4.60, z: 5.35, fov: 32.5, look: 0.36 }, // wide kitchen reveal
  { x: 0.72, y: 3.80, z: 4.75, fov: 35.5, look: 0.22 }, // right-side angle
  { x: -0.35, y: 4.85, z: 4.55, fov: 33.0, look: 0.40 }, // slightly high, gentle
  { x: 0.10, y: 3.45, z: 5.05, fov: 36.5, look: 0.18 }, // near-board low hero
  { x: -0.62, y: 4.20, z: 4.30, fov: 38.0, look: 0.28 }, // left macro 3/4
  { x: 0.45, y: 4.75, z: 5.10, fov: 32.0, look: 0.38 }, // elevated wide
];

const REAL_HANDLES = [
  "#2b1d14", // Pakkawood Espresso
  "#1a1918", // Black G10 Micarta
  "#5e371e", // Rosewood
  "#3d2b1f", // Walnut Burl
  "#784b2a", // Teak Handle
];

export function buildStudioVariant(videoNumber: number, brand = "RainbowASMR001", knifeOverride?: KnifeKey): StudioVariant {
  const n = Math.max(1, Math.floor(videoNumber));
  const r = rng(n * 7919 + 104729);

  const pal = REALISTIC_SETS[(n - 1) % REALISTIC_SETS.length];
  const boardShape = BOARD_SHAPES[(n - 1) % BOARD_SHAPES.length];
  const boardStyle = BOARD_STYLES[(n * 2 - 1) % BOARD_STYLES.length];
  const wallStyle = WALL_STYLES[(n - 1) % WALL_STYLES.length];

  const theme: Theme = {
    key: `cinema-${n}`,
    label: `Cinema Studio #${n}`,
    blurb: `Photorealistic culinary studio #${n}`,
    wall: { base: pal.wallBase, mottle: pal.wallMottle },
    counter: { base: pal.counterBase, speck: pal.counterSpeck, crack: pal.counterCrack },
    board: { base: pal.boardBase, grain: pal.boardGrain, edge: pal.boardEdge, shape: "board" },
    keyLight: { color: pal.keyColor, intensity: (pal.keyInt + (r() - 0.5) * 0.16) * 0.72 },
    fill: { sky: pal.fillSky, ground: pal.fillGround, intensity: 0.68 },
    exposure: 0.90,
    text: {
      number: "#f8f6f2",
      label: pal.accent,
      shadow: "rgba(0,0,0,0.68)",
    },
    bottomFade: "rgba(10, 9, 8, 0.76)",
  };

  const baseKnifeKey = knifeOverride ?? KNIFE_KEYS[(n - 1) % KNIFE_KEYS.length];
  const rawKnife = KNIVES[baseKnifeKey];
  const knife: Knife = {
    ...rawKnife,
    blade: "#cfd5da", // Brushed forged high-carbon steel (no blinding mirror flash)
    metal: 0.84,
    rough: 0.34,
    handle: REAL_HANDLES[(n - 1) % REAL_HANDLES.length],
  };

  // Subtle natural camera framing shifts per video so uploads aren't pixel-identical
  const yawSign = n % 2 === 0 ? 1 : -1;
  const stageYaw = yawSign * (0.18 + r() * 0.34);
  // Unique camera framing per set (10 presets, then small organic jitter so even repeats differ)
  const preset = CAM_PRESETS[(n - 1) % CAM_PRESETS.length];
  const camX = preset.x + (r() - 0.5) * 0.14;
  const camY = preset.y + (r() - 0.5) * 0.14;
  const camZ = preset.z + (r() - 0.5) * 0.16;
  const camFov = preset.fov + (r() - 0.5) * 1.2;
  const lookY = preset.look + (r() - 0.5) * 0.04;

  return {
    videoNumber: n,
    seed: n * 131 + 17,
    brand,
    accentHex: pal.accent,
    secondaryHex: "#f4efe8",
    boardShape,
    boardStyle,
    wallStyle,
    stageYaw,
    camPos: [camX, camY, camZ],
    camLook: [0, lookY, -0.24],
    camFov,
    theme,
    knife,
  };
}
