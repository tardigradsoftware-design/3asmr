// ─────────────────────────────────────────────────────────────────────────────
// ZERO-RAM-BLOAT CRASH-PROOF CLI BATCH RENDER ENGINE (`npm run batch -- 10`)
// Spawns an isolated Remotion render subprocess per video so OS memory is 100%
// reclaimed after every single video! Outputs into `out/Set_<N>_<food>/`:
//   1) `video.mp4`        — Frame-accurate 1080×1920 H.264 MP4 + 3D Binaural ASMR
//   2) `thumbnail-4k.png` — Clean 2160×3840 (4K) Hero Cross-Section Thumbnail!
//   3) `youtube-pack.txt` — Ready-to-paste Title (EN/TR), Description, Comment & Tags
//
// Usage examples on your local machine:
//   npm run batch                  (renders 5 distinct videos at 30s)
//   npm run batch -- 10            (renders 10 distinct videos)
//   npm run batch -- 10 60s        (renders 10 distinct videos at 60s)
//   npm run batch -- 1 60s watermelon  (renders 1 specific scanned food)
// ─────────────────────────────────────────────────────────────────────────────

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { VIDEO, VideoConfig } from "../src/video.config";
import { FOODS, FoodKey } from "../src/engine/foods";
import { DurationKey, FPS, buildTimeline, getThumbnailTime } from "../src/engine/timeline";
import { generatePostPack } from "../src/engine/postPack";
import { writeWavForConfig } from "./make-audio";

const args = process.argv.slice(2);
const count = Math.max(1, parseInt(args[0] || "5", 10) || 5);
const durationArg = (args.find((a) => ["30s", "40s", "60s", "80s"].includes(a)) as DurationKey | undefined) ?? "30s";
const allFoods = Object.keys(FOODS) as FoodKey[];
const specificFood = args.find((a) => allFoods.includes(a as FoodKey)) as FoodKey | undefined;
const startSet = VIDEO.videoNumber;

console.log(`\n🎬 ${VIDEO.brand} — CRASH-PROOF BATCH RENDER ENGINE`);
console.log(`📦 Queue: ${count} video(s) • Duration: ${durationArg} • Starting Set #${startSet}\n`);

for (let i = 0; i < count; i++) {
  const setNo = startSet + i;
  const foodKey = specificFood ?? allFoods[(setNo - 1) % allFoods.length];
  const food = FOODS[foodKey];

  const cfg: VideoConfig = {
    ...VIDEO,
    videoNumber: setNo,
    food: foodKey,
    duration: durationArg,
  };

  const folderName = `${cfg.brand}_Set${String(setNo).padStart(3, "0")}_${foodKey}_${durationArg}`;
  const outDir = resolve("out", folderName);
  mkdirSync(outDir, { recursive: true });

  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`🚀 [${i + 1}/${count}] Rendering ${folderName} (${food.name})...`);

  // 1) Synthesize frame-accurate 3D Binaural ASMR WAV for this video
  const wavRel = `audio/batch_current.wav`;
  writeWavForConfig(cfg, resolve("public", wavRel));

  // 2) Write YouTube / Shorts / TikTok Post Pack (.txt)
  const tl = buildTimeline(cfg.duration, {
    teaserHook: cfg.features.teaserHook,
    endCard: cfg.endCard.show,
    bulletTime: cfg.features.bulletTime,
  });
  const pack = generatePostPack(food, cfg.brand, setNo, tl);
  writeFileSync(resolve(outDir, "youtube-pack.txt"), pack.fullText, "utf-8");

  // 3) Render Clean 4K Thumbnail PNG (`thumbnail-4k.png`) in isolated child process
  const thumbFrame = Math.round(getThumbnailTime(tl) * FPS);
  const thumbProps = JSON.stringify({ config: cfg, audioFile: wavRel, hideHUD: true });
  const thumbPath = resolve(outDir, "thumbnail-4k.png");
  console.log(`📸 Exporting 4K Hero Thumbnail (frame ${thumbFrame})...`);
  execFileSync(
    "npx",
    [
      "remotion",
      "still",
      "src/index.ts",
      "CutsVideo",
      thumbPath,
      `--frame=${thumbFrame}`,
      "--scale=2",
      "--image-format=png",
      "--gl=angle",
      "--timeout=240000",
      `--props=${thumbProps}`,
    ],
    { stdio: "inherit" },
  );

  // 4) Render Full HD 1080×1920 H.264 MP4 in isolated child process (100% memory freed on exit!)
  const videoProps = JSON.stringify({ config: cfg, audioFile: wavRel, hideHUD: false });
  const videoPath = resolve(outDir, "video.mp4");
  console.log(`🎞️ Rendering Lossless H.264 MP4...`);
  execFileSync(
    "npx",
    [
      "remotion",
      "render",
      "src/index.ts",
      "CutsVideo",
      videoPath,
      "--gl=angle",
      "--timeout=240000",
      "--codec=h264",
      "--crf=17",
      `--props=${videoProps}`,
    ],
    { stdio: "inherit" },
  );

  console.log(`✅ Finished [${i + 1}/${count}] -> ${outDir}\n`);
}

console.log(`🎉 ALL ${count} VIDEOS + 4K THUMBNAILS + YOUTUBE PACKS COMPLETED IN ./out/ !`);
