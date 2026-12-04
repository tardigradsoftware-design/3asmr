// Where the knife is at any time t (pure function of t → deterministic).
// Axis 1: vertical CHOP across the long axis, blade face side-on, handle at
//         the back, rocking from tip-down to flat as it lands (right → left).
// Axis 2: horizontal SLICE, blade flat, sweeping front↔back through the food
//         at each height (top → bottom), alternating direction, small saw.
// Axis 3: vertical CHOP with the blade facing the camera, front → back;
//         each landing frees a slab that crumbles into cubes.
import * as THREE from "three";
import { foodBounds, Food } from "./foods";
import { Knife } from "./knives";
import { Round, Timeline, roundAt, smooth } from "./timeline";
import { planePos } from "./voxels";

export type Pose = { p: THREE.Vector3; q: THREE.Quaternion; visible: boolean };

const ease = (x: number) => smooth(x);
const easeIn = (x: number) => x * x;
const easeOut = (x: number) => 1 - (1 - x) * (1 - x);

const qFrom = (x: number, y: number, z: number, order: THREE.EulerOrder = "XYZ") =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, order));

function chopLift(step: number, b: ReturnType<typeof foodBounds>) {
  return Math.max(0.06, Math.min(b.max[1] + 0.35, step * 2.4));
}

/** Pose of one stroke on one axis, phase u in [0,1] (hit at 0.55). */
function strokePose(
  axis: 1 | 2 | 3, k: number, u: number, r: Round, food: Food, knife: Knife,
): Pose {
  const b = foodBounds(food);
  const n = r.n[axis - 1];
  const span = r.axisEnd[axis - 1] - r.axisStart[axis - 1];
  const step = span / n;
  const L = knife.length;
  const lift = chopLift(step, b);
  const yOff = u < 0.55 ? lift * (1 - easeIn(u / 0.55)) : lift * easeOut((u - 0.55) / 0.45);
  const rockMax = 0.38;
  if (axis === 1 || axis === 3) {
    const a = axis - 1;
    const here = planePos(b, n, a === 0 ? 0 : 2, k);
    const next = k < n ? planePos(b, n, a === 0 ? 0 : 2, k + 1) : here;
    const at = u <= 0.55 ? here : here + (next - here) * ease((u - 0.55) / 0.45);
    const rock = 0.07 + rockMax * (lift > 0 ? yOff / Math.max(lift, 0.3) : 0);
    // lowest edge point sits on the board at the hit (rock ~ 0.07)
    const y = Math.sin(rock) * L * 0.82 + yOff - 0.004;
    if (axis === 1) {
      // blade along +Z (tip toward camera), handle at the back
      const q = qFrom(rock, -Math.PI / 2, 0, "XYZ");
      const zc = (b.min[2] + b.max[2]) / 2;
      const p = new THREE.Vector3(at, y, zc - L * 0.5 * Math.cos(rock));
      return { p, q, visible: true };
    }
    // axis 3: blade along +X facing camera, handle on the left
    const q = qFrom(0, 0, -rock);
    const xc = (b.min[0] + b.max[0]) / 2;
    const p = new THREE.Vector3(xc - L * 0.5 * Math.cos(rock), y, at);
    return { p, q, visible: true };
  }
  // axis 2: flat slice
  const here = planePos(b, n, 1, k);
  const prev = k > 1 ? planePos(b, n, 1, k - 1) : here;
  const y = prev + (here - prev) * smooth(u / 0.12);
  const zFront = b.max[2] + knife.height + 0.12;
  const zBack = b.min[2] - 0.12;
  const fwd = k % 2 === 1; // odd: front → back
  const s = ease(u);
  const z = fwd ? zFront + (zBack - zFront) * s : zBack + (zFront - zBack) * s;
  const saw = Math.sin(u * Math.PI * 2) * 0.06;
  const xc = (b.min[0] + b.max[0]) / 2;
  const q = qFrom(-Math.PI / 2, 0, 0);
  const p = new THREE.Vector3(xc - L * 0.5 + saw, y, z);
  return { p, q, visible: true };
}

function blend(a: Pose, b: Pose, s: number, arc: number): Pose {
  const p = a.p.clone().lerp(b.p, s);
  p.y += Math.sin(Math.PI * s) * arc;
  return { p, q: a.q.clone().slerp(b.q, s), visible: true };
}

export function knifePose(tl: Timeline, t: number, food: Food, knife: Knife): Pose {
  const hidden: Pose = { p: new THREE.Vector3(0, 9, 0), q: new THREE.Quaternion(), visible: false };
  const r = roundAt(tl, t);
  if (!r) return hidden;
  const at = (axis: 1 | 2 | 3, k: number, u: number) => strokePose(axis, k, u, r, food, knife);
  for (let a = 0; a < 3; a++) {
    const axis = (a + 1) as 1 | 2 | 3;
    const s = r.axisStart[a];
    const e = r.axisEnd[a];
    const n = r.n[a];
    if (t >= s && t < e) {
      // Binary search exact stroke inside r.cuts so Bullet-Time slow-motion strokes track smoothly!
      const offset = a === 0 ? 0 : a === 1 ? r.n[0] : r.n[0] + r.n[1];
      let lo = offset, hi = offset + n - 1, found = offset;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (r.cuts[mid].tStart <= t) { found = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      const c = r.cuts[found];
      const u = Math.max(0, Math.min(1, (t - c.tStart) / Math.max(1e-6, c.tEnd - c.tStart)));
      return at(axis, c.index, u);
    }
    const nextS = a < 2 ? r.axisStart[a + 1] : r.t1;
    if (t >= e && t < nextS) {
      const from = at(axis, n, 1);
      if (a < 2) {
        const to = at((axis + 1) as 1 | 2 | 3, 1, 0);
        return blend(from, to, smooth((t - e) / (nextS - e)), 0.45);
      }
      // tail: lift away up and to the right, out of frame
      const away: Pose = { p: from.p.clone().add(new THREE.Vector3(1.4, 2.2, -0.6)), q: from.q.clone(), visible: true };
      return blend(from, away, smooth((t - e) / Math.min(0.9, nextS - e)), 0);
    }
  }
  return hidden;
}

/** How far the knife travels in one frame — drives the motion-blur ghosts. */
export function knifeSpeed(tl: Timeline, t: number, dt: number, food: Food, knife: Knife) {
  const a = knifePose(tl, t, food, knife);
  const b = knifePose(tl, t - dt, food, knife);
  if (!a.visible || !b.visible) return 0;
  return a.p.distanceTo(b.p) + a.q.angleTo(b.q) * knife.length * 0.5;
}
