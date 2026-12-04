// Photorealistic procedural PBR textures (albedo + bump/normal detail + roughness cues)
// Zero cartoon/rainbow colors: authentic end-grain walnut, oiled teak, acacia burl,
// honed natural stone countertops, and architectural studio wall with subtle brushed-metal brand sign.

import * as THREE from "three";
import { rng } from "../engine/voxels";
import type { StudioVariant } from "../engine/studio";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function tex(c: HTMLCanvasElement, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}

const memo = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  let t = memo.get(key);
  if (!t) {
    t = make();
    memo.set(key, t);
  }
  return t;
}

/** Realistic oiled hardwood / butcher-block cutting board diffuse + bump map pair. */
export function customBoardTextures(variant: StudioVariant): { map: THREE.Texture; bumpMap: THREE.Texture } {
  const { boardStyle, theme, seed } = variant;
  const base = theme.board.base;
  const grain = theme.board.grain;

  const map = cached(`real-board-map-${boardStyle}-${base}-${grain}-${seed}`, () => {
    const [c, g] = canvas(1024, 1024);
    const r = rng(seed + 19);
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);

    if (boardStyle === "walnut-endgrain" || boardStyle === "maple-butcher") {
      // Authentic staggered end-grain butcher block bricks with fine wood pores & growth rings
      const rows = 7;
      const cols = 5;
      const rh = 1024 / rows;
      const cw = 1024 / cols;
      for (let iy = 0; iy < rows; iy++) {
        const xOff = (iy % 2) * (cw * 0.45);
        for (let ix = -1; ix <= cols; ix++) {
          const bx = ix * cw + xOff;
          const by = iy * rh;
          g.save();
          g.beginPath();
          g.rect(bx + 1, by + 1, cw - 2, rh - 2);
          g.clip();

          // Natural block-to-block tone variation
          g.fillStyle = r() > 0.48 ? base : grain;
          g.globalAlpha = 0.08 + r() * 0.24;
          g.fillRect(bx, by, cw, rh);

          // Concentric organic end-grain rings
          const cx = bx + cw * (0.2 + r() * 0.6);
          const cy = by + rh * (-0.2 + r() * 1.4);
          g.strokeStyle = grain;
          for (let rad = 8; rad < cw * 1.3; rad += 5 + r() * 5) {
            g.globalAlpha = 0.07 + r() * 0.14;
            g.lineWidth = 0.9 + r() * 1.4;
            g.beginPath();
            g.ellipse(cx, cy, rad, rad * (0.75 + r() * 0.35), (r() - 0.5) * 0.2, 0, Math.PI * 2);
            g.stroke();
          }
          g.restore();
        }
      }
      // Subtle glue-line joints
      g.strokeStyle = "rgba(18,10,5,0.28)";
      g.lineWidth = 1.5;
      for (let iy = 1; iy < rows; iy++) {
        g.beginPath(); g.moveTo(0, iy * rh); g.lineTo(1024, iy * rh); g.stroke();
      }
    } else {
      // Long wide-plank oiled hardwood (teak, acacia, smoked oak) with realistic cathedral grain
      const planks = boardStyle === "teak-plank" ? 6 : 4;
      const ph = 1024 / planks;
      for (let p = 0; p < planks; p++) {
        const py = p * ph;
        g.save();
        g.beginPath();
        g.rect(0, py, 1024, ph);
        g.clip();

        g.fillStyle = p % 2 === 0 ? base : grain;
        g.globalAlpha = 0.06 + r() * 0.16;
        g.fillRect(0, py, 1024, ph);

        // Fine longitudinal wood fibers
        for (let i = 0; i < 160; i++) {
          const y0 = py + r() * ph;
          g.strokeStyle = grain;
          g.globalAlpha = 0.06 + r() * 0.2;
          g.lineWidth = 0.6 + r() * 2.0;
          g.beginPath();
          let yy = y0;
          g.moveTo(0, yy);
          const freq = 0.004 + r() * 0.006;
          const amp = boardStyle === "acacia-burl" ? 4.5 : 1.8;
          const phase = r() * 10;
          for (let x = 0; x <= 1024; x += 32) {
            yy += Math.sin(x * freq + phase) * amp * 0.25 + (r() - 0.5) * 1.4;
            g.lineTo(x, yy);
          }
          g.stroke();
        }
        g.restore();

        if (p > 0) {
          g.strokeStyle = "rgba(15,9,4,0.32)";
          g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(0, py); g.lineTo(1024, py); g.stroke();
        }
      }
    }

    // Authentic subtle knife-wear micro-scratches in the center cutting zone + warm oil vignette
    g.strokeStyle = "rgba(255,245,230,0.055)";
    for (let i = 0; i < 85; i++) {
      const sx = 280 + r() * 464;
      const sy = 280 + r() * 464;
      const len = 18 + r() * 55;
      const ang = (r() - 0.5) * 0.35 + Math.PI / 2;
      g.lineWidth = 0.6 + r() * 0.8;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      g.stroke();
    }

    // Carved perimeter juice groove (routed wood channel)
    g.save();
    g.strokeStyle = "rgba(18, 9, 4, 0.42)";
    g.lineWidth = 14;
    g.beginPath();
    g.roundRect(48, 48, 1024 - 96, 1024 - 96, 28);
    g.stroke();
    g.strokeStyle = "rgba(255, 235, 210, 0.09)";
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(55, 55, 1024 - 110, 1024 - 110, 24);
    g.stroke();
    g.restore();

    // Subtle darkened oiled edges
    const vig = g.createRadialGradient(512, 512, 220, 512, 512, 700);
    vig.addColorStop(0, "rgba(255,240,220,0.04)");
    vig.addColorStop(1, "rgba(12,6,2,0.26)");
    g.fillStyle = vig;
    g.fillRect(0, 0, 1024, 1024);

    const t = tex(c, 1, true);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

  const bumpMap = cached(`real-board-bump-${boardStyle}-${seed}`, () => {
    const [c, g] = canvas(512, 512);
    const r = rng(seed + 77);
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 360; i++) {
      g.strokeStyle = r() > 0.5 ? "#969696" : "#6a6a6a";
      g.globalAlpha = 0.25;
      g.lineWidth = 0.8 + r() * 1.4;
      const y = r() * 512;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y + (r() - 0.5) * 6);
      g.stroke();
    }
    // Deep routed juice groove in bump map
    g.globalAlpha = 1;
    g.strokeStyle = "#282828";
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(24, 24, 512 - 48, 512 - 48, 14);
    g.stroke();

    const t = tex(c, 1, false);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });

  return { map, bumpMap };
}

/** Honed natural stone / travertine / slate countertop with realistic veining & micro-pitting. */
export function stoneTexture(base: string, speck: string, crack: string, seed = 5) {
  return cached(`real-stone-${base}-${speck}-${crack}-${seed}`, () => {
    const [c, g] = canvas(1024, 1024);
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 1024);

    // Soft mineral clouds
    for (let i = 0; i < 85; i++) {
      const x = r() * 1024, y = r() * 1024, rad = 45 + r() * 180;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, r() > 0.5 ? speck : crack);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.04 + r() * 0.06;
      g.fillStyle = grd;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Fine mineral grain
    for (let i = 0; i < 6500; i++) {
      g.globalAlpha = 0.12 + r() * 0.28;
      g.fillStyle = r() > 0.4 ? speck : crack;
      const s = 0.7 + r() * 1.6;
      g.fillRect(r() * 1024, r() * 1024, s, s);
    }

    // Natural marble/slate hairline veins
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = i % 2 === 0 ? speck : crack;
      g.globalAlpha = 0.16 + r() * 0.22;
      g.lineWidth = 0.7 + r() * 1.5;
      g.beginPath();
      let x = r() * 1024, y = r() * 1024, a = r() * Math.PI * 2;
      g.moveTo(x, y);
      for (let k = 0; k < 34; k++) {
        a += (r() - 0.5) * 0.65;
        x += Math.cos(a) * 22;
        y += Math.sin(a) * 22;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    return tex(c, 2, true);
  });
}

/** Realistic out-of-focus studio back-wall (Venetian plaster, fluted oak, microcement)
 *  with an understated, architectural brushed-brass/engraved studio plaque for the brand! */
export function brandedWallTexture(variant: StudioVariant) {
  const { theme, wallStyle, brand, accentHex, seed } = variant;
  const base = theme.wall.base;
  const mottle = theme.wall.mottle;

  return cached(`real-wall-${base}-${mottle}-${wallStyle}-${brand}-${seed}`, () => {
    const [c, g] = canvas(2048, 1024);
    const r = rng(seed + 41);

    g.fillStyle = base;
    g.fillRect(0, 0, 2048, 1024);

    // Organic plaster / stone depth mottling
    for (let i = 0; i < 160; i++) {
      const x = r() * 2048, y = r() * 1024, rad = 60 + r() * 240;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, mottle);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.22 + r() * 0.35;
      g.fillStyle = grd;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.globalAlpha = 1;

    if (wallStyle === "fluted-oak") {
      // Warm architectural vertical wood acoustic slats in soft background focus
      for (let x = 0; x < 2048; x += 36) {
        g.fillStyle = "rgba(255, 225, 190, 0.045)";
        g.fillRect(x, 0, 22, 1024);
        g.fillStyle = "rgba(0, 0, 0, 0.32)";
        g.fillRect(x + 22, 0, 14, 1024);
      }
    } else if (wallStyle === "travertine-slab") {
      g.strokeStyle = "rgba(0, 0, 0, 0.24)";
      g.lineWidth = 3;
      for (let x = 512; x < 2048; x += 512) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke();
      }
      g.beginPath(); g.moveTo(0, 512); g.lineTo(2048, 512); g.stroke();
    }

    // Warm studio practical light pool cast onto the lower-middle back wall
    const spotX = 1024;
    const spotY = 600;
    const pool = g.createRadialGradient(spotX, spotY, 40, spotX, spotY, 760);
    pool.addColorStop(0, "rgba(255, 234, 205, 0.20)");
    pool.addColorStop(0.55, "rgba(255, 225, 190, 0.05)");
    pool.addColorStop(1, "rgba(0, 0, 0, 0.48)");
    g.fillStyle = pool;
    g.fillRect(0, 0, 2048, 1024);

    // Architectural engraved matte-slate & brushed-brass wall sign (zero neon, 100% realistic)
    if (brand) {
      const pw = 660;
      const ph = 98;
      const px = spotX - pw / 2;
      const py = 560 - ph / 2;

      // Realistic soft wall shadow under mounted plate
      g.save();
      g.shadowColor = "rgba(0, 0, 0, 0.65)";
      g.shadowBlur = 22;
      g.shadowOffsetY = 10;
      g.fillStyle = "#181615";
      g.beginPath();
      g.roundRect(px, py, pw, ph, 8);
      g.fill();
      g.restore();

      // Subtle hairline brushed-brass bevel border
      g.strokeStyle = `${accentHex}88`;
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(px + 3, py + 3, pw - 6, ph - 6, 6);
      g.stroke();

      // Brushed brass mounting pins on left & right
      for (const mx of [px + 24, px + pw - 24]) {
        g.fillStyle = accentHex;
        g.beginPath();
        g.arc(mx, 560, 4.5, 0, Math.PI * 2);
        g.fill();
      }

      // Clean architectural engraved metallic lettering
      g.save();
      g.font = "700 44px system-ui, -apple-system, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "rgba(0,0,0,0.7)";
      g.fillText(brand.toUpperCase(), spotX, 560 + 2);
      g.fillStyle = accentHex;
      g.fillText(brand.toUpperCase(), spotX, 560);
      g.restore();
    }

    const t = tex(c, 1, true);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  });
}
