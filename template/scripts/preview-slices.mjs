// Gerçek studio paletiyle kesit önizlemesi (lemon / kiwi / watermelon / apple)
import * as THREE from "three";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";

// scanVolume.ts'yi anında derle (ayrı build klasörü gerekmesin)
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
const tmp = `${process.cwd()}/.preview-vol.mjs`;
await build({
  entryPoints: ["src/scene/scanVolume.ts"],
  bundle: true, format: "esm", platform: "node",
  external: ["three"], outfile: tmp, logLevel: "silent",
});
const { buildScanVolume, sliceToRGBA } = await import(pathToFileURL(tmp).href);

const loadGeo = (slug) => {
  const dir = `public/scans/foods/${slug}`;
  const gname = readdirSync(dir).find((f) => f.endsWith(".gltf"));
  if (!gname) return null; // OBJ taraması (karpuz gibi) → burada atla
  const gltf = JSON.parse(readFileSync(`${dir}/${gname}`, "utf8"));
  const prim = gltf.meshes[0].primitives[0];
  const pa = gltf.accessors[prim.attributes.POSITION];
  const bin = readFileSync(`${dir}/${gltf.buffers[0].uri}`);
  const view = gltf.bufferViews[pa.bufferView];
  const off = (view.byteOffset || 0) + (pa.byteOffset || 0);
  const arr = new Float32Array(bin.buffer, bin.byteOffset + off, pa.count * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(arr.slice(), 3));
  if (prim.indices !== undefined) {
    const ia = gltf.accessors[prim.indices];
    const iv = gltf.bufferViews[ia.bufferView];
    const io2 = (iv.byteOffset || 0) + (ia.byteOffset || 0);
    const comp = ia.componentType === 5125 ? Uint32Array : ia.componentType === 5123 ? Uint16Array : Uint8Array;
    g.setIndex(new THREE.BufferAttribute(new comp(bin.buffer, bin.byteOffset + io2, ia.count).slice(), 1));
  }
  // scanLoader normalize: genişliği 1'e ölçekle, x/z merkezle, y=0'a otur
  g.computeBoundingBox();
  const sc = 1 / (g.boundingBox.max.x - g.boundingBox.min.x);
  g.scale(sc, sc, sc);
  g.computeBoundingBox();
  g.translate(
    -(g.boundingBox.min.x + g.boundingBox.max.x) / 2,
    -g.boundingBox.min.y,
    -(g.boundingBox.min.z + g.boundingBox.max.z) / 2,
  );
  g.computeBoundingBox();
  return g;
};

const CASES = [
  { slug: "lemon", cols: { rind: "#ebc421", flesh: "#f5e273", pith: "#faf6e8", rindT: 0.17, segments: 9 } },
  { slug: "kiwi", cols: { rind: "#785730", flesh: "#9ac744", ring: "#211c12", ringR: 0.42, core: "#e9eecb", rindT: 0.1, segments: 0 } },
  { slug: "apple", cols: { rind: "#b8252a", flesh: "#f6eed7", core: "#ded0a8", rindT: 0.075, segments: 0 } },
  { slug: "pomegranate", cols: { rind: "#8d2b28", flesh: "#b3232f", pith: "#f0d3d6", rindT: 0.15, segments: 0, arils: 6 } },
];

const TILE = 160;
const W = TILE * CASES.length;
const H = TILE;
const out = Buffer.alloc(W * H * 3, 12);

CASES.forEach((c, ci) => {
  const g = loadGeo(c.slug);
  if (!g) { console.log("atlandı", c.slug); return; }
  const vol = buildScanVolume(g, { res: 120, slices: 60 });
  const kz = Math.round(vol.nz * 0.5);
  const s = sliceToRGBA(vol, kz, c.cols, 3, c.cols.segments ?? 0, c.cols.arils ?? 0);
  const sx = TILE / vol.nx, sy = TILE / vol.ny;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const vx = Math.min(vol.nx - 1, Math.floor(x / sx));
      const vy = Math.min(vol.ny - 1, Math.floor((TILE - 1 - y) / sy));
      const si = (vy * vol.nx + vx) * 4;
      const a = s.data[si + 3] / 255;
      const o = (y * W + ci * TILE + x) * 3;
      out[o] = Math.round(12 * (1 - a) + s.data[si] * a);
      out[o + 1] = Math.round(12 * (1 - a) + s.data[si + 1] * a);
      out[o + 2] = Math.round(12 * (1 - a) + s.data[si + 2] * a);
    }
  }
  console.log(`${c.slug}: fill=${(vol.fill * 100).toFixed(1)}% coverage=${(s.coverage * 100).toFixed(1)}%`);
});

function crc32(buf){let c,crc=0xffffffff;for(let n=0;n<buf.length;n++){c=(crc^buf[n])&0xff;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crc=(crc>>>8)^c;}return(crc^0xffffffff)>>>0;}
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const ty=Buffer.from(t,"ascii");const cr=Buffer.alloc(4);cr.writeUInt32BE(crc32(Buffer.concat([ty,d])));return Buffer.concat([l,ty,d,cr]);}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=2;
const raw=Buffer.alloc((W*3+1)*H);
for(let y=0;y<H;y++){raw[y*(W*3+1)]=0;out.copy(raw,y*(W*3+1)+1,y*W*3,(y+1)*W*3);}
writeFileSync("/home/user/3asmr/preview-kesit-set.png",Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",zlib.deflateSync(raw)),chunk("IEND",Buffer.alloc(0))]));
console.log("yazıldı preview-kesit-set.png", W + "x" + H);
