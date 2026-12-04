// ── Social publishing planner (YouTube + Instagram) ─────────────────────────
// Pure TypeScript, no network calls: it builds (a) the exact API payloads the server
// worker must send, (b) a local `.ics` calendar you can drop into Google Calendar, so
// planned posts show up on your phone, and (c) a JSON manifest the worker consumes.
//
// Why a worker is required:
//   • YouTube Data API v3 → videos.insert supports native scheduling (privacyStatus
//     "private" + status.publishAt). Upload is 1 call from the "Video Uploads" bucket
//     (100/day per Google Cloud project). Unverified projects can publish public since
//     Nov 2026, but a compliance audit is still recommended for a real channel.
//   • Instagram Graph API → NO publish_at field. A container expires in 24 h, so the
//     queue must create the container *near* post time (≈10-15 min before) and then call
//     media_publish. Needs a Professional (Business/Creator) account + a Facebook Page +
//     an app with instagram_business_content_publish. Cap ≈ 50 posts / rolling 24 h.
//     The media must already be reachable at a public HTTPS URL.

export type Platform = "youtube" | "instagram";

export type PlannedPost = {
  id: string;
  platform: Platform;
  /** ISO-8601 UTC timestamp of the desired publish moment */
  publishAt: string;
  videoNumber: number;
  food: string;
  durationKey: string;
  sliceCount?: number;
  /** Absolute or repo-relative path of the rendered file */
  videoPath: string;
  thumbPath?: string;
  title: string;
  description: string;
  tags: string[];
  hashtags: string;
  /** YouTube only: exact videos.insert payload */
  youtube?: {
    snippet: { title: string; description: string; tags: string[]; categoryId: string };
    status: { privacyStatus: "private"; publishAt: string; selfDeclaredMadeForKids: boolean };
  };
  /** Instagram only: the two-step publish recipe */
  instagram?: {
    containerUrl: string; // POST /{ig-user-id}/media
    publishUrl: string; // POST /{ig-user-id}/media_publish
    mediaType: "REELS";
    videoUrl: string; // must be a PUBLIC https URL at publish time
    caption: string;
    createContainerAt: string; // ≈15 min before publishAt
  };
};

export type ScheduleOptions = {
  brand: string;
  /** ISO timestamp of the first slot */
  startAt: string;
  /** Days between posts (1 = daily) */
  everyDays: number;
  /** Local hour-of-day for posting, e.g. 19 → 19:00 in the chosen timezone */
  hour: number;
  minute?: number;
  /** IANA zone, e.g. "Europe/Istanbul" */
  timezone: string;
  platforms: Platform[];
  /** Each generated video (one per slot + platform) */
  items: {
    videoNumber: number;
    food: string;
    durationKey: string;
    sliceCount?: number;
    title: string;
    description: string;
    hashtags: string;
    tags: string[];
  }[];
  /** Base URL where rendered MP4s will be publicly served (Instagram requirement) */
  publicVideoBase?: string;
  igUserId?: string;
};

/** Convert "YYYY-MM-DD HH:mm" in a given IANA zone to a UTC ISO string (no deps). */
export function zonedToUtcIso(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  timeZone: string,
): string {
  // Guess UTC, then correct by the zone offset measured at that instant (handles DST).
  const guess = Date.UTC(y, mo - 1, d, h, mi, 0);
  const off1 = zoneOffsetMinutes(guess, timeZone);
  let ts = guess - off1 * 60_000;
  const off2 = zoneOffsetMinutes(ts, timeZone);
  if (off2 !== off1) ts = guess - off2 * 60_000;
  return new Date(ts).toISOString();
}

function zoneOffsetMinutes(ts: number, timeZone: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = dtf.formatToParts(new Date(ts));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? "0");
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return (asUtc - ts) / 60_000;
}

/** Build a full publish plan: one post per platform per item, spaced `everyDays`. */
export function buildSchedule(opts: ScheduleOptions): PlannedPost[] {
  const posts: PlannedPost[] = [];
  const start = new Date(opts.startAt);
  const minute = opts.minute ?? 0;

  opts.items.forEach((item, i) => {
    const day = new Date(start.getTime() + i * opts.everyDays * 86_400_000);
    const publishAt = zonedToUtcIso(
      day.getUTCFullYear(),
      day.getUTCMonth() + 1,
      day.getUTCDate(),
      opts.hour,
      minute,
      opts.timezone,
    );

    for (const platform of opts.platforms) {
      const id = `${platform}-${String(i + 1).padStart(3, "0")}-${item.food}`;
      const base: PlannedPost = {
        id,
        platform,
        publishAt,
        videoNumber: item.videoNumber,
        food: item.food,
        durationKey: item.durationKey,
        sliceCount: item.sliceCount,
        videoPath: `out/${id}.mp4`,
        thumbPath: `out/${id}_4K_Thumbnail.png`,
        title: item.title,
        description: item.description,
        tags: item.tags,
        hashtags: item.hashtags,
      };

      if (platform === "youtube") {
        base.youtube = {
          snippet: {
            title: item.title.slice(0, 100), // API hard limit
            description: item.description.slice(0, 4900),
            tags: item.tags.slice(0, 15),
            categoryId: "26", // Howto & Style — best fit for ASMR/cutting
          },
          // Native scheduling: private + publishAt. YouTube flips it public by itself.
          status: { privacyStatus: "private", publishAt, selfDeclaredMadeForKids: false },
        };
      } else {
        const videoUrl = `${(opts.publicVideoBase ?? "https://example.com/videos/").replace(/\/?$/, "/")}${id}.mp4`;
        const caption = `${item.title}\n\n${item.hashtags}`.slice(0, 2200);
        const createTs = new Date(new Date(publishAt).getTime() - 15 * 60_000).toISOString();
        const igUser = opts.igUserId ?? "{IG_USER_ID}";
        base.instagram = {
          containerUrl: `POST https://graph.facebook.com/v26.0/${igUser}/media?media_type=REELS&video_url=${encodeURIComponent(videoUrl)}&caption=${encodeURIComponent(caption)}&share_to_feed=true`,
          publishUrl: `POST https://graph.facebook.com/v26.0/${igUser}/media_publish?creation_id={CONTAINER_ID}`,
          mediaType: "REELS",
          videoUrl,
          caption,
          createContainerAt: createTs,
        };
      }
      posts.push(base);
    }
  });

  return posts.sort((a, b) => a.publishAt.localeCompare(b.publishAt) || a.platform.localeCompare(b.platform));
}

/** Per-platform reality check the studio shows before you commit to a calendar. */
export function scheduleWarnings(posts: PlannedPost[]): string[] {
  const out: string[] = [];
  const yt = posts.filter((p) => p.platform === "youtube").length;
  const ig = posts.filter((p) => p.platform === "instagram").length;
  if (yt > 100) out.push(`YouTube: ${yt} yükleme var, günlük güvenli sınır 100 (videos.insert kotası).`);
  if (ig > 50) out.push(`Instagram: ${ig} gönderi var, 24 saatlik kayan pencere sınırı ~50.`);
  if (ig > 0) out.push("Instagram: container 24 saatte doluyor → worker container'ı paylaşımdan ~15 dk önce oluşturmalı.");
  if (yt > 0) out.push("YouTube: video önce 'private' + publishAt ile yüklenir, YouTube zamanı gelince public yapar.");
  return out;
}

/** Local .ics calendar (works in Google Calendar, Apple Calendar, Outlook). */
export function buildIcs(posts: PlannedPost[], brand: string): string {
  const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RainbowASMR001//Publish Planner//TR",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${esc(brand)} Yayın Planı`,
  ];
  for (const p of posts) {
    const start = stamp(p.publishAt);
    const end = stamp(new Date(new Date(p.publishAt).getTime() + 15 * 60_000).toISOString());
    const note = p.platform === "youtube"
      ? `YouTube yükleme: ${p.youtube?.snippet.title}`
      : `Instagram Reel: ${p.instagram?.caption.split("\n")[0]}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${p.id}@rainbowasmr`,
      `DTSTAMP:${stamp(new Date().toISOString())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${esc(`[${p.platform.toUpperCase()}] ${p.food} #${p.videoNumber}`)}`,
      `DESCRIPTION:${esc(note + "\n" + (p.hashtags ?? ""))}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/** Machine-readable manifest for the publishing worker. */
export function buildManifest(posts: PlannedPost[], brand: string): string {
  return JSON.stringify(
    {
      brand,
      generatedAt: new Date().toISOString(),
      notes: [
        "YouTube: upload each file with videos.insert using the `youtube` object verbatim.",
        "Instagram: create the container with `instagram.containerUrl` at createContainerAt, poll status_code until FINISHED (max ~5 min), then call publishUrl.",
        "Never create Instagram containers days ahead: they expire after 24 h.",
      ],
      posts,
    },
    null,
    2,
  );
}
