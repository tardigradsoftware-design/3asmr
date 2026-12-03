import Matter from 'matter-js';
import { W, H, CX, CY, type Settings, type Ball, type Particle, type SimEvent, type SimEventKind, type ModeDef, type ModeInstance } from './types';
import { mulberry32, rngRange, type RNG } from './rng';
import { buildArena, clampToArena, closestOnSeg, type Arena } from './geometry';
import { PALETTES } from './settings';
import { MODES } from './modes';

const TAU = Math.PI * 2;
const SUBSTEPS = 5;
const MAX_PARTICLES = 680;

export interface SimOpts {
  collectEvents?: boolean;
  onEvent?: (e: SimEvent) => void;
}

export class Sim {
  settings: Settings;
  rng: RNG;
  engine: Matter.Engine;
  arena: Arena;
  def: ModeDef;
  mode: ModeInstance;

  balls: Ball[] = [];
  particles: Particle[] = [];
  events: SimEvent[] = [];
  onEvent?: (e: SimEvent) => void;
  collect: boolean;

  t = 0;
  machineT = 0;
  finished = false;
  burstAt = -1;
  winAt = -1;
  shake = 0;
  flash = 0;
  timeScale = 1;
  slowmoT = 0;
  speedBoost = 1;
  noteIdx = 0;
  crushed = 0;
  colorCursor = 0;
  initialCount = 0;
  private lastPaintSound = -1;
  private lastClack = -1;

  constructor(settings: Settings, opts: SimOpts = {}) {
    this.settings = settings;
    this.rng = mulberry32(settings.seed);
    this.collect = !!opts.collectEvents;
    this.onEvent = opts.onEvent;
    (Matter.Common as unknown as { _seed: number })._seed = settings.seed % 233280;

    this.engine = Matter.Engine.create({
      enableSleeping: false,
      positionIterations: 6,
      velocityIterations: 4,
      constraintIterations: 1,
    });
    this.engine.gravity.x = 0;
    this.engine.gravity.y = settings.gravity;

    // Ball↔ball and ball↔machine contact feedback: real collisions become
    // audible ticks, so collective interaction is heard as well as seen.
    Matter.Events.on(this.engine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        const ba = (pair.bodyA as unknown as { plugin?: { ball?: Ball } }).plugin?.ball;
        const bb = (pair.bodyB as unknown as { plugin?: { ball?: Ball } }).plugin?.ball;
        const machine = pair.bodyA.label === 'machine' || pair.bodyB.label === 'machine';
        if (!ba && !bb) continue;
        if (!ba || !bb) {
          if (!machine) continue;
        }
        const dvx = pair.bodyA.velocity.x - pair.bodyB.velocity.x;
        const dvy = pair.bodyA.velocity.y - pair.bodyB.velocity.y;
        const sp = Math.hypot(dvx, dvy);
        if (sp < 2.4 || this.t - this.lastClack < 0.05) continue;
        this.lastClack = this.t;
        const mx = (pair.bodyA.position.x + pair.bodyB.position.x) / 2;
        const my = (pair.bodyA.position.y + pair.bodyB.position.y) / 2;
        this.emit('bounce', mx, my, Math.min(0.5, sp * 0.055));
      }
    });

    this.def = MODES[settings.mode];
    const shape = this.def.fixedShape ?? settings.arenaShape;
    this.arena = buildArena(shape, settings.arenaScale);
    this.mode = this.def.create(this);
    this.initialCount = Math.max(1, this.balls.length);
  }

  /**
   * Paced population curve: the arena fills gradually across the whole video
   * and reaches the limit right at the end, so every clip builds to its burst.
   */
  growthTarget(): number {
    const s = this.settings;
    const p = Math.min(1, this.t / s.duration);
    return this.initialCount + (s.maxBalls - this.initialCount) * Math.pow(p, 1.7);
  }

  // ---------------------------------------------------------------- balls

  nextColor(): number {
    const pal = PALETTES[this.settings.palette];
    return this.colorCursor++ % pal.length;
  }

  spawnBall(
    x: number, y: number, vx: number, vy: number,
    opts: { r?: number; colorIdx?: number; team?: number; invuln?: number } = {},
  ): Ball | null {
    if (this.balls.length >= 1200) return null;
    const r = opts.r ?? this.settings.ballRadius;
    const p = clampToArena(this.arena, x, y, r);
    const phys = this.def.ballPhysics;
    const body = Matter.Bodies.circle(p.x, p.y, r, {
      restitution: phys?.restitution ?? this.settings.restitution,
      friction: phys?.friction ?? 0,
      frictionStatic: phys?.friction ?? 0,
      frictionAir: phys?.frictionAir ?? 0,
      density: 0.0012,
      slop: 0.02,
      label: 'ball',
    });
    Matter.Body.setVelocity(body, { x: vx / 60, y: vy / 60 });
    const ball: Ball = {
      body, r,
      colorIdx: opts.colorIdx ?? this.nextColor(),
      team: opts.team ?? 0,
      invuln: opts.invuln ?? 0,
      bounceCd: 0,
      px: p.x, py: p.y,
      born: this.t,
    };
    (body as unknown as { plugin: { ball: Ball } }).plugin = { ball };
    this.balls.push(ball);
    Matter.Composite.add(this.engine.world, body);
    return ball;
  }

  spawnInitial(n: number, region: 'center' | 'top' = 'center'): void {
    const a = this.arena;
    const s = this.settings;
    for (let i = 0; i < n; i++) {
      let x = a.cx, y = a.cy;
      for (let tries = 0; tries < 24; tries++) {
        const ang = this.rng() * TAU;
        const rad = Math.sqrt(this.rng()) * a.innerR * (region === 'top' ? 0.5 : 0.66);
        x = a.cx + Math.cos(ang) * rad;
        y = region === 'top' ? a.cy - a.R * 0.72 + this.rng() * a.R * 0.2 : a.cy + Math.sin(ang) * rad;
        let ok = true;
        for (const b of this.balls) {
          if (Math.hypot(b.body.position.x - x, b.body.position.y - y) < b.r + s.ballRadius + 4) { ok = false; break; }
        }
        if (ok) break;
      }
      const ang = this.rng() * TAU;
      const sp = s.ballSpeed * rngRange(this.rng, 0.85, 1.15);
      this.spawnBall(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp);
    }
  }

  removeBall(ball: Ball): void {
    const i = this.balls.indexOf(ball);
    if (i >= 0) this.balls.splice(i, 1);
    Matter.Composite.remove(this.engine.world, ball.body);
  }

  crushBall(ball: Ball): void {
    const { x, y } = ball.body.position;
    const s = this.settings;
    const color = PALETTES[s.palette][ball.colorIdx % PALETTES[s.palette].length];
    this.removeBall(ball);
    this.crushed++;
    const n = s.children;
    const cap = Math.min(s.maxBalls, Math.ceil(this.growthTarget()) + 2);
    for (let i = 0; i < n; i++) {
      if (this.balls.length >= cap) break;
      let px = x + rngRange(this.rng, -18, 18);
      let py = y + rngRange(this.rng, -18, 18);
      const spot = this.mode.childSpawn?.(this, ball);
      if (spot) { px = spot.x; py = spot.y; }
      const ang = this.rng() * TAU;
      const sp = s.ballSpeed * rngRange(this.rng, 0.9, 1.2);
      this.spawnBall(px, py, Math.cos(ang) * sp, Math.sin(ang) * sp, {
        invuln: 0.38,
        colorIdx: this.nextColor(),
      });
    }
    this.emit('crush', x, y, 1);
    this.spawnEffect(x, y, s.effect, color, 1);
    if (this.balls.length >= s.maxBalls) this.burst();
  }

  // ---------------------------------------------------------------- events

  emit(kind: SimEventKind, x: number, y: number, power: number): void {
    const note = this.settings.soundMode === 'melody' ? this.noteIdx++ : -1;
    const ev: SimEvent = { t: this.t, kind, x, y, power, note };
    if (this.collect && this.events.length < 30000) this.events.push(ev);
    this.onEvent?.(ev);
  }

  paintSound(): void {
    if (this.t - this.lastPaintSound > 0.07) {
      this.lastPaintSound = this.t;
      this.emit('paint', CX, CY, 0.5);
    }
  }

  // ---------------------------------------------------------------- finale

  burst(): void {
    if (this.burstAt >= 0 || this.winAt >= 0) return;
    this.burstAt = this.t;
    this.emit('burst', CX, CY, 1);
    this.flash = 1;
    if (this.settings.shake) this.shake = 1;
    const target = (this.settings.ballSpeed / 60) * 3.1;
    for (const b of this.balls) {
      const dx = b.body.position.x - this.arena.cx;
      const dy = b.body.position.y - this.arena.cy;
      const d = Math.hypot(dx, dy) || 1;
      Matter.Body.setVelocity(b.body, {
        x: (dx / d) * target + rngRange(this.rng, -3, 3),
        y: (dy / d) * target + rngRange(this.rng, -3, 3),
      });
      b.invuln = 99;
    }
    const pal = PALETTES[this.settings.palette];
    for (let i = 0; i < 240; i++) {
      const ang = this.rng() * TAU;
      const sp = rngRange(this.rng, 260, 1050);
      this.addParticle({
        x: CX + Math.cos(ang) * rngRange(this.rng, 0, this.arena.R * 0.5),
        y: CY + Math.sin(ang) * rngRange(this.rng, 0, this.arena.R * 0.5),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 180,
        life: rngRange(this.rng, 0.8, 1.6), maxLife: 1.6,
        size: rngRange(this.rng, 5, 11),
        color: pal[Math.floor(this.rng() * pal.length)],
        kind: 'confetti', rot: this.rng() * TAU, vr: rngRange(this.rng, -9, 9),
      });
    }
    for (let i = 0; i < 3; i++) {
      this.addParticle({
        x: CX, y: CY, vx: 0, vy: 0, life: 0.55 + i * 0.12, maxLife: 0.55 + i * 0.12,
        size: 30 + i * 10, color: this.settings.accent, kind: 'ring', rot: 0, vr: 0,
      });
    }
  }

  celebrate(): void {
    if (this.winAt >= 0 || this.burstAt >= 0) return;
    this.winAt = this.t;
    this.emit('win', CX, CY, 1);
    this.flash = 0.55;
    const pal = PALETTES[this.settings.palette];
    for (let i = 0; i < 190; i++) {
      this.addParticle({
        x: rngRange(this.rng, CX - this.arena.R, CX + this.arena.R),
        y: CY - this.arena.R * rngRange(this.rng, 0.4, 1),
        vx: rngRange(this.rng, -160, 160), vy: rngRange(this.rng, -320, -60),
        life: rngRange(this.rng, 1, 1.9), maxLife: 1.9,
        size: rngRange(this.rng, 5, 10),
        color: pal[Math.floor(this.rng() * pal.length)],
        kind: 'confetti', rot: this.rng() * TAU, vr: rngRange(this.rng, -8, 8),
      });
    }
  }

  // ---------------------------------------------------------------- particles

  addParticle(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
  }

  spawnEffect(x: number, y: number, effect: Settings['effect'], color: string, power: number): void {
    if (effect === 'none') return;
    const pal = PALETTES[this.settings.palette];
    const n = effect === 'shockwave' ? 7 : 11;
    for (let i = 0; i < n; i++) {
      const ang = this.rng() * TAU;
      const sp = rngRange(this.rng, 170, 560) * power;
      const c = effect === 'confetti' ? pal[Math.floor(this.rng() * pal.length)] : color;
      if (effect === 'confetti') {
        this.addParticle({
          x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 140,
          life: rngRange(this.rng, 0.5, 1), maxLife: 1,
          size: rngRange(this.rng, 4, 8), color: c, kind: 'confetti',
          rot: this.rng() * TAU, vr: rngRange(this.rng, -10, 10),
        });
      } else if (effect === 'sparks') {
        this.addParticle({
          x, y, vx: Math.cos(ang) * sp * 1.4, vy: Math.sin(ang) * sp * 1.4,
          life: rngRange(this.rng, 0.2, 0.45), maxLife: 0.45,
          size: rngRange(this.rng, 2, 4), color: c, kind: 'spark', rot: ang, vr: 0,
        });
      } else if (effect === 'bubbles') {
        this.addParticle({
          x: x + rngRange(this.rng, -14, 14), y, vx: rngRange(this.rng, -50, 50), vy: rngRange(this.rng, -170, -60),
          life: rngRange(this.rng, 0.6, 1.2), maxLife: 1.2,
          size: rngRange(this.rng, 4, 10), color: c, kind: 'bubble', rot: 0, vr: 0,
        });
      }
    }
    if (effect === 'shockwave') {
      this.addParticle({
        x, y, vx: 0, vy: 0, life: 0.34, maxLife: 0.34, size: 16, color, kind: 'ring', rot: 0, vr: 0,
      });
    }
  }

  shatterRing(radius: number, color: string): void {
    for (let i = 0; i < 30; i++) {
      const ang = (i / 30) * TAU;
      const sp = rngRange(this.rng, 220, 520);
      this.addParticle({
        x: this.arena.cx + Math.cos(ang) * radius,
        y: this.arena.cy + Math.sin(ang) * radius,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: rngRange(this.rng, 0.35, 0.7), maxLife: 0.7,
        size: rngRange(this.rng, 2.5, 5), color, kind: 'spark', rot: ang, vr: 0,
      });
    }
    this.addParticle({
      x: this.arena.cx, y: this.arena.cy, vx: 0, vy: 0,
      life: 0.4, maxLife: 0.4, size: radius, color, kind: 'ring', rot: 0, vr: 0,
    });
  }

  private updateParticles(dt: number): void {
    const arr = this.particles;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      if (p.kind === 'confetti' || p.kind === 'shard') {
        p.vy += 980 * dt;
        p.vx *= 1 - 0.6 * dt;
        p.rot += p.vr * dt;
      } else if (p.kind === 'spark') {
        p.vx *= 1 - 2.4 * dt;
        p.vy *= 1 - 2.4 * dt;
      } else if (p.kind === 'bubble') {
        p.vy -= 70 * dt;
        p.vx *= 1 - 1.2 * dt;
      } else if (p.kind === 'ring') {
        p.size += 1050 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // ---------------------------------------------------------------- stepping

  step(dtReal: number): void {
    if (this.finished) return;
    if (this.slowmoT > 0) {
      this.slowmoT -= dtReal;
      this.timeScale = 0.32;
    } else {
      this.timeScale = 1;
    }
    const dt = dtReal * this.timeScale;
    const sdt = dt / SUBSTEPS;
    for (const b of this.balls) {
      b.px = b.body.position.x;
      b.py = b.body.position.y;
    }
    for (let i = 0; i < SUBSTEPS; i++) {
      this.machineT += sdt;
      this.mode.move?.(sdt);
      Matter.Engine.update(this.engine, sdt * 1000);
      this.postSubstep(sdt);
    }
    this.mode.update?.(dt);
    this.updateParticles(dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.t += dt;
    this.checkEnd();
  }

  private postSubstep(sdt: number): void {
    const s = this.settings;
    const target = (s.ballSpeed / 60) * this.speedBoost;
    const list = this.balls;
    for (let i = list.length - 1; i >= 0; i--) {
      const ball = list[i];
      const b = ball.body;
      ball.invuln = Math.max(0, ball.invuln - sdt);
      ball.bounceCd = Math.max(0, ball.bounceCd - sdt);

      if (!Number.isFinite(b.position.x) || !Number.isFinite(b.position.y)) {
        this.removeBall(ball);
        continue;
      }

      const v = b.velocity;
      const sp = Math.hypot(v.x, v.y);
      if (s.gravity === 0 && !this.mode.noNormalize) {
        if (sp < 0.001) {
          const ang = this.rng() * TAU;
          Matter.Body.setVelocity(b, { x: Math.cos(ang) * target, y: Math.sin(ang) * target });
        } else {
          let ns = sp + (target - sp) * 0.055;
          ns = Math.min(ns, target * 2.7);
          Matter.Body.setVelocity(b, { x: (v.x / sp) * ns, y: (v.y / sp) * ns });
        }
      } else if (sp > 30) {
        Matter.Body.setVelocity(b, { x: (v.x / sp) * 30, y: (v.y / sp) * 30 });
      }

      this.constrainArena(ball);
      this.mode.constrain?.(ball);
      if (ball.invuln <= 0 && this.mode.hit?.(ball)) {
        this.crushBall(ball);
      }
    }
  }

  private constrainArena(ball: Ball): void {
    const a = this.arena;
    const b = ball.body;
    const r = ball.r;
    const rest = this.settings.restitution;

    if (a.isCircle) {
      const dx = b.position.x - a.cx;
      const dy = b.position.y - a.cy;
      const d = Math.hypot(dx, dy);
      if (d > a.R - r && d > 0.0001) {
        const nx = dx / d, ny = dy / d;
        Matter.Body.setPosition(b, { x: a.cx + nx * (a.R - r), y: a.cy + ny * (a.R - r) });
        const v = b.velocity;
        const vn = v.x * nx + v.y * ny;
        if (vn > 0) {
          Matter.Body.setVelocity(b, { x: v.x - (1 + rest) * vn * nx, y: v.y - (1 + rest) * vn * ny });
          this.wallBounce(ball);
        }
      }
      return;
    }

    const dx = b.position.x - a.cx, dy = b.position.y - a.cy;
    const segs = a.segs.length <= 12 ? a.segs : (a.buckets.get(Math.floor((((Math.atan2(dy, dx) % TAU) + TAU) % TAU) / TAU * 48) % 48) ?? []);
    for (const s of segs) {
      const q = closestOnSeg(b.position.x, b.position.y, s);
      const ddx = b.position.x - q.x, ddy = b.position.y - q.y;
      const d = Math.hypot(ddx, ddy);
      if (d < r) {
        const nx = d > 0.0001 ? ddx / d : s.nx;
        const ny = d > 0.0001 ? ddy / d : s.ny;
        Matter.Body.setPosition(b, { x: q.x + nx * r, y: q.y + ny * r });
        const v = b.velocity;
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) {
          Matter.Body.setVelocity(b, { x: v.x - (1 + rest) * vn * nx, y: v.y - (1 + rest) * vn * ny });
          this.wallBounce(ball);
        }
      }
    }
  }

  wallBounce(ball: Ball): void {
    if (ball.bounceCd > 0) return;
    ball.bounceCd = 0.09;
    this.emit('bounce', ball.body.position.x, ball.body.position.y, 0.4);
    this.mode.onBounce?.(ball);
  }

  private checkEnd(): void {
    const s = this.settings;
    if (this.burstAt >= 0 && this.t >= this.burstAt + 1.15) {
      this.finished = true;
    } else if (this.winAt >= 0 && this.t >= this.winAt + 1.7) {
      this.finished = true;
    } else if (this.t >= s.duration) {
      if (this.def.category === 'makine') this.burst();
      else this.celebrate();
    }
  }

  counterText(): string {
    return this.mode.counter?.() ?? `● ${this.balls.length}`;
  }

  destroy(): void {
    Matter.Composite.clear(this.engine.world, false);
    Matter.Engine.clear(this.engine);
    this.balls.length = 0;
    this.particles.length = 0;
    this.onEvent = undefined;
  }
}
