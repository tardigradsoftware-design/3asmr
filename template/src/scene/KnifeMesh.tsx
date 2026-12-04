// Forged Damascus Steel Knife + Authentic Wet Blade Residue (Feature #4)
// As the knife cuts through juicy fruit, chocolate, or steak, a subtle glossy natural stain
// accumulates along the lower cutting bevel of the blade and resets cleanly each round!

import * as THREE from "three";
import { useMemo } from "react";
import { Knife } from "../engine/knives";
import { Pose } from "../engine/knifePath";

export function bladeShape(k: Knife) {
  const L = k.length;
  const h = k.height;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  if (k.tip === "square") {
    s.lineTo(L, 0);
    s.lineTo(L, h * 0.92);
    s.quadraticCurveTo(L, h, L - 0.03, h);
    s.lineTo(0, h);
  } else if (k.tip === "sheepsfoot") {
    s.lineTo(L * 0.96, 0);
    s.quadraticCurveTo(L, 0.0, L, h * 0.08);
    s.quadraticCurveTo(L * 0.9, h, L * 0.55, h);
    s.lineTo(0, h);
  } else if (k.tip === "slim") {
    s.lineTo(L * 0.86, 0);
    s.quadraticCurveTo(L * 0.97, h * 0.15, L, h * 0.85);
    s.lineTo(0, h);
  } else {
    s.lineTo(L * 0.7, 0);
    s.quadraticCurveTo(L * 0.93, h * 0.08, L, h * 0.62);
    s.quadraticCurveTo(L * 0.86, h * 0.98, L * 0.55, h);
    s.lineTo(0, h);
  }
  s.lineTo(0, 0);
  return s;
}

const bladeTexCache = new Map<string, THREE.Texture>();

/** Generates a forged Damascus steel texture, optionally blended with realistic wet food residue along the edge */
export function getDamascusResidueTexture(residueHex = "#c8232c", residueAmount = 0): THREE.Texture {
  // Quantize residueAmount to 12 steps so textures cache cleanly without memory churn
  const qAmt = Math.round(Math.max(0, Math.min(1, residueAmount)) * 12) / 12;
  const key = `damascus-${residueHex}-${qAmt.toFixed(2)}`;
  const hit = bladeTexCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e2e6ea";
  g.fillRect(0, 0, 512, 128);

  // Wavy forged Damascus steel ripples
  for (let i = 0; i < 28; i++) {
    g.strokeStyle = i % 2 === 0 ? "rgba(95,105,115,0.22)" : "rgba(255,255,255,0.25)";
    g.lineWidth = 1.6;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = (i / 28) * 128 + Math.sin(x * 0.035 + i * 0.7) * 6 + Math.cos(x * 0.09 - i) * 2.5;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  // Honed cutting edge bevel
  const eg = g.createLinearGradient(0, 0, 0, 22);
  eg.addColorStop(0, "#ffffff");
  eg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = eg;
  g.fillRect(0, 0, 512, 22);

  // Authentic Wet Blade Residue along the cutting zone (x: 15% .. 82%, bottom edge y: 0 .. 46px)
  if (qAmt > 0.02) {
    const stainH = 14 + qAmt * 38;
    const rg = g.createLinearGradient(0, 128, 0, 128 - stainH);
    rg.addColorStop(0, `${residueHex}bb`);
    rg.addColorStop(0.55, `${residueHex}55`);
    rg.addColorStop(1, `${residueHex}00`);
    g.save();
    g.fillStyle = rg;
    g.beginPath();
    g.moveTo(60, 128);
    for (let x = 60; x <= 440; x += 16) {
      const wave = Math.sin(x * 0.045) * 8 + Math.cos(x * 0.11) * 4;
      const env = Math.sin(((x - 60) / 380) * Math.PI);
      g.lineTo(x, 128 - (stainH + wave) * env);
    }
    g.lineTo(440, 128);
    g.closePath();
    g.fill();

    // Also mirror at y=0..stainH because ExtrudeGeometry UVs map y=0 near bottom edge
    const rg2 = g.createLinearGradient(0, 0, 0, stainH);
    rg2.addColorStop(0, `${residueHex}bb`);
    rg2.addColorStop(0.55, `${residueHex}55`);
    rg2.addColorStop(1, `${residueHex}00`);
    g.fillStyle = rg2;
    g.beginPath();
    g.moveTo(60, 0);
    for (let x = 60; x <= 440; x += 16) {
      const wave = Math.sin(x * 0.045) * 6;
      const env = Math.sin(((x - 60) / 380) * Math.PI);
      g.lineTo(x, (stainH + wave) * env);
    }
    g.lineTo(440, 0);
    g.closePath();
    g.fill();
    g.restore();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  bladeTexCache.set(key, t);
  return t;
}

export function getDamascusTexture(): THREE.Texture {
  return getDamascusResidueTexture("#c8232c", 0);
}

export function useKnifeGeometry(k: Knife) {
  return useMemo(() => {
    const thick = 0.011;
    const blade = new THREE.ExtrudeGeometry(bladeShape(k), {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 2,
      curveSegments: 28,
    });
    blade.translate(0, 0, -thick / 2);
    // Normalize blade UVs to [0..1] across length & height so Damascus & wet residue map accurately!
    blade.computeBoundingBox();
    const bb = blade.boundingBox!;
    const pos = blade.attributes.position;
    const uv = blade.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(
        i,
        (pos.getX(i) - bb.min.x) / Math.max(1e-5, bb.max.x - bb.min.x),
        (pos.getY(i) - bb.min.y) / Math.max(1e-5, bb.max.y - bb.min.y),
      );
    }
    uv.needsUpdate = true;

    const hl = k.handleLength;
    const ht = k.handleThick;
    const handle = new THREE.BoxGeometry(hl, ht * 1.68, ht, 6, 3, 3);
    handle.translate(-hl / 2 - 0.02, k.height * 0.62, 0);

    const bolster = new THREE.CylinderGeometry(ht * 0.76, ht * 0.76, 0.038, 20);
    bolster.rotateZ(Math.PI / 2);
    bolster.translate(-0.015, k.height * 0.62, 0);

    const rivetGeo = new THREE.CylinderGeometry(0.009, 0.009, ht * 1.06, 14);
    rivetGeo.rotateX(Math.PI / 2);

    return { blade, handle, bolster, rivetGeo, hl, ry: k.height * 0.62 };
  }, [k]);
}

export function KnifeMesh({
  knife,
  pose,
  opacity = 1,
  castShadow = false,
  ghost = false,
  residueColor = "#c8232c",
  residueAmount = 0,
}: {
  knife: Knife;
  pose: Pose;
  opacity?: number;
  castShadow?: boolean;
  ghost?: boolean;
  residueColor?: string;
  residueAmount?: number;
}) {
  const g = useKnifeGeometry(knife);
  const mats = useMemo(() => {
    const t = ghost || opacity < 1;
    const damascus = getDamascusResidueTexture(residueColor, ghost ? 0 : residueAmount);
    return {
      blade: new THREE.MeshPhysicalMaterial({
        color: knife.blade,
        map: damascus,
        metalness: knife.metal,
        roughness: Math.max(0.28, knife.rough - residueAmount * 0.04),
        clearcoat: 0.12 + residueAmount * 0.18,
        clearcoatRoughness: 0.34,
        envMapIntensity: 0.65,
        transparent: t,
        opacity,
        depthWrite: !t,
      }),
      handle: new THREE.MeshPhysicalMaterial({
        color: knife.handle,
        metalness: 0.02,
        roughness: 0.42,
        clearcoat: 0.25,
        clearcoatRoughness: 0.35,
        transparent: t,
        opacity,
        depthWrite: !t,
      }),
      bolster: new THREE.MeshStandardMaterial({
        color: "#cfd4d8",
        metalness: 0.94,
        roughness: 0.2,
        transparent: t,
        opacity,
        depthWrite: !t,
      }),
    };
  }, [knife, opacity, ghost, residueColor, residueAmount]);

  if (!pose.visible) return null;
  return (
    <group position={pose.p} quaternion={pose.q}>
      <mesh geometry={g.blade} material={mats.blade} castShadow={castShadow} />
      <mesh geometry={g.handle} material={mats.handle} castShadow={castShadow} />
      <mesh geometry={g.bolster} material={mats.bolster} castShadow={castShadow} />
      {!ghost && (
        <>
          <mesh geometry={g.rivetGeo} material={mats.bolster} position={[-g.hl * 0.24 - 0.02, g.ry, 0]} />
          <mesh geometry={g.rivetGeo} material={mats.bolster} position={[-g.hl * 0.52 - 0.02, g.ry, 0]} />
          <mesh geometry={g.rivetGeo} material={mats.bolster} position={[-g.hl * 0.80 - 0.02, g.ry, 0]} />
        </>
      )}
    </group>
  );
}
