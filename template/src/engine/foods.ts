// 100% Real Photogrammetry-Scanned 3D Food Library (CC0 — Poly Haven & ambientCG).
// Every single item in this list has a real camera-scanned 3D mesh + real 1K PBR Color, Normal & Roughness/AO maps
// in `public/scans/foods/<slug>/`. Fake procedural foods without real 3D scans (like disk-shaped "steak") are REMOVED.
// The `parts` array matches the exact normalized bounding box of the scanned mesh on the cutting board so that:
//   • Knife trajectories, slice grooves, cross-section anatomy, and diced cube mounds align 1:1 with the real 3D scan!

export type Kind = "ellipsoid" | "rcyl" | "dome" | "torus" | "box";
export type AxisKey = "x" | "y" | "z";
export type SfxMaterial = "crunchy" | "crisp" | "soft" | "juicy";

export type ScanSpec = {
  format: "obj" | "gltf";
  /** Relative folder inside `scans/foods/` */
  slug: string;
  /** Filename for gltf (e.g. `food_pomegranate_01_1k.gltf`) or `model.obj` */
  file: string;
  /** Target width (X) in scene units after optional pre-rotation */
  targetWidth: number;
  /** Euler XYZ rotation (radians) applied to raw scan so long axis / flat base sits naturally on board */
  rot?: [number, number, number];
  /** Surface clearcoat wet sheen (0..1) */
  clearcoat?: number;
  /** Roughness multiplier */
  roughnessScale?: number;
};

export type Part = {
  name: string;
  kind: Kind;
  axis: AxisKey;
  c: [number, number, number];
  r: [number, number, number];
  skin: string;
  inner: string;
  skinT: number;
  bevel?: number;
  taper?: number;
  k?: number;
  cut?: number;
  speck?: { color: string; density: number };
  gloss?: number;
  clearcoat?: number;
};

export type Food = {
  key: string;
  name: string;
  labelTR: string;
  article: "a" | "an";
  sfx: SfxMaterial;
  hot?: boolean;
  scan: ScanSpec;
  parts: Part[];
};

const F = (f: Food) => f;

export const FOODS = {
  watermelon: F({
    key: "watermelon",
    name: "striped watermelon",
    labelTR: "🍉 Gerçek Taranmış Çizgili Karpuz (CC0 Photogrammetry)",
    article: "a",
    sfx: "juicy",
    scan: { format: "obj", slug: "watermelon", file: "model.obj", targetWidth: 1.02, clearcoat: 0.35, roughnessScale: 0.85 },
    parts: [
      { name: "striped rind", kind: "ellipsoid", axis: "y", c: [0, 0.49, 0], r: [0.51, 0.49, 0.50], skin: "#2d5e23", inner: "#dcebd2", skinT: 0.065, gloss: 0.72, clearcoat: 0.4 },
      { name: "crimson flesh", kind: "ellipsoid", axis: "y", c: [0, 0.49, 0], r: [0.45, 0.43, 0.44], skin: "#c9242d", inner: "#b81d26", skinT: 0.16, gloss: 0.75 },
      { name: "seed core", kind: "ellipsoid", axis: "y", c: [0, 0.49, 0], r: [0.31, 0.29, 0.30], skin: "#a61720", inner: "#221614", skinT: 0.82 },
    ],
  }),

  pomegranate: F({
    key: "pomegranate",
    name: "ripe pomegranate",
    labelTR: "🔴 Gerçek Taranmış Olgun Nar (Poly Haven 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "gltf", slug: "pomegranate", file: "food_pomegranate_01_1k.gltf", targetWidth: 0.94, clearcoat: 0.28 },
    parts: [
      { name: "leathery rind", kind: "ellipsoid", axis: "y", c: [0, 0.47, 0], r: [0.47, 0.47, 0.47], skin: "#9e242b", inner: "#f2e5cb", skinT: 0.08, gloss: 0.55 },
      { name: "ruby arils", kind: "ellipsoid", axis: "y", c: [0, 0.46, 0], r: [0.41, 0.40, 0.41], skin: "#7d0b18", inner: "#ad1425", skinT: 0.35, gloss: 0.9 },
      { name: "white pith", kind: "ellipsoid", axis: "y", c: [0, 0.46, 0], r: [0.14, 0.34, 0.14], skin: "#f0e4cc", inner: "#f7eedb", skinT: 0 },
    ],
  }),

  strawberrycake: F({
    key: "strawberrycake",
    name: "strawberry chocolate cake",
    labelTR: "🍓 Gerçek Taranmış Çilekli & Çikolatalı Pasta (Poly Haven 3D Scan)",
    article: "a",
    sfx: "soft",
    scan: { format: "gltf", slug: "strawberrycake", file: "strawberry_chocolate_cake_1k.gltf", targetWidth: 1.24, clearcoat: 0.35 },
    parts: [
      { name: "chocolate sponge", kind: "rcyl", axis: "y", c: [0, 0.20, 0], r: [0.62, 0.20, 0.61], bevel: 0.28, skin: "#3b1f16", inner: "#4d291d", skinT: 0.14, gloss: 0.5 },
      { name: "cream filling", kind: "rcyl", axis: "y", c: [0, 0.18, 0], r: [0.55, 0.045, 0.54], bevel: 0.2, skin: "#f7efe2", inner: "#f7efe2", skinT: 0 },
      { name: "fresh strawberries", kind: "dome", axis: "y", c: [0, 0.24, 0], r: [0.58, 0.16, 0.57], cut: 0, skin: "#b81d26", inner: "#e0484e", skinT: 0.22, gloss: 0.85 },
    ],
  }),

  sourdough: F({
    key: "sourdough",
    name: "artisan sourdough boule",
    labelTR: "🍞 Gerçek Taranmış Unlu Ekşi Maya Köy Ekmeği (3D Scan)",
    article: "an",
    sfx: "crunchy",
    hot: true,
    scan: { format: "obj", slug: "sourdough", file: "model.obj", targetWidth: 1.16, clearcoat: 0.04 },
    parts: [
      { name: "floured crust", kind: "dome", axis: "y", c: [0, 0.04, 0], r: [0.58, 0.60, 0.56], cut: -0.06, skin: "#c99b63", inner: "#efe3c8", skinT: 0.09, gloss: 0.18 },
      { name: "airy crumb", kind: "dome", axis: "y", c: [0, 0.04, 0], r: [0.51, 0.52, 0.49], cut: -0.04, skin: "#e6d5b3", inner: "#f3ead4", skinT: 0.25 },
    ],
  }),

  seedbread: F({
    key: "seedbread",
    name: "pumpkin-seed artisan bread",
    labelTR: "🥖 Gerçek Taranmış Kabak Çekirdekli Fırın Ekmeği (3D Scan)",
    article: "a",
    sfx: "crunchy",
    hot: true,
    scan: { format: "obj", slug: "seedbread", file: "model.obj", targetWidth: 1.14, clearcoat: 0.06 },
    parts: [
      { name: "seeded crust", kind: "rcyl", axis: "y", c: [0, 0.35, 0], r: [0.57, 0.35, 0.59], bevel: 0.42, skin: "#b8864b", inner: "#e6d4b5", skinT: 0.10, speck: { color: "#7a8c52", density: 0.45 }, gloss: 0.22 },
      { name: "wholegrain crumb", kind: "rcyl", axis: "y", c: [0, 0.34, 0], r: [0.49, 0.28, 0.51], bevel: 0.35, skin: "#dbc5a0", inner: "#ead9bc", skinT: 0.25 },
    ],
  }),

  croissant: F({
    key: "croissant",
    name: "butter croissant",
    labelTR: "🥐 Gerçek Taranmış Fransız Tereyağlı Kruvasan (Poly Haven 3D Scan)",
    article: "a",
    sfx: "crunchy",
    hot: true,
    scan: { format: "gltf", slug: "croissant", file: "croissant_1k.gltf", targetWidth: 1.32, clearcoat: 0.22 },
    parts: [
      { name: "flaky golden pastry", kind: "ellipsoid", axis: "x", c: [0, 0.20, 0], r: [0.66, 0.20, 0.25], taper: 0.06, skin: "#b56c2b", inner: "#f5e4be", skinT: 0.11, gloss: 0.45 },
      { name: "honeycomb butter layers", kind: "ellipsoid", axis: "x", c: [0, 0.20, 0], r: [0.56, 0.15, 0.19], skin: "#edd6a6", inner: "#faf0d4", skinT: 0.3 },
    ],
  }),

  mango: F({
    key: "mango",
    name: "ripe blush mango",
    labelTR: "🥭 Gerçek Taranmış Olgun Mango (ambientCG 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "obj", slug: "mango", file: "model.obj", rot: [0, Math.PI / 2, Math.PI / 2], targetWidth: 1.12, clearcoat: 0.32 },
    parts: [
      { name: "blush peel", kind: "ellipsoid", axis: "x", c: [0, 0.42, 0], r: [0.56, 0.42, 0.46], skin: "#d95b2b", inner: "#f7ad19", skinT: 0.055, gloss: 0.65 },
      { name: "juicy golden flesh", kind: "ellipsoid", axis: "x", c: [0, 0.42, 0], r: [0.51, 0.37, 0.41], skin: "#f5a314", inner: "#fcb829", skinT: 0.22, gloss: 0.8 },
      { name: "fibrous flat stone", kind: "ellipsoid", axis: "x", c: [0, 0.42, 0], r: [0.32, 0.13, 0.10], skin: "#dec89b", inner: "#baa273", skinT: 0.3 },
    ],
  }),

  avocado: F({
    key: "avocado",
    name: "Hass avocado",
    labelTR: "🥑 Gerçek Taranmış Pütürlü Kabuklu Avokado (Poly Haven 3D Scan)",
    article: "a",
    sfx: "soft",
    scan: { format: "gltf", slug: "avocado", file: "food_avocado_01_1k.gltf", rot: [0, 0, Math.PI / 2], targetWidth: 1.12, clearcoat: 0.25 },
    parts: [
      { name: "pebbled dark skin", kind: "ellipsoid", axis: "x", c: [0, 0.37, 0], r: [0.56, 0.37, 0.37], taper: -0.18, skin: "#2b381c", inner: "#739636", skinT: 0.06, gloss: 0.45 },
      { name: "creamy green flesh", kind: "ellipsoid", axis: "x", c: [0, 0.37, 0], r: [0.51, 0.33, 0.33], taper: -0.18, skin: "#a4c24c", inner: "#dfe68e", skinT: 0.26 },
      { name: "round pit", kind: "ellipsoid", axis: "x", c: [0.05, 0.37, 0], r: [0.19, 0.18, 0.18], skin: "#633b1e", inner: "#bd9366", skinT: 0.2, gloss: 0.65 },
    ],
  }),

  apple: F({
    key: "apple",
    name: "Honeycrisp apple",
    labelTR: "🍎 Gerçek Taranmış Saplı Kırmızı Elma (Poly Haven 3D Scan)",
    article: "a",
    sfx: "crisp",
    scan: { format: "gltf", slug: "apple", file: "food_apple_01_1k.gltf", targetWidth: 0.92, clearcoat: 0.48 },
    parts: [
      { name: "speckled red skin", kind: "ellipsoid", axis: "y", c: [0, 0.40, 0], r: [0.46, 0.40, 0.45], taper: -0.08, skin: "#b8252a", inner: "#f6eed7", skinT: 0.045, gloss: 0.88 },
      { name: "seed core", kind: "ellipsoid", axis: "y", c: [0, 0.40, 0], r: [0.11, 0.24, 0.11], skin: "#ded0a8", inner: "#3d2310", skinT: 0.55 },
    ],
  }),

  carrotcake: F({
    key: "carrotcake",
    name: "frosted bundt cake",
    labelTR: "🎂 Gerçek Taranmış Kremalı Cevizli Kek / Pasta (Poly Haven 3D Scan)",
    article: "a",
    sfx: "soft",
    scan: { format: "gltf", slug: "carrotcake", file: "carrot_cake_1k.gltf", targetWidth: 1.22, clearcoat: 0.18 },
    parts: [
      { name: "spiced cake", kind: "torus", axis: "y", c: [0, 0.26, 0], r: [0.61, 0.26, 0.61], k: 0.58, skin: "#8c552b", inner: "#a86b39", skinT: 0.12, gloss: 0.25 },
      { name: "cream cheese icing", kind: "torus", axis: "y", c: [0, 0.34, 0], r: [0.60, 0.18, 0.60], k: 0.58, cut: 0.28, skin: "#f7f3eb", inner: "#f7f3eb", skinT: 0.2, gloss: 0.65 },
    ],
  }),

  cinnamonroll: F({
    key: "cinnamonroll",
    name: "swirled cinnamon roll",
    labelTR: "🥮 Gerçek Taranmış Tarçınlı Çörek / Cinnamon Roll (3D Scan)",
    article: "a",
    sfx: "soft",
    hot: true,
    scan: { format: "obj", slug: "cinnamonroll", file: "model.obj", targetWidth: 1.18, clearcoat: 0.28 },
    parts: [
      { name: "baked brioche", kind: "rcyl", axis: "y", c: [0, 0.17, 0], r: [0.59, 0.17, 0.62], bevel: 0.35, skin: "#d1a76b", inner: "#f2e2be", skinT: 0.12, gloss: 0.45 },
      { name: "cinnamon sugar swirl", kind: "rcyl", axis: "y", c: [0, 0.17, 0], r: [0.46, 0.11, 0.48], bevel: 0.25, skin: "#6e3d24", inner: "#edd8b0", skinT: 0.28 },
    ],
  }),

  cucumber: F({
    key: "cucumber",
    name: "garden cucumber",
    labelTR: "🥒 Gerçek Taranmış Taze Salatalık (ambientCG 3D Scan)",
    article: "a",
    sfx: "crisp",
    scan: { format: "obj", slug: "cucumber", file: "model.obj", targetWidth: 1.48, clearcoat: 0.32 },
    parts: [
      { name: "ribbed green skin", kind: "ellipsoid", axis: "x", c: [0, 0.11, 0], r: [0.74, 0.11, 0.15], skin: "#2b6e22", inner: "#d4e8b0", skinT: 0.11, gloss: 0.72 },
      { name: "watery seed gel", kind: "ellipsoid", axis: "x", c: [0, 0.11, 0], r: [0.62, 0.06, 0.08], skin: "#e6f2d3", inner: "#eff7e1", skinT: 0 },
    ],
  }),

  lemon: F({
    key: "lemon",
    name: "fresh lemon",
    labelTR: "🍋 Gerçek Taranmış Gözenekli Kabuklu Limon (Poly Haven 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "gltf", slug: "lemon", file: "lemon_1k.gltf", rot: [0, 0, Math.PI / 2], targetWidth: 1.02, clearcoat: 0.42 },
    parts: [
      { name: "zest rind", kind: "ellipsoid", axis: "x", c: [0, 0.36, 0], r: [0.51, 0.36, 0.36], taper: 0.08, skin: "#ebc421", inner: "#faf6e8", skinT: 0.085, gloss: 0.72 },
      { name: "juicy citrus segments", kind: "ellipsoid", axis: "x", c: [0, 0.36, 0], r: [0.44, 0.30, 0.30], skin: "#edd451", inner: "#f5e273", skinT: 0.2, gloss: 0.88 },
      { name: "white pith core", kind: "ellipsoid", axis: "x", c: [0, 0.36, 0], r: [0.40, 0.045, 0.045], skin: "#fcf9ef", inner: "#fcf9ef", skinT: 0 },
    ],
  }),

  lime: F({
    key: "lime",
    name: "Persian lime",
    labelTR: "🟢 Gerçek Taranmış Yeşil Misket Limonu / Lime (Poly Haven 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "gltf", slug: "lime", file: "food_lime_01_1k.gltf", rot: [0, 0, Math.PI / 2], targetWidth: 0.96, clearcoat: 0.42 },
    parts: [
      { name: "aromatic green zest", kind: "ellipsoid", axis: "x", c: [0, 0.38, 0], r: [0.48, 0.38, 0.38], skin: "#5a8224", inner: "#eef2dc", skinT: 0.075, gloss: 0.72 },
      { name: "translucent lime pulp", kind: "ellipsoid", axis: "x", c: [0, 0.38, 0], r: [0.42, 0.32, 0.32], skin: "#9ec23e", inner: "#b4d455", skinT: 0.2, gloss: 0.88 },
    ],
  }),

  kiwi: F({
    key: "kiwi",
    name: "golden kiwi",
    labelTR: "🥝 Gerçek Taranmış Olgun Kivi (Poly Haven 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "gltf", slug: "kiwi", file: "food_kiwi_01_1k.gltf", rot: [0, 0, Math.PI / 2], targetWidth: 0.96, clearcoat: 0.06 },
    parts: [
      { name: "fuzzy skin", kind: "ellipsoid", axis: "x", c: [0, 0.37, 0], r: [0.48, 0.37, 0.37], skin: "#785730", inner: "#78a329", skinT: 0.055, gloss: 0.15 },
      { name: "black seed ring", kind: "ellipsoid", axis: "x", c: [0, 0.37, 0], r: [0.40, 0.17, 0.17], skin: "#211c12", inner: "#78a329", skinT: 0.18 },
      { name: "tender white heart", kind: "ellipsoid", axis: "x", c: [0, 0.37, 0], r: [0.36, 0.09, 0.09], skin: "#eff2e1", inner: "#eff2e1", skinT: 0 },
    ],
  }),

  pear: F({
    key: "pear",
    name: "blush pear",
    labelTR: "🍐 Gerçek Taranmış Saplı Armut (ambientCG 3D Scan)",
    article: "a",
    sfx: "crisp",
    scan: { format: "obj", slug: "pear", file: "model.obj", rot: [0, 0, Math.PI / 2], targetWidth: 1.14, clearcoat: 0.36 },
    parts: [
      { name: "blush skin", kind: "ellipsoid", axis: "x", c: [0, 0.35, 0], r: [0.57, 0.35, 0.33], taper: -0.22, skin: "#b88c4b", inner: "#f7f1dc", skinT: 0.045, gloss: 0.7 },
      { name: "seed core", kind: "ellipsoid", axis: "x", c: [-0.06, 0.35, 0], r: [0.18, 0.11, 0.11], skin: "#e3d6b3", inner: "#3b2412", skinT: 0.55 },
    ],
  }),

  onion: F({
    key: "onion",
    name: "yellow onion",
    labelTR: "🧅 Gerçek Taranmış Kabuklu Kuru Soğan (Poly Haven 3D Scan)",
    article: "a",
    sfx: "crisp",
    scan: { format: "gltf", slug: "onion", file: "yellow_onion_1k.gltf", targetWidth: 0.90, clearcoat: 0.3 },
    parts: [
      { name: "papery golden skin", kind: "ellipsoid", axis: "y", c: [0, 0.48, 0], r: [0.45, 0.48, 0.43], taper: 0.14, skin: "#a66329", inner: "#f5f0e1", skinT: 0.06, gloss: 0.55 },
      { name: "concentric rings", kind: "ellipsoid", axis: "y", c: [0, 0.46, 0], r: [0.35, 0.36, 0.34], skin: "#decfa8", inner: "#faf7ee", skinT: 0.18 },
      { name: "sweet sprout core", kind: "ellipsoid", axis: "y", c: [0, 0.45, 0], r: [0.12, 0.20, 0.12], skin: "#d4e38a", inner: "#eef5c4", skinT: 0.3 },
    ],
  }),

  lychee: F({
    key: "lychee",
    name: "fresh lychee",
    labelTR: "🍒 Gerçek Taranmış Pütürlü Liçi Meyvesi (Poly Haven 3D Scan)",
    article: "a",
    sfx: "juicy",
    scan: { format: "gltf", slug: "lychee", file: "food_lychee_01_1k.gltf", targetWidth: 0.86, clearcoat: 0.24 },
    parts: [
      { name: "bumpy pink shell", kind: "ellipsoid", axis: "y", c: [0, 0.46, 0], r: [0.43, 0.46, 0.44], skin: "#b54c5a", inner: "#f5f4f0", skinT: 0.08, gloss: 0.4 },
      { name: "translucent pearl flesh", kind: "ellipsoid", axis: "y", c: [0, 0.45, 0], r: [0.38, 0.40, 0.39], skin: "#f7f6f2", inner: "#ebe9e4", skinT: 0.25, gloss: 0.9 },
      { name: "glossy dark seed", kind: "ellipsoid", axis: "y", c: [0, 0.45, 0], r: [0.17, 0.22, 0.17], skin: "#381d14", inner: "#4f2a1d", skinT: 0.3, gloss: 0.85 },
    ],
  }),

  muffin: F({
    key: "muffin",
    name: "golden bakery muffin",
    labelTR: "🧁 Gerçek Taranmış Fırın Muffin Kek (ambientCG 3D Scan)",
    article: "a",
    sfx: "soft",
    hot: true,
    scan: { format: "obj", slug: "muffin", file: "model.obj", targetWidth: 1.02, clearcoat: 0.08 },
    parts: [
      { name: "paper cup & base", kind: "rcyl", axis: "y", c: [0, 0.22, 0], r: [0.46, 0.22, 0.46], bevel: 0.15, skin: "#ebe7df", inner: "#f2d888", skinT: 0.06, gloss: 0.2 },
      { name: "cracked golden crown", kind: "dome", axis: "y", c: [0, 0.26, 0], r: [0.51, 0.38, 0.50], cut: -0.1, skin: "#d9ad5b", inner: "#f5df96", skinT: 0.10, gloss: 0.25 },
    ],
  }),

  cookie: F({
    key: "cookie",
    name: "chunky chocolate cookie",
    labelTR: "🍪 Gerçek Taranmış Beyaz & Bitter Parçalı Kurabiye (3D Scan)",
    article: "a",
    sfx: "crunchy",
    scan: { format: "obj", slug: "cookie", file: "model.obj", targetWidth: 1.16, clearcoat: 0.12 },
    parts: [
      { name: "cocoa cookie dough", kind: "rcyl", axis: "y", c: [0, 0.16, 0], r: [0.58, 0.16, 0.57], bevel: 0.42, skin: "#8f6148", inner: "#754c36", skinT: 0.15, speck: { color: "#f2ebd9", density: 0.55 }, gloss: 0.28 },
      { name: "melted chocolate chunks", kind: "rcyl", axis: "y", c: [0, 0.16, 0], r: [0.48, 0.09, 0.47], bevel: 0.3, skin: "#361c12", inner: "#f5efe0", skinT: 0.45 },
    ],
  }),

  sweetpotato: F({
    key: "sweetpotato",
    name: "roasted sweet potato",
    labelTR: "🍠 Gerçek Taranmış Tatlı Patates (Poly Haven 3D Scan)",
    article: "a",
    sfx: "crisp",
    hot: true,
    scan: { format: "gltf", slug: "sweetpotato", file: "sweet_potato_1k.gltf", rot: [0, 0, Math.PI / 2], targetWidth: 1.18, clearcoat: 0.14 },
    parts: [
      { name: "earthy skin", kind: "ellipsoid", axis: "x", c: [0, 0.34, 0], r: [0.59, 0.34, 0.35], skin: "#8a4638", inner: "#e87a24", skinT: 0.055, gloss: 0.28 },
      { name: "bright orange flesh", kind: "ellipsoid", axis: "x", c: [0, 0.34, 0], r: [0.54, 0.30, 0.31], skin: "#eb7e23", inner: "#f59233", skinT: 0.25 },
    ],
  }),
} satisfies Record<string, Food>;

export type FoodKey = keyof typeof FOODS;

// ── shape maths (for cross-section interior & cube counter / voxel mound) ───

export const KIND_ID: Record<Kind, number> = { ellipsoid: 1, rcyl: 2, dome: 3, torus: 4, box: 5 };
export const AXIS_ID: Record<AxisKey, number> = { x: 0, y: 1, z: 2 };

function local(p: number[], part: Part) {
  const qx = (p[0] - part.c[0]) / part.r[0];
  const qy = (p[1] - part.c[1]) / part.r[1];
  const qz = (p[2] - part.c[2]) / part.r[2];
  if (part.axis === "x") return { h: qx, rad: Math.hypot(qy, qz), q: [qx, qy, qz] };
  if (part.axis === "z") return { h: qz, rad: Math.hypot(qx, qy), q: [qx, qy, qz] };
  return { h: qy, rad: Math.hypot(qx, qz), q: [qx, qy, qz] };
}

export function profileR(part: Part, h: number): number {
  const a = Math.abs(h);
  if (a > 1) return -1;
  switch (part.kind) {
    case "ellipsoid":
    case "dome": {
      if (part.kind === "dome" && h < (part.cut ?? 0)) return -1;
      const t = part.taper ?? 0;
      return (Math.sqrt(1 - h * h) * (1 + t * h)) / (1 + Math.abs(t));
    }
    case "rcyl": {
      const b = part.bevel ?? 0;
      if (a <= 1 - b) return 1;
      const d = a - (1 - b);
      return 1 - b + Math.sqrt(Math.max(0, b * b - d * d));
    }
    default:
      return -1;
  }
}

export function partDepth(part: Part, p: number[]): number {
  const { h, rad, q } = local(p, part);
  if (part.kind === "box") {
    return Math.min(1 - Math.abs(q[0]), 1 - Math.abs(q[1]), 1 - Math.abs(q[2]));
  }
  if (part.kind === "torus") {
    if (part.cut !== undefined && h < part.cut) return -1;
    const k = part.k ?? 0.6;
    const a = 1 - k;
    const s = ((rad - k) / a) ** 2 + h * h;
    return 1 - Math.sqrt(s);
  }
  const R = profileR(part, h);
  if (R < 0) return -1;
  const side = R - rad;
  if (part.kind === "rcyl") return Math.min(side, 1 - Math.abs(h));
  return side;
}

export function sampleFood(food: Food, p: number[]) {
  for (let i = food.parts.length - 1; i >= 0; i--) {
    const d = partDepth(food.parts[i], p);
    if (d >= 0) return { part: i, depth: d };
  }
  return null;
}

export function foodBounds(food: Food) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of food.parts) {
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], p.c[a] - p.r[a]);
      max[a] = Math.max(max[a], p.c[a] + p.r[a]);
    }
  }
  min[1] = Math.max(0, min[1]);
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}
