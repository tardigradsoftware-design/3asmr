// Feature #6: 3D Binaural ASMR Audio Engine + Studio Room Early Reflections + Honing Steel "Shhhk!" Intro
// Pure TypeScript (runs identically in Node.js CLI `make-audio.ts` / `batch-render.ts` AND in the browser HTML studio!)

import { Food } from "./foods";
import { DurationKey, buildTimeline, CHIP_GAP, CHIP_START } from "./timeline";
import { getRoundGeo, rng } from "./voxels";

export type AudioFeatureOpts = {
  teaserHook: boolean;
  endCard: boolean;
  bulletTime: boolean;
  honingIntro: boolean;
  binauralSpatial: boolean;
};

export function synthesizeBinauralASMR(
  durationKey: DurationKey,
  food: Food,
  seed: number,
  opts: AudioFeatureOpts,
  SR = 48000,
): { L: Float32Array; R: Float32Array; totalSamples: number; sampleRate: number } {
  const tl = buildTimeline(durationKey, {
    teaserHook: opts.teaserHook,
    endCard: opts.endCard,
    bulletTime: opts.bulletTime,
  });
  const mat = food.sfx;
  const N = Math.ceil(tl.total * SR) + SR;
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const rand = rng(seed * 31 + 11);
  const noise = () => rand() * 2 - 1;

  /** Binaural HRTF-inspired panner: applies Interaural Time Difference (ITD up to ~0.48ms)
   *  + Interaural Level Difference (ILD) + subtle kitchen room early-reflection tap! */
  function addBinaural(start: number, buf: Float32Array, gain: number, pan = 0) {
    const clampedPan = Math.max(-1, Math.min(1, pan));
    const s0 = Math.round(start * SR);

    if (!opts.binauralSpatial) {
      const gl = gain * Math.cos(((clampedPan + 1) * Math.PI) / 4) * Math.SQRT2;
      const gr = gain * Math.sin(((clampedPan + 1) * Math.PI) / 4) * Math.SQRT2;
      for (let i = 0; i < buf.length; i++) {
        const j = s0 + i;
        if (j >= 0 && j < N) {
          L[j] += buf[i] * gl;
          R[j] += buf[i] * gr;
        }
      }
      return;
    }

    // ITD delay in samples (~0.45ms max head shadow delay)
    const maxITD = Math.round(0.00045 * SR);
    const delayL = clampedPan > 0 ? Math.round(clampedPan * maxITD) : 0;
    const delayR = clampedPan < 0 ? Math.round(-clampedPan * maxITD) : 0;

    const gl = gain * Math.cos(((clampedPan + 1) * Math.PI) / 4) * Math.SQRT2;
    const gr = gain * Math.sin(((clampedPan + 1) * Math.PI) / 4) * Math.SQRT2;

    // Subtle wooden kitchen studio early reflections (11ms & 23ms opposite wall bounce)
    const er1 = Math.round(0.011 * SR);
    const er2 = Math.round(0.023 * SR);

    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      const jl = s0 + i + delayL;
      const jr = s0 + i + delayR;
      if (jl >= 0 && jl < N) L[jl] += v * gl;
      if (jr >= 0 && jr < N) R[jr] += v * gr;

      // Subtle warm studio room reflection
      if (jl + er1 >= 0 && jl + er1 < N) L[jl + er1] += v * gr * 0.042;
      if (jr + er1 >= 0 && jr + er1 < N) R[jr + er1] += v * gl * 0.042;
      if (jl + er2 >= 0 && jl + er2 < N) L[jl + er2] += v * gl * 0.018;
      if (jr + er2 >= 0 && jr + er2 < N) R[jr + er2] += v * gr * 0.018;
    }
  }

  // Pre-computed constant-coefficient biquad Fast Path (same DSP, ~4x less CPU per hit)
  function bandpassConst(x: Float32Array, fc: number, q: number) {
    const y = new Float32Array(x.length);
    const w = (2 * Math.PI * fc) / SR;
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const xi = x[i];
      const v = b0 * xi + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = xi; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }

  function bandpass(x: Float32Array, f: number | ((i: number) => number), q: number) {
    // Constant cutoff → use the cheap recurrence
    if (typeof f === "number") return bandpassConst(x, f, q);
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const fc = f(i);
      const w = (2 * Math.PI * fc) / SR;
      const al = Math.sin(w) / (2 * q);
      const a0 = 1 + al;
      const b0 = al / a0, b2 = -al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0;
      const xi = x[i];
      const v = b0 * xi + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = xi; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }

  function lowpass(x: Float32Array, f: number) {
    const a = Math.exp((-2 * Math.PI * f) / SR);
    const y = new Float32Array(x.length);
    let p = 0;
    for (let i = 0; i < x.length; i++) { p = (1 - a) * x[i] + a * p; y[i] = p; }
    return y;
  }

  const env = (n: number, tau: number, attack = 0.0008) =>
    Float32Array.from({ length: n }, (_, i) => {
      const t = i / SR;
      return Math.min(1, t / attack) * Math.exp(-t / tau);
    });

  const noiseBurst = (dur: number) => Float32Array.from({ length: Math.round(dur * SR) }, noise);

  /** Authentic Chef Knife Honing Steel Scrape ("Shhhk-ping!") for opening ASMR signature */
  function honingSteelScrape(dur = 0.34) {
    const n = Math.round(dur * SR);
    const scrape = bandpass(noiseBurst(dur), (i) => 2600 + 4200 * (i / n), 3.2);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = i / n;
      const e = Math.sin(Math.PI * u) ** 0.85 * Math.exp(-u * 1.4);
      // High-carbon steel modal harmonics (~2.44 kHz, ~3.89 kHz, ~5.62 kHz)
      const ring =
        Math.sin(2 * Math.PI * (2440 + u * 180) * t) * 0.14 +
        Math.sin(2 * Math.PI * (3890 + u * 240) * t) * 0.09 +
        Math.sin(2 * Math.PI * 5620 * t) * 0.05;
      out[i] = scrape[i] * e * 1.45 + ring * Math.exp(-t / 0.14);
    }
    return out;
  }

  /** Deep sub-bass cinema thud for the start of the Bullet-Time slow-motion Money Shot */
  function subDrop(dur = 0.45) {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = 38 + 68 * Math.exp(-t / 0.09);
      ph += (2 * Math.PI * f) / SR;
      out[i] = Math.sin(ph) * Math.exp(-t / 0.18) * 0.72;
    }
    return out;
  }

  function crunch(dur: number) {
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    const grains = mat === "soft" ? 6 : mat === "crisp" ? 15 : mat === "juicy" ? 13 : 22;
    for (let g = 0; g < grains; g++) {
      const at = Math.floor(Math.pow(rand(), 1.6) * n * 0.8);
      const len = Math.round((0.0015 + rand() * 0.004) * SR);
      const fc = mat === "soft" ? 500 + rand() * 900 : mat === "crisp" ? 3500 + rand() * 4500 : 1800 + rand() * 4200;
      const gr = bandpass(noiseBurst(len / SR), fc, 1.4);
      const e = env(len, len / SR / 3, 0.0002);
      const amp = (0.35 + rand() * 0.65) * (1 - at / n);
      for (let i = 0; i < len && at + i < n; i++) out[at + i] += gr[i] * e[i] * amp;
    }
    if (mat === "soft" || mat === "juicy") {
      const sq = lowpass(noiseBurst(dur), mat === "soft" ? 700 : 1450);
      const e = env(n, dur / 4, 0.004);
      for (let i = 0; i < n; i++) out[i] += sq[i] * e[i] * (mat === "soft" ? 2.2 : 1.45);
    }
    return out;
  }

  function chop(heavy: number) {
    const dur = 0.22;
    const n = Math.round(dur * SR);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = 102 + 88 * Math.exp(-t / 0.012);
      ph += (2 * Math.PI * f) / SR;
      out[i] += Math.sin(ph) * Math.exp(-t / 0.045) * 0.92 * heavy;
    }
    const kn = bandpass(noiseBurst(dur), 880 + rand() * 320, 1.1);
    const ke = env(n, 0.018);
    for (let i = 0; i < n; i++) out[i] += kn[i] * ke[i] * 1.6;
    const d = 1 + (rand() - 0.5) * 0.04;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] += (Math.sin(2 * Math.PI * 1190 * d * t) * 0.11 + Math.sin(2 * Math.PI * 1595 * d * t) * 0.08) * Math.exp(-t / 0.09);
    }
    for (let i = 0; i < 40; i++) out[i] += noise() * (1 - i / 40) * 0.5;
    const c = crunch(0.12);
    for (let i = 0; i < c.length && i + 30 < n; i++) out[i + 30] += c[i] * 1.32;
    return out;
  }

  function swish(dur: number) {
    const n = Math.round(dur * SR);
    const sw = bandpass(noiseBurst(dur), (i) => 1600 + 3200 * (i / n), 0.9);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = sw[i] * Math.sin((Math.PI * i) / n) ** 1.5 * 0.9;
    const c = crunch(dur * 0.6);
    const off = Math.round(n * 0.25);
    for (let i = 0; i < c.length && off + i < n; i++) out[off + i] += c[i] * 0.9;
    return out;
  }

  function patter(count: number, spread: number) {
    const n = Math.round((spread + 0.05) * SR);
    const out = new Float32Array(n);
    for (let k = 0; k < count; k++) {
      const at = Math.floor(Math.pow(rand(), 0.7) * spread * SR);
      const len = Math.round(0.006 * SR);
      const g = bandpass(noiseBurst(0.006), 900 + rand() * 2600, 1.6);
      const e = env(len, 0.0018, 0.0002);
      const a = 0.25 + rand() * 0.5;
      for (let i = 0; i < len && at + i < n; i++) out[at + i] += g[i] * e[i] * a;
    }
    return out;
  }

  function pop() {
    const n = Math.round(0.09 * SR);
    const out = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (520 + 500 * Math.min(1, t / 0.03))) / SR;
      out[i] = Math.sin(ph) * Math.exp(-t / 0.025) * 0.5;
    }
    return out;
  }

  function softAirWhoosh(dur = 0.22) {
    const n = Math.round(dur * SR);
    const sw = bandpass(noiseBurst(dur), (i) => 380 + 1800 * Math.sin((Math.PI * i) / n), 1.1);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = sw[i] * Math.sin((Math.PI * i) / n) ** 1.4 * 0.75;
    return out;
  }

  const FRAME = 1 / 30;

  // Signature Chef Honing Steel "Shhhk!" at 0:00 (sweeping across ears)
  if (opts.honingIntro) {
    addBinaural(0.01, honingSteelScrape(0.32), 0.48, -0.35);
  }

  // Teaser hook: ONE clearly separated, punchy hit per ~0.11s (never a wall of overlapping chops)
  if (tl.hookLen > 0) {
    const startT = opts.honingIntro ? 0.26 : 0.02;
    const HOOK_STEP = 0.105;
    for (let t = startT, k = 0; t < tl.hookLen - 0.18; t += HOOK_STEP, k++) {
      const sweepPan = ((t / tl.hookLen) - 0.5) * 0.7;
      addBinaural(t, chop(0.8), 0.42 + rand() * 0.1, sweepPan);
      if (k % 2 === 1) addBinaural(t + 0.045, patter(4, 0.07), 0.2, (rand() - 0.5) * 0.6);
    }
    addBinaural(tl.hookLen - 0.20, softAirWhoosh(0.22), 0.4, 0);
  }

  for (const r of tl.rounds) {
    const geo = getRoundGeo(food, r, seed);
    let lastVoiced = -1;

    // Subtle deep impact drop when the final round enters Bullet-Time slow-motion!
    if (opts.bulletTime && r.i === tl.rounds.length - 1) {
      addBinaural(r.axisStart[2] - 0.02, subDrop(0.42), 0.42, 0);
    }

    for (const c of r.cuts) {
      const step = c.tEnd - c.tStart;
      const dense = step < FRAME * 1.1;
      // Minimum 55ms between audible hits: every cut stays distinct instead of muddying together
      if (c.tHit - lastVoiced < 0.055) continue;
      lastVoiced = c.tHit;
      const g = dense ? 0.46 + rand() * 0.16 : 0.82;

      // True spatial pan: Axis 1 slices right (+0.58) -> left (-0.58)!
      const nAx = r.n[c.axis - 1];
      const frac = 1 - (c.index - 1) / Math.max(1, nAx - 1); // 1 -> 0
      const spatialPan =
        c.axis === 1
          ? (frac - 0.5) * 1.15
          : c.axis === 2
            ? (c.index % 2 === 0 ? 0.32 : -0.32)
            : (rand() - 0.5) * 0.35;

      if (c.axis === 2) {
        const d = Math.min(0.12, Math.max(0.04, step * 0.8));
        addBinaural(c.tStart + step * 0.15, swish(d), g * (dense ? 0.6 : 0.74), spatialPan);
      } else {
        addBinaural(c.tHit - 0.0007, chop(c.axis === 3 ? 0.86 : 0.96), g, spatialPan);
      }
      if (c.axis === 3) {
        const before = c.index > 1 ? geo.cum[c.index - 1] : 0;
        const freed = geo.cum[c.index] - before;
        const k = Math.min(dense ? 5 : 18, Math.max(2, Math.round(Math.sqrt(freed))));
        addBinaural(c.tHit + 0.09, patter(k, dense ? 0.1 : 0.42), dense ? 0.18 : 0.3, (rand() - 0.5) * 0.7);
      }
    }
  }

  if (opts.endCard) {
    tl.rounds.forEach((_, i) =>
      addBinaural(tl.endStart + CHIP_START + i * CHIP_GAP, pop(), 0.6, (i / Math.max(1, tl.rounds.length - 1) - 0.5) * 0.7),
    );
  }

  const totalSamples = Math.round(tl.total * SR);
  let maxVal = 1e-4;
  for (let i = 0; i < totalSamples; i += 8) {
    const v = Math.max(Math.abs(L[i]), Math.abs(R[i]));
    if (v > maxVal) maxVal = v;
  }
  const k = 0.86 / maxVal;
  const lim = (v: number) => {
    const x = v * k;
    const a = Math.abs(x);
    // Transparent below 0.72, soft-knee only on true peaks → crisp, clean ASMR transients
    if (a <= 0.72) return x;
    const over = a - 0.72;
    const soft = 0.72 + 0.26 * Math.tanh(over / 0.26);
    return Math.sign(x) * Math.min(0.98, soft);
  };
  for (let i = 0; i < totalSamples; i++) {
    L[i] = lim(L[i]);
    R[i] = lim(R[i]);
  }
  return { L, R, totalSamples, sampleRate: SR };
}
