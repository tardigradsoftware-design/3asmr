// ── Publishing worker: actually posts planned videos to YouTube + Instagram ──
//
//   npm run publish -- --plan out/publish-plan.json [--dry-run] [--only 2026-12-04]
//
// Runs safely on a 10–15 minute cron (GitHub Actions / VPS / your laptop).
// YouTube: resumable upload via videos.insert with private + publishAt (native scheduling).
// Instagram: create the Reels container shortly before the slot, poll until FINISHED,
//            then media_publish (the Graph API has no "publish at" field).
//
// Required env vars (never commit these):
//   YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET / YOUTUBE_REFRESH_TOKEN
//   IG_USER_ID / IG_ACCESS_TOKEN
//   PUBLIC_VIDEO_BASE   e.g. https://cdn.example.com/asrm/   (Instagram needs public URLs)

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { PlannedPost } from "../src/engine/socialPlanner";

type State = Record<string, { status: "done" | "container" | "failed"; at: string; detail?: string; containerId?: string }>;

const args = process.argv.slice(2);
const planPath = valueOf("--plan") ?? "out/publish-plan.json";
const dryRun = args.includes("--dry-run");
const onlyDay = valueOf("--only"); // YYYY-MM-DD filter (for manual testing)

function valueOf(flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
}

if (!existsSync(planPath)) {
  console.error(`❌ Plan bulunamadı: ${planPath}\n   Önce stüdyodan "Yayın Planı" indir ya da: npm run plan`);
  process.exit(1);
}

const plan = JSON.parse(readFileSync(planPath, "utf-8")) as { brand: string; posts: PlannedPost[] };
const statePath = planPath.replace(/\.json$/, "-state.json");
const state: State = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf-8")) : {};

const saveState = () => {
  mkdirSync(dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2));
};
const log = (...a: unknown[]) => console.log(`[${new Date().toISOString()}]`, ...a);

// ── YouTube (OAuth refresh + resumable upload) ───────────────────────────────
async function youtubeAccessToken(): Promise<string> {
  const body = new URLSearchParams({
    client_id: process.env.YOUTUBE_CLIENT_ID ?? "",
    client_secret: process.env.YOUTUBE_CLIENT_SECRET ?? "",
    refresh_token: process.env.YOUTUBE_REFRESH_TOKEN ?? "",
    grant_type: "refresh_token",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body });
  if (!res.ok) throw new Error(`YouTube token: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

async function uploadToYouTube(post: PlannedPost, token: string) {
  const file = readFileSync(post.videoPath);
  const meta = post.youtube!;
  const init = await fetch(
    "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(file.length),
      },
      // privacyStatus MUST be private when publishAt is set → YouTube flips it public on time
      body: JSON.stringify({ snippet: meta.snippet, status: meta.status }),
    },
  );
  if (!init.ok) throw new Error(`YouTube init: ${init.status} ${await init.text()}`);
  const uploadUrl = init.headers.get("location");
  if (!uploadUrl) throw new Error("YouTube init: upload URL yok");

  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "video/mp4", "Content-Length": String(file.length) },
    body: file,
  });
  if (!put.ok) throw new Error(`YouTube upload: ${put.status} ${await put.text()}`);
  return (await put.json()) as { id: string };
}

// ── Instagram (container → poll → publish) ───────────────────────────────────
async function createInstagramContainer(post: PlannedPost) {
  const igUser = process.env.IG_USER_ID;
  const token = process.env.IG_ACCESS_TOKEN;
  const base = process.env.PUBLIC_VIDEO_BASE;
  if (!igUser || !token || !base) throw new Error("IG_USER_ID / IG_ACCESS_TOKEN / PUBLIC_VIDEO_BASE eksik");

  const videoUrl = `${base.replace(/\/?$/, "/")}${post.id}.mp4`;
  const params = new URLSearchParams({
    media_type: "REELS",
    video_url: videoUrl,
    caption: post.instagram!.caption,
    share_to_feed: "true",
    access_token: token,
  });
  const res = await fetch(`https://graph.facebook.com/v26.0/${igUser}/media`, {
    method: "POST",
    body: params,
  });
  if (!res.ok) throw new Error(`IG container: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { id: string }).id;
}

async function instagramStatus(containerId: string): Promise<string> {
  const token = process.env.IG_ACCESS_TOKEN!;
  const res = await fetch(
    `https://graph.facebook.com/v26.0/${containerId}?fields=status_code,status&access_token=${token}`,
  );
  const json = (await res.json()) as { status_code?: string };
  return json.status_code ?? "UNKNOWN";
}

async function publishInstagram(containerId: string) {
  const igUser = process.env.IG_USER_ID!;
  const token = process.env.IG_ACCESS_TOKEN!;
  const params = new URLSearchParams({ creation_id: containerId, access_token: token });
  const res = await fetch(`https://graph.facebook.com/v26.0/${igUser}/media_publish`, {
    method: "POST",
    body: params,
  });
  if (!res.ok) throw new Error(`IG publish: ${res.status} ${await res.text()}`);
  return ((await res.json()) as { id: string }).id;
}

// ── Main loop ────────────────────────────────────────────────────────────────
const now = Date.now();
const WINDOW_MS = 20 * 60 * 1000; // fire anything due within the next 20 minutes

let ytToken: string | null = null;

for (const post of plan.posts) {
  const key = post.id;
  if (state[key]?.status === "done") continue;

  const dueAt = new Date(post.publishAt).getTime();
  if (onlyDay && !post.publishAt.startsWith(onlyDay)) continue;

  try {
    if (post.platform === "youtube") {
      // Upload ~20 min before the slot; YouTube itself makes it public at publishAt.
      if (dueAt - now > WINDOW_MS || now - dueAt > 6 * 3600_000) continue;
      if (!existsSync(post.videoPath)) {
        log(`ATLA ${key}: video yok (${post.videoPath})`);
        continue;
      }
      if (dryRun) {
        log(`DRY  YouTube upload → ${post.videoPath} publishAt=${post.publishAt}`);
        continue;
      }
      ytToken = ytToken ?? (await youtubeAccessToken());
      const out = await uploadToYouTube(post, ytToken);
      state[key] = { status: "done", at: new Date().toISOString(), detail: `videoId ${out.id}` };
      log(`✅ YouTube yüklendi: ${out.id} (${post.publishAt} → public)`);
    } else {
      // Instagram: container must be created close to publish time (expires in 24 h).
      const createAt = dueAt - 15 * 60 * 1000;
      if (now < createAt - WINDOW_MS) continue;

      if (state[key]?.status === "container" && state[key].containerId) {
        const st = await instagramStatus(state[key].containerId!);
        if (st === "FINISHED") {
          if (dryRun) {
            log(`DRY  Instagram publish container ${state[key].containerId}`);
            continue;
          }
          const mediaId = await publishInstagram(state[key].containerId!);
          state[key] = { status: "done", at: new Date().toISOString(), detail: `media ${mediaId}` };
          log(`✅ Instagram yayınlandı: ${mediaId}`);
        } else if (st === "ERROR" || st === "EXPIRED") {
          state[key] = { status: "failed", at: new Date().toISOString(), detail: st };
          log(`❌ Instagram container ${st}`);
        } else {
          log(`⏳ Instagram container ${st} — bekleniyor`);
        }
        continue;
      }

      if (dryRun) {
        log(`DRY  Instagram container → ${post.instagram?.videoUrl} at ${new Date(createAt).toISOString()}`);
        continue;
      }
      const containerId = await createInstagramContainer(post);
      state[key] = { status: "container", at: new Date().toISOString(), containerId };
      log(`📦 Instagram container: ${containerId}`);
    }
  } catch (err) {
    state[key] = { status: "failed", at: new Date().toISOString(), detail: String(err) };
    log(`HATA ${key}: ${String(err)}`);
  } finally {
    saveState();
  }
}

const pending = plan.posts.filter((p) => state[p.id]?.status !== "done").length;
log(`Bitti — ${plan.posts.length - pending}/${plan.posts.length} post tamam, ${pending} bekliyor.`);
