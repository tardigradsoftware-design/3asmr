// Pure canvas drawing helpers for machines (no DOM access — safe to import anywhere).
import { MACHINE_STYLES } from './settings';
import type { MachineStyle } from './types';

export function roundRectPath(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function styleColors(style: MachineStyle, accent: string) {
  const st = MACHINE_STYLES[style];
  return { a: st.a, b: st.b, edge: style === 'neon' ? accent : st.edge };
}

export function drawRam(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, angle: number,
  style: MachineStyle, accent: string, glow: boolean,
): void {
  const { a, b, edge } = styleColors(style, accent);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, b);
  g.addColorStop(0.45, a);
  g.addColorStop(1, b);
  if (glow && style === 'neon') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 26;
  }
  roundRectPath(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.85;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Face highlight strips
  ctx.fillStyle = edge;
  ctx.globalAlpha = 0.5;
  roundRectPath(ctx, -w / 2 + 5, -h / 2 + 10, 6, h - 20, 3);
  ctx.fill();
  roundRectPath(ctx, w / 2 - 11, -h / 2 + 10, 6, h - 20, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Bolts
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const bx = w / 2 - 22;
  for (const sy of [-h / 2 + 26, h / 2 - 26]) {
    for (const sx of [-bx, bx]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRod(
  ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, thick: number,
): void {
  ctx.save();
  ctx.strokeStyle = '#3a4150';
  ctx.lineWidth = thick;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = thick * 0.35;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

export function drawHook(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[], thick: number,
  style: MachineStyle, accent: string, glow: boolean,
): void {
  const { a, b, edge } = styleColors(style, accent);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (glow && style === 'neon') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
  }
  const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.strokeStyle = g;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = thick * 0.3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawHub(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
  style: MachineStyle, accent: string,
): void {
  const { a, b, edge } = styleColors(style, accent);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.8;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawGear(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, teeth: number,
  style: MachineStyle, accent: string, glow: boolean,
): void {
  const { a, b, edge } = styleColors(style, accent);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (glow && style === 'neon') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
  }
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.beginPath();
  const inner = r * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2;
    const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
    const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
    ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
    ctx.lineTo(Math.cos(a3) * inner, Math.sin(a3) * inner);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = edge;
  ctx.globalAlpha = 0.75;
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Hub
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = edge;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawWheel(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, accent: string, glow: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  // Tire
  ctx.fillStyle = '#181c24';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = r * 0.16;
  ctx.strokeStyle = '#2c3340';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.stroke();
  // Treads
  ctx.save();
  ctx.rotate(rot);
  ctx.strokeStyle = '#454e60';
  ctx.lineWidth = r * 0.07;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97);
    ctx.stroke();
  }
  // Hub + spokes
  const g = ctx.createRadialGradient(-r * 0.1, -r * 0.1, r * 0.05, 0, 0, r * 0.55);
  g.addColorStop(0, '#e7ecf5');
  g.addColorStop(1, '#8a94a6');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3340';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (glow) {
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
