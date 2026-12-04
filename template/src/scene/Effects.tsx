// Photorealistic Physical Cutting Effects:
// 1) Natural Juice / Moisture Sheen on the oiled wood board (authentic color from the food's real flesh/juice,
//    or subtle oil/crumb sheen for dry foods like bread & chocolate).
// 2) Authentic Micro-Droplets & Crumb Flecks flying off the blade impact (100% real food colors, zero neon/rainbow!).

import * as THREE from "three";
import { useMemo } from "react";
import { Food, foodBounds } from "../engine/foods";
import { rng } from "../engine/voxels";

let cachedSplatterTex = new Map<string, THREE.Texture>();
let cachedSteamTex: THREE.Texture | null = null;

export function getSteamPuffTexture(): THREE.Texture {
  if (cachedSteamTex) return cachedSteamTex;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  const rad = g.createRadialGradient(128, 128, 8, 128, 128, 120);
  rad.addColorStop(0, "rgba(255, 252, 246, 0.42)");
  rad.addColorStop(0.45, "rgba(250, 246, 240, 0.16)");
  rad.addColorStop(1, "rgba(255, 255, 255, 0)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cachedSteamTex = t;
  return t;
}

export function pickJuiceColor(food: Food): string {
  // Use real natural flesh/inner color of the food
  const p = food.parts[Math.min(1, food.parts.length - 1)] ?? food.parts[0];
  return p.inner;
}

export function makeJuiceTexture(food: Food, seed: number): THREE.Texture {
  const colorHex = pickJuiceColor(food);
  const isJuicy = food.sfx === "juicy" || food.sfx === "crisp";
  const key = `real-juice-${food.key}-${colorHex}-${seed}`;
  const hit = cachedSplatterTex.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(seed * 97 + 13);

  g.clearRect(0, 0, 512, 512);

  if (isJuicy) {
    // Subtle translucent wet juice glaze on the cutting board
    const rad = g.createRadialGradient(256, 256, 15, 256, 256, 175);
    rad.addColorStop(0, `${colorHex}78`);
    rad.addColorStop(0.55, `${colorHex}33`);
    rad.addColorStop(1, `${colorHex}00`);
    g.fillStyle = rad;
    g.beginPath();
    g.arc(256, 256, 175, 0, Math.PI * 2);
    g.fill();

    // Fine realistic juice droplets scattered around the cut zone
    for (let i = 0; i < 48; i++) {
      const ang = r() * Math.PI * 2;
      const dist = 55 + r() * 165;
      const dx = 256 + Math.cos(ang) * dist;
      const dy = 256 + Math.sin(ang) * dist;
      const dr = 2.2 + r() * 8.5;
      g.fillStyle = colorHex;
      g.globalAlpha = 0.28 + r() * 0.35;
      g.beginPath();
      g.ellipse(dx, dy, dr, dr * (0.72 + r() * 0.45), ang, 0, Math.PI * 2);
      g.fill();

      // Tiny wet specular pinpoint on each droplet
      g.fillStyle = "#ffffff";
      g.globalAlpha = 0.22 + r() * 0.25;
      g.beginPath();
      g.arc(dx - dr * 0.25, dy - dr * 0.25, Math.max(0.8, dr * 0.24), 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Dry/crunchy/soft foods (bread, chocolate, steak, cheese): natural dark board moisture & fine crumbs
    const rad = g.createRadialGradient(256, 256, 10, 256, 256, 150);
    rad.addColorStop(0, "rgba(18, 10, 5, 0.32)");
    rad.addColorStop(1, "rgba(18, 10, 5, 0)");
    g.fillStyle = rad;
    g.beginPath();
    g.arc(256, 256, 150, 0, Math.PI * 2);
    g.fill();

    // Fine organic crumbs matching skin & inner colors
    const c1 = food.parts[0].skin;
    const c2 = pickJuiceColor(food);
    for (let i = 0; i < 65; i++) {
      const ang = r() * Math.PI * 2;
      const dist = 45 + r() * 165;
      g.fillStyle = r() > 0.5 ? c1 : c2;
      g.globalAlpha = 0.55 + r() * 0.35;
      const sz = 1.5 + r() * 3.8;
      g.fillRect(256 + Math.cos(ang) * dist, 256 + Math.sin(ang) * dist, sz, sz * (0.7 + r() * 0.6));
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSplatterTex.set(key, tex);
  return tex;
}

/** React Three Fiber component: renders authentic wet juice sheen + natural flying food micro-droplets/crumbs */
export function ImpactEffects({
  food,
  seed,
  simT = 0,
  cutProgress,
  pulseIntensity,
  hitX,
  hitZ,
  enableJuice,
  enableSparks,
  enableSteam = true,
}: {
  food: Food;
  seed: number;
  simT?: number;
  cutProgress: number;
  pulseIntensity: number;
  hitX: number;
  hitZ: number;
  enableJuice: boolean;
  enableSparks: boolean;
  enableSteam?: boolean;
}) {
  const b = useMemo(() => foodBounds(food), [food]);
  const juiceTex = useMemo(() => makeJuiceTexture(food, seed), [food, seed]);
  const steamTex = useMemo(() => getSteamPuffTexture(), []);
  const isJuicy = food.sfx === "juicy" || food.sfx === "crisp";
  const isHot = !!food.hot;

  const droplets = useMemo(() => {
    const r = rng(seed + 503);
    const naturalColors = food.parts.flatMap((p) => [p.skin, p.inner]);
    return Array.from({ length: 14 }, (_, i) => ({
      ang: (i / 14) * Math.PI * 2 + (r() - 0.5) * 0.35,
      lift: 0.08 + r() * 0.22,
      speed: 0.20 + r() * 0.34,
      color: naturalColors[i % naturalColors.length],
    }));
  }, [food, seed]);

  const steamWisps = useMemo(() => {
    const r = rng(seed + 881);
    return Array.from({ length: 7 }, (_, i) => ({
      x0: (r() - 0.5) * b.size[0] * 0.65,
      z0: (r() - 0.5) * b.size[2] * 0.55,
      phase: i / 7 + r() * 0.15,
      sway: (r() - 0.5) * 0.22,
      size: 0.38 + r() * 0.32,
    }));
  }, [b, seed]);

  const poolScale = 0.30 + 0.85 * Math.min(1, cutProgress * 1.15);
  const expand = 1 - pulseIntensity;

  return (
    <group>
      {enableJuice && cutProgress > 0.01 && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.0016, 0.05]}
          scale={[b.size[0] * 1.32 * poolScale, b.size[2] * 1.40 * poolScale, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <meshPhysicalMaterial
            map={juiceTex}
            transparent
            opacity={Math.min(0.62, 0.14 + cutProgress * 0.46)}
            roughness={isJuicy ? 0.34 : 0.72}
            clearcoat={isJuicy ? 0.25 : 0.04}
            clearcoatRoughness={0.35}
            envMapIntensity={0.45}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Volumetric Rising Steam for Hot Foods (Wagyu Steak, Burger, Fresh Sourdough, Soft-Boiled Egg, Donut) */}
      {enableSteam && isHot && (
        <group>
          {steamWisps.map((w, idx) => {
            const life = (simT * 0.38 + w.phase) % 1;
            const op = Math.sin(life * Math.PI) * (0.20 + cutProgress * 0.24);
            const sc = w.size * (0.65 + life * 1.15);
            return (
              <sprite
                key={idx}
                position={[
                  w.x0 + Math.sin(simT * 1.4 + idx) * 0.06 + w.sway * life,
                  b.max[1] * 0.65 + life * 0.95,
                  w.z0,
                ]}
                scale={[sc, sc * 1.25, 1]}
              >
                <spriteMaterial map={steamTex} transparent opacity={op} depthWrite={false} />
              </sprite>
            );
          })}
        </group>
      )}

      {/* Fine Aerosol Juice Mist Burst on Juicy/Crisp Knife Impacts */}
      {enableSteam && isJuicy && pulseIntensity > 0.08 && (
        <sprite
          position={[hitX * b.size[0], b.max[1] * 0.52 + expand * 0.16, hitZ * b.size[2]]}
          scale={[0.26 + expand * 0.32, 0.22 + expand * 0.28, 1]}
        >
          <spriteMaterial map={steamTex} color={pickJuiceColor(food)} transparent opacity={pulseIntensity * 0.14} depthWrite={false} />
        </sprite>
      )}

      {/* Natural food micro-droplets / crumbs flying off the blade cut */}
      {enableSparks && pulseIntensity > 0.04 && (
        <group position={[hitX * b.size[0], 0.03, hitZ * b.size[2]]}>
          {droplets.map((sp, idx) => {
            const dist = expand * sp.speed;
            const px = Math.cos(sp.ang) * dist;
            const pz = Math.sin(sp.ang) * dist;
            const py = Math.max(0.004, sp.lift * 4 * expand * (1 - expand));
            const sc = Math.max(0.001, 0.016 * (0.4 + 0.6 * pulseIntensity));
            return (
              <mesh key={idx} position={[px, py, pz]} scale={[sc, sc, sc]} rotation={[expand * 3, expand * 2, 0]}>
                {isJuicy ? <sphereGeometry args={[0.65, 8, 8]} /> : <boxGeometry args={[1, 0.8, 1]} />}
                <meshPhysicalMaterial
                  color={sp.color}
                  roughness={isJuicy ? 0.38 : 0.68}
                  clearcoat={isJuicy ? 0.18 : 0}
                  envMapIntensity={0.5}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}
