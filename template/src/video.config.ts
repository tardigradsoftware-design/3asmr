// ─────────────────────────────────────────────────────────────────────────────
// RAINBOWASMR001 — CINEMA VIDEO CONFIG
// Every feature can be toggled here or overridden via Remotion inputProps (used by `npm run batch`)!
// ─────────────────────────────────────────────────────────────────────────────
import type { DurationKey } from "./engine/timeline";
import type { KnifeKey } from "./engine/knives";
import type { FoodKey } from "./engine/foods";

export type VideoConfig = {
  videoNumber: number; // 1, 2, 3... -> auto-switches kitchen set, hardwood board, knife & angle!
  brand: string;
  food: FoodKey;
  duration: DurationKey;
  knifeOverride?: KnifeKey;
  features: {
    teaserHook: boolean; // 1.5s Finale Hook at 0:00
    cinemaCamera: boolean; // 85mm handheld breathing + macro push-in & slider orbit
    cinemaGrade: boolean; // Specular Bloom + 35mm Film Grain + Anamorphic Lens Vignette
    steamAndMist: boolean; // Rising steam on hot foods + fine juice mist burst
    bladeResidue: boolean; // Wet food juice/stain accumulating on the Damascus blade edge
    chefProps: boolean; // Out-of-focus sea-salt bowl, olive oil cruet, rosemary & linen towel
    bulletTime: boolean; // Slow-motion "Money Shot" drop on the final round's crumble
    honingIntro: boolean; // Crisp chef honing-steel "shhhk!" scrape at 0:00
    binauralAudio: boolean; // 3D HRTF binaural spatial panning + studio room reflections
    cameraShake: boolean; // Subtle physical impact thump on blade hit
    rainbowSparks: boolean; // Natural food micro-droplets / crumbs flying off blade
    juiceSplatter: boolean; // Wet juice / moisture glaze growing on the board
    progressBar: boolean; // Hairline brushed-champagne progress bar
    levelBadge: boolean; // Minimalist ROUND tag
  };
  endCard: {
    show: boolean; // false = Seamless Infinite Loop!
    line1: string;
    line2: string;
    chips: boolean;
  };
};

export const VIDEO: VideoConfig = {
  videoNumber: 1,
  brand: "RainbowASMR001",
  food: "watermelon",
  duration: "60s",
  features: {
    teaserHook: true,
    cinemaCamera: true,
    cinemaGrade: true,
    steamAndMist: true,
    bladeResidue: true,
    chefProps: true,
    bulletTime: true,
    honingIntro: false,
    binauralAudio: true,
    cameraShake: true,
    rainbowSparks: true,
    juiceSplatter: true,
    progressBar: true,
    levelBadge: true,
  },
  endCard: {
    show: false,
    line1: "WHICH ROUND WAS",
    line2: "THE MOST SATISFYING?",
    chips: true,
  },
};
