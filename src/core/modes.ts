import Matter from 'matter-js';
import { CX, CY, type ModeDef, type ModeInstance, type ModeId, type Ball, type ArenaShape } from './types';
import type { Sim } from './sim';
import { rngRange } from './rng';
import { circleRectHit, circleCapsuleHit, circleCircleHit, closestOnSeg, clipPolyRect, polyCentroid, type Seg } from './geometry';
import { PALETTES } from './settings';
import { drawRam, drawRod, drawHook, drawHub, drawGear, roundRectPath } from './draw';

const TAU = Math.PI * 2;
const easeInCubic = (t: number) => t * t * t;
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Shared press cycle: fast slam, short hold, smooth reopen. */
function pressCycle(machineT: number, speed: number): { close: number; p: number } {
  const period = 2.3 / speed;
  const p = (machineT % period) / period;
  let close: number;
  if (p < 0.3) close = easeInCubic(p / 0.3);
  else if (p < 0.44) close = 1;
  else close = 1 - easeInOutSine((p - 0.44) / 0.56);
  return { close, p };
}

// ================================================================ C-PRESS
const cpress: ModeDef = {
  id: 'cpress', name: 'Çift Pres', icon: '🗜️', category: 'makine',
  desc: 'İki hidrolik ram ortada çarpışır, toplar çoğalır.',
  defaults: { gravity: 0, arenaShape: 'circle', ballSpeed: 620, maxBalls: 380, children: 2, duration: 25 },
  hide: ['gravity'],
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(14);
    const R = sim.arena.R;
    const ramW = 132, ramH = R * 1.62;
    const gapOpen = R * 2.1, gapClosed = 64;
    let prevP = 0;
    const state = { lx: 0, rx: 0 };
    const place = () => {
      const { close, p } = pressCycle(sim.machineT, sim.settings.machineSpeed);
      const gap = lerp(gapOpen, gapClosed, close);
      state.lx = CX - gap / 2 - ramW / 2;
      state.rx = CX + gap / 2 + ramW / 2;
      if (prevP < 0.3 && p >= 0.3) {
        sim.emit('machine', CX, CY, 0.85);
        if (sim.settings.shake) sim.shake = Math.max(sim.shake, 0.32);
      }
      prevP = p;
    };
    place();
    return {
      move: place,
      hit: (b) => {
        const { x, y } = b.body.position;
        return circleRectHit(x, y, b.r, state.lx, CY, ramW, ramH, 0)
          || circleRectHit(x, y, b.r, state.rx, CY, ramW, ramH, 0);
      },
      draw(ctx, layer) {
        if (layer !== 'over') return;
        const s = sim.settings;
        drawRod(ctx, CX - R - 240, CY, state.lx - ramW / 2 + 10, CY, 30);
        drawRod(ctx, CX + R + 240, CY, state.rx + ramW / 2 - 10, CY, 30);
        drawRam(ctx, state.lx, CY, ramW, ramH, 0, s.machineStyle, s.accent, s.glow);
        drawRam(ctx, state.rx, CY, ramW, ramH, 0, s.machineStyle, s.accent, s.glow);
      },
    };
  },
};

// ================================================================ BIG PRESS
const bigpress: ModeDef = {
  id: 'bigpress', name: 'Dev Pres', icon: '⬇️', category: 'makine',
  desc: 'Yukarıdan inen tek dev kafa her şeyi ezer.',
  defaults: { gravity: 0, arenaShape: 'circle', ballSpeed: 600, maxBalls: 380, children: 2, duration: 25 },
  hide: ['gravity'],
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(14);
    const R = sim.arena.R;
    const ramW = sim.arena.innerR * 1.78, ramH = 150;
    const yOpen = CY - R - ramH / 2 - 40;
    const yClosed = CY + R * 0.7;
    let prevP = 0;
    const state = { y: yOpen };
    const place = () => {
      const { close, p } = pressCycle(sim.machineT, sim.settings.machineSpeed);
      state.y = lerp(yOpen, yClosed, close);
      if (prevP < 0.3 && p >= 0.3) {
        sim.emit('machine', CX, CY, 0.9);
        if (sim.settings.shake) sim.shake = Math.max(sim.shake, 0.4);
      }
      prevP = p;
    };
    place();
    return {
      move: place,
      hit: (b) => circleRectHit(b.body.position.x, b.body.position.y, b.r, CX, state.y, ramW, ramH, 0),
      draw(ctx, layer) {
        if (layer !== 'over') return;
        const s = sim.settings;
        drawRod(ctx, CX, CY - R - 260, CX, state.y - ramH / 2 + 8, 34);
        drawRam(ctx, CX, state.y, ramW, ramH, 0, s.machineStyle, s.accent, s.glow);
      },
    };
  },
};

// ================================================================ QUAD SMASH
const quad: ModeDef = {
  id: 'quad', name: 'Dört Yön', icon: '✳️', category: 'makine',
  desc: 'Dört plaka dört yönden kapanır.',
  defaults: { gravity: 0, arenaShape: 'square', ballSpeed: 640, maxBalls: 380, children: 2, duration: 25 },
  hide: ['gravity'],
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(14);
    const R = sim.arena.R;
    const pw = R * 0.98, ph = 106;
    const offOpen = R * 1.44, offClosed = 86;
    let prevP = 0;
    const state = { off: offOpen };
    const place = () => {
      const { close, p } = pressCycle(sim.machineT, sim.settings.machineSpeed);
      state.off = lerp(offOpen, offClosed, close);
      if (prevP < 0.3 && p >= 0.3) {
        sim.emit('machine', CX, CY, 0.9);
        if (sim.settings.shake) sim.shake = Math.max(sim.shake, 0.38);
      }
      prevP = p;
    };
    place();
    const rects = () => [
      { x: CX, y: CY - state.off, a: 0 },
      { x: CX, y: CY + state.off, a: 0 },
      { x: CX - state.off, y: CY, a: Math.PI / 2 },
      { x: CX + state.off, y: CY, a: Math.PI / 2 },
    ];
    return {
      move: place,
      hit: (b) => rects().some((r) => circleRectHit(b.body.position.x, b.body.position.y, b.r, r.x, r.y, pw, ph, r.a)),
      draw(ctx, layer) {
        if (layer !== 'over') return;
        const s = sim.settings;
        for (const r of rects()) {
          const dx = Math.cos(r.a + Math.PI / 2), dy = Math.sin(r.a + Math.PI / 2);
          drawRod(ctx, r.x + dx * 320, r.y + dy * 320, r.x, r.y, 26);
          drawRam(ctx, r.x, r.y, pw, ph, r.a, s.machineStyle, s.accent, s.glow);
        }
      },
    };
  },
};

// ================================================================ HOOK CRUSH
const hooks: ModeDef = {
  id: 'hooks', name: 'Kanca Çarkı', icon: '🪝', category: 'makine',
  desc: 'Zıt yönde dönen iki S kanca topları yakalar.',
  defaults: { gravity: 0, arenaShape: 'circle', ballSpeed: 560, maxBalls: 360, children: 2, duration: 25 },
  hide: ['gravity'],
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(13);
    const R = sim.arena.R;
    const local: { x: number; y: number }[] = [];
    for (let k = 0; k <= 11; k++) {
      const s = k / 11;
      const rad = s * R * 0.8;
      const ang = Math.sin(s * Math.PI * 1.12) * 0.9;
      local.push({ x: rad * Math.cos(ang), y: rad * Math.sin(ang) });
    }
    const thick = 36;
    let lastWhoosh = 0;
    const world = (theta: number) => local.map((p) => ({
      x: CX + p.x * Math.cos(theta) - p.y * Math.sin(theta),
      y: CY + p.x * Math.sin(theta) + p.y * Math.cos(theta),
    }));
    const angles = () => {
      const w = sim.machineT * 1.5 * sim.settings.machineSpeed;
      return [w, -w + Math.PI];
    };
    return {
      move() {
        const w = sim.machineT * 1.5 * sim.settings.machineSpeed;
        if (Math.floor(w / Math.PI) !== lastWhoosh) {
          lastWhoosh = Math.floor(w / Math.PI);
          sim.emit('machine', CX, CY, 0.45);
        }
      },
      hit(b) {
        for (const th of angles()) {
          const pts = world(th);
          for (let i = 0; i < pts.length - 1; i++) {
            if (circleCapsuleHit(b.body.position.x, b.body.position.y, b.r, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, thick)) return true;
          }
        }
        return false;
      },
      draw(ctx, layer) {
        if (layer !== 'over') return;
        const s = sim.settings;
        for (const th of angles()) drawHook(ctx, world(th), thick, s.machineStyle, s.accent, s.glow);
        drawHub(ctx, CX, CY, 34, s.machineStyle, s.accent);
      },
    };
  },
};

// ================================================================ SHREDDER
const shredder: ModeDef = {
  id: 'shredder', name: 'Öğütücü', icon: '⚙️', category: 'makine',
  desc: 'İki dişli çark topları öğütür, yenileri yağar.',
  defaults: { gravity: 0.9, arenaShape: 'square', ballSpeed: 430, maxBalls: 340, children: 2, duration: 25, machineStyle: 'carbon' },
  hide: ['gravity', 'arenaShape'],
  fixedShape: 'square' as ArenaShape,
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(12, 'top');
    const R = sim.arena.R;
    const gr = 168;
    const gx = 118;
    const gy = CY + R * 0.4;
    const funnel: Seg[] = [
      { ax: CX - R * 0.92, ay: CY - R * 0.05, bx: CX - gx - gr * 0.55, by: gy - gr * 0.5, nx: 0, ny: -1 },
      { ax: CX + R * 0.92, ay: CY - R * 0.05, bx: CX + gx + gr * 0.55, by: gy - gr * 0.5, nx: 0, ny: -1 },
    ];
    let lastFeed = 0, lastGrind = 0;
    return {
      move() {
        if (sim.t - lastGrind > 0.62) {
          lastGrind = sim.t;
          sim.emit('machine', CX, gy, 0.35);
        }
      },
      constrain(b) {
        for (const f of funnel) {
          const q = closestOnSeg(b.body.position.x, b.body.position.y, f);
          const dx = b.body.position.x - q.x, dy = b.body.position.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < b.r && d > 0.0001) {
            const nx = dx / d, ny = dy / d;
            Matter.Body.setPosition(b.body, { x: q.x + nx * b.r, y: q.y + ny * b.r });
            const v = b.body.velocity;
            const vn = v.x * nx + v.y * ny;
            if (vn < 0) Matter.Body.setVelocity(b.body, { x: v.x - 1.4 * vn * nx, y: v.y - 1.4 * vn * ny });
          }
        }
      },
      hit: (b) => circleCircleHit(b.body.position.x, b.body.position.y, b.r, CX - gx, gy, gr * 0.86)
        || circleCircleHit(b.body.position.x, b.body.position.y, b.r, CX + gx, gy, gr * 0.86),
      childSpawn() {
        return { x: CX + rngRange(sim.rng, -R * 0.6, R * 0.6), y: CY - R * 0.82 };
      },
      update() {
        if (sim.balls.length < 5 && sim.t - lastFeed > 0.55 && sim.burstAt < 0) {
          lastFeed = sim.t;
          sim.spawnInitial(4, 'top');
        }
      },
      draw(ctx, layer) {
        const s = sim.settings;
        if (layer === 'under') {
          ctx.save();
          ctx.strokeStyle = '#3a4150';
          ctx.lineWidth = 22;
          ctx.lineCap = 'round';
          for (const f of funnel) {
            ctx.beginPath();
            ctx.moveTo(f.ax, f.ay);
            ctx.lineTo(f.bx, f.by);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (layer !== 'over') return;
        const rot = sim.machineT * 2.4 * s.machineSpeed;
        drawGear(ctx, CX - gx, gy, gr, rot, 11, s.machineStyle, s.accent, s.glow);
        drawGear(ctx, CX + gx, gy, gr, -rot + 0.28, 11, s.machineStyle, s.accent, s.glow);
      },
    };
  },
};

// ================================================================ RING ESCAPE
const rings: ModeDef = {
  id: 'rings', name: 'Halka Kaçışı', icon: '🌀', category: 'klasik',
  desc: 'Top dönen halkaların boşluğunu bulur, halka kırılır.',
  defaults: { gravity: 0, arenaShape: 'circle', ballRadius: 16, ballSpeed: 680, duration: 40, trails: true },
  hide: ['gravity', 'arenaShape', 'children', 'maxBalls', 'machineSpeed'],
  fixedShape: 'circle' as ArenaShape,
  create(sim: Sim): ModeInstance {
    const R = sim.arena.R;
    const pal = PALETTES[sim.settings.palette];
    interface Ring { R: number; gap: number; speed: number; angle: number; color: string; }
    const list: Ring[] = [];
    // Innermost first: the ball escapes outward, one ring at a time.
    for (let i = 0; i < 7; i++) {
      list.push({
        R: R * (0.26 + i * 0.09),
        gap: 0.95,
        speed: (i % 2 === 0 ? 1 : -1) * (0.55 + i * 0.14),
        angle: sim.rng() * TAU,
        color: pal[(6 - i) % pal.length],
      });
    }
    const ang = sim.rng() * TAU;
    sim.spawnBall(CX, CY, Math.cos(ang) * sim.settings.ballSpeed, Math.sin(ang) * sim.settings.ballSpeed);
    let lastEscape = 0;
    return {
      noNormalize: false,
      move(dt) {
        for (const r of list) r.angle += r.speed * dt;
      },
      constrain(b) {
        const ring = list[0];
        if (!ring) return;
        const dx = b.body.position.x - CX, dy = b.body.position.y - CY;
        const d = Math.hypot(dx, dy);
        const band = b.r + 7;
        if (d > ring.R - band && d < ring.R + band && d > 0.0001) {
          const a = Math.atan2(dy, dx);
          let diff = a - ring.angle;
          while (diff > Math.PI) diff -= TAU;
          while (diff < -Math.PI) diff += TAU;
          if (Math.abs(diff) >= ring.gap / 2) {
            const nx = dx / d, ny = dy / d;
            Matter.Body.setPosition(b.body, { x: CX + nx * (ring.R - band), y: CY + ny * (ring.R - band) });
            const v = b.body.velocity;
            const vn = v.x * nx + v.y * ny;
            if (vn > 0) {
              Matter.Body.setVelocity(b.body, { x: v.x - 1.92 * vn * nx, y: v.y - 1.92 * vn * ny });
              sim.wallBounce(b);
            }
          }
        }
        if (d > ring.R + b.r + 6) {
          list.shift();
          lastEscape = sim.t;
          sim.speedBoost = Math.min(1.8, sim.speedBoost * 1.06);
          sim.emit('escape', b.body.position.x, b.body.position.y, 1);
          sim.shatterRing(ring.R, ring.color);
          if (sim.settings.shake) sim.shake = Math.max(sim.shake, 0.22);
          if (list.length === 0) sim.celebrate();
        }
      },
      update() {
        if (list.length > 0 && sim.t - lastEscape > 9 && sim.balls[0]) {
          lastEscape = sim.t;
          const a = sim.rng() * TAU;
          const sp = sim.settings.ballSpeed * sim.speedBoost / 60;
          Matter.Body.setVelocity(sim.balls[0].body, { x: Math.cos(a) * sp, y: Math.sin(a) * sp });
        }
      },
      draw(ctx, layer) {
        if (layer !== 'over') return;
        const s = sim.settings;
        ctx.save();
        ctx.lineCap = 'round';
        for (const ring of list) {
          if (s.glow) { ctx.shadowColor = ring.color; ctx.shadowBlur = 18; }
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = 13;
          ctx.beginPath();
          ctx.arc(CX, CY, ring.R, ring.angle + ring.gap / 2, ring.angle + TAU - ring.gap / 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#ffffff';
          for (const e of [ring.angle + ring.gap / 2, ring.angle - ring.gap / 2]) {
            ctx.beginPath();
            ctx.arc(CX + Math.cos(e) * ring.R, CY + Math.sin(e) * ring.R, 7, 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      },
      counter: () => `Kalan halka: ${list.length}`,
      done: () => list.length === 0,
    };
  },
};

// ================================================================ MULTIPLY
const multiply: ModeDef = {
  id: 'multiply', name: 'Çoğalan Top', icon: '🧬', category: 'klasik',
  desc: 'Her duvar sekmesinde yeni toplar doğar, arena patlar.',
  defaults: { gravity: 0, arenaShape: 'circle', ballSpeed: 640, maxBalls: 420, children: 1, duration: 25 },
  hide: ['gravity', 'machineSpeed'],
  create(sim: Sim): ModeInstance {
    sim.spawnInitial(3);
    return {
      onBounce(b) {
        if (sim.burstAt >= 0) return;
        const s = sim.settings;
        const cap = Math.min(s.maxBalls, Math.ceil(sim.growthTarget()) + 2);
        for (let i = 0; i < s.children; i++) {
          if (sim.balls.length >= cap) break;
          const a = sim.rng() * TAU;
          const rad = sim.arena.innerR * 0.22 * Math.sqrt(sim.rng());
          const va = sim.rng() * TAU;
          const sp = s.ballSpeed * rngRange(sim.rng, 0.9, 1.15);
          sim.spawnBall(CX + Math.cos(a) * rad, CY + Math.sin(a) * rad, Math.cos(va) * sp, Math.sin(va) * sp, { invuln: 0.2 });
        }
        sim.spawnEffect(b.body.position.x, b.body.position.y, s.effect, PALETTES[s.palette][b.colorIdx % PALETTES[s.palette].length], 0.5);
        if (sim.balls.length >= s.maxBalls) sim.burst();
      },
    };
  },
};

// ================================================================ MARBLE RACE
const race: ModeDef = {
  id: 'race', name: 'Bilye Yarışı', icon: '🏁', category: 'yaris',
  desc: 'Dört bilye engelleri aşıp finişe koşar.',
  defaults: { gravity: 0.5, arenaShape: 'square', ballRadius: 19, ballSpeed: 520, duration: 30, trails: true },
  hide: ['gravity', 'arenaShape', 'children', 'maxBalls', 'machineSpeed', 'palette'],
  fixedShape: 'square' as ArenaShape,
  create(sim: Sim): ModeInstance {
    const R = sim.arena.R;
    const S = R * 0.92;
    // Zigzag ramps: marbles roll down alternating slopes — a real marble-run.
    const ramps: Seg[] = [];
    const pegs: { x: number; y: number }[] = [];
    const rampN = 6;
    const y0 = CY - R * 0.6;
    const rowGap = (R * 1.28) / rampN;
    for (let i = 0; i < rampN; i++) {
      const y = y0 + i * rowGap;
      const leftToRight = i % 2 === 0;
      const hiX = leftToRight ? CX - S * 0.82 : CX + S * 0.82;
      const loX = leftToRight ? CX + S * 0.52 : CX - S * 0.52;
      ramps.push({ ax: hiX, ay: y, bx: loX, by: y + rowGap * 0.62, nx: 0, ny: -1 });
      // A couple of pegs above each ramp to scatter the landing.
      pegs.push({ x: CX + (leftToRight ? -S * 0.2 : S * 0.2), y: y - rowGap * 0.42 });
      pegs.push({ x: CX + (leftToRight ? S * 0.28 : -S * 0.28), y: y - rowGap * 0.3 });
    }
    const colors = ['#ff4757', '#1e90ff', '#ffdd59', '#2ed573'];
    const names = ['Kırmızı', 'Mavi', 'Sarı', 'Yeşil'];
    const finishY = CY + R * 0.82;
    let dropped = 0, dropTimer = 0;
    let winner = -1;
    const marbles: Ball[] = [];
    const collideSeg = (b: Ball, s: Seg, rest: number) => {
      const q = closestOnSeg(b.body.position.x, b.body.position.y, s);
      const dx = b.body.position.x - q.x, dy = b.body.position.y - q.y;
      const d = Math.hypot(dx, dy);
      if (d < b.r && d > 0.0001) {
        const nx = dx / d, ny = dy / d;
        Matter.Body.setPosition(b.body, { x: q.x + nx * b.r, y: q.y + ny * b.r });
        const v = b.body.velocity;
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) Matter.Body.setVelocity(b.body, { x: v.x - (1 + rest) * vn * nx, y: v.y - (1 + rest) * vn * ny });
      }
    };
    return {
      noNormalize: true,
      constrain(b) {
        for (const r of ramps) collideSeg(b, r, 0.25);
        for (const p of pegs) {
          const dx = b.body.position.x - p.x, dy = b.body.position.y - p.y;
          const d = Math.hypot(dx, dy);
          const rr = b.r + 8;
          if (d < rr && d > 0.0001) {
            const nx = dx / d, ny = dy / d;
            Matter.Body.setPosition(b.body, { x: p.x + nx * rr, y: p.y + ny * rr });
            const v = b.body.velocity;
            const vn = v.x * nx + v.y * ny;
            if (vn < 0) {
              const jit = rngRange(sim.rng, -0.6, 0.6);
              Matter.Body.setVelocity(b.body, { x: v.x - 1.5 * vn * nx + jit, y: v.y - 1.5 * vn * ny });
            }
          }
        }
      },
      update(dt) {
        if (dropped < 4) {
          dropTimer += dt;
          if (dropTimer > 0.16) {
            dropTimer = 0;
            const i = dropped++;
            const b = sim.spawnBall(CX + (i - 1.5) * 74 + rngRange(sim.rng, -8, 8), CY - R * 0.82, rngRange(sim.rng, -40, 40), 30, {
              r: Math.max(17, sim.settings.ballRadius), colorIdx: i, invuln: 99,
            });
            if (b) { b.customColor = colors[i]; marbles.push(b); }
          }
        }
        for (let i = 0; i < marbles.length; i++) {
          const b = marbles[i];
          const v = b.body.velocity;
          const sp = Math.hypot(v.x, v.y);
          b.stuckT = sp < 0.35 ? (b.stuckT ?? 0) + dt : 0;
          if (b.stuckT > 1.3) {
            b.stuckT = 0;
            Matter.Body.setVelocity(b.body, { x: rngRange(sim.rng, -3, 3), y: -2 });
          }
          if (winner < 0 && b.body.position.y > finishY) {
            winner = i;
            sim.celebrate();
          }
        }
      },
      draw(ctx, layer) {
        if (layer === 'under') {
          ctx.save();
          ctx.lineCap = 'round';
          for (const r of ramps) {
            ctx.strokeStyle = '#3a4150';
            ctx.lineWidth = 16;
            ctx.beginPath();
            ctx.moveTo(r.ax, r.ay);
            ctx.lineTo(r.bx, r.by);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.18)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(r.ax, r.ay - 5);
            ctx.lineTo(r.bx, r.by - 5);
            ctx.stroke();
          }
          for (const p of pegs) {
            ctx.fillStyle = '#5a6478';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, TAU);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.beginPath();
            ctx.arc(p.x - 2, p.y - 2, 2.6, 0, TAU);
            ctx.fill();
          }
          ctx.strokeStyle = sim.settings.accent;
          ctx.lineWidth = 5;
          ctx.setLineDash([22, 16]);
          ctx.beginPath();
          ctx.moveTo(CX - R * 0.9, finishY);
          ctx.lineTo(CX + R * 0.9, finishY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (layer === 'over') {
          ctx.save();
          ctx.font = '700 26px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < marbles.length; i++) {
            const b = marbles[i];
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillText(String(i + 1), b.body.position.x, b.body.position.y + 1);
          }
          if (winner >= 0 && marbles[winner]) {
            const b = marbles[winner];
            ctx.font = '44px system-ui, sans-serif';
            ctx.fillText('👑', b.body.position.x, b.body.position.y - b.r - 30);
          }
          ctx.restore();
        }
      },
      counter: () => winner >= 0 ? `🏆 ${names[winner]} kazandı!` : 'Yarış sürüyor…',
      done: () => winner >= 0,
    };
  },
};

// ================================================================ PAINT BATTLE
const paint: ModeDef = {
  id: 'paint', name: 'Boya Savaşı', icon: '🎨', category: 'yaris',
  desc: 'İki takım alanı boyar; %60’a ilk ulaşan kazanır.',
  defaults: { gravity: 0, arenaShape: 'square', ballRadius: 15, ballSpeed: 760, restitution: 1, duration: 35 },
  hide: ['gravity', 'arenaShape', 'children', 'maxBalls', 'machineSpeed', 'palette'],
  fixedShape: 'square' as ArenaShape,
  create(sim: Sim): ModeInstance {
    const R = sim.arena.R;
    const cols = 10, rows = 14;
    const x0 = CX - R * 0.86, y0 = CY - R * 0.86;
    const cw = (R * 1.72) / cols, ch = (R * 1.72) / rows;
    const cells = new Int8Array(cols * rows).fill(-1);
    const counts = [0, 0];
    const teamColors = ['#ff4d6d', '#22d3ee'];
    let winner = -1;
    for (let i = 0; i < 16; i++) {
      const team = i % 2;
      const a = sim.rng() * TAU;
      const sp = sim.settings.ballSpeed;
      const b = sim.spawnBall(
        CX + rngRange(sim.rng, -R * 0.6, R * 0.6), CY + rngRange(sim.rng, -R * 0.6, R * 0.6),
        Math.cos(a) * sp, Math.sin(a) * sp,
        { team, r: sim.settings.ballRadius, invuln: 99 },
      );
      if (b) b.customColor = teamColors[team];
    }
    const total = cols * rows;
    const goal = Math.ceil(total * 0.6);
    return {
      update() {
        if (winner >= 0) return;
        for (const b of sim.balls) {
          const cx = Math.floor((b.body.position.x - x0) / cw);
          const cy = Math.floor((b.body.position.y - y0) / ch);
          if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
          const idx = cy * cols + cx;
          const prev = cells[idx];
          if (prev !== b.team) {
            if (prev >= 0) counts[prev]--;
            cells[idx] = b.team;
            counts[b.team]++;
            sim.paintSound();
            if (counts[b.team] >= goal) {
              winner = b.team;
              sim.celebrate();
              break;
            }
          }
        }
      },
      draw(ctx, layer) {
        if (layer !== 'under') return;
        ctx.save();
        for (let ry = 0; ry < rows; ry++) {
          for (let cx = 0; cx < cols; cx++) {
            const o = cells[ry * cols + cx];
            const px = x0 + cx * cw, py = y0 + ry * ch;
            if (o >= 0) {
              ctx.fillStyle = teamColors[o];
              ctx.globalAlpha = 0.82;
              roundRectPath(ctx, px + 2, py + 2, cw - 4, ch - 4, 7);
              ctx.fill();
            } else {
              ctx.globalAlpha = 1;
              ctx.strokeStyle = 'rgba(255,255,255,0.06)';
              ctx.lineWidth = 1.5;
              roundRectPath(ctx, px + 2, py + 2, cw - 4, ch - 4, 7);
              ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      },
      counter: () => {
        const pa = Math.round((counts[0] / total) * 100);
        const pb = Math.round((counts[1] / total) * 100);
        return winner >= 0 ? `🏆 ${winner === 0 ? 'Kırmızı' : 'Mavi'} kazandı!` : `🔴 %${pa} · 🔵 %${pb}`;
      },
      done: () => winner >= 0,
    };
  },
};

// ================================================================ PLINKO
const plinko: ModeDef = {
  id: 'plinko', name: 'Plinko', icon: '🎰', category: 'yaris',
  desc: 'Toplar çivi tahtasından düşer, çarpanlı slotlara girer.',
  defaults: { gravity: 0.85, arenaShape: 'square', ballRadius: 17, duration: 30 },
  hide: ['gravity', 'arenaShape', 'children', 'maxBalls', 'ballSpeed', 'machineStyle'],
  fixedShape: 'square' as ArenaShape,
  create(sim: Sim): ModeInstance {
    const R = sim.arena.R;
    const pegs: { x: number; y: number }[] = [];
    const rows = 9;
    const y0 = CY - R * 0.58, spanY = R * 0.95;
    const spanX = R * 1.6;
    for (let r = 0; r < rows; r++) {
      const n = r % 2 === 0 ? 8 : 9;
      for (let c = 0; c < n; c++) {
        const x = CX - spanX / 2 + (c / (n - 1)) * spanX;
        pegs.push({ x, y: y0 + (r / (rows - 1)) * spanY });
      }
    }
    const mults = [2, 1, 3, 1, 10, 1, 3, 1, 2];
    const slotN = mults.length;
    const sx0 = CX - R * 0.88;
    const slotW = (R * 1.76) / slotN;
    const slotY = CY + R * 0.6;
    const dividers: Seg[] = [];
    for (let i = 0; i <= slotN; i++) {
      const x = sx0 + i * slotW;
      dividers.push({ ax: x, ay: slotY, bx: x, by: slotY + 150, nx: 1, ny: 0 });
    }
    const flash = new Float32Array(slotN);
    let score = 0, dropTimer = 0.4;
    return {
      noNormalize: true,
      constrain(b) {
        for (const p of pegs) {
          const dx = b.body.position.x - p.x, dy = b.body.position.y - p.y;
          const d = Math.hypot(dx, dy);
          const rr = b.r + 9;
          if (d < rr && d > 0.0001) {
            const nx = dx / d, ny = dy / d;
            Matter.Body.setPosition(b.body, { x: p.x + nx * rr, y: p.y + ny * rr });
            const v = b.body.velocity;
            const vn = v.x * nx + v.y * ny;
            if (vn < 0) {
              const jit = rngRange(sim.rng, -0.8, 0.8);
              Matter.Body.setVelocity(b.body, { x: v.x - 1.45 * vn * nx + jit, y: v.y - 1.45 * vn * ny });
            }
          }
        }
        for (const dv of dividers) {
          const q = closestOnSeg(b.body.position.x, b.body.position.y, dv);
          const dx = b.body.position.x - q.x, dy = b.body.position.y - q.y;
          const d = Math.hypot(dx, dy);
          if (d < b.r + 5 && d > 0.0001) {
            const nx = dx / d, ny = dy / d;
            Matter.Body.setPosition(b.body, { x: q.x + nx * (b.r + 5), y: q.y + ny * (b.r + 5) });
            const v = b.body.velocity;
            const vn = v.x * nx + v.y * ny;
            if (vn < 0) Matter.Body.setVelocity(b.body, { x: v.x - 1.4 * vn * nx, y: v.y - 1.4 * vn * ny });
          }
        }
      },
      update(dt) {
        flash.forEach((_, i) => { flash[i] = Math.max(0, flash[i] - dt * 1.8); });
        if (sim.burstAt < 0 && sim.winAt < 0) {
          dropTimer += dt;
          const interval = 0.82 / sim.settings.machineSpeed;
          if (dropTimer > interval && sim.balls.length < 14) {
            dropTimer = 0;
            sim.spawnBall(CX + rngRange(sim.rng, -70, 70), CY - R * 0.86, rngRange(sim.rng, -50, 50), 20, { invuln: 99 });
          }
        }
        for (let i = sim.balls.length - 1; i >= 0; i--) {
          const b = sim.balls[i];
          const v = b.body.velocity;
          const sp = Math.hypot(v.x, v.y);
          b.stuckT = sp < 0.3 ? (b.stuckT ?? 0) + dt : 0;
          if (b.stuckT > 1.2) {
            b.stuckT = 0;
            Matter.Body.setVelocity(b.body, { x: rngRange(sim.rng, -2.5, 2.5), y: -1.5 });
          }
          if (b.body.position.y > slotY + 46) {
            const idx = Math.max(0, Math.min(slotN - 1, Math.floor((b.body.position.x - sx0) / slotW)));
            score += mults[idx];
            flash[idx] = 1;
            sim.emit('drop', sx0 + (idx + 0.5) * slotW, slotY + 60, mults[idx] / 10);
            sim.spawnEffect(sx0 + (idx + 0.5) * slotW, slotY + 50, 'confetti', '#ffdd59', 0.7);
            sim.removeBall(b);
          }
        }
      },
      draw(ctx, layer) {
        if (layer !== 'under') return;
        ctx.save();
        for (const p of pegs) {
          ctx.fillStyle = '#5a6478';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 9, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.arc(p.x - 2.5, p.y - 2.5, 3, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = '#3a4150';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        for (const dv of dividers) {
          ctx.beginPath();
          ctx.moveTo(dv.ax, dv.ay);
          ctx.lineTo(dv.bx, dv.by);
          ctx.stroke();
        }
        ctx.font = '700 34px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < slotN; i++) {
          const x = sx0 + i * slotW;
          if (flash[i] > 0) {
            ctx.fillStyle = `rgba(255,221,89,${flash[i] * 0.4})`;
            roundRectPath(ctx, x + 4, slotY + 6, slotW - 8, 140, 8);
            ctx.fill();
          }
          ctx.fillStyle = mults[i] >= 10 ? '#ffdd59' : mults[i] >= 3 ? '#ffa94d' : '#9aa0ab';
          ctx.fillText(`×${mults[i]}`, x + slotW / 2, slotY + 78);
        }
        ctx.restore();
      },
      counter: () => `Skor: ${score}`,
    };
  },
};

// ================================================================ GLASS BREAK
const glass: ModeDef = {
  id: 'glass', name: 'Cam Kırma', icon: '🧊', category: 'kirilma',
  desc: 'Çelik toplar cam panelleri tuzla buz eder.',
  defaults: { gravity: 0.9, arenaShape: 'square', ballRadius: 24, duration: 30, effect: 'sparks', sound: 'glass' },
  hide: ['gravity', 'arenaShape', 'children', 'maxBalls', 'ballSpeed', 'palette', 'machineStyle'],
  fixedShape: 'square' as ArenaShape,
  create(sim: Sim): ModeInstance {
    const R = sim.arena.R;
    const pw = R * 1.02, ph = R * 1.32;
    const pcx = CX, pcy = CY - R * 0.08;
    const x0 = pcx - pw / 2, y0 = pcy - ph / 2, x1 = pcx + pw / 2, y1 = pcy + ph / 2;
    const floorY = CY + R * 0.92;
    interface Shard {
      pts: { x: number; y: number }[];
      cx: number; cy: number;
      released: boolean;
      body: Matter.Body | null;
      fade: number;
      age: number;
    }
    let shards: Shard[] = [];
    let panels = 0;
    let firstHit = -1;
    let launchTimer = 0.6;
    let launchSide = 0;

    const buildPanel = () => {
      shards = [];
      const rings = [0.15, 0.3, 0.47, 0.68, 0.95].map((f) => f * Math.max(pw, ph) * 0.62);
      const sectors = 12;
      const angles: number[] = [];
      for (let i = 0; i < sectors; i++) angles.push((i / sectors) * TAU + rngRange(sim.rng, -0.1, 0.1));
      for (let k = 0; k < rings.length; k++) {
        const rIn = k === 0 ? 0 : rings[k - 1];
        const rOut = rings[k];
        for (let i = 0; i < sectors; i++) {
          const a0 = angles[i], a1 = angles[(i + 1) % sectors] + (i === sectors - 1 ? TAU : 0);
          const raw = k === 0
            ? [{ x: pcx, y: pcy }, { x: pcx + Math.cos(a0) * rOut, y: pcy + Math.sin(a0) * rOut }, { x: pcx + Math.cos(a1) * rOut, y: pcy + Math.sin(a1) * rOut }]
            : [
              { x: pcx + Math.cos(a0) * rIn, y: pcy + Math.sin(a0) * rIn },
              { x: pcx + Math.cos(a0) * rOut, y: pcy + Math.sin(a0) * rOut },
              { x: pcx + Math.cos(a1) * rOut, y: pcy + Math.sin(a1) * rOut },
              { x: pcx + Math.cos(a1) * rIn, y: pcy + Math.sin(a1) * rIn },
            ];
          const pts = clipPolyRect(raw, x0, y0, x1, y1);
          if (pts.length < 3) continue;
          const c = polyCentroid(pts);
          shards.push({ pts, cx: c.x, cy: c.y, released: false, body: null, fade: 1, age: 0 });
        }
      }
      firstHit = -1;
    };
    buildPanel();

    const release = (bx: number, by: number, bvx: number, bvy: number) => {
      let n = 0;
      for (const sh of shards) {
        if (sh.released) continue;
        const d = Math.hypot(sh.cx - bx, sh.cy - by);
        if (d > 260) continue;
        sh.released = true;
        n++;
        const body = Matter.Bodies.fromVertices(sh.cx, sh.cy, [sh.pts], {
          density: 0.0009, frictionAir: 0.012, restitution: 0.25, friction: 0.3, label: 'shard',
        });
        if (!body) { sh.released = false; continue; }
        sh.body = body;
        const dx = sh.cx - bx, dy = sh.cy - by;
        const dd = Math.hypot(dx, dy) || 1;
        const sp = rngRange(sim.rng, 3.5, 9);
        Matter.Body.setVelocity(body, { x: (dx / dd) * sp + bvx * 0.22, y: (dy / dd) * sp + bvy * 0.22 });
        Matter.Body.setAngularVelocity(body, rngRange(sim.rng, -0.22, 0.22));
        Matter.Composite.add(sim.engine.world, body);
      }
      if (n > 0) {
        sim.emit('shatter', bx, by, 1);
        sim.slowmoT = 0.55;
        if (sim.settings.shake) sim.shake = Math.max(sim.shake, 0.5);
        sim.spawnEffect(bx, by, 'sparks', '#bfe3ff', 1.3);
        if (firstHit < 0) firstHit = sim.t;
      }
    };

    return {
      noNormalize: true,
      update(dt) {
        // Launch steel balls
        if (sim.burstAt < 0 && sim.winAt < 0) {
          launchTimer += dt;
          const interval = 2.3 / sim.settings.machineSpeed;
          if (launchTimer > interval) {
            launchTimer = 0;
            launchSide = 1 - launchSide;
            const sx = CX + (launchSide ? 1 : -1) * R * 0.78;
            const sy = CY + R * 0.86;
            const tx = pcx + rngRange(sim.rng, -pw * 0.25, pw * 0.25);
            const ty = pcy + rngRange(sim.rng, -ph * 0.2, ph * 0.2);
            const dx = tx - sx, dy = ty - sy;
            const d = Math.hypot(dx, dy) || 1;
            const sp = 1560;
            const b = sim.spawnBall(sx, sy, (dx / d) * sp, (dy / d) * sp, { r: sim.settings.ballRadius, invuln: 99 });
            if (b) { b.customColor = '#c8ccd4'; b.hitPanel = false; }
          }
        }
        // Impact detection
        for (const b of sim.balls) {
          if (b.hitPanel) continue;
          const { x, y } = b.body.position;
          if (x > x0 && x < x1 && y > y0 && y < y1) {
            b.hitPanel = true;
            release(x, y, b.body.velocity.x, b.body.velocity.y);
          }
        }
        // Shard lifecycle + floor
        let releasedCount = 0;
        for (let i = shards.length - 1; i >= 0; i--) {
          const sh = shards[i];
          if (!sh.released || !sh.body) continue;
          releasedCount++;
          sh.age += dt;
          const pos = sh.body.position;
          if (pos.y > floorY - 14) {
            Matter.Body.setPosition(sh.body, { x: pos.x, y: floorY - 14 });
            const v = sh.body.velocity;
            Matter.Body.setVelocity(sh.body, { x: v.x * 0.7, y: -Math.abs(v.y) * 0.22 });
            Matter.Body.setAngularVelocity(sh.body, sh.body.angularVelocity * 0.6);
          }
          if (pos.x < x0 - 200 || pos.x > x1 + 200) {
            Matter.Body.setPosition(sh.body, { x: Math.max(x0 - 200, Math.min(x1 + 200, pos.x)), y: pos.y });
          }
          if (sh.age > 2.3) {
            sh.fade -= dt * 1.6;
            if (sh.fade <= 0) {
              Matter.Composite.remove(sim.engine.world, sh.body);
              sh.body = null;
              shards.splice(i, 1);
            }
          }
        }
        // Panel reset
        const total = shards.length || 1;
        if (releasedCount / total > 0.62 || (firstHit >= 0 && sim.t - firstHit > 3.6)) {
          for (const sh of shards) if (sh.body) Matter.Composite.remove(sim.engine.world, sh.body);
          panels++;
          buildPanel();
        }
        // Old balls cleanup
        for (let i = sim.balls.length - 1; i >= 0; i--) {
          const b = sim.balls[i];
          if (sim.t - b.born > 5.5) sim.removeBall(b);
        }
      },
      draw(ctx, layer) {
        if (layer !== 'under') return;
        ctx.save();
        // Frame
        ctx.strokeStyle = '#4a5468';
        ctx.lineWidth = 14;
        roundRectPath(ctx, x0 - 10, y0 - 10, pw + 20, ph + 20, 10);
        ctx.stroke();
        // Shards
        for (const sh of shards) {
          ctx.globalAlpha = 0.16 * sh.fade + 0.05;
          ctx.fillStyle = '#bfe3ff';
          ctx.beginPath();
          if (sh.released && sh.body) {
            const vs = sh.body.vertices;
            ctx.moveTo(vs[0].x, vs[0].y);
            for (let i = 1; i < vs.length; i++) ctx.lineTo(vs[i].x, vs[i].y);
          } else {
            ctx.moveTo(sh.pts[0].x, sh.pts[0].y);
            for (let i = 1; i < sh.pts.length; i++) ctx.lineTo(sh.pts[i].x, sh.pts[i].y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 0.4 * sh.fade;
          ctx.strokeStyle = '#dff1ff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      },
      counter: () => `Panel ${panels + 1}`,
    };
  },
};

// ================================================================ registry
export const MODE_LIST: ModeDef[] = [cpress, bigpress, quad, hooks, shredder, rings, multiply, race, paint, plinko, glass];
export const MODES: Record<ModeId, ModeDef> = Object.fromEntries(MODE_LIST.map((m) => [m.id, m])) as Record<ModeId, ModeDef>;
