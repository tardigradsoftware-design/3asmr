// Feature #8: Automatic Viral YouTube Shorts / TikTok / Reels Metadata Generator
// Generates high-CTR titles, engaging descriptions, pinned comment questions, and SEO tags
// tailored to each food & brand!

import { Food } from "./foods";
import { Timeline } from "./timeline";

export type PostPack = {
  titleEN: string;
  titleTR: string;
  description: string;
  pinnedComment: string;
  hashtags: string;
  tagsCSV: string;
  fullText: string;
};

export function generatePostPack(food: Food, brand: string, videoNumber: number, tl: Timeline): PostPack {
  const firstN = tl.rounds[0]?.N ?? 12;
  const lastN = tl.rounds[tl.rounds.length - 1]?.N ?? 1500;
  const roundList = tl.rounds.map((r) => r.N).join(" → ");
  const capName = food.name.charAt(0).toUpperCase() + food.name.slice(1);

  const titleEN = `How Many Cuts Can ${food.article === "an" ? "an" : "a"} ${capName} Take? (${firstN} to ${lastN.toLocaleString("en-US")}) 🔪🎧`;
  const titleTR = `Bir ${capName} Kaç Bıçak Darbesine Dayanır? (${firstN} → ${lastN.toLocaleString("en-US")} Kesim) 🔪🎧`;

  const hashtags = `#asmr #satisfying #cutting #oddlysatisfying #knifeskills #${food.key.toLowerCase()} #shorts #${brand.replace(/\s+/g, "")}`;

  const description = [
    `${titleEN}`,
    `Rounds: ${roundList} slices — Use headphones for 3D Binaural ASMR! 🎧`,
    ``,
    `Which round sounded the crispest to you? Comment below! 👇`,
    `Studio Set #${videoNumber} • Crafted by ${brand}`,
    ``,
    hashtags,
  ].join("\n");

  const pinnedComment = `🎧 Headphones ON! Which round was the most satisfying: ${roundList}? 👇`;

  const tagsCSV = [
    "asmr",
    "asmr cutting",
    "how many cuts",
    `cutting ${food.name}`,
    "oddly satisfying",
    "satisfying video",
    "3d binaural asmr",
    "damascus knife cutting",
    "kitchen asmr no talking",
    brand,
  ].join(", ");

  const fullText = [
    `=== YOUTUBE / SHORTS / TIKTOK POST PACK (${brand} - Set #${videoNumber}) ===`,
    ``,
    `[TITLE - ENGLISH]`,
    titleEN,
    ``,
    `[BAŞLIK - TÜRKÇE]`,
    titleTR,
    ``,
    `[DESCRIPTION / AÇIKLAMA]`,
    description,
    ``,
    `[PINNED COMMENT / SABİTLENECEK YORUM]`,
    pinnedComment,
    ``,
    `[YOUTUBE STUDIO TAGS (CSV)]`,
    tagsCSV,
    ``,
  ].join("\n");

  return { titleEN, titleTR, description, pinnedComment, hashtags, tagsCSV, fullText };
}
