// Real kinematic machine bodies.
//
// Machines are STATIC Matter bodies (infinite mass) that we reposition every
// substep with `updateVelocity = true`, so the collision resolver sees their
// true velocity / angular velocity and transfers momentum to the balls.
// Balls are therefore physically pushed, piled against walls and each other,
// and only crushed when they are genuinely squeezed (residual penetration),
// never "deleted on touch".

import Matter from 'matter-js';
import type { Ball } from './types';

const MACHINE_OPTS: Matter.IChamferableBodyDefinition = {
  isStatic: true,
  label: 'machine',
  friction: 0.4,
  frictionStatic: 0.6,
  restitution: 0.05,
};

// matter-js 0.20 supports the `updateVelocity` flag on setPosition/setAngle,
// but the bundled @types lag behind — expose the real signatures here.
const Body = Matter.Body as unknown as {
  setPosition(body: Matter.Body, position: Matter.Vector, updateVelocity?: boolean): void;
  setAngle(body: Matter.Body, angle: number, updateVelocity?: boolean): void;
};

/** Oriented rectangle ram / plate. */
export class KRect {
  body: Matter.Body;
  x: number; y: number; w: number; h: number; angle: number;

  constructor(world: Matter.World, x: number, y: number, w: number, h: number, angle = 0) {
    this.x = x; this.y = y; this.w = w; this.h = h; this.angle = angle;
    this.body = Matter.Bodies.rectangle(x, y, w, h, { ...MACHINE_OPTS, angle });
    Matter.Composite.add(world, this.body);
  }

  place(x: number, y: number, angle = this.angle): void {
    this.x = x; this.y = y;
    Body.setPosition(this.body, { x, y }, true);
    if (angle !== this.angle) {
      this.angle = angle;
      Body.setAngle(this.body, angle, true);
    }
  }

  /** Penetration depth of a ball into this rect (>0 when overlapping). */
  depth(ball: Ball): number {
    const p = ball.body.position;
    const cos = Math.cos(-this.angle), sin = Math.sin(-this.angle);
    const dx = p.x - this.x, dy = p.y - this.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const hx = this.w / 2, hy = this.h / 2;
    const qx = Math.max(-hx, Math.min(hx, lx));
    const qy = Math.max(-hy, Math.min(hy, ly));
    const ddx = lx - qx, ddy = ly - qy;
    const d2 = ddx * ddx + ddy * ddy;
    if (d2 > 1e-9) return ball.r - Math.sqrt(d2);
    return ball.r + Math.min(hx - Math.abs(lx), hy - Math.abs(ly));
  }

  remove(world: Matter.World): void {
    Matter.Composite.remove(world, this.body);
  }
}

/** Rotating hook: compound of circles along an S-curve, anchored at a hub. */
export class KChain {
  body: Matter.Body;
  hub: { x: number; y: number };
  local: { x: number; y: number }[];
  thick: number;
  theta = 0;
  private com: { x: number; y: number };

  constructor(world: Matter.World, hub: { x: number; y: number }, local: { x: number; y: number }[], thick: number) {
    this.hub = hub; this.local = local; this.thick = thick;
    const parts = local.map((p) => Matter.Bodies.circle(hub.x + p.x, hub.y + p.y, thick / 2, { ...MACHINE_OPTS }));
    this.body = Matter.Body.create({ parts, isStatic: true, label: 'machine', friction: MACHINE_OPTS.friction, restitution: MACHINE_OPTS.restitution });
    this.com = { x: this.body.position.x - hub.x, y: this.body.position.y - hub.y };
    Matter.Composite.add(world, this.body);
  }

  place(theta: number): void {
    this.theta = theta;
    const c = Math.cos(theta), s = Math.sin(theta);
    const px = this.hub.x + this.com.x * c - this.com.y * s;
    const py = this.hub.y + this.com.x * s + this.com.y * c;
    Body.setPosition(this.body, { x: px, y: py }, true);
    Body.setAngle(this.body, theta, true);
  }

  private worldPts(): { x: number; y: number }[] {
    const c = Math.cos(this.theta), s = Math.sin(this.theta);
    return this.local.map((p) => ({
      x: this.hub.x + p.x * c - p.y * s,
      y: this.hub.y + p.x * s + p.y * c,
    }));
  }

  depth(ball: Ball): number {
    const pts = this.worldPts();
    const p = ball.body.position;
    const rr = ball.r + this.thick / 2;
    let best = -Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x, ay = pts[i].y, bx = pts[i + 1].x, by = pts[i + 1].y;
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy;
      let t = l2 === 0 ? 0 : ((p.x - ax) * dx + (p.y - ay) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      const qx = ax + t * dx, qy = ay + t * dy;
      const d = Math.hypot(p.x - qx, p.y - qy);
      best = Math.max(best, rr - d);
    }
    return best;
  }

  remove(world: Matter.World): void {
    Matter.Composite.remove(world, this.body);
  }
}

/** Rotating gear: physics circle (smaller than the drawn teeth) + angular velocity. */
export class KGear {
  body: Matter.Body;
  x: number; y: number; r: number;

  constructor(world: Matter.World, x: number, y: number, r: number) {
    this.x = x; this.y = y; this.r = r;
    this.body = Matter.Bodies.circle(x, y, r, { ...MACHINE_OPTS, friction: 0.9, frictionStatic: 1 });
    Matter.Composite.add(world, this.body);
  }

  place(rot: number): void {
    Body.setAngle(this.body, rot, true);
  }

  depth(ball: Ball): number {
    const p = ball.body.position;
    return ball.r + this.r - Math.hypot(p.x - this.x, p.y - this.y);
  }

  remove(world: Matter.World): void {
    Matter.Composite.remove(world, this.body);
  }
}

/** Static straight wall (funnel / ramp / divider) as a real body. */
export function staticWall(world: Matter.World, ax: number, ay: number, bx: number, by: number, thick: number): Matter.Body {
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay);
  const angle = Math.atan2(by - ay, bx - ax);
  const body = Matter.Bodies.rectangle(mx, my, len + thick, thick, { ...MACHINE_OPTS, angle, friction: 0.2 });
  Matter.Composite.add(world, body);
  return body;
}

/** Static peg. */
export function staticPeg(world: Matter.World, x: number, y: number, r: number): Matter.Body {
  const body = Matter.Bodies.circle(x, y, r, { ...MACHINE_OPTS, friction: 0.1, restitution: 0.4 });
  Matter.Composite.add(world, body);
  return body;
}
