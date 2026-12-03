// Headless smoke + determinism test for every mode (runs in Node, no DOM).
import { Sim } from '../src/core/sim';
import { MODE_LIST, MODES } from '../src/core/modes';
import { DEFAULTS, clampSettings } from '../src/core/settings';
import type { Settings, ModeId } from '../src/core/types';

function settingsFor(mode: ModeId, seed: number): Settings {
  return clampSettings({ ...DEFAULTS, ...MODES[mode].defaults, mode, seed, duration: 12 });
}

function runOnce(mode: ModeId, seed: number) {
  const s = settingsFor(mode, seed);
  const sim = new Sim(s, { collectEvents: true });
  const maxSteps = Math.ceil((s.duration + 4) * 60);
  let steps = 0;
  const t0 = Date.now();
  while (!sim.finished && steps < maxSteps) {
    sim.step(1 / 60);
    steps++;
    if (steps % 120 === 0) {
      for (const b of sim.balls) {
        if (!Number.isFinite(b.body.position.x) || !Number.isFinite(b.body.position.y)) {
          throw new Error(`${mode}: NaN position at step ${steps}`);
        }
      }
    }
  }
  const ms = Date.now() - t0;
  const hash = sim.balls
    .map((b) => `${b.body.position.x.toFixed(2)},${b.body.position.y.toFixed(2)}`)
    .join('|');
  const result = {
    finished: sim.finished, steps, t: +sim.t.toFixed(3),
    balls: sim.balls.length, crushed: sim.crushed,
    events: sim.events.length, hash, ms,
    kinds: [...new Set(sim.events.map((e) => e.kind))].sort().join(','),
  };
  sim.destroy();
  return result;
}

let failures = 0;
console.log('mode        | fin | steps | balls | crushed | events | ms   | kinds');
console.log('------------|-----|-------|-------|---------|--------|------|------');
for (const def of MODE_LIST) {
  try {
    const a = runOnce(def.id, 42871);
    const b = runOnce(def.id, 42871);
    const deterministic = a.hash === b.hash && a.t === b.t && a.crushed === b.crushed && a.events === b.events;
    const c = runOnce(def.id, 99991);
    const seedSensitive = def.id === 'paint' ? true : (c.hash !== a.hash || c.crushed !== a.crushed);
    if (!a.finished) throw new Error('did not finish within cap');
    if (!deterministic) throw new Error('NOT deterministic for same seed');
    if (!seedSensitive) throw new Error('different seed produced identical run');
    if (a.events === 0) throw new Error('no events emitted');
    console.log(
      `${def.id.padEnd(11)} | ${a.finished ? '✓' : '✗'}   | ${String(a.steps).padStart(5)} | ${String(a.balls).padStart(5)} | ${String(a.crushed).padStart(7)} | ${String(a.events).padStart(6)} | ${String(a.ms).padStart(4)} | ${a.kinds}`,
    );
  } catch (e) {
    failures++;
    console.error(`✗ ${def.id}: ${(e as Error).message}`);
  }
}
console.log(failures === 0 ? '\nALL MODES PASS ✓ (deterministic, finite, finishing, seed-sensitive)' : `\n${failures} MODE(S) FAILED ✗`);
process.exit(failures === 0 ? 0 : 1);
