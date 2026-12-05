// ── Gerçek kesit kapağı ───────────────────────────────────────────────────────
// Kesit artık prosedürel elips değil: taramanın hacminden üretilen GERÇEK silüet
// + derinliğe göre kabuk/iç doku + lif dokusu. Her dilim için doku bir kez
// üretilip önbelleğe alınır (scrub sırasında tekrar hesap yok).

import * as THREE from "three";
import { ScanVolume, SliceColors, sliceIndexForZ, sliceToRGBA } from "./scanVolume";

export type SliceCap = {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  texture: THREE.DataTexture;
  /** Hacim verildiyse true; false ise kapak gizlenir (prosedürel yedek kullanılır) */
  ready: boolean;
  updateForZ: (worldZ: number) => boolean;
  dispose: () => void;
};

export function createSliceCap(
  vol: ScanVolume | null,
  colors: SliceColors,
  opts: {
    seed?: number;
    wet?: boolean;
    /** Kesitin oturduğu alan (x/y dünya sınırları) */
    area?: { minX: number; maxX: number; minY: number; maxY: number };
    /** Turunçgil dilim çizgisi sayısı (0 = yok) */
    segments?: number;
    /** Nar odacık (zar) sayısı (0 = yok) */
    arils?: number;
  } = {},
): SliceCap {
  if (!vol) {
    const dummy = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshPhysicalMaterial(),
    );
    dummy.visible = false;
    return {
      mesh: dummy,
      material: dummy.material as THREE.MeshPhysicalMaterial,
      texture: new THREE.DataTexture(),
      ready: false,
      updateForZ: () => false,
      dispose: () => dummy.geometry.dispose(),
    };
  }

  const seed = opts.seed ?? 7;
  const wet = opts.wet ?? false;

  // İlk dilim: ortası (doku boyutu buradan sabitlenir)
  const mid = Math.round(vol.nz * 0.5);
  const segments = opts.segments ?? 0;
  const arils = opts.arils ?? 0;
  const first = sliceToRGBA(vol, mid, colors, seed, segments, arils);
  const texture = new THREE.DataTexture(first.data, first.width, first.height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  // DataTexture satır 0 = hacmin alt yüzü; PlaneGeometry'nin v=0'ı da alt kenardır.
  // flipY yalnızca <img> kaynaklarında etkilidir, bu yüzden kapalı bırakıyoruz.
  texture.flipY = false;
  texture.needsUpdate = true;

  const material = new THREE.MeshPhysicalMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.5,
    depthWrite: true,
    side: THREE.DoubleSide,
    roughness: wet ? 0.34 : 0.62,
    metalness: 0,
    clearcoat: wet ? 0.55 : 0.12,
    clearcoatRoughness: wet ? 0.22 : 0.5,
    envMapIntensity: 0.7,
    // Kesit ışıktan bağımsız patlamasın: yumuşak self-illumination
    emissive: new THREE.Color(colors.flesh).multiplyScalar(0.18),
    emissiveIntensity: 1,
  });

  const area = opts.area ?? {
    minX: vol.min.x,
    maxX: vol.max.x,
    minY: vol.min.y,
    maxY: vol.max.y,
  };
  const w = Math.max(0.01, area.maxX - area.minX);
  const h = Math.max(0.01, area.maxY - area.minY);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate((area.minX + area.maxX) / 2, (area.minY + area.maxY) / 2, 0);

  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 2;

  // Dilim önbelleği: {kz → ImageData benzeri}
  const cache = new Map<number, Uint8Array>();
  cache.set(mid, first.data);
  let lastKz = mid;

  const updateForZ = (worldZ: number) => {
    // Dünya z → hacim dilimi (hacim, normalize edilmiş geometriyle aynı uzayda)
    const f = (worldZ - vol.min.z) / Math.max(1e-6, vol.max.z - vol.min.z);
    if (f < -0.02 || f > 1.02) {
      mesh.visible = false;
      return false;
    }
    mesh.visible = true;
    mesh.position.z = worldZ;
    const kz = sliceIndexForZ(vol, worldZ);
    if (kz === lastKz) return true;
    lastKz = kz;
    let data = cache.get(kz);
    if (!data) {
      data = sliceToRGBA(vol, kz, colors, seed, segments, arils).data;
      if (cache.size > 64) cache.clear(); // bellek sınırı
      cache.set(kz, data);
    }
    texture.image.data = data;
    texture.needsUpdate = true;
    return true;
  };

  return {
    mesh,
    material,
    texture,
    ready: true,
    updateForZ,
    dispose: () => {
      geo.dispose();
      material.dispose();
      texture.dispose();
      cache.clear();
    },
  };
}
