// Photorealistic Food Shader & Geometry:
// • MeshPhysicalMaterial with natural clearcoat wet sheen (for fruit skin, glaze, seared steak, juicy flesh)
// • Multi-scale organic 3D FBM micro-variation in GLSL so surfaces & cut cross-sections have
//   authentic cellular/fibrous grain instead of flat plastic/toy shading!
// • Crisp realistic knife grooves & wet glistening cross-section cap.

import * as THREE from "three";
import { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { Food, Part, KIND_ID, AXIS_ID, profileR, foodBounds } from "../engine/foods";
import { LoadedFoodScan, loadRealFoodScan, buildSlicableScanMesh } from "./scanLoader";

const SEG = 72;

function profilePoints(part: Part): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  if (part.kind === "torus") {
    const k = part.k ?? 0.6;
    const a = 1 - k;
    const cut = part.cut ?? -2;
    const N = 56;
    for (let i = 0; i <= N; i++) {
      const th = -Math.PI / 2 + (i / N) * Math.PI * 2;
      const h = Math.sin(th);
      if (h < cut) continue;
      pts.push(new THREE.Vector2(k + a * Math.cos(th), h));
    }
    return pts;
  }
  const lo = part.kind === "dome" ? part.cut ?? 0 : -1;
  const N = 64;
  pts.push(new THREE.Vector2(0, lo));
  for (let i = 0; i <= N; i++) {
    const s = (1 - Math.cos((i / N) * Math.PI)) / 2;
    let h = lo + (1 - lo) * s;
    h = Math.min(1, Math.max(lo, h));
    const R = Math.max(0, profileR(part, h === 1 ? 0.99999 : h));
    pts.push(new THREE.Vector2(R, h));
  }
  pts.push(new THREE.Vector2(0, 1));
  return pts;
}

export function partGeometry(part: Part): THREE.BufferGeometry {
  let g: THREE.BufferGeometry;
  if (part.kind === "box") {
    g = new THREE.BoxGeometry(2 * part.r[0], 2 * part.r[1], 2 * part.r[2], 12, 6, 12);
    g.translate(part.c[0], part.c[1], part.c[2]);
    return g;
  }
  g = new THREE.LatheGeometry(profilePoints(part), SEG);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const h = pos.getY(i);
    const lz = pos.getZ(i);
    let x: number, y: number, z: number;
    if (part.axis === "x") [x, y, z] = [h, lx, lz];
    else if (part.axis === "z") [x, y, z] = [lx, lz, h];
    else [x, y, z] = [lx, h, lz];
    pos.setXYZ(i, part.c[0] + x * part.r[0], part.c[1] + y * part.r[1], part.c[2] + z * part.r[2]);
  }
  g.computeVertexNormals();
  return g;
}

export type FoodUniforms = {
  uAx: { value: THREE.Vector4[] };
  uClipZ: { value: number };
};

const GROOVE_GLSL = /* glsl */ `
uniform vec4 uAx[3];
uniform float uClipZ;
varying vec3 vFood;
float grooveAxis(float p, vec4 a) {
  float n = a.z; float done = a.w;
  if (done < 0.5) return 0.0;
  float f = (p - a.x) / a.y * (n + 1.0);
  float density = fwidth(f);
  float m = exp2(ceil(log2(max(1.0, density * 5.0))));
  float fm = f / m;
  float idx = floor(fm + 0.5) * m;
  if (idx < n + 1.0 - done || idx < 1.0 || idx > n) return 0.0;
  float spacing = a.y / (n + 1.0);
  float d = abs(f - idx) * spacing;
  float w = 0.0038;
  float aa = fwidth(p) * 0.9 + 1e-5;
  return (1.0 - smoothstep(w * 0.5, w * 0.5 + aa, d)) * (m > 1.0 ? 0.68 : 1.0);
}
`;

// Smooth 3D value noise + FBM for photorealistic organic skin/flesh grain
const ORGANIC_NOISE_GLSL = /* glsl */ `
float h31(vec3 p){ p = fract(p*0.3183099+vec3(0.71,0.113,0.419)); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i+vec3(0,0,0)), h31(i+vec3(1,0,0)), f.x),
        mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
    mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x),
        mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  v += 0.55 * vnoise(p);
  v += 0.30 * vnoise(p * 2.3 + 4.1);
  v += 0.15 * vnoise(p * 5.7 + 9.2);
  return v;
}
`;

export function makePartMaterial(part: Part, uniforms: FoodUniforms) {
  const gloss = part.gloss ?? 0.35;
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(part.skin),
    roughness: Math.max(0.14, 0.92 - 0.72 * gloss),
    metalness: 0,
    clearcoat: part.clearcoat ?? (gloss > 0.65 ? 0.35 : 0.08),
    clearcoatRoughness: Math.max(0.12, 0.55 - 0.4 * gloss),
    reflectivity: 0.55,
    side: THREE.DoubleSide,
  });
  const speck = part.speck;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAx = uniforms.uAx;
    sh.uniforms.uClipZ = uniforms.uClipZ;
    sh.uniforms.uSpeck = { value: new THREE.Color(speck?.color ?? "#ffffff") };
    sh.uniforms.uSpeckD = { value: speck?.density ?? 0 };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFood;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFood = transformed;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\n" + GROOVE_GLSL + ORGANIC_NOISE_GLSL + "uniform vec3 uSpeck; uniform float uSpeckD;",
      )
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (vFood.z > uClipZ) discard;",
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          // Subtle multi-scale organic mottling so skin never looks like flat plastic
          float org = fbm(vFood * 14.0);
          float micro = vnoise(vFood * 68.0);
          diffuseColor.rgb *= (0.89 + 0.17 * org) * (0.95 + 0.09 * micro);

          if (uSpeckD > 0.0) {
            vec3 cp = vFood * 46.0;
            vec3 ci = floor(cp);
            float hv = h31(ci);
            if (hv < uSpeckD * 0.48) {
              vec3 o = vec3(h31(ci + 1.3), h31(ci + 2.7), h31(ci + 4.1));
              float d = length(fract(cp) - (0.25 + 0.5 * o));
              diffuseColor.rgb = mix(diffuseColor.rgb, uSpeck, (1.0 - smoothstep(0.14, 0.23, d)) * 0.85);
            }
          }
          float g = max(grooveAxis(vFood.x, uAx[0]), grooveAxis(vFood.y, uAx[1]));
          diffuseColor.rgb *= 1.0 - 0.68 * g;
        }`,
      );
  };
  m.customProgramCacheKey = () => `real-part-${part.kind}-${speck ? 1 : 0}`;
  return m;
}

/** Injects live knife-groove lines (Axis 1 & 2) + front-to-back crumble Z-clipping (Axis 3)
 *  directly into a real photogrammetry-scanned MeshPhysicalMaterial while preserving 100% of its
 *  scanned Color, Normal, Roughness & AO maps! */
export function injectScanSlicingShader(
  mat: THREE.MeshPhysicalMaterial,
  uniforms: FoodUniforms,
  cacheKey: string,
) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uAx = uniforms.uAx;
    sh.uniforms.uClipZ = uniforms.uClipZ;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFood;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFood = transformed;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GROOVE_GLSL)
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif (vFood.z > uClipZ) discard;",
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          float g = max(grooveAxis(vFood.x, uAx[0]), grooveAxis(vFood.y, uAx[1]));
          diffuseColor.rgb *= 1.0 - 0.78 * g;
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        {
          float gWet = max(grooveAxis(vFood.x, uAx[0]), grooveAxis(vFood.y, uAx[1]));
          roughnessFactor = mix(roughnessFactor, 0.36, gWet);
        }`,
      );
  };
  mat.customProgramCacheKey = () => `photogrammetry-scan-${cacheKey}`;
}

// ── Photorealistic Wet Cross-Section Cap ──
const MAXP = 8;

export function makeCapMaterial(food: Food, uniforms: FoodUniforms) {
  const P = food.parts;
  const arr = <T,>(f: (p: Part) => T, fill: T) =>
    Array.from({ length: MAXP }, (_, i) => (i < P.length ? f(P[i]) : fill));
  const isWet = food.sfx === "juicy" || food.sfx === "crisp";
  const m = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: isWet ? 0.56 : 0.74,
    metalness: 0,
    clearcoat: isWet ? 0.14 : 0.04,
    clearcoatRoughness: isWet ? 0.42 : 0.62,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      uAx: uniforms.uAx,
      uClipZ: uniforms.uClipZ,
      uPN: { value: P.length },
      uPK: { value: arr((p) => KIND_ID[p.kind], 0) },
      uPA: { value: arr((p) => AXIS_ID[p.axis], 1) },
      uPC: { value: arr((p) => new THREE.Vector3(...p.c), new THREE.Vector3()) },
      uPR: { value: arr((p) => new THREE.Vector3(...p.r), new THREE.Vector3(1, 1, 1)) },
      uPP: { value: arr((p) => new THREE.Vector4(p.bevel ?? 0, p.taper ?? 0, p.k ?? 0.6, p.cut ?? -9), new THREE.Vector4()) },
      uPSkin: { value: arr((p) => new THREE.Color(p.skin), new THREE.Color()) },
      uPInner: { value: arr((p) => new THREE.Color(p.inner), new THREE.Color()) },
      uPSkinT: { value: arr((p) => p.skinT, 0) },
    });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFood;\nuniform float uClipZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFood = vec3(transformed.xy, uClipZ);");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\n" + GROOVE_GLSL + ORGANIC_NOISE_GLSL + /* glsl */ `
        uniform int uPN; uniform int uPK[${MAXP}]; uniform int uPA[${MAXP}];
        uniform vec3 uPC[${MAXP}]; uniform vec3 uPR[${MAXP}]; uniform vec4 uPP[${MAXP}];
        uniform vec3 uPSkin[${MAXP}]; uniform vec3 uPInner[${MAXP}]; uniform float uPSkinT[${MAXP}];
        float partDepth(int i, vec3 p) {
          vec3 q = (p - uPC[i]) / uPR[i];
          float h; float rad;
          if (uPA[i] == 0) { h = q.x; rad = length(q.yz); }
          else if (uPA[i] == 2) { h = q.z; rad = length(q.xy); }
          else { h = q.y; rad = length(q.xz); }
          int k = uPK[i]; vec4 P = uPP[i];
          if (k == 5) return min(min(1.0 - abs(q.x), 1.0 - abs(q.y)), 1.0 - abs(q.z));
          if (k == 4) {
            if (h < P.w) return -1.0;
            float a = 1.0 - P.z;
            float s = pow((rad - P.z) / a, 2.0) + h * h;
            return 1.0 - sqrt(s);
          }
          if (abs(h) > 1.0) return -1.0;
          if (k == 1 || k == 3) {
            if (k == 3 && h < P.w) return -1.0;
            float R = sqrt(1.0 - h * h) * (1.0 + P.y * h) / (1.0 + abs(P.y));
            return R - rad;
          }
          float b = P.x; float ah = abs(h); float R = 1.0;
          if (ah > 1.0 - b) { float d = ah - (1.0 - b); R = 1.0 - b + sqrt(max(0.0, b * b - d * d)); }
          return min(R - rad, 1.0 - ah);
        }`,
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          int owner = -1; float depth = -1.0;
          for (int i = ${MAXP - 1}; i >= 0; i--) {
            if (i >= uPN) continue;
            float d = partDepth(i, vFood);
            if (d >= 0.0) { owner = i; depth = d; break; }
          }
          if (owner < 0) discard;
          // Smooth organic transition between outer rind/skin and inner flesh
          float edgeBlend = smoothstep(uPSkinT[owner] * 0.75, uPSkinT[owner] * 1.25 + 0.004, depth);
          vec3 col = mix(uPSkin[owner], uPInner[owner], edgeBlend);

          // Fibrous cellular flesh grain on the freshly sliced cross-section
          float cellGrain = fbm(vFood * 28.0);
          float finePulp = vnoise(vFood * 95.0);
          col *= (0.88 + 0.20 * cellGrain) * (0.94 + 0.11 * finePulp);

          vec3 cell = vec3(
            floor((vFood.x - uAx[0].x) / uAx[0].y * (uAx[0].z + 1.0)),
            floor((vFood.y - uAx[1].x) / uAx[1].y * (uAx[1].z + 1.0)), 0.0);
          col *= 0.94 + 0.10 * h31(cell + 3.7);
          float g = max(grooveAxis(vFood.x, uAx[0]), grooveAxis(vFood.y, uAx[1]));
          col *= 1.0 - 0.48 * g;
          diffuseColor.rgb = col;
        }`,
      );
  };
  m.customProgramCacheKey = () => `real-cap-${food.key}`;
  return m;
}

export function useFoodAssets(food: Food) {
  const base = useMemo(() => {
    const uniforms: FoodUniforms = {
      uAx: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
      uClipZ: { value: 99 },
    };
    const parts = food.parts.map((p) => ({ geo: partGeometry(p), mat: makePartMaterial(p, uniforms) }));
    const b = foodBounds(food);
    const capGeo = new THREE.PlaneGeometry(b.size[0] + 0.02, b.size[1] + 0.02);
    capGeo.translate((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, 0);
    const capMat = makeCapMaterial(food, uniforms);
    return { uniforms, parts, capGeo, capMat, bounds: b };
  }, [food]);

  const [scanMesh, setScanMesh] = useState<THREE.Mesh | null>(null);

  useEffect(() => {
    let cancelled = false;
    const handle = delayRender(`Loading real 3D scan: ${food.key}`);
    setScanMesh(null);
    const baseUrl = staticFile("");
    const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

    loadRealFoodScan(food, normalizedBase)
      .then((loaded: LoadedFoodScan | null) => {
        if (!cancelled && loaded) {
          setScanMesh(buildSlicableScanMesh(loaded, base.uniforms, food.key));
        }
        continueRender(handle);
      })
      .catch(() => {
        continueRender(handle);
      });

    return () => {
      cancelled = true;
    };
  }, [food, base.uniforms]);

  return { ...base, scanMesh };
}
