// Cube maths for one round.
//  TRUE grid  = the real cut grid ((n1+1)·(n2+1)·(n3+1) cells). It drives the
//               CUBES counter: only cells whose centre is inside the food count
//               (a round egg loses its corners, exactly like the reference:
//               10 cuts → 80 cells → 64 cubes for the burger, 44 for the egg).
//  VISUAL grid = the same grid, coarsened to a cube budget so even 1000 cuts
//               (37 million cells) renders as ~40k instanced cubes. It drives
//               what falls into the pile.
import { Food, foodBounds, sampleFood } from "./foods";
import { Round } from "./timeline";

export const MAX_VISUAL_CELLS = 70000;

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1000000) / 1000000;
  };
}

export type RoundGeo = ReturnType<typeof buildRoundGeo>;

const cache = new Map<string, RoundGeo>();

export function getRoundGeo(food: Food, r: Round, seed: number) {
  const key = `${food.key}|${r.N}|${r.t0}|${seed}`;
  let g = cache.get(key);
  if (!g) {
    g = buildRoundGeo(food, r, seed);
    cache.set(key, g);
  }
  return g;
}

/** Plane position on axis a (0 x, 1 y, 2 z) for the k-th cut on that axis.
 *  x: right → left, y: top → bottom, z: front (camera) → back. */
export function planePos(b: ReturnType<typeof foodBounds>, n: number, a: number, k: number) {
  return b.min[a] + (b.size[a] * (n + 1 - k)) / (n + 1);
}

function buildRoundGeo(food: Food, r: Round, seed: number) {
  const b = foodBounds(food);
  const [n1, n2, n3] = r.n;
  const cells = [n1 + 1, n2 + 1, n3 + 1];

  // ── TRUE counts per z-slab (front slab first) ──
  const m1 = Math.min(cells[0], 140);
  const m2 = Math.min(cells[1], 140);
  const zSamples = Math.min(cells[2], 160);
  const perSlabSample: number[] = [];
  for (let s = 0; s < zSamples; s++) {
    const z = b.min[2] + (b.size[2] * (s + 0.5)) / zSamples;
    let c = 0;
    for (let i = 0; i < m1; i++) {
      const x = b.min[0] + (b.size[0] * (i + 0.5)) / m1;
      for (let j = 0; j < m2; j++) {
        const y = b.min[1] + (b.size[1] * (j + 0.5)) / m2;
        if (sampleFood(food, [x, y, z])) c++;
      }
    }
    perSlabSample.push((c * cells[0] * cells[1]) / (m1 * m2));
  }
  // slab j (0 = back … n3 = front) → count, resampled from the z samples
  const slab: number[] = [];
  for (let j = 0; j < cells[2]; j++) {
    const s = Math.min(zSamples - 1, Math.floor(((j + 0.5) / cells[2]) * zSamples));
    slab.push(perSlabSample[s]);
  }
  // cumulative cubes after c3 cuts (cut k releases slab n3+1-k; last cut also frees slab 0)
  const cum: number[] = [0];
  let acc = 0;
  for (let k = 1; k <= n3; k++) {
    acc += slab[n3 + 1 - k];
    if (k === n3) acc += slab[0];
    cum.push(acc);
  }
  const approx = r.N >= 250;

  // ── VISUAL grid ──
  const prod = cells[0] * cells[1] * cells[2];
  const s = Math.min(1, Math.cbrt(MAX_VISUAL_CELLS / prod));
  const v = cells.map((c) => Math.max(1, Math.round(c * s)));
  const cs = [b.size[0] / v[0], b.size[1] / v[1], b.size[2] / v[2]];
  const rand = rng(seed * 7919 + r.N);

  type Cube = {
    x: number; y: number; z: number; // start centre
    tx: number; ty: number; tz: number; // pile target
    color: string; shade: number;
    tCut: number; tRel: number; spinAx: [number, number, number]; spin: number; yaw: number;
    zSlab: number;
  };
  const cubes: Cube[] = [];
  const a3 = r.cuts.filter((c) => c.axis === 3);
  for (let k = v[2] - 1; k >= 0; k--) {
    const zBack = b.min[2] + k * cs[2];
    // first axis-3 cut whose plane is at or behind this visual slab's back face
    let c3 = Math.ceil((n3 + 1) * (1 - (zBack - b.min[2]) / b.size[2]) - 1e-9);
    c3 = Math.max(1, Math.min(n3, c3));
    const tCut = a3[c3 - 1].tHit;
    for (let j = v[1] - 1; j >= 0; j--) {
      for (let i = 0; i < v[0]; i++) {
        const p = [b.min[0] + (i + 0.5) * cs[0], b.min[1] + (j + 0.5) * cs[1], zBack + 0.5 * cs[2]];
        const smp = sampleFood(food, p);
        if (!smp) continue;
        const part = food.parts[smp.part];
        const color = smp.depth < part.skinT ? part.skin : part.inner;
        const ax: [number, number, number] = [rand() - 0.5, rand() - 0.5, rand() - 0.5];
        cubes.push({
          x: p[0], y: p[1], z: p[2], tx: 0, ty: 0, tz: 0,
          color, shade: 0.9 + rand() * 0.2,
          tCut,
          tRel: tCut + 0.02 + (1 - j / v[1]) * 0.05 + rand() * 0.06,
          spinAx: ax, spin: (rand() - 0.5) * 2.4, yaw: (rand() - 0.5) * 0.6,
          zSlab: zBack,
        });
      }
    }
  }

  // shuffle inside each slab so colour layers don't print stripes into the pile
  for (let a = 0; a < cubes.length; ) {
    let e = a;
    while (e < cubes.length && cubes[e].zSlab === cubes[a].zSlab) e++;
    for (let i = e - 1; i > a; i--) {
      const j = a + Math.floor(rand() * (i - a + 1));
      [cubes[i], cubes[j]] = [cubes[j], cubes[i]];
    }
    a = e;
  }

  // ── deterministic sand-pile: cubes roll forward / sideways (a little back) ──
  const pad = 0.35;
  const gx0 = b.min[0] - pad;
  const gz0 = b.min[2];
  const GX = Math.ceil((b.size[0] + 2 * pad) / cs[0]);
  const GZ = Math.ceil((b.size[2] + 0.9) / cs[2]);
  const H = new Int32Array(GX * GZ);
  const at = (ix: number, iz: number) => H[iz * GX + ix];
  for (const c of cubes) {
    let ix = Math.round((c.x - gx0 + (rand() - 0.5) * Math.min(0.16, 2.4 * cs[0])) / cs[0] - 0.5);
    let iz = Math.round((c.z - gz0 + (rand() - 0.2) * Math.min(0.2, 2.0 * cs[2])) / cs[2] - 0.5);
    ix = Math.max(0, Math.min(GX - 1, ix));
    iz = Math.max(0, Math.min(GZ - 1, iz));
    const izMin = Math.max(0, iz - 2);
    for (let step = 0; step < 40; step++) {
      const h = at(ix, iz);
      let best: [number, number] | null = null;
      let bestH = h - 1; // must be at least 2 lower to roll
      const nb: [number, number][] = [[ix, iz + 1], [ix - 1, iz], [ix + 1, iz], [ix - 1, iz + 1], [ix + 1, iz + 1], [ix, iz - 1], [ix - 1, iz - 1], [ix + 1, iz - 1]];
      for (const [nx, nz] of nb) {
        if (nx < 0 || nx >= GX || nz < izMin || nz >= GZ) continue;
        const nh = at(nx, nz);
        if (nh < bestH) { bestH = nh; best = [nx, nz]; }
      }
      if (!best) break;
      [ix, iz] = best;
    }
    const h = at(ix, iz);
    H[iz * GX + ix] = h + 1;
    c.tx = gx0 + (ix + 0.5) * cs[0] + (rand() - 0.5) * cs[0] * 0.3;
    c.tz = gz0 + (iz + 0.5) * cs[2] + (rand() - 0.5) * cs[2] * 0.3;
    c.ty = (h + 0.5) * cs[1] * 0.92;
  }

  /** Visual z of the intact body's cut face after c3 true cuts. */
  const meshClip = (c3: number) => {
    if (c3 <= 0) return b.max[2] + 1;
    if (c3 >= n3) return b.min[2] - 1;
    const zTrue = planePos(b, n3, 2, c3);
    // lowest visual slab boundary at or above the true cut → no gap
    const k = Math.ceil((zTrue - b.min[2]) / cs[2] - 1e-6);
    return b.min[2] + k * cs[2];
  };

  return { bounds: b, cells, visual: v, cellSize: cs, cubes, cum, approx, meshClip };
}

export function formatCount(n: number, approx: boolean) {
  if (approx && n >= 1000) {
    const r = Math.round(n / 1000) * 1000;
    return "≈ " + r.toLocaleString("en-US");
  }
  return Math.round(n).toLocaleString("en-US");
}
