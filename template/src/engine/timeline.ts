// Pure timing maths for RainbowASMR001:
// • 1.5s Teaser Hook (with optional Honing Steel "shhhk!" intro sound)
// • Unique round progressions (12 -> 36 -> 120 -> 450 -> 1500)
// • Bullet-Time "Money Shot" slow-motion curve during the start of the final round's crumble!
// • Cinema Camera Director trajectory (organic handheld breathing + 85mm macro push-in & slider orbit)
// • Seamless Infinite Loop back to 0:00

export const FPS = 30;
export const HOOK_LEN = 1.5;

export const CHIP_START = 0.55;
export const CHIP_GAP = 0.18;

export type DurationKey = "30s" | "40s" | "60s" | "80s";

export const DURATIONS: Record<DurationKey, { rounds: number[]; lengths: number[] }> = {
  "30s": { rounds: [12, 90, 1500], lengths: [7.5, 9.5, 11.5] },
  "40s": { rounds: [12, 36, 240, 1500], lengths: [7.0, 8.5, 10.5, 12.5] },
  "60s": { rounds: [12, 36, 120, 450, 1500], lengths: [7.5, 10.0, 11.5, 13.5, 16.0] },
  "80s": { rounds: [12, 36, 120, 360, 750, 1500], lengths: [8.0, 11.0, 12.5, 14.0, 15.5, 17.5] },
};

export const PHASES = { a1: 0.26, h1: 0.05, a2: 0.24, h2: 0.05, a3: 0.33, tail: 0.07 };

export type Axis = 1 | 2 | 3;

export type Cut = {
  axis: Axis;
  index: number;
  global: number;
  tStart: number;
  tHit: number;
  tEnd: number;
};

export type Round = {
  i: number;
  N: number;
  n: [number, number, number];
  t0: number;
  t1: number;
  axisStart: [number, number, number];
  axisEnd: [number, number, number];
  cuts: Cut[];
};

export function splitCuts(N: number): [number, number, number] {
  const n1 = Math.ceil(N / 3);
  const n2 = Math.round((N - n1) / 2);
  return [n1, n2, N - n1 - n2];
}

export type TimelineOptions = {
  teaserHook?: boolean;
  endCard?: boolean;
  bulletTime?: boolean;
};

export function buildTimeline(
  duration: DurationKey,
  opts: TimelineOptions = { teaserHook: true, endCard: false, bulletTime: true },
) {
  const d = DURATIONS[duration];
  const hookLen = opts.teaserHook !== false ? HOOK_LEN : 0;
  const endLen = opts.endCard ? 3.5 : 0;
  const bulletTime = opts.bulletTime !== false;

  const rounds: Round[] = [];
  let t = hookLen;

  d.rounds.forEach((N, i) => {
    const L = d.lengths[i];
    const n = splitCuts(N);
    const a1s = t;
    const a1e = a1s + PHASES.a1 * L;
    const a2s = a1e + PHASES.h1 * L;
    const a2e = a2s + PHASES.a2 * L;
    const a3s = a2e + PHASES.h2 * L;
    const a3e = a3s + PHASES.a3 * L;
    const starts: [number, number, number] = [a1s, a2s, a3s];
    const ends: [number, number, number] = [a1e, a2e, a3e];
    const cuts: Cut[] = [];
    let g = 0;

    const isFinalRound = i === d.rounds.length - 1;

    for (let ax = 0; ax < 3; ax++) {
      const span = ends[ax] - starts[ax];
      for (let k = 0; k < n[ax]; k++) {
        g++;
        // Bullet-Time "Money Shot" warp on Final Round Axis 3:
        // First ~22% of the crumble runs at ~0.42x slow-motion, then accelerates smoothly to catch up!
        let u0 = k / n[ax];
        let u1 = (k + 1) / n[ax];
        if (bulletTime && isFinalRound && ax === 2) {
          u0 = bulletWarpInverse(u0);
          u1 = bulletWarpInverse(u1);
        }
        const tStart = starts[ax] + u0 * span;
        const tEnd = starts[ax] + u1 * span;
        cuts.push({
          axis: (ax + 1) as Axis,
          index: k + 1,
          global: g,
          tStart,
          tHit: tStart + (tEnd - tStart) * 0.55,
          tEnd,
        });
      }
    }
    rounds.push({ i, N, n, t0: t, t1: t + L, axisStart: starts, axisEnd: ends, cuts });
    t += L;
  });

  const lastR = rounds[rounds.length - 1];
  const hookSampleStart = lastR.axisStart[2] + (lastR.axisEnd[2] - lastR.axisStart[2]) * 0.22;
  const hookSampleEnd = lastR.axisStart[2] + (lastR.axisEnd[2] - lastR.axisStart[2]) * 0.88;

  return {
    hookLen,
    hookSampleStart,
    hookSampleEnd,
    bulletTime,
    rounds,
    total: t + endLen,
    endStart: t,
    end: endLen,
  };
}

/** Monotonic [0..1] -> [0..1] curve: stretches early crumble (slow-mo 0.42x) then ramps fast */
function bulletWarpInverse(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  // Inverse of progress = u^1.55 -> u = p^(1/1.55) gives more real seconds to the opening crumble!
  return Math.pow(p, 0.64);
}

function bulletProgress(normTime: number): number {
  const u = Math.max(0, Math.min(1, normTime));
  return Math.pow(u, 1 / 0.64);
}

export type Timeline = ReturnType<typeof buildTimeline>;

export function resolveSimTime(tl: Timeline, t: number): {
  simT: number;
  inHook: boolean;
  inBulletTime: boolean;
  hookProgress: number;
  rewindFlash: number;
  loopZoom: number;
} {
  if (tl.hookLen > 0 && t < tl.hookLen) {
    const u = Math.max(0, Math.min(1, t / tl.hookLen));
    const simT = tl.hookSampleStart + (tl.hookSampleEnd - tl.hookSampleStart) * u;
    const rewindFlash = u > 0.84 ? (u - 0.84) / 0.16 : 0;
    const loopZoom = 0.13 + 0.05 * Math.sin(u * Math.PI);
    return { simT, inHook: true, inBulletTime: false, hookProgress: u, rewindFlash, loopZoom };
  }

  const afterHook = t - tl.hookLen;
  const fadeOutFlash = tl.hookLen > 0 && afterHook < 0.16 ? 1 - afterHook / 0.16 : 0;

  let loopZoom = 0;
  if (tl.end === 0 && tl.hookLen > 0) {
    const rem = tl.total - t;
    if (rem < 0.48 && rem >= 0) {
      loopZoom = 0.13 * smooth(1 - rem / 0.48);
    }
  }

  // Detect if we are in the slow-motion Bullet-Time Money Shot window (first 38% of Final Round Axis 3)
  const lastR = tl.rounds[tl.rounds.length - 1];
  const a3s = lastR.axisStart[2];
  const a3e = lastR.axisEnd[2];
  const inBulletTime = tl.bulletTime && t >= a3s && t < a3s + (a3e - a3s) * 0.38;

  return { simT: t, inHook: false, inBulletTime, hookProgress: 0, rewindFlash: fadeOutFlash, loopZoom };
}

/** Cinema Camera Director: computes organic 85mm handheld breathing + macro dolly push-in + slider orbit! */
export function computeCinemaCamera(
  tl: Timeline,
  simT: number,
  inHook: boolean,
  loopZoom: number,
  enableCinemaCam: boolean,
): { dolly: number; orbitX: number; liftY: number; fovScale: number } {
  if (!enableCinemaCam) {
    return { dolly: loopZoom * 0.42, orbitX: 0, liftY: 0, fovScale: 1 - loopZoom * 0.42 };
  }

  // Subtle organic handheld camera operator breathing (eliminates "frozen 3D render" feel)
  const breatheX = Math.sin(simT * 0.85) * 0.035 + Math.cos(simT * 1.7) * 0.012;
  const breatheY = Math.cos(simT * 0.72) * 0.025;

  const r = roundAt(tl, simT);
  let macroPush = 0;
  let sliderX = 0;
  if (r && !inHook) {
    const roundU = (simT - r.t0) / (r.t1 - r.t0);
    // Smooth slider drift across the round
    sliderX = (roundU - 0.5) * 0.24 * (r.i % 2 === 0 ? 1 : -1);

    // Macro Push-In during Axis 3 crumble reveal, peaking mid-crumble then easing smoothly
    const a3s = r.axisStart[2];
    const a3e = r.axisEnd[2];
    if (simT >= a3s - 0.3) {
      const u = Math.min(1, Math.max(0, (simT - (a3s - 0.3)) / (a3e - a3s + 0.3)));
      const weight = 0.55 + 0.45 * (r.i / Math.max(1, tl.rounds.length - 1));
      macroPush = Math.sin(u * Math.PI) * 0.16 * weight;
    }
  }

  const totalZoom = loopZoom + macroPush;
  return {
    dolly: totalZoom * 0.52,
    orbitX: breatheX + sliderX,
    liftY: breatheY - macroPush * 0.18,
    fovScale: 1 - totalZoom * 0.38,
  };
}

export function roundAt(tl: Timeline, simT: number): Round | null {
  for (const r of tl.rounds) if (simT >= r.t0 && simT < r.t1) return r;
  return null;
}

export function cutsDone(r: Round, simT: number, bulletTime = true, isFinalRound = false): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  for (let ax = 0; ax < 3; ax++) {
    const n = r.n[ax];
    const s = r.axisStart[ax];
    const e = r.axisEnd[ax];
    if (simT < s) { out[ax] = 0; continue; }
    if (simT >= e) { out[ax] = n; continue; }

    if (bulletTime && isFinalRound && ax === 2) {
      const norm = (simT - s) / (e - s);
      const prog = bulletProgress(norm);
      const k = Math.floor(prog * n - 0.45) + 1;
      out[ax] = Math.max(0, Math.min(n, k));
    } else {
      const step = (e - s) / n;
      const k = Math.floor((simT - s - step * 0.55) / step) + 1;
      out[ax] = Math.max(0, Math.min(n, k));
    }
  }
  return out;
}

export function impactPulse(r: Round | null, simT: number): { intensity: number; hitX: number; hitZ: number; axis: Axis } {
  if (!r) return { intensity: 0, hitX: 0, hitZ: 0, axis: 1 };
  // Binary search or scan recent cuts for exact warped/unwarped tHit!
  const cuts = r.cuts;
  let lo = 0, hi = cuts.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cuts[mid].tHit <= simT) { idx = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (idx >= 0) {
    const c = cuts[idx];
    const dt = simT - c.tHit;
    if (dt >= 0 && dt < 0.095) {
      const step = c.tEnd - c.tStart;
      const decay = Math.exp(-dt / 0.028);
      const scale = step < 0.04 ? 0.45 : 1.0;
      const n = r.n[c.axis - 1];
      const frac = (n + 1 - c.index) / (n + 1) - 0.5;
      return {
        intensity: decay * scale,
        hitX: c.axis === 1 ? frac : 0,
        hitZ: c.axis === 3 ? frac : 0,
        axis: c.axis,
      };
    }
  }
  return { intensity: 0, hitX: 0, hitZ: 0, axis: 1 };
}

/** Pick the ideal 4K Thumbnail "Hero Money Shot" timestamp (62% through Round 3's Axis 3 crumble,
 *  where the inside cross-section AND glistening diced cubes AND knife are all visible together!) */
export function getThumbnailTime(tl: Timeline): number {
  const targetRound = tl.rounds[Math.min(1, tl.rounds.length - 1)];
  return targetRound.axisStart[2] + (targetRound.axisEnd[2] - targetRound.axisStart[2]) * 0.52;
}

export function smooth(x: number) {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}
