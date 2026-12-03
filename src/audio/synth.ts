// Procedural sound synthesis — works with both live AudioContext and OfflineAudioContext.
import type { Settings, SimEvent } from '../core/types';

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buf = noiseCache.get(ctx);
  if (!buf) {
    buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buf);
  }
  return buf;
}

function tone(
  ctx: BaseAudioContext, out: AudioNode, when: number,
  f0: number, f1: number, dur: number, type: OscillatorType, gain: number,
): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f0), when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g).connect(out);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function noise(
  ctx: BaseAudioContext, out: AudioNode, when: number,
  filter: BiquadFilterType, freq: number, q: number, dur: number, gain: number,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(f).connect(g).connect(out);
  src.start(when);
  src.stop(when + dur + 0.02);
}

const PENTA = [0, 2, 4, 7, 9];
function noteFreq(idx: number): number {
  const semi = PENTA[idx % 5] + 12 * (Math.floor(idx / 5) % 2);
  return 523.25 * Math.pow(2, semi / 12);
}

function playNote(ctx: BaseAudioContext, out: AudioNode, when: number, idx: number, gain: number): void {
  const f = noteFreq(Math.max(0, idx));
  tone(ctx, out, when, f, f * 0.995, 0.3, 'sine', gain);
  tone(ctx, out, when, f * 2.01, f * 2, 0.12, 'sine', gain * 0.25);
}

function glassVoice(ctx: BaseAudioContext, out: AudioNode, when: number, v: number): void {
  noise(ctx, out, when, 'highpass', 3600, 0.7, 0.16, 0.26);
  tone(ctx, out, when, 2400 * v, 1900 * v, 0.18, 'sine', 0.1);
  tone(ctx, out, when + 0.012, 3150 * v, 2700 * v, 0.16, 'sine', 0.08);
  tone(ctx, out, when + 0.03, 4300 * v, 3900 * v, 0.13, 'sine', 0.06);
}

/** Schedule one simulation event into any audio context. */
export function scheduleEvent(
  ctx: BaseAudioContext, out: AudioNode, ev: SimEvent, s: Settings, when: number,
): void {
  if (s.soundMode === 'off') return;
  if (ev.kind === 'machine' && !s.machineSound) return;
  const v = 0.88 + 0.24 * ((ev.t * 13.7) % 1); // deterministic pitch variation

  if (s.soundMode === 'melody' && (ev.kind === 'crush' || ev.kind === 'bounce' || ev.kind === 'escape' || ev.kind === 'paint' || ev.kind === 'drop')) {
    const gain = ev.kind === 'bounce' ? 0.16 : ev.kind === 'paint' ? 0.1 : 0.3;
    playNote(ctx, out, when, ev.note, gain);
    return;
  }

  switch (ev.kind) {
    case 'crush':
      switch (s.sound) {
        case 'pop':
          tone(ctx, out, when, 300 * v, 72, 0.1, 'triangle', 0.5);
          noise(ctx, out, when, 'bandpass', 1600, 1, 0.04, 0.22);
          break;
        case 'cork':
          tone(ctx, out, when, 190 * v, 540 * v, 0.05, 'sine', 0.5);
          tone(ctx, out, when + 0.04, 500 * v, 230, 0.06, 'sine', 0.3);
          break;
        case 'glass':
          glassVoice(ctx, out, when, v);
          break;
        case 'crack':
          noise(ctx, out, when, 'lowpass', 950, 0.6, 0.12, 0.42);
          tone(ctx, out, when, 150 * v, 55, 0.12, 'sine', 0.45);
          break;
        case 'thud':
          tone(ctx, out, when, 120 * v, 42, 0.16, 'sine', 0.55);
          noise(ctx, out, when, 'lowpass', 320, 0.4, 0.06, 0.18);
          break;
      }
      break;
    case 'bounce':
      tone(ctx, out, when, 660 * v, 290, 0.05, 'sine', 0.05 + 0.09 * ev.power);
      break;
    case 'escape':
      noise(ctx, out, when, 'highpass', 2800, 0.8, 0.13, 0.24);
      tone(ctx, out, when, 1800 * v, 880, 0.16, 'triangle', 0.2);
      break;
    case 'shatter':
      glassVoice(ctx, out, when, v);
      glassVoice(ctx, out, when + 0.035, v * 1.18);
      glassVoice(ctx, out, when + 0.08, v * 0.85);
      noise(ctx, out, when, 'highpass', 2200, 0.5, 0.3, 0.2);
      break;
    case 'machine':
      noise(ctx, out, when, 'lowpass', 520, 0.5, 0.22, 0.24 * ev.power);
      tone(ctx, out, when, 92, 40, 0.18, 'sine', 0.28 * ev.power);
      break;
    case 'burst':
      tone(ctx, out, when, 72, 28, 0.7, 'sine', 0.85);
      noise(ctx, out, when, 'lowpass', 750, 0.3, 0.5, 0.5);
      tone(ctx, out, when + 0.05, 1200, 2400, 0.4, 'triangle', 0.12);
      break;
    case 'win': {
      const fs = [523.25, 659.25, 783.99, 1046.5];
      fs.forEach((f, i) => tone(ctx, out, when + i * 0.09, f, f, 0.22, 'triangle', 0.22));
      noise(ctx, out, when, 'highpass', 4000, 0.5, 0.35, 0.1);
      break;
    }
    case 'paint':
      tone(ctx, out, when, 900 * v, 620, 0.04, 'sine', 0.07);
      break;
    case 'drop':
      tone(ctx, out, when, 987.77, 987.77, 0.06, 'square', 0.1);
      tone(ctx, out, when + 0.06, 1318.5, 1318.5, 0.13, 'square', 0.1);
      break;
  }
}

/** Deterministic event thinning so dense moments stay clean (used live + offline). */
export function thinEvents(events: SimEvent[]): SimEvent[] {
  const out: SimEvent[] = [];
  const last: Record<string, number> = {};
  const minGap: Record<string, number> = {
    crush: 0.03, bounce: 0.055, paint: 0.08, machine: 0.12, escape: 0.02, drop: 0.03,
  };
  let windowStart = -1, windowCount = 0;
  for (const ev of events) {
    if (ev.kind === 'burst' || ev.kind === 'win' || ev.kind === 'shatter') {
      out.push(ev);
      continue;
    }
    const gap = minGap[ev.kind] ?? 0.03;
    if (last[ev.kind] !== undefined && ev.t - last[ev.kind] < gap) continue;
    if (ev.t - windowStart > 0.06) { windowStart = ev.t; windowCount = 0; }
    if (windowCount >= 5) continue;
    windowCount++;
    last[ev.kind] = ev.t;
    out.push(ev);
  }
  return out;
}

/** Render the full soundtrack of an exported video offline. */
export async function renderSoundtrack(events: SimEvent[], duration: number, s: Settings): Promise<AudioBuffer> {
  const sr = 44100;
  const len = Math.max(sr, Math.ceil((duration + 0.1) * sr));
  const ctx = new OfflineAudioContext(2, len, sr);
  const master = ctx.createGain();
  master.gain.value = s.volume;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  master.connect(comp).connect(ctx.destination);
  for (const ev of thinEvents(events)) {
    scheduleEvent(ctx, master, ev, s, Math.max(0, ev.t) + 0.005);
  }
  return ctx.startRendering();
}
