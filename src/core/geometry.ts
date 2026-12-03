import { CX, CY, type ArenaShape } from './types';

export interface Seg { ax: number; ay: number; bx: number; by: number; nx: number; ny: number; }
export interface Arena {
  shape: ArenaShape;
  cx: number; cy: number;
  R: number;               // bounding radius
  innerR: number;          // safe spawn radius
  segs: Seg[];
  buckets: Map<number, Seg[]>;
  isCircle: boolean;
  points: { x: number; y: number }[];
}

const TAU = Math.PI * 2;

export function buildArena(shape: ArenaShape, scale: number): Arena {
  const R = 462 * scale;
  const cx = CX, cy = CY;
  let points: { x: number; y: number }[] = [];
  let isCircle = false;

  switch (shape) {
    case 'circle':
      isCircle = true;
      break;
    case 'square': {
      const s = R * 0.92;
      points = [
        { x: cx - s, y: cy - s }, { x: cx + s, y: cy - s },
        { x: cx + s, y: cy + s }, { x: cx - s, y: cy + s },
      ];
      break;
    }
    case 'hexagon':
      points = regularPoly(cx, cy, R, 6, -Math.PI / 2);
      break;
    case 'star':
      points = starPoly(cx, cy, R, R * 0.52, 5, -Math.PI / 2);
      break;
    case 'heart':
      points = heartPoly(cx, cy, R);
      break;
  }

  const segs: Seg[] = [];
  if (!isCircle && points.length > 2) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // Outward normal (points are clockwise in screen coords): (dy, -dx)
      let nx = dy / len, ny = -dx / len;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // Ensure normal points away from interior.
      if (!pointInPoly(mx + nx * 3, my + ny * 3, points)) {
        // already outside — good
      } else {
        nx = -nx; ny = -ny;
      }
      segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, nx, ny });
    }
  }

  const buckets = new Map<number, Seg[]>();
  for (const s of segs) {
    const a0 = Math.atan2((s.ay + s.by) / 2 - cy, (s.ax + s.bx) / 2 - cx);
    const span = Math.max(
      Math.abs(angDiff(Math.atan2(s.ay - cy, s.ax - cx), a0)),
      Math.abs(angDiff(Math.atan2(s.by - cy, s.bx - cx), a0)),
    );
    const steps = Math.max(1, Math.ceil((span * 2) / (TAU / 48)));
    for (let k = -steps; k <= steps; k++) {
      const idx = bucketIdx(a0 + (k * TAU) / 48);
      if (!buckets.has(idx)) buckets.set(idx, []);
      const arr = buckets.get(idx)!;
      if (!arr.includes(s)) arr.push(s);
    }
  }

  let innerR = R;
  if (!isCircle) {
    innerR = Infinity;
    for (const s of segs) {
      innerR = Math.min(innerR, distPointSeg(cx, cy, s));
    }
    innerR *= 0.96;
  }

  return { shape, cx, cy, R, innerR, segs, buckets, isCircle, points };
}

function bucketIdx(angle: number): number {
  const a = ((angle % TAU) + TAU) % TAU;
  return Math.floor((a / TAU) * 48) % 48;
}

export function angDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function regularPoly(cx: number, cy: number, r: number, n: number, rot: number) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

function starPoly(cx: number, cy: number, rOut: number, rIn: number, n: number, rot: number) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = rot + (i / (n * 2)) * TAU;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

function heartPoly(cx: number, cy: number, r: number) {
  const pts = [];
  const n = 72;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    // Classic heart curve, scaled to fit radius r.
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({ x: cx + (x / 17) * r, y: cy + (y / 17) * r * 0.98 + r * 0.06 });
  }
  // Ensure clockwise winding in screen coords.
  if (polyArea(pts) < 0) pts.reverse();
  return pts;
}

function polyArea(pts: { x: number; y: number }[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

export function pointInPoly(x: number, y: number, pts: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function distPointSeg(px: number, py: number, s: Seg): number {
  const q = closestOnSeg(px, py, s);
  return Math.hypot(px - q.x, py - q.y);
}

export function closestOnSeg(px: number, py: number, s: Seg): { x: number; y: number } {
  const dx = s.bx - s.ax, dy = s.by - s.ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return { x: s.ax, y: s.ay };
  let t = ((px - s.ax) * dx + (py - s.ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return { x: s.ax + t * dx, y: s.ay + t * dy };
}

/** Keep a point inside the arena (for spawn placement). */
export function clampToArena(arena: Arena, x: number, y: number, r: number): { x: number; y: number } {
  if (arena.isCircle) {
    const dx = x - arena.cx, dy = y - arena.cy;
    const d = Math.hypot(dx, dy);
    const max = arena.R - r - 2;
    if (d > max && d > 0) return { x: arena.cx + (dx / d) * max, y: arena.cy + (dy / d) * max };
    return { x, y };
  }
  // Push away from any wall that is too close.
  let px = x, py = y;
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const s of arena.segs) {
      const q = closestOnSeg(px, py, s);
      const dx = px - q.x, dy = py - q.y;
      const d = Math.hypot(dx, dy);
      if (d < r + 2) {
        const nx = d > 0.0001 ? dx / d : s.nx;
        const ny = d > 0.0001 ? dy / d : s.ny;
        px = q.x + nx * (r + 2);
        py = q.y + ny * (r + 2);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { x: px, y: py };
}

/** Circle vs oriented rectangle overlap. */
export function circleRectHit(
  x: number, y: number, r: number,
  rx: number, ry: number, rw: number, rh: number, angle: number,
): boolean {
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  const dx = x - rx, dy = y - ry;
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const qx = Math.max(-rw / 2, Math.min(rw / 2, lx));
  const qy = Math.max(-rh / 2, Math.min(rh / 2, ly));
  const ddx = lx - qx, ddy = ly - qy;
  return ddx * ddx + ddy * ddy < r * r;
}

/** Circle vs capsule (thick segment). */
export function circleCapsuleHit(
  x: number, y: number, r: number,
  ax: number, ay: number, bx: number, by: number, thick: number,
): boolean {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((x - ax) * dx + (y - ay) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + t * dx, qy = ay + t * dy;
  const rr = r + thick / 2;
  const ddx = x - qx, ddy = y - qy;
  return ddx * ddx + ddy * ddy < rr * rr;
}

export function circleCircleHit(x: number, y: number, r: number, cx: number, cy: number, cr: number): boolean {
  const dx = x - cx, dy = y - cy;
  const rr = r + cr;
  return dx * dx + dy * dy < rr * rr;
}

/** Sutherland–Hodgman polygon clip against an axis-aligned rect. */
export function clipPolyRect(
  pts: { x: number; y: number }[], x0: number, y0: number, x1: number, y1: number,
): { x: number; y: number }[] {
  // Each edge keeps points where a*x + b*y + c >= 0 (inside the rect).
  const cs = [-x0, x1, -y0, y1];
  const abs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let out = pts.slice();
  for (let e = 0; e < 4; e++) {
    const [a, b] = abs[e];
    const c = cs[e];
    const input = out;
    out = [];
    if (input.length === 0) break;
    for (let i = 0; i < input.length; i++) {
      const cur = input[i], prev = input[(i + input.length - 1) % input.length];
      const dc = a * cur.x + b * cur.y + c;
      const dp = a * prev.x + b * prev.y + c;
      if (dc >= 0) {
        if (dp < 0) out.push(intersect(prev, cur, dp, dc));
        out.push(cur);
      } else if (dp >= 0) {
        out.push(intersect(prev, cur, dp, dc));
      }
    }
  }
  return out;
  function intersect(p: { x: number; y: number }, q: { x: number; y: number }, dp: number, dq: number) {
    const t = dp / (dp - dq);
    return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
  }
}

export function polyCentroid(pts: { x: number; y: number }[]): { x: number; y: number } {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const cross = p.x * q.y - q.x * p.y;
    a += cross;
    cx += (p.x + q.x) * cross;
    cy += (p.y + q.y) * cross;
  }
  if (Math.abs(a) < 1e-6) {
    const n = pts.length || 1;
    return { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n };
  }
  a *= 0.5;
  return { x: cx / (6 * a), y: cy / (6 * a) };
}
