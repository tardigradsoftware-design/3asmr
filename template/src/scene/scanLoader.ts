// Real Photogrammetry 3D Asset Loader & Shader Injector (Poly Haven & ambientCG CC0 Scans)
// Loads:
//  • Real 1K Studio HDRI (`scans/env/studio_1k.hdr`) for genuine optical reflections & shadows
//  • Real 3D-Scanned Wooden Cutting Board (`scans/board/wooden_cutting_board_1k.gltf`)
//  • Real 1K Marble PBR Countertop (`scans/marble/{color,normal,rough}.jpg`)
//  • Real 3D-Scanned Food Meshes (`scans/foods/<slug>/...`) normalized to sit flush on y=0
//    with knife-groove & cross-section Z-clipping GLSL injected directly into the scanned PBR material!

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { Food } from "../engine/foods";
import { FoodUniforms, injectScanSlicingShader } from "./Food";
import { buildScanVolume, ScanVolume } from "./scanVolume";

const gltfLoader = new GLTFLoader();
const objLoader = new OBJLoader();
const texLoader = new THREE.TextureLoader();
const rgbeLoader = new RGBELoader();

function loadTexAsync(url: string, srgb = false): Promise<THREE.Texture | null> {
  return new Promise((resolve) => {
    texLoader.load(
      url,
      (t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = 8;
        resolve(t);
      },
      undefined,
      () => resolve(null),
    );
  });
}

export type LoadedFoodScan = {
  geometry: THREE.BufferGeometry;
  baseMaterial: THREE.MeshPhysicalMaterial;
  /** Taramanın kendi geometrisinden çıkarılan katı hacim (gerçek kesit için) */
  volume: ScanVolume;
  bounds: { min: [number, number, number]; max: [number, number, number]; size: [number, number, number] };
};

const foodScanCache = new Map<string, Promise<LoadedFoodScan | null>>();
let boardCache: Promise<{ geometry: THREE.BufferGeometry; material: THREE.MeshPhysicalMaterial } | null> | null = null;
let marbleCache: Promise<THREE.MeshPhysicalMaterial | null> | null = null;
let hdriCache: Promise<THREE.DataTexture | null> | null = null;

/** Load real Poly Haven 1K Studio HDRI (with studio softbox peaks clamped so cubes/blades never glare!) */
export function loadRealStudioHDRI(baseUrl = ""): Promise<THREE.DataTexture | null> {
  if (!hdriCache) {
    hdriCache = new Promise((resolve) => {
      rgbeLoader.load(
        `${baseUrl}scans/env/studio_1k.hdr`,
        (tex) => {
          // Soft-compress extreme HDR softbox bulbs (which reach ~89.0 radiance) into [0..3.6]
          // so rotating cubes & steel blades have rich soft reflections without blinding white flashes!
          const arr = tex.image?.data as Uint16Array | Float32Array | undefined;
          if (arr) {
            const isHalf = tex.type === THREE.HalfFloatType;
            const cap = 3.6;
            for (let i = 0; i < arr.length; i += 4) {
              for (let c = 0; c < 3; c++) {
                const v = isHalf ? THREE.DataUtils.fromHalfFloat(arr[i + c]) : arr[i + c];
                if (v > 1.8) {
                  const soft = 1.8 + (cap - 1.8) * (1 - Math.exp(-(v - 1.8) / 3.5));
                  arr[i + c] = isHalf ? THREE.DataUtils.toHalfFloat(soft) : soft;
                }
              }
            }
            tex.needsUpdate = true;
          }
          tex.mapping = THREE.EquirectangularReflectionMapping;
          resolve(tex);
        },
        undefined,
        () => resolve(null),
      );
    });
  }
  return hdriCache;
}

/** Load real Poly Haven Photogrammetry Wooden Cutting Board */
export function loadRealScannedBoard(
  baseUrl = "",
  targetLength = 2.48,
): Promise<{ geometry: THREE.BufferGeometry; material: THREE.MeshPhysicalMaterial } | null> {
  if (!boardCache) {
    boardCache = new Promise((resolve) => {
      gltfLoader.load(
        `${baseUrl}scans/board/wooden_cutting_board_1k.gltf`,
        (gltf) => {
          let foundMesh: THREE.Mesh | null = null;
          gltf.scene.traverse((o) => {
            if ((o as THREE.Mesh).isMesh && !foundMesh) foundMesh = o as THREE.Mesh;
          });
          if (!foundMesh) {
            resolve(null);
            return;
          }
          const m = foundMesh as THREE.Mesh;
          const geo = m.geometry.clone();
          geo.computeBoundingBox();
          const bb = geo.boundingBox!;
          const rawLen = bb.max.x - bb.min.x;
          const s = targetLength / Math.max(0.01, rawLen);
          geo.scale(s, s, s);
          geo.computeBoundingBox();
          const bb2 = geo.boundingBox!;
          // Place top cutting surface right at y = 0 so foods & knife blade sit flush on the real wood!
          geo.translate(
            -(bb2.min.x + bb2.max.x) / 2,
            -bb2.max.y + 0.004,
            -(bb2.min.z + bb2.max.z) / 2,
          );
          geo.computeVertexNormals();

          const srcMat = m.material as THREE.MeshStandardMaterial;
          const phys = new THREE.MeshPhysicalMaterial({
            map: srcMat.map,
            normalMap: srcMat.normalMap,
            roughnessMap: srcMat.roughnessMap,
            aoMap: srcMat.aoMap ?? srcMat.roughnessMap,
            aoMapIntensity: 0.65,
            roughness: 0.80,
            metalness: 0.0,
            clearcoat: 0.04,
            clearcoatRoughness: 0.58,
          });
          resolve({ geometry: geo, material: phys });
        },
        undefined,
        () => resolve(null),
      );
    });
  }
  return boardCache;
}

/** Load real ambientCG 1K Marble PBR Countertop Material */
export function loadRealMarbleMaterial(baseUrl = ""): Promise<THREE.MeshPhysicalMaterial | null> {
  if (!marbleCache) {
    marbleCache = (async () => {
      const [col, nor, rgh] = await Promise.all([
        loadTexAsync(`${baseUrl}scans/marble/color.jpg`, true),
        loadTexAsync(`${baseUrl}scans/marble/normal.jpg`, false),
        loadTexAsync(`${baseUrl}scans/marble/rough.jpg`, false),
      ]);
      if (!col) return null;
      for (const t of [col, nor, rgh]) {
        if (!t) continue;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(4, 4);
      }
      return new THREE.MeshPhysicalMaterial({
        map: col,
        normalMap: nor,
        roughnessMap: rgh,
        roughness: 0.68,
        clearcoat: 0.06,
        clearcoatRoughness: 0.48,
      });
    })();
  }
  return marbleCache;
}

/** Load & normalize a real Photogrammetry Food Scan (Poly Haven GLTF or ambientCG OBJ+PBR) */
export function loadRealFoodScan(food: Food, baseUrl = ""): Promise<LoadedFoodScan | null> {
  const key = `${baseUrl}|${food.key}`;
  const hit = foodScanCache.get(key);
  if (hit) return hit;

  const p = (async (): Promise<LoadedFoodScan | null> => {
    const { scan } = food;
    const folder = `${baseUrl}scans/foods/${scan.slug}`;
    let rawGeo: THREE.BufferGeometry | null = null;
    let baseMat: THREE.MeshPhysicalMaterial | null = null;

    if (scan.format === "gltf") {
      const gltf = await new Promise<any>((resolve) => {
        gltfLoader.load(`${folder}/${scan.file}`, resolve, undefined, () => resolve(null));
      });
      if (!gltf) return null;
      let mesh: THREE.Mesh | null = null;
      gltf.scene.traverse((o: THREE.Object3D) => {
        if ((o as THREE.Mesh).isMesh && !mesh) mesh = o as THREE.Mesh;
      });
      if (!mesh) return null;
      const m = mesh as THREE.Mesh;
      rawGeo = m.geometry.clone();
      const sm = m.material as THREE.MeshStandardMaterial;
      baseMat = new THREE.MeshPhysicalMaterial({
        map: sm.map,
        normalMap: sm.normalMap,
        roughnessMap: sm.roughnessMap,
        aoMap: sm.aoMap,
        aoMapIntensity: 0.7,
        roughness: Math.max(0.38, (sm.roughness ?? 0.68) * (scan.roughnessScale ?? 1.0)),
        metalness: 0,
        clearcoat: (scan.clearcoat ?? 0.14) * 0.45,
        clearcoatRoughness: 0.42,
        side: THREE.DoubleSide,
      });
    } else {
      const [objGroup, col, nor, ao, rgh] = await Promise.all([
        new Promise<THREE.Group | null>((resolve) => {
          objLoader.load(`${folder}/${scan.file}`, resolve, undefined, () => resolve(null));
        }),
        loadTexAsync(`${folder}/color.jpg`, true),
        loadTexAsync(`${folder}/normal.jpg`, false),
        loadTexAsync(`${folder}/ao.jpg`, false),
        loadTexAsync(`${folder}/rough.jpg`, false),
      ]);
      if (!objGroup || !col) return null;
      let mesh: THREE.Mesh | null = null;
      objGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && !mesh) mesh = o as THREE.Mesh;
      });
      if (!mesh) return null;
      rawGeo = (mesh as THREE.Mesh).geometry.clone();
      if (!rawGeo.attributes.uv2 && rawGeo.attributes.uv) {
        rawGeo.setAttribute("uv1", rawGeo.attributes.uv);
      }
      baseMat = new THREE.MeshPhysicalMaterial({
        map: col,
        normalMap: nor,
        aoMap: ao,
        aoMapIntensity: 0.65,
        roughnessMap: rgh,
        roughness: Math.max(0.42, (rgh ? 0.85 : 0.65) * (scan.roughnessScale ?? 1.0)),
        metalness: 0,
        clearcoat: (scan.clearcoat ?? 0.14) * 0.45,
        clearcoatRoughness: 0.42,
        side: THREE.DoubleSide,
      });
    }

    // Apply scan orientation, scale to targetWidth, center X/Z at 0, and rest bottom cleanly on y = 0!
    if (scan.rot) {
      const rotM = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(scan.rot[0], scan.rot[1], scan.rot[2]));
      rawGeo.applyMatrix4(rotM);
    }
    rawGeo.computeBoundingBox();
    const bb0 = rawGeo.boundingBox!;
    const rawW = bb0.max.x - bb0.min.x;
    const scale = scan.targetWidth / Math.max(0.005, rawW);
    rawGeo.scale(scale, scale, scale);
    rawGeo.computeBoundingBox();
    const bb1 = rawGeo.boundingBox!;
    rawGeo.translate(
      -(bb1.min.x + bb1.max.x) / 2,
      -bb1.min.y,
      -(bb1.min.z + bb1.max.z) / 2,
    );
    rawGeo.computeVertexNormals();
    rawGeo.computeBoundingBox();
    const bb = rawGeo.boundingBox!;

    // Gerçek kesit kaynağı: kabuğun kendisinden katı hacim çıkar.
    // ~60 ms (4 bin üçgen) → yükleme sırasında bir kez; scrub sırasında ek maliyet yok.
    const volume = buildScanVolume(rawGeo, { res: 96, slices: 48 });

    return {
      geometry: rawGeo,
      baseMaterial: baseMat,
      volume,
      bounds: {
        min: [bb.min.x, Math.max(0, bb.min.y), bb.min.z],
        max: [bb.max.x, bb.max.y, bb.max.z],
        size: [bb.max.x - bb.min.x, bb.max.y - Math.max(0, bb.min.y), bb.max.z - bb.min.z],
      },
    };
  })();

  foodScanCache.set(key, p);
  return p;
}

/** Clone a loaded scan material and bind live knife-groove + Z-clipping uniforms to it */
export function buildSlicableScanMesh(scan: LoadedFoodScan, uniforms: FoodUniforms, keyTag: string): THREE.Mesh {
  const mat = scan.baseMaterial.clone();
  injectScanSlicingShader(mat, uniforms, keyTag);
  const mesh = new THREE.Mesh(scan.geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
