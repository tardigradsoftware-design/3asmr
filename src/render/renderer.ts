import { W, H, CX, CY, type Ball, type Particle } from '../core/types';
import type { Sim } from '../core/sim';
import { PALETTES, BGS } from '../core/settings';
import { roundRectPath } from '../core/draw';

const TAU = Math.PI * 2;
const SS = 2; // sprite supersampling

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mix(hex: string, target: number, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  const m = (c: number) => Math.round(c + (target - c) * amt);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export class SpriteCache {
  private map = new Map<string, HTMLCanvasElement>();
  photoImg: HTMLImageElement | null = null;
  photoVersion = 0;

  loadPhoto(dataUrl: string | null): void {
    this.photoVersion++;
    this.map.clear();
    if (!dataUrl) { this.photoImg = null; return; }
    const img = new Image();
    img.onload = () => {
      this.photoImg = img;
      this.photoVersion++;
      this.map.clear();
    };
    img.onerror = () => { this.photoImg = null; };
    img.src = dataUrl;
  }

  ball(style: string, color: string, r: number): HTMLCanvasElement {
    const hasPhoto = !!this.photoImg;
    const key = `${style}|${color}|${Math.round(r)}|${hasPhoto ? this.photoVersion : 0}`;
    const hit = this.map.get(key);
    if (hit) return hit;
    if (this.map.size > 620) this.map.clear();

    const pad = style === 'neon' && !hasPhoto ? r * 0.95 : 3;
    const size = Math.ceil((r + pad) * 2 * SS);
    const cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d')!;
    const c = size / 2;
    const rr = r * SS;

    if (hasPhoto) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, rr, 0, TAU);
      ctx.clip();
      const img = this.photoImg!;
      const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
      const scale = Math.max((rr * 2) / iw, (rr * 2) / ih);
      ctx.drawImage(img, c - (iw * scale) / 2, c - (ih * scale) / 2, iw * scale, ih * scale);
      const gloss = ctx.createRadialGradient(c - rr * 0.4, c - rr * 0.45, rr * 0.1, c, c, rr * 1.2);
      gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
      gloss.addColorStop(0.5, 'rgba(255,255,255,0.05)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = gloss;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      ctx.lineWidth = Math.max(2, rr * 0.09);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(c, c, rr - ctx.lineWidth / 2, 0, TAU);
      ctx.stroke();
    } else if (style === 'glossy') {
      const g = ctx.createRadialGradient(c - rr * 0.35, c - rr * 0.4, rr * 0.08, c, c, rr * 1.05);
      g.addColorStop(0, mix(color, 255, 0.6));
      g.addColorStop(0.55, color);
      g.addColorStop(1, mix(color, 0, 0.38));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c, c, rr, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(c - rr * 0.36, c - rr * 0.42, rr * 0.26, rr * 0.15, -0.65, 0, TAU);
      ctx.fill();
    } else if (style === 'neon') {
      const glow = ctx.createRadialGradient(c, c, rr * 0.5, c, c, rr + pad * SS);
      glow.addColorStop(0, rgba(color, 0.5));
      glow.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(c, c, rr + pad * SS, 0, TAU); ctx.fill();
      const core = ctx.createRadialGradient(c, c, 0, c, c, rr);
      core.addColorStop(0, mix(color, 255, 0.75));
      core.addColorStop(0.65, color);
      core.addColorStop(1, mix(color, 0, 0.15));
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(c, c, rr, 0, TAU); ctx.fill();
    } else if (style === 'glass') {
      ctx.fillStyle = rgba(color, 0.26);
      ctx.beginPath(); ctx.arc(c, c, rr, 0, TAU); ctx.fill();
      ctx.lineWidth = rr * 0.13;
      ctx.strokeStyle = rgba(mix(color, 255, 0.5).startsWith('rgb') ? color : color, 0.9);
      ctx.strokeStyle = rgba(color, 0.9);
      ctx.beginPath(); ctx.arc(c, c, rr - ctx.lineWidth / 2, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = rr * 0.1;
      ctx.beginPath(); ctx.arc(c, c, rr * 0.74, -2.5, -1.35); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(c + rr * 0.34, c + rr * 0.3, rr * 0.08, 0, TAU); ctx.fill();
    } else if (style === 'matte') {
      const g = ctx.createRadialGradient(c, c - rr * 0.35, rr * 0.1, c, c, rr * 1.1);
      g.addColorStop(0, mix(color, 255, 0.28));
      g.addColorStop(0.6, color);
      g.addColorStop(1, mix(color, 0, 0.28));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c, c, rr, 0, TAU); ctx.fill();
    } else { // pixel
      const tiny = document.createElement('canvas');
      tiny.width = 13; tiny.height = 13;
      const tc = tiny.getContext('2d')!;
      tc.fillStyle = color;
      tc.beginPath(); tc.arc(6.5, 6.5, 5.4, 0, TAU); tc.fill();
      tc.fillStyle = 'rgba(255,255,255,0.55)';
      tc.fillRect(4, 3, 2, 2);
      tc.fillStyle = 'rgba(0,0,0,0.3)';
      tc.beginPath(); tc.arc(6.5, 7.5, 5.2, 0.3, Math.PI - 0.3); tc.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny, c - rr, c - rr, rr * 2, rr * 2);
    }
    this.map.set(key, cv);
    return cv;
  }
}

export class Renderer {
  sprites = new SpriteCache();
  private carbonPattern: CanvasPattern | null = null;

  render(ctx: CanvasRenderingContext2D, sim: Sim, widthPx: number): void {
    const s = sim.settings;
    const scale = widthPx / W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    // ---- background
    const bg = BGS[s.bg];
    const lg = ctx.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, bg.top);
    lg.addColorStop(1, bg.bottom);
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(CX, CY, 100, CX, CY, 900);
    rg.addColorStop(0, bg.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    if (s.bg === 'carbon') {
      if (!this.carbonPattern) {
        const p = document.createElement('canvas');
        p.width = 56; p.height = 56;
        const pc = p.getContext('2d')!;
        pc.fillStyle = 'rgba(255,255,255,0.045)';
        pc.beginPath(); pc.arc(28, 28, 1.6, 0, TAU); pc.fill();
        this.carbonPattern = ctx.createPattern(p, 'repeat');
      }
      if (this.carbonPattern) {
        ctx.fillStyle = this.carbonPattern;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ---- camera shake (deterministic from t)
    ctx.save();
    if (sim.shake > 0.01 && s.shake) {
      ctx.translate(Math.sin(sim.t * 71) * sim.shake * 15, Math.cos(sim.t * 53) * sim.shake * 15);
    }

    // ---- arena
    this.drawArena(ctx, sim);

    // ---- mode under-layer
    sim.mode.draw?.(ctx, 'under');

    // ---- balls
    const pal = PALETTES[s.palette];
    for (const b of sim.balls) {
      const color = b.customColor ?? pal[b.colorIdx % pal.length];
      const { x, y } = b.body.position;
      if (s.trails) {
        const dx = x - b.px, dy = y - b.py;
        if (dx * dx + dy * dy > 4) {
          ctx.strokeStyle = rgba(color, 0.32);
          ctx.lineWidth = b.r * 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(b.px, b.py);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
      const spr = this.sprites.ball(s.ballStyle, color, b.r);
      const dw = spr.width / SS;
      ctx.drawImage(spr, x - dw / 2, y - dw / 2, dw, dw);
    }

    // ---- mode over-layer
    sim.mode.draw?.(ctx, 'over');

    // ---- particles
    this.drawParticles(ctx, sim.particles);

    ctx.restore();

    // ---- overlays
    if (sim.flash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${sim.flash * 0.42})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (s.title) {
      let fs = 64;
      ctx.font = `700 ${fs}px system-ui, sans-serif`;
      const w = ctx.measureText(s.title).width;
      if (w > 940) { fs = Math.floor(fs * (940 / w)); ctx.font = `700 ${fs}px system-ui, sans-serif`; }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(s.title, CX, 150);
      ctx.shadowBlur = 0;
    }
    if (s.counter) {
      const text = sim.counterText();
      ctx.font = '600 42px system-ui, sans-serif';
      const tw = ctx.measureText(text).width;
      const pw = tw + 64;
      ctx.fillStyle = 'rgba(8,10,16,0.55)';
      roundRectPath(ctx, CX - pw / 2, H - 208, pw, 82, 41);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, CX, H - 167);
      // progress bar
      ctx.fillStyle = rgba(s.accent, 0.85);
      const prog = Math.min(1, sim.t / s.duration);
      roundRectPath(ctx, 0, H - 9, W * prog, 9, 4);
      ctx.fill();
    }
    if (s.watermark) {
      ctx.font = '600 29px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('3ASMR', W - 38, H - 38);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  private drawArena(ctx: CanvasRenderingContext2D, sim: Sim): void {
    const a = sim.arena;
    const s = sim.settings;
    ctx.save();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    if (s.glow) {
      ctx.shadowColor = s.accent;
      ctx.shadowBlur = 22;
      ctx.strokeStyle = rgba(s.accent, 0.5);
    }
    ctx.beginPath();
    if (a.isCircle) {
      ctx.arc(a.cx, a.cy, a.R, 0, TAU);
    } else {
      ctx.moveTo(a.points[0].x, a.points[0].y);
      for (let i = 1; i < a.points.length; i++) ctx.lineTo(a.points[i].x, a.points[i].y);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, parts: Particle[]): void {
    for (const p of parts) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.kind === 'spark') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'bubble') {
        ctx.save();
        ctx.globalAlpha = a * 0.75;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.2, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ring') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 + 6 * a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
