// ── Taramanın kendi geometrisinden GERÇEK hacim ───────────────────────────────
// Sorun: fotogrametri taraması sadece bir KABUK (kapalı yüzey). Kabuğu kesince
// içi boş kalıyordu; kod arkaya boyalı bir elips koyuyordu → "sahte" görünüm.
//
// Çözüm: taramanın üçgenlerini z ekseni boyunca ışınlayıp (ray-cast) katı bir
// hacim (voxel grid) çıkarıyoruz. Bu hacimden:
//   • her kesit derinliği için GERÇEK silüet (occlusion) elde edilir,
//   • yüzeyden içeri olan derinlik (kabuk → iç doku geçişi) ölçülür,
//   • ileride çarpışma testi (küp sayımı) için `solidAt` verilir.
// Kabuk delikli/bozuksa (tarama kusuru) komşu kolonlardan onarım yapılır; böylece
// silüet delinmez.

import * as THREE from "three";

export type ScanVolume = {
  /** Grid boyutları */
  nx: number;
  ny: number;
  nz: number;
  /** Dünya uzayı sınırları */
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** 1 = katı, 0 = boş (nx*ny*nz, x en hızlı) */
  solid: Uint8Array;
  /** Ön yüzeyden içeri normalize derinlik 0..1 (katı hücreler için) */
  depth: Float32Array;
  /** Kolon başına ön yüzey z'si (dünya), boşsa NaN */
  front: Float32Array;
  /** Kolon başına arka yüzey z'si (dünya), boşsa NaN */
  back: Float32Array;
  /** Dolu hücre oranı (teşhis) */
  fill: number;
};

const idx3 = (nx: number, ny: number, x: number, y: number, z: number) =>
  (z * ny + y) * nx + x;

/**
 * Üçgenleri (x,y) düzleminde kovalara ayırıp her kolon için z boyunca ışın atar.
 * Naif yöntem (kolon × tüm üçgenler) 500M test olurdu; kovalarla ~3M'e iner.
 */
export function buildScanVolume(
  geo: THREE.BufferGeometry,
  opts: { res?: number; slices?: number } = {},
): ScanVolume {
  const N = Math.max(32, Math.min(160, opts.res ?? 112));
  const NZ = Math.max(16, Math.min(96, opts.slices ?? 56));

  let g = geo;
  if (!g.index) {
    // indekssiz geometri → indeksli hale getir (döngü basitleşir)
    const pos = g.getAttribute("position") as THREE.BufferAttribute;
    const ind: number[] = [];
    for (let i = 0; i < pos.count; i++) ind.push(i);
    g = g.clone();
    g.setIndex(ind);
  }
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const index = g.getIndex()!;
  const triCount = Math.floor(index.count / 3);

  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox!.clone();
  const pad = 0.004;
  const min = new THREE.Vector3(bb.min.x - pad, bb.min.y - pad, bb.min.z - pad);
  const max = new THREE.Vector3(bb.max.x + pad, bb.max.y + pad, bb.max.z + pad);
  const size = new THREE.Vector3().subVectors(max, min);

  const nx = N;
  const ny = N;
  const nz = NZ;
  const cellX = size.x / nx;
  const cellY = size.y / ny;
  const cellZ = size.z / nz;

  // ── 2D kova indeksi (üçgenleri (x,y) hücrelerine dağıt) ────────────────────
  const B = 48; // kova ızgarası
  const buckets: number[][] = Array.from({ length: B * B }, () => []);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index.getX(t * 3);
    const i1 = index.getX(t * 3 + 1);
    const i2 = index.getX(t * 3 + 2);
    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i1);
    vC.fromBufferAttribute(pos, i2);
    const tx0 = Math.min(vA.x, vB.x, vC.x);
    const tx1 = Math.max(vA.x, vB.x, vC.x);
    const ty0 = Math.min(vA.y, vB.y, vC.y);
    const ty1 = Math.max(vA.y, vB.y, vC.y);
    const bx0 = Math.max(0, Math.floor(((tx0 - min.x) / size.x) * B));
    const bx1 = Math.min(B - 1, Math.floor(((tx1 - min.x) / size.x) * B));
    const by0 = Math.max(0, Math.floor(((ty0 - min.y) / size.y) * B));
    const by1 = Math.min(B - 1, Math.floor(((ty1 - min.y) / size.y) * B));
    for (let by = by0; by <= by1; by++) {
      for (let bx = bx0; bx <= bx1; bx++) buckets[by * B + bx].push(t);
    }
  }

  const solid = new Uint8Array(nx * ny * nz);
  const depth = new Float32Array(nx * ny * nz);
  const front = new Float32Array(nx * ny).fill(NaN);
  const back = new Float32Array(nx * ny).fill(NaN);

  // ── Kolon başına z-ışını: üçgen kesişimleri → çift/tek dolgu ───────────────
  const zs: number[] = [];
  const signs: number[] = [];
  for (let y = 0; y < ny; y++) {
    const wy = min.y + (y + 0.5) * cellY;
    const by = Math.min(B - 1, Math.max(0, Math.floor(((wy - min.y) / size.y) * B)));
    for (let x = 0; x < nx; x++) {
      const wx = min.x + (x + 0.5) * cellX;
      const bx = Math.min(B - 1, Math.max(0, Math.floor(((wx - min.x) / size.x) * B)));
      const list = buckets[by * B + bx];
      zs.length = 0;
      signs.length = 0;
      for (let k = 0; k < list.length; k++) {
        const t = list[k];
        const i0 = index.getX(t * 3);
        const i1 = index.getX(t * 3 + 1);
        const i2 = index.getX(t * 3 + 2);
        vA.fromBufferAttribute(pos, i0);
        vB.fromBufferAttribute(pos, i1);
        vC.fromBufferAttribute(pos, i2);
        // 2D barycentric (x,y düzleminde)
        const d1x = vB.x - vA.x, d1y = vB.y - vA.y;
        const d2x = vC.x - vA.x, d2y = vC.y - vA.y;
        const det = d1x * d2y - d2x * d1y;
        if (Math.abs(det) < 1e-12) continue; // kenardan bakılan üçgen
        const px = wx - vA.x, py = wy - vA.y;
        const u = (px * d2y - d2x * py) / det;
        const v = (d1x * py - px * d1y) / det;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        // Yön işareti: üçgen normalinin z bileşeni. Girerken +1, çıkarken -1.
        const nz = (vB.x - vA.x) * (vC.y - vA.y) - (vC.x - vA.x) * (vB.y - vA.y);
        zs.push(vA.z + u * (vB.z - vA.z) + v * (vC.z - vA.z));
        signs.push(nz >= 0 ? 1 : -1);
      }
      if (zs.length < 2) continue;
      // Işın boyunca kesişimleri sırala; ardından SARIM (winding) kuralı.
      // (Çift/tek kuralı tepe/kenar ışınlarında ve açık yüzeylerde yanlış dolgu üretiyordu.)
      const hits = Array.from({ length: zs.length }, (_, i) => ({ z: zs[i], s: signs[i] }));
      hits.sort((a, b) => a.z - b.z || b.s - a.s);
      let w = 0;
      let colFront = NaN;
      let colBack = NaN;
      for (let hi = 0; hi < hits.length; hi++) {
        const prev = w;
        w += hits[hi].s;
        // Yön bağımsız: sarım 0 → ≠0 giriş, ≠0 → 0 çıkış.
        // (Tarama yüzeylerinin normal yönü garanti değil; bu kural ikisinde de çalışır.)
        if (prev === 0 && w !== 0) {
          if (Number.isNaN(colFront)) colFront = hits[hi].z;
        } else if (prev !== 0 && w === 0 && !Number.isNaN(colFront)) {
          const z0 = colFront;
          const z1 = hits[hi].z;
          colFront = NaN;
          if (!(z1 > z0)) continue;
          colBack = z1;
          const k0 = Math.max(0, Math.min(nz - 1, Math.round((z0 - min.z) / cellZ - 0.5)));
          const k1 = Math.max(k0, Math.min(nz - 1, Math.round((z1 - min.z) / cellZ - 0.5)));
          for (let kz = k0; kz <= k1; kz++) solid[idx3(nx, ny, x, y, kz)] = 1;
        }
        // Sarım işareti ters dönerse (açık yüzey) sıfırla
        if (prev !== 0 && Math.sign(w) !== Math.sign(prev) && w !== 0) w = 0;
      }
      if (Number.isNaN(colBack)) continue;
      const ci = y * nx + x;
      front[ci] = colFront;
      back[ci] = colBack;
      // Derinlik, kolonun GERÇEK kalınlığına göre normalize edilir
      const thickness = Math.max(cellZ, colBack - colFront);
      for (let kz = 0; kz < nz; kz++) {
        const i = idx3(nx, ny, x, y, kz);
        if (!solid[i]) continue;
        const wz = min.z + (kz + 0.5) * cellZ;
        depth[i] = Math.max(0, Math.min(1, (wz - colFront) / Math.max(1e-4, thickness)));
      }
    }
  }

  // ── Onarım: taramanın bıraktığı küçük delikleri komşulardan kapat ───────────
  // Sadece en az 3 dolu komşusu olan iç kolonlar; böylece köşelere/dışarı taşmaz.
  const front2 = front.slice();
  const back2 = back.slice();
  const neighbours = (arr: Float32Array, x: number, y: number) => {
    const out: number[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const v = arr[(y + dy) * nx + (x + dx)];
        if (!Number.isNaN(v)) out.push(v);
      }
    }
    return out;
  };

  for (let pass = 0; pass < 3; pass++) {
    let changed = 0;
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const ci = y * nx + x;
        if (!Number.isNaN(front2[ci])) continue;
        const nf = neighbours(front2, x, y);
        const nb = neighbours(back2, x, y);
        if (nf.length < 3 || nb.length < 3) continue;
        const f = nf.reduce((a, b) => a + b, 0) / nf.length;
        const bk = nb.reduce((a, b) => a + b, 0) / nb.length;
        if (!(bk > f)) continue;
        front2[ci] = f;
        back2[ci] = bk;
        const thickness = Math.max(cellZ, bk - f);
        const k0 = Math.max(0, Math.min(nz - 1, Math.round((f - min.z) / cellZ - 0.5)));
        const k1 = Math.max(k0, Math.min(nz - 1, Math.round((bk - min.z) / cellZ - 0.5)));
        for (let kz = k0; kz <= k1; kz++) {
          const i = idx3(nx, ny, x, y, kz);
          solid[i] = 1;
          const wz = min.z + (kz + 0.5) * cellZ;
          depth[i] = Math.max(0, Math.min(1, (wz - f) / Math.max(1e-4, thickness)));
        }
        changed++;
      }
    }
    if (!changed) break;
  }

  let filled = 0;
  for (let i = 0; i < solid.length; i++) filled += solid[i];

  return {
    nx,
    ny,
    nz,
    min,
    max,
    solid,
    depth,
    front: front2,
    back: back2,
    fill: filled / solid.length,
  };
}

/** Dünya koordinatında katı mı? (küp sayımı / çarpışma için) */
export function solidAt(vol: ScanVolume, x: number, y: number, z: number): boolean {
  const fx = (x - vol.min.x) / (vol.max.x - vol.min.x);
  const fy = (y - vol.min.y) / (vol.max.y - vol.min.y);
  const fz = (z - vol.min.z) / (vol.max.z - vol.min.z);
  if (fx < 0 || fx > 1 || fy < 0 || fy > 1 || fz < 0 || fz > 1) return false;
  const ix = Math.min(vol.nx - 1, Math.floor(fx * vol.nx));
  const iy = Math.min(vol.ny - 1, Math.floor(fy * vol.ny));
  const iz = Math.min(vol.nz - 1, Math.floor(fz * vol.nz));
  return vol.solid[(iz * vol.ny + iy) * vol.nx + ix] === 1;
}

export type SliceColors = {
  /** Kabuk altındaki ince tabaka (albedo / beyaz kısım) — turunçgiller için */
  pith?: string;
  /** Çekirdek halkası (kivi/karpuz gibi): merkeze yakın halka rengi */
  ring?: string;
  /** Halka yarıçapı (0..1, normalize iç yarıçap) */
  ringR?: number;
  /** Dış kabuk (en dış katman) */
  rind: string;
  /** İç doku */
  flesh: string;
  /** Çekirdek / en iç katman (opsiyonel) */
  core?: string;
  /** Kabuk kalınlığı (0..1, normalize derinlik) */
  rindT: number;
};

/**
 * Verilen kesit derinliği için RGBA doku üretir.
 * Silüet ve derinlik GERÇEK hacimden; renkler meyvenin tanımlı anatomisinden.
 * Dışarısı alpha=0 → kesit gerçekten taramanın kesiti kadar görünür.
 */
export function sliceToRGBA(
  vol: ScanVolume,
  sliceIndex: number,
  colors: SliceColors,
  seed = 1,
  segments = 0,
  arils = 0,
): { data: Uint8Array; width: number; height: number; coverage: number } {
  const { nx, ny, nz, solid } = vol;
  const kz = Math.max(0, Math.min(nz - 1, Math.round(sliceIndex)));
  const data = new Uint8Array(nx * ny * 4);

  // ── 1) Kesit maskesi ───────────────────────────────────────────────────────
  const mask = new Uint8Array(nx * ny);
  let covered = 0;
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = (kz * ny + y) * nx + x;
      if (solid[i]) {
        mask[y * nx + x] = 1;
        covered++;
      }
    }
  }
  if (!covered) return { data, width: nx, height: ny, coverage: 0 };

  // ── 2) Silüetin sınırına uzaklık (çift geçişli chamfer) ────────────────────
  // Kabuk, meyvenin DIŞ YÜZEYİNİN altındadır; kesitte bu, silüetin kenarında
  // ince bir halka olarak görünür. Bu yüzden renk, ön-arka derinliğe değil
  // silüet kenarına olan uzaklığa göre verilir.
  const INF = 1e6;
  const dist = new Float32Array(nx * ny);
  for (let i = 0; i < mask.length; i++) dist[i] = mask[i] ? INF : 0;
  const D = 1;
  const DD = Math.SQRT2;
  for (let y = 1; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = y * nx + x;
      if (!mask[i]) continue;
      let v = dist[i];
      const l = dist[i - 1];
      const u = dist[i - nx];
      if (l + D < v) v = l + D;
      if (u + D < v) v = u + D;
      if (x > 0) {
        const ul = dist[i - nx - 1];
        if (ul + DD < v) v = ul + DD;
      }
      if (x < nx - 1) {
        const ur = dist[i - nx + 1];
        if (ur + DD < v) v = ur + DD;
      }
      dist[i] = v;
    }
  }
  for (let y = ny - 2; y >= 0; y--) {
    for (let x = nx - 1; x >= 0; x--) {
      const i = y * nx + x;
      if (!mask[i]) continue;
      let v = dist[i];
      const r = dist[i + 1];
      const d = dist[i + nx];
      if (r + D < v) v = r + D;
      if (d + D < v) v = d + D;
      if (x < nx - 1) {
        const dr = dist[i + nx + 1];
        if (dr + DD < v) v = dr + DD;
      }
      if (x > 0) {
        const dl = dist[i + nx - 1];
        if (dl + DD < v) v = dl + DD;
      }
      dist[i] = v;
    }
  }

  // Maksimum iç yarıçap → normalize ölçek (kabuk kalınlığı bu ölçeğe göre)
  let maxD = 1;
  for (let i = 0; i < dist.length; i++) if (mask[i] && dist[i] < INF && dist[i] > maxD) maxD = dist[i];
  const norm = 1 / maxD;

  // ── 3) Renk: kabuk halkası → geçiş → iç doku → (varsa) çekirdek ────────────
  const cRind = new THREE.Color(colors.rind);
  const cRindDark = new THREE.Color(colors.rind).multiplyScalar(0.72);
  const cFlesh = new THREE.Color(colors.flesh);
  const cCore = colors.core ? new THREE.Color(colors.core) : null;
  const rindT = Math.max(0.02, Math.min(0.5, colors.rindT));

  let s = (seed * 1013904223) >>> 0 || 1;
  const rnd = () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return (s & 0xffff) / 0xffff;
  };

  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const mi = y * nx + x;
      if (!mask[mi]) continue;
      const o = mi * 4;
      const dRaw = Math.min(dist[mi], maxD) * norm; // 0 = kenar, 1 = en iç nokta
      // Organik sınır: hafif gürültü ile kabuk kalınlığı dalgalansın
      const wob = (rnd() - 0.5) * 0.22;
      const edge = dRaw + wob * rindT;

      const cPith = colors.pith ? new THREE.Color(colors.pith) : null;
      const cRing = colors.ring ? new THREE.Color(colors.ring) : null;
      const ringR = colors.ringR ?? 0.62;

      let c: THREE.Color;
      if (edge < rindT * 0.55) {
        // En dış: koyu kabuk (meyve kabuğunun dış yüzü)
        const t = edge / Math.max(1e-4, rindT * 0.55);
        c = cRindDark.clone().lerp(cRind, Math.min(1, t));
      } else if (edge < rindT) {
        // Kabuk → iç doku geçişi (albedo/pektin tabakası)
        const t = (edge - rindT * 0.55) / Math.max(1e-4, rindT * 0.45);
        c = cRind.clone().lerp(cPith ?? cFlesh, Math.pow(t, 0.85));
      } else if (cPith && edge < rindT * 2.6) {
        // Turunçgil: kabuğun hemen altında beyaz albedo tabakası
        const t = (edge - rindT) / Math.max(1e-4, rindT * 1.6);
        c = cPith.clone().lerp(cFlesh, Math.pow(Math.min(1, t), 0.9));
      } else if (cRing && dRaw > ringR && dRaw < ringR + 0.2) {
        // Kivi: çekirdek halkası — düz bir kuşak değil, tek tek çekirdekler.
        // Açı + gürültü ile kesikli hale getirilir (gerçek kivi gibi).
        const band = 1 - Math.abs((dRaw - (ringR + 0.1)) / 0.1);
        const ang = Math.atan2(y - ny / 2, x - nx / 2);
        const seeds = Math.sin(ang * 46) * 0.5 + 0.5 > 0.42 ? 1 : 0.25;
        const grainRing = 0.6 + 0.7 * rnd();
        c = cFlesh.clone().lerp(cRing, Math.max(0, Math.min(1, band)) * 0.85 * seeds * grainRing);
      } else if (cCore && dRaw > 1 - rindT * 1.3) {
        // Merkez göbeği
        const t = (dRaw - (1 - rindT * 1.3)) / Math.max(1e-4, rindT * 1.3);
        c = cFlesh.clone().lerp(cCore, Math.min(1, t * 0.85));
      } else {
        c = cFlesh.clone();
      }

      // ── 4a) Nar: beyaz zarlar + taneler (arıllar) ─────────────────────────
      if (arils > 0 && dRaw > 0.12 && dRaw < 0.93) {
        // Nar: zarlar merkezden dışa uzanır (kabuğa kadar gitmez) ve incelir.
        const ang = Math.atan2(y - ny / 2, x - nx / 2);
        // JS'te negatifin %1'i negatiftir → pozitife çevir, yoksa zar yarıda kalınlaşır.
        const raw = (ang / (Math.PI * 2)) * arils + 0.5;
        const sect = ((raw % 1) + 1) % 1;
        const width = 0.05 * (1 - dRaw * 0.6); // dışa doğru incelen zar
        const membrane = sect < width || sect > 1 - width ? 1 : 0;
        const cell = Math.sin((x * 1.7 + y * 0.9) * 1.9) * Math.cos((y * 1.4 - x * 0.7) * 2.1);
        if (membrane) {
          c = c.clone().lerp(new THREE.Color("#f0ded6"), 0.55 * (1 - dRaw * 0.5));
        } else {
          // taneler: küçük parlak hücreler
          c = c.clone().multiplyScalar(0.86 + 0.26 * (cell * 0.5 + 0.5));
        }
      }

      // ── 4b) Turunçgil dilim çizgileri (hafif radyal segmentler) ────────────
      if (segments > 0 && dRaw > rindT * 2.2) {
        const ang = Math.atan2(y - ny / 2, x - nx / 2);
        const seg = Math.abs(((ang / Math.PI) * segments) % 1);
        if (seg < 0.06 || seg > 0.94) c = c.multiplyScalar(0.9);
      }

      // ── 5) Taze kesim dokusu: hücre/lif greni + ince damlacık parlaklığı ────
      const grain = 1 + (rnd() - 0.5) * 0.11;
      const fibre =
        1 +
        0.045 * Math.sin((x * 0.9 + y * 2.7) * 0.55) * Math.cos(y * 0.31 + x * 0.13);
      // kenara yakın hafif nemli koyulaşma (kesim yüzeyi)
      const wet = 1 - 0.10 * Math.exp(-((dRaw * 18) ** 2));
      const shade = grain * fibre * wet;
      data[o] = Math.max(0, Math.min(255, Math.round(c.r * 255 * shade)));
      data[o + 1] = Math.max(0, Math.min(255, Math.round(c.g * 255 * shade)));
      data[o + 2] = Math.max(0, Math.min(255, Math.round(c.b * 255 * shade)));
      data[o + 3] = 255;
    }
  }

  return { data, width: nx, height: ny, coverage: covered / (nx * ny) };
}

/** Kacıncı dilim (0..nz-1) verilen dünya z'sine denk gelir? */
export function sliceIndexForZ(vol: ScanVolume, worldZ: number): number {
  const f = (worldZ - vol.min.z) / (vol.max.z - vol.min.z);
  return Math.max(0, Math.min(vol.nz - 1, Math.round(f * (vol.nz - 1))));
}
