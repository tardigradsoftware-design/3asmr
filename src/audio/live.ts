import type { Settings, SimEvent } from '../core/types';
import { scheduleEvent } from './synth';

/** Live preview audio — lazy AudioContext, throttled voices, autoplay-safe. */
export class LiveAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private last: Record<string, number> = {};
  private volume = 0.8;

  /** Call from a user gesture. Returns true when audio is ready. */
  unlock(): boolean {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 6;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(comp).connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    } catch {
      return false;
    }
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
    }
  }

  play(ev: SimEvent, s: Settings): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    if (s.soundMode === 'off') return;
    const now = this.ctx.currentTime;
    const gaps: Record<string, number> = { crush: 0.03, bounce: 0.055, paint: 0.08, machine: 0.12 };
    const gap = gaps[ev.kind];
    if (gap !== undefined) {
      if (this.last[ev.kind] !== undefined && now - this.last[ev.kind] < gap) return;
      this.last[ev.kind] = now;
    }
    try {
      scheduleEvent(this.ctx, this.master, ev, s, now + 0.003);
    } catch {
      /* voice allocation hiccup — never break the preview */
    }
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }
}
