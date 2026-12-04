// Released cubes as one InstancedMesh. Every instance's state is a pure
// function of time (release time, fall, bounce, settle) → no history, so any
// frame renders identically in any render tab.
import * as THREE from "three";
import { useLayoutEffect, useMemo, useRef } from "react";
import { RoundGeo } from "../engine/voxels";

const FALL = 0.5;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpAx = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0);
const tmpC = new THREE.Color();

/** LOD: max instances actually drawn. Dense rounds (up to ~70k cubes) are drawn as a
 *  deterministic, evenly-strided subset — the release pattern stays identical, but the
 *  GPU only pushes ~14k instances, which keeps the video smooth on any machine. */
const MAX_DRAW = 14000;

export function Cubes({ geo, t }: { geo: RoundGeo; t: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const total = geo.cubes.length;
  const { idx, count } = useMemo(() => {
    if (total <= MAX_DRAW) return { idx: null as number[] | null, count: total };
    const stride = total / MAX_DRAW;
    const list: number[] = [];
    for (let k = 0; k < MAX_DRAW; k++) list.push(Math.min(total - 1, Math.floor(k * stride)));
    return { idx: list, count: list.length };
  }, [total]);
  const box = useMemo(() => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        roughness: 0.64,
        metalness: 0,
        clearcoat: 0.08,
        clearcoatRoughness: 0.48,
        envMapIntensity: 0.52,
      }),
    [],
  );

  // colours once per round
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < count; i++) {
      const c = geo.cubes[idx ? idx[i] : i];
      tmpC.set(c.color).multiplyScalar(c.shade);
      m.setColorAt(i, tmpC);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [geo, idx, count]);

  // matrices every frame
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const cs = geo.cellSize;
    const sz = tmpS.set(cs[0] * 0.94, cs[1] * 0.94, cs[2] * 0.94);
    for (let i = 0; i < count; i++) {
      const c = geo.cubes[idx ? idx[i] : i];
      if (t < c.tCut) {
        tmpM.makeScale(0, 0, 0);
        m.setMatrixAt(i, tmpM);
        continue;
      }
      const u = Math.min(1, Math.max(0, (t - c.tRel) / FALL));
      const e = 1 - (1 - u) * (1 - u) * (1 - u);
      const x = c.x + (c.tx - c.x) * e;
      const z = c.z + (c.tz - c.z) * e;
      // gravity drop, tiny bounce at the end
      let y = c.y + (c.ty - c.y) * (u * u);
      if (u > 0.82 && u < 1) y += Math.sin(((u - 0.82) / 0.18) * Math.PI) * cs[1] * 0.35;
      tmpP.set(x, y, z);
      tmpAx.set(c.spinAx[0], c.spinAx[1], c.spinAx[2]).normalize();
      tmpQ.setFromAxisAngle(tmpAx, c.spin * e);
      tmpQ2.setFromAxisAngle(Y, c.yaw * e);
      tmpQ.premultiply(tmpQ2);
      tmpM.compose(tmpP, tmpQ, sz);
      m.setMatrixAt(i, tmpM);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      key={count + ":" + geo.cells.join("x")}
      ref={ref}
      args={[box, mat, Math.max(1, count)]}
      castShadow={false}
      receiveShadow
      frustumCulled={false}
    />
  );
}
