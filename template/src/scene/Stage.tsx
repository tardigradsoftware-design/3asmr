import * as THREE from "three";
import { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { StudioVariant, BoardShape } from "../engine/studio";
import { rng } from "../engine/voxels";
import { customBoardTextures, stoneTexture, brandedWallTexture } from "./textures";
import { loadRealStudioHDRI, loadRealScannedBoard, loadRealMarbleMaterial } from "./scanLoader";

export const BOARD = { L: 3.2, D: 1.82, H: 0.115 };

export function Environment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environmentIntensity = 0.45;

    const handle = delayRender("Loading real Poly Haven Studio HDRI");
    const baseUrl = staticFile("");
    const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
    loadRealStudioHDRI(normalizedBase)
      .then((hdr) => {
        if (hdr) {
          scene.environment = pm.fromEquirectangular(hdr).texture;
          scene.environmentIntensity = 0.48;
        }
        pm.dispose();
        continueRender(handle);
      })
      .catch(() => {
        pm.dispose();
        continueRender(handle);
      });
  }, [gl, scene]);
  return null;
}

/** Cinematic 3-point photography lighting: warm key softbox + cool daylight rim/backlight + soft bounce fill */
export function Lights({ variant }: { variant: StudioVariant }) {
  const { theme } = variant;
  const { keyLight, rimLight } = useMemo(() => {
    const side = variant.videoNumber % 2 === 0 ? 2.35 : -2.35;
    const kl = new THREE.DirectionalLight(theme.keyLight.color, theme.keyLight.intensity);
    kl.position.set(side, 4.6, 2.65);
    kl.castShadow = true;
    kl.shadow.mapSize.set(1024, 1024);
    const c = kl.shadow.camera as THREE.OrthographicCamera;
    c.left = -2.4; c.right = 2.4; c.top = 2.4; c.bottom = -2.4; c.near = 0.5; c.far = 12;
    kl.shadow.bias = -0.00035;
    kl.shadow.normalBias = 0.012;
    kl.shadow.radius = 3.2;

    // Back-side studio rim light (gentle edge separation, zero specular glare)
    const rl = new THREE.DirectionalLight("#e8f1fa", 0.78);
    rl.position.set(-side * 0.9, 3.2, -3.1);

    return { keyLight: kl, rimLight: rl };
  }, [theme, variant.videoNumber]);

  return (
    <>
      <primitive object={keyLight} />
      <primitive object={keyLight.target} />
      <primitive object={rimLight} />
      <hemisphereLight args={[theme.fill.sky, theme.fill.ground, theme.fill.intensity]} />
    </>
  );
}

/** Realistic crafted wooden cutting board silhouettes (chamfered butcher block, rounded chef slab, carving board) */
export function makeCustomBoardGeo(shape: BoardShape, H: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = BOARD.L / 2;
  const hd = BOARD.D / 2;

  if (shape === "chamfer-block") {
    const cx = 0.24, cz = 0.22;
    s.moveTo(-hw + cx, -hd);
    s.lineTo(hw - cx, -hd);
    s.lineTo(hw, -hd + cz);
    s.lineTo(hw, hd - cz);
    s.lineTo(hw - cx, hd);
    s.lineTo(-hw + cx, hd);
    s.lineTo(-hw, hd - cz);
    s.lineTo(-hw, -hd + cz);
    s.closePath();
  } else if (shape === "live-edge") {
    const r = 0.14;
    s.moveTo(-hw + r, -hd);
    s.bezierCurveTo(-hw * 0.3, -hd - 0.05, hw * 0.3, -hd + 0.04, hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.bezierCurveTo(hw * 0.3, hd + 0.05, -hw * 0.3, hd - 0.04, -hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    s.closePath();
  } else if (shape === "carving-board") {
    const r = 0.22;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, -0.20);
    s.lineTo(hw + 0.28, -0.15);
    s.quadraticCurveTo(hw + 0.36, 0, hw + 0.28, 0.15);
    s.lineTo(hw, 0.20);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    s.closePath();
  } else if (shape === "rounded-pro") {
    const r = 0.30;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    s.closePath();
  } else {
    // butcher-slab: thick heavy end-grain block with crisp 10cm corner radius
    const r = 0.10;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd);
    s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r);
    s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd);
    s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r);
    s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    s.closePath();
  }

  const bevel = 0.012;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: H - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 28,
  });

  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox!.max.y, 0);

  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x);
    const v = (pos.getZ(i) - bb.min.z) / (bb.max.z - bb.min.z);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

export function SetPieces({ variant }: { variant: StudioVariant }) {
  const { theme, boardShape, seed } = variant;
  const bh = boardShape === "butcher-slab" ? BOARD.H * 1.4 : BOARD.H;

  const mats = useMemo(() => {
    const { map, bumpMap } = customBoardTextures(variant);
    const stone = stoneTexture(theme.counter.base, theme.counter.speck, theme.counter.crack, seed + 5);
    return {
      top: new THREE.MeshPhysicalMaterial({
        map,
        bumpMap,
        bumpScale: 0.008,
        roughness: 0.44,
        metalness: 0.0,
        clearcoat: 0.22, // natural oiled butcher-block satin sheen
        clearcoatRoughness: 0.38,
      }),
      side: new THREE.MeshStandardMaterial({ color: theme.board.edge, roughness: 0.58 }),
      feet: new THREE.MeshStandardMaterial({ color: "#1c1a18", roughness: 0.7, metalness: 0.2 }),
      counter: new THREE.MeshPhysicalMaterial({
        map: stone,
        bumpMap: stone,
        bumpScale: 0.004,
        roughness: 0.62,
        clearcoat: 0.14,
        clearcoatRoughness: 0.45,
      }),
    };
  }, [variant, theme, seed]);

  const boardGeo = useMemo(() => makeCustomBoardGeo(boardShape, bh), [boardShape, bh]);
  const boardMats = useMemo(() => [mats.top, mats.side], [mats]);

  const [scannedStage, setScannedStage] = useState<{
    boardGeo: THREE.BufferGeometry;
    boardMat: THREE.MeshPhysicalMaterial;
    marbleMat: THREE.MeshPhysicalMaterial | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const handle = delayRender("Loading real scanned wooden board & marble");
    const baseUrl = staticFile("");
    const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

    Promise.all([loadRealScannedBoard(normalizedBase, 2.85), loadRealMarbleMaterial(normalizedBase)])
      .then(([b, m]) => {
        if (!cancelled && b) {
          const tintedMat = b.material.clone();
          // Subtle wood warmth variation per videoNumber while preserving 100% real scanned wood grain & carving groove!
          const tints = ["#ffffff", "#f5e9dc", "#ebe3d8", "#f7efe4", "#e8dfd5", "#f2e6d8"];
          tintedMat.color.set(tints[(variant.videoNumber - 1) % tints.length]);
          setScannedStage({ boardGeo: b.geometry, boardMat: tintedMat, marbleMat: m });
        }
        continueRender(handle);
      })
      .catch(() => continueRender(handle));

    return () => {
      cancelled = true;
    };
  }, [variant.videoNumber]);

  const counterY = scannedStage ? -0.228 : -bh - 0.014;

  return (
    <>
      {scannedStage ? (
        <mesh geometry={scannedStage.boardGeo} material={scannedStage.boardMat} position={[0, 0, 0]} castShadow receiveShadow />
      ) : (
        <>
          <mesh geometry={boardGeo} material={boardMats} position={[0, 0, 0]} castShadow receiveShadow />
          <mesh material={mats.feet} position={[0, -bh - 0.007, 0]} castShadow receiveShadow>
            <boxGeometry args={[BOARD.L * 0.84, 0.014, BOARD.D * 0.84]} />
          </mesh>
        </>
      )}
      <mesh
        material={scannedStage?.marbleMat ?? mats.counter}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, counterY, 0]}
        receiveShadow
      >
        <planeGeometry args={[14, 14]} />
      </mesh>
    </>
  );
}

export function Wall({ variant }: { variant: StudioVariant }) {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: brandedWallTexture(variant), toneMapped: false }),
    [variant],
  );
  // Per-set background framing: distance + tilt shift so no two videos share the same backdrop
  const { z, tilt, yaw, y } = useMemo(() => {
    const r = rng(variant.seed + 907);
    return {
      z: -3.05 - r() * 0.85,
      tilt: -0.42 - r() * 0.14,
      yaw: (r() - 0.5) * 0.10,
      y: 2.2 + r() * 0.45,
    };
  }, [variant.seed]);
  return (
    <mesh material={mat} rotation={[tilt, yaw, 0]} position={[0, y, z]}>
      <planeGeometry args={[12.5, 7.5]} />
    </mesh>
  );
}

/** Realistic Out-of-Focus Chef Countertop Props (Feature #5):
 *  Ceramic sea-salt pinch bowl, dark amber olive-oil bottle with brass pourer, folded linen towel,
 *  and fresh rosemary/herb sprig — randomized in placement per videoNumber so the kitchen feels lived-in! */
export function buildChefPropsGroup(variant: StudioVariant): THREE.Group {
  const { seed, theme, accentHex } = variant;
  const bh = variant.boardShape === "butcher-slab" ? BOARD.H * 1.4 : BOARD.H;
  const counterY = -bh - 0.014;
  const r = rng(seed + 313);
  const g = new THREE.Group();

  const sideFlip = variant.videoNumber % 2 === 0 ? 1 : -1;

  // 1) Ceramic Sea-Salt Pinch Ramekin (back-left or back-right corner off the board)
  const bowlMat = new THREE.MeshPhysicalMaterial({ color: "#e8e3da", roughness: 0.35, clearcoat: 0.4 });
  const saltMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.12, 24), bowlMat);
  bowl.position.set(-1.55 * sideFlip + (r() - 0.5) * 0.15, counterY + 0.06, -1.18 + (r() - 0.5) * 0.12);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  const salt = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), saltMat);
  salt.position.set(bowl.position.x, counterY + 0.09, bowl.position.z);
  g.add(bowl, salt);

  // 2) Dark Amber Glass Olive Oil Cruet Bottle + Brushed Brass Spout (opposite back corner)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#3b2310",
    roughness: 0.10,
    metalness: 0.05,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.88, roughness: 0.24 });
  const bottleX = 1.62 * sideFlip + (r() - 0.5) * 0.15;
  const bottleZ = -1.25 + (r() - 0.5) * 0.12;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.52, 24), glassMat);
  body.position.set(bottleX, counterY + 0.26, bottleZ);
  body.castShadow = true;
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
  shoulder.position.set(bottleX, counterY + 0.52, bottleZ);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.18, 18), glassMat);
  neck.position.set(bottleX, counterY + 0.70, bottleZ);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.045, 0.13, 14), brassMat);
  spout.position.set(bottleX, counterY + 0.84, bottleZ);
  g.add(body, shoulder, neck, spout);

  // 3) Folded Waffle-Weave Chef Linen Towel resting beside the front-side edge of the board
  const linenMat = new THREE.MeshStandardMaterial({
    color: theme.counter.base > "#666666" ? "#302d2a" : "#c7bfb3",
    roughness: 0.92,
  });
  const towel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.032, 0.82), linenMat);
  towel.position.set(-1.92 * sideFlip, counterY + 0.016, 0.35 + (r() - 0.5) * 0.18);
  towel.rotation.y = (r() - 0.5) * 0.22;
  towel.castShadow = true;
  towel.receiveShadow = true;
  g.add(towel);

  // 4) Fresh Rosemary / Botanical Herb Sprig resting near the salt bowl
  const stemMat = new THREE.MeshStandardMaterial({ color: "#4a3b28", roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3d5e34", roughness: 0.55 });
  const sprig = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.52, 8), stemMat);
  stem.rotation.z = Math.PI / 2;
  sprig.add(stem);
  for (let i = -5; i <= 5; i++) {
    const lf1 = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 6), leafMat);
    lf1.position.set(i * 0.04, 0.015, 0.025);
    lf1.rotation.set(0.7, 0, -0.4);
    const lf2 = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.09, 6), leafMat);
    lf2.position.set(i * 0.04, 0.015, -0.025);
    lf2.rotation.set(-0.7, 0, -0.4);
    sprig.add(lf1, lf2);
  }
  sprig.position.set(-1.05 * sideFlip, counterY + 0.018, -1.16);
  sprig.rotation.y = 0.35 * sideFlip;
  g.add(sprig);

  const woodMat = new THREE.MeshStandardMaterial({ color: "#4a3222", roughness: 0.66 });
  const steelMat = new THREE.MeshStandardMaterial({ color: "#c2c8cd", metalness: 0.85, roughness: 0.34 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: "#efe9df", roughness: 0.42 });
  const herbMat = new THREE.MeshStandardMaterial({ color: "#41603a", roughness: 0.72 });

  // 5) Beech pepper mill (present on ~2 of every 3 sets)
  if (r() > 0.33) {
    const mill = new THREE.Group();
    const bodyM = new THREE.Mesh(new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0),
        new THREE.Vector2(0.085, 0),
        new THREE.Vector2(0.095, 0.06),
        new THREE.Vector2(0.075, 0.2),
        new THREE.Vector2(0.062, 0.26),
        new THREE.Vector2(0.07, 0.29),
        new THREE.Vector2(0.0, 0.30),
      ],
      22,
    ), woodMat);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), steelMat);
    knob.position.y = 0.315;
    mill.add(bodyM, knob);
    mill.position.set(0.98 * sideFlip + (r() - 0.5) * 0.2, counterY, -0.78 - r() * 0.25);
    mill.castShadow = true;
    g.add(mill);
  }

  // 6) Small espresso cup on saucer (alternating sets)
  if (r() > 0.45) {
    const cup = new THREE.Group();
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.11, 0.012, 26), ceramicMat);
    const cupB = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.044, 0.08, 22), ceramicMat);
    cupB.position.y = 0.046;
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.052, 22), new THREE.MeshStandardMaterial({ color: "#2a170d", roughness: 0.32 }));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.084;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16, Math.PI * 1.35), ceramicMat);
    handle.position.set(0.058, 0.05, 0);
    handle.rotation.y = Math.PI / 2;
    cup.add(saucer, cupB, coffee, handle);
    cup.position.set(-0.72 * sideFlip + (r() - 0.5) * 0.2, counterY + 0.006, -0.86 - r() * 0.3);
    g.add(cup);
  }

  // 7) Bunch of fresh thyme / parsley resting on the counter edge
  if (r() > 0.4) {
    const bunch = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.26, 5), herbMat);
      st.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.5;
      st.position.set((r() - 0.5) * 0.12, 0.008 + r() * 0.01, (r() - 0.5) * 0.09);
      bunch.add(st);
    }
    bunch.position.set(0.42 * sideFlip, counterY + 0.004, -1.42);
    g.add(bunch);
  }

  // 8) Folded tea towel stack / butter dish on remaining corner
  if (r() > 0.5) {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 26), ceramicMat);
    dish.position.set(1.95 * sideFlip, counterY + 0.03, 0.15 + r() * 0.4);
    dish.castShadow = true;
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), ceramicMat);
    lid.position.copy(dish.position).setY(dish.position.y + 0.026);
    g.add(dish, lid);
  }

  return g;
}

export function ChefProps({ variant }: { variant: StudioVariant }) {
  const grp = useMemo(() => buildChefPropsGroup(variant), [variant]);
  return <primitive object={grp} />;
}
