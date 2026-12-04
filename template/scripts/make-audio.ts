// Synthesises the 3D Binaural ASMR sound track into public/audio/sfx.wav (48 kHz, 16-bit stereo).
import { writeFileSync, mkdirSync } from "node:fs";
import { VIDEO, VideoConfig } from "../src/video.config";
import { FOODS } from "../src/engine/foods";
import { buildStudioVariant } from "../src/engine/studio";
import { synthesizeBinauralASMR } from "../src/engine/audioSynth";

export function writeWavForConfig(cfg: VideoConfig, outPath = "public/audio/sfx.wav") {
  const SR = 48000;
  const variant = buildStudioVariant(cfg.videoNumber, cfg.brand, cfg.knifeOverride);
  const food = FOODS[cfg.food];
  const { L, R, totalSamples } = synthesizeBinauralASMR(
    cfg.duration,
    food,
    variant.seed,
    {
      teaserHook: cfg.features.teaserHook,
      endCard: cfg.endCard.show,
      bulletTime: cfg.features.bulletTime,
      honingIntro: cfg.features.honingIntro,
      binauralSpatial: cfg.features.binauralAudio,
    },
    SR,
  );

  const data = Buffer.alloc(44 + totalSamples * 4);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + totalSamples * 4, 4);
  data.write("WAVE", 8);
  data.write("fmt ", 12);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22);
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(totalSamples * 4, 40);

  for (let i = 0; i < totalSamples; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  mkdirSync("public/audio", { recursive: true });
  writeFileSync(outPath, data);
  return { seconds: totalSamples / SR, foodName: food.name };
}

// Run directly when invoked via `npm run audio`
if (import.meta.url === `file://${process.argv[1]}`) {
  const res = writeWavForConfig(VIDEO);
  console.log(`sfx.wav written: ${res.seconds.toFixed(2)} s, ${res.foodName} (3D Binaural ASMR)`);
}
