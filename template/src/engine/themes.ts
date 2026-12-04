// Kitchen looks. "rustic-kitchen" is the reference look (brown plaster wall,
// grey speckled concrete counter with hairline cracks, walnut cutting board,
// warm key light from the front-left, soft shadows, dark fade at the bottom).

export type Theme = {
  key: string;
  label: string;
  blurb: string;
  wall: { base: string; mottle: string; }; // back wall (out of focus)
  counter: { base: string; speck: string; crack: string; };
  board: { base: string; grain: string; edge: string; shape: "board" | "round" | "slab"; };
  keyLight: { color: string; intensity: number; };
  fill: { sky: string; ground: string; intensity: number; };
  exposure: number;
  text: { number: string; label: string; shadow: string; };
  bottomFade: string; // rgba of the bottom gradient
};

const T = (t: Theme) => t;

export const THEMES = {
  "rustic-kitchen": T({
    key: "rustic-kitchen", label: "Rustic Kitchen (reference look)",
    blurb: "Brown plaster wall, grey concrete counter, walnut board, warm light.",
    wall: { base: "#7a4128", mottle: "#4a2414" },
    counter: { base: "#8a8277", speck: "#c9c2b6", crack: "#4f4942" },
    board: { base: "#6a3a1f", grain: "#3e2010", edge: "#4a2814", shape: "board" },
    keyLight: { color: "#fff0dc", intensity: 3.1 },
    fill: { sky: "#ffe9d0", ground: "#5b4636", intensity: 0.9 },
    exposure: 1.0,
    text: { number: "#f7f1e8", label: "#e9a83e", shadow: "rgba(0,0,0,0.35)" },
    bottomFade: "rgba(20,14,10,0.72)",
  }),
  "white-marble": T({
    key: "white-marble", label: "White Marble Luxe",
    blurb: "Bright marble counter, light oak board, soft daylight, gold labels.",
    wall: { base: "#8d8378", mottle: "#6f665c" },
    counter: { base: "#e2ded8", speck: "#ffffff", crack: "#a7a39d" },
    board: { base: "#c99a63", grain: "#9c6f3e", edge: "#a87a47", shape: "board" },
    keyLight: { color: "#ffffff", intensity: 2.6 },
    fill: { sky: "#ffffff", ground: "#c9c1b6", intensity: 1.1 },
    exposure: 1.0,
    text: { number: "#ffffff", label: "#c8962e", shadow: "rgba(0,0,0,0.45)" },
    bottomFade: "rgba(40,34,28,0.45)",
  }),
  "chef-noir": T({
    key: "chef-noir", label: "Chef Noir",
    blurb: "Near-black slate counter, dark board, one hard spotlight, moody.",
    wall: { base: "#16120f", mottle: "#0a0807" },
    counter: { base: "#2c2a28", speck: "#4a4744", crack: "#121110" },
    board: { base: "#3a2618", grain: "#1e130b", edge: "#26180e", shape: "slab" },
    keyLight: { color: "#ffe2bf", intensity: 3.8 },
    fill: { sky: "#6c5a48", ground: "#0e0b09", intensity: 0.45 },
    exposure: 1.05,
    text: { number: "#ffffff", label: "#f0b44c", shadow: "rgba(0,0,0,0.6)" },
    bottomFade: "rgba(0,0,0,0.6)",
  }),
  "pastel-candy": T({
    key: "pastel-candy", label: "Pastel Candy",
    blurb: "Pink wall, mint counter, pale maple board, soft shadowless light.",
    wall: { base: "#d88aa0", mottle: "#c47088" },
    counter: { base: "#bfe6d8", speck: "#e8fff6", crack: "#9cc9b9" },
    board: { base: "#e7c79a", grain: "#cfa775", edge: "#d6b282", shape: "round" },
    keyLight: { color: "#ffffff", intensity: 2.3 },
    fill: { sky: "#fff4f7", ground: "#d7b4c0", intensity: 1.3 },
    exposure: 1.0,
    text: { number: "#ffffff", label: "#e85b8a", shadow: "rgba(120,40,70,0.45)" },
    bottomFade: "rgba(110,50,80,0.4)",
  }),
  "sunny-butcher": T({
    key: "sunny-butcher", label: "Sunny Butcher Block",
    blurb: "Cream tiles, thick end-grain butcher block, bright morning sun.",
    wall: { base: "#9a8466", mottle: "#7d6a50" },
    counter: { base: "#d9cfbd", speck: "#f4ede0", crack: "#b2a690" },
    board: { base: "#b5763c", grain: "#7d4a1f", edge: "#93592a", shape: "slab" },
    keyLight: { color: "#fff3d6", intensity: 3.3 },
    fill: { sky: "#fff7e6", ground: "#b8a07c", intensity: 1.0 },
    exposure: 1.0,
    text: { number: "#ffffff", label: "#e0892b", shadow: "rgba(60,30,10,0.5)" },
    bottomFade: "rgba(50,30,15,0.5)",
  }),
  "neon-night": T({
    key: "neon-night", label: "Neon Night",
    blurb: "Deep purple wall, dark counter, cyan/pink rim tint, cyber feel.",
    wall: { base: "#24113f", mottle: "#120826" },
    counter: { base: "#25213a", speck: "#4b4470", crack: "#120f20" },
    board: { base: "#2e2a3c", grain: "#1a1726", edge: "#3b3550", shape: "slab" },
    keyLight: { color: "#d9e8ff", intensity: 3.0 },
    fill: { sky: "#ff5fc8", ground: "#1ad8ff", intensity: 0.8 },
    exposure: 1.05,
    text: { number: "#ffffff", label: "#29e0ff", shadow: "rgba(255,60,200,0.45)" },
    bottomFade: "rgba(10,0,25,0.6)",
  }),
  "hinoki-zen": T({
    key: "hinoki-zen", label: "Hinoki Zen",
    blurb: "Pale hinoki board, warm stone counter, calm Japanese kitchen.",
    wall: { base: "#8c7a64", mottle: "#6f604d" },
    counter: { base: "#9a958c", speck: "#c9c4ba", crack: "#6c675f" },
    board: { base: "#e2c99b", grain: "#c7a874", edge: "#cdb07f", shape: "board" },
    keyLight: { color: "#fff6e6", intensity: 2.9 },
    fill: { sky: "#fff4e0", ground: "#6d5f4e", intensity: 0.95 },
    exposure: 1.0,
    text: { number: "#ffffff", label: "#f2c26b", shadow: "rgba(0,0,0,0.4)" },
    bottomFade: "rgba(25,20,15,0.5)",
  }),
  "studio-white": T({
    key: "studio-white", label: "Clean Studio White",
    blurb: "Seamless white set, white board, crisp product-shot light.",
    wall: { base: "#e9e9ea", mottle: "#dcdcde" },
    counter: { base: "#f2f2f3", speck: "#ffffff", crack: "#dadadc" },
    board: { base: "#f7f7f5", grain: "#e5e5e0", edge: "#dcdcd6", shape: "board" },
    keyLight: { color: "#ffffff", intensity: 2.5 },
    fill: { sky: "#ffffff", ground: "#d8d8d8", intensity: 1.2 },
    exposure: 1.0,
    text: { number: "#1d1d1f", label: "#ff7a1a", shadow: "rgba(255,255,255,0.0)" },
    bottomFade: "rgba(255,255,255,0.0)",
  }),
} satisfies Record<string, Theme>;

export type ThemeKey = keyof typeof THEMES;
