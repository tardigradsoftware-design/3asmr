// Knife models. Blade lies along local +X from the bolster (x = 0) to the tip,
// edge at y = 0, spine at y = height, thickness along Z. Handle along -X.
// The reference knife is a long, slim, light-steel chef knife with a thin
// wooden handle — "chef".

export type Knife = {
  key: string;
  label: string;
  length: number; // blade length (food is ~1.0 wide)
  height: number; // blade height at the heel
  tip: "chef" | "square" | "sheepsfoot" | "slim";
  blade: string;
  metal: number; // metalness
  rough: number;
  handle: string;
  handleLength: number;
  handleThick: number;
};

const K = (k: Knife) => k;

export const KNIVES = {
  chef: K({ key: "chef", label: "Chef knife (reference)", length: 1.45, height: 0.2, tip: "chef", blade: "#d9dde0", metal: 0.85, rough: 0.28, handle: "#8a5a35", handleLength: 0.42, handleThick: 0.045 }),
  cleaver: K({ key: "cleaver", label: "Butcher cleaver", length: 1.05, height: 0.42, tip: "square", blade: "#c9cdd1", metal: 0.85, rough: 0.35, handle: "#2b211b", handleLength: 0.4, handleThick: 0.06 }),
  santoku: K({ key: "santoku", label: "Santoku", length: 1.2, height: 0.26, tip: "sheepsfoot", blade: "#e3e6ea", metal: 0.9, rough: 0.22, handle: "#1d1a18", handleLength: 0.4, handleThick: 0.05 }),
  yanagiba: K({ key: "yanagiba", label: "Yanagiba sushi knife", length: 1.75, height: 0.16, tip: "slim", blade: "#e8eaec", metal: 0.92, rough: 0.18, handle: "#c9a36b", handleLength: 0.45, handleThick: 0.045 }),
  ceramic: K({ key: "ceramic", label: "Black ceramic", length: 1.35, height: 0.21, tip: "chef", blade: "#1e1f22", metal: 0.2, rough: 0.35, handle: "#111111", handleLength: 0.4, handleThick: 0.05 }),
  nakiri: K({ key: "nakiri", label: "Nakiri vegetable knife", length: 1.14, height: 0.33, tip: "square", blade: "#ccd2d7", metal: 0.8, rough: 0.33, handle: "#3b2a1d", handleLength: 0.42, handleThick: 0.048 }),
} satisfies Record<string, Knife>;

export type KnifeKey = keyof typeof KNIVES;
