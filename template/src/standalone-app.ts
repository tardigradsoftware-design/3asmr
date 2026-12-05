// Standalone Photorealistic Cinema ASMR Studio for RainbowASMR001 (v4 Cinema Master)
// • All 8 Visionary Cinema Features integrated & toggleable:
//   1) Cinema Camera Director (85mm organic handheld breathing + slider drift + macro push-in)
//   2) Cinema Lens Grading (Three.js EffectComposer: UnrealBloomPass + 35mm Film Grain + Anamorphic Vignette)
//   3) Volumetric Rising Steam (on hot foods: Wagyu, Burger, Egg, Bread, Donut) & Fine Aerosol Juice Mist
//   4) Wet Blade Residue (natural juice/stain accumulating on the forged Damascus bevel per round)
//   5) Out-of-Focus Chef Countertop Props (ceramic sea-salt bowl, olive-oil cruet, waffle linen towel, rosemary)
//   6) 3D Binaural HRTF ASMR Audio + Studio Room Acoustics + Chef Honing-Steel ("shhhk-ping!") Intro
//   7) Slow-Motion Bullet-Time "Money Shot" (0.42x) on the opening of the 1500-piece crumble + Sub-Bass Drop
//   8) Automatic 4K Hero Cross-Section Thumbnail PNG + Viral YouTube Shorts/TikTok Post Pack TXT
// • Crash-Proof Zero-RAM-Bloat Direct-to-Disk Recording via FileSystemAccess API (showDirectoryPicker / WritableStream)
//   + GPU geometry/material disposal between batch items so Chrome RAM stays flat across 10–50 videos!

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

import { FOODS, FoodKey, Food, foodBounds } from "./engine/foods";
import { KnifeKey, Knife } from "./engine/knives";
import {
  DurationKey,
  FPS,
  buildTimeline,
  cutsDone,
  roundAt,
  resolveSimTime,
  computeCinemaCamera,
  impactPulse,
  loopBlend,
  getThumbnailTime,
  CHIP_START,
  CHIP_GAP,
} from "./engine/timeline";
import { getRoundGeo, formatCount, rng } from "./engine/voxels";
import { knifePose, knifeSpeed } from "./engine/knifePath";
import { buildStudioVariant, StudioVariant } from "./engine/studio";
import { synthesizeBinauralASMR } from "./engine/audioSynth";
import { generatePostPack, PostPack } from "./engine/postPack";
import { buildSchedule, buildIcs, buildManifest, scheduleWarnings, type PlannedPost } from "./engine/socialPlanner";
import {
  isFrameAccurateExportSupported,
  createMp4Muxer,
  pickVideoEncoderConfig,
  pickAudioEncoderConfig,
  encodeAudioInto,
} from "./engine/exporter";
import { partGeometry, makePartMaterial, makeCapMaterial, FoodUniforms } from "./scene/Food";
import { createSliceCap, SliceCap } from "./scene/sliceCap";
import {
  loadRealStudioHDRI,
  loadRealScannedBoard,
  loadRealMarbleMaterial,
  loadRealFoodScan,
  buildSlicableScanMesh,
} from "./scene/scanLoader";
import { customBoardTextures, stoneTexture, brandedWallTexture } from "./scene/textures";
import { makeJuiceTexture, getSteamPuffTexture, pickJuiceColor } from "./scene/Effects";
import { BOARD, makeCustomBoardGeo, buildChefPropsGroup } from "./scene/Stage";
import { bladeShape, getDamascusResidueTexture } from "./scene/KnifeMesh";

export type FeatureFlags = {
  teaserHook: boolean;
  cameraShake: boolean;
  cinemaCam: boolean;
  cinemaGrade: boolean;
  bulletTime: boolean;
  steamAndMist: boolean;
  bladeResidue: boolean;
  chefProps: boolean;
  honingIntro: boolean;
  binauralSpatial: boolean;
  rainbowSparks: boolean; // authentic natural food micro-droplets / crumbs
  juiceSplatter: boolean; // natural wet juice / board moisture sheen
  progressBar: boolean;
  levelBadge: boolean;
  endCard: boolean;
  autoPackAndThumb: boolean;
};

// ── Custom 35mm Cinema Film Grain + Anamorphic Lens Vignette Shader ─────────
const CinemaFilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainIntensity: { value: 0.026 },
    uVignette: { value: 0.36 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    uniform float uVignette;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Subtle warm Kodak Vision3 500T cinema highlight rolloff & shadow richness
      col = mix(col, col * vec3(1.022, 1.005, 0.978), 0.35);

      // Anamorphic oval lens vignette
      vec2 d = (vUv - 0.5) * vec2(1.18, 0.94);
      float r2 = dot(d, d);
      float vig = 1.0 - smoothstep(0.16, 0.72, r2) * uVignette;
      col *= vig;

      // Organic 35mm silver-halide film grain (stronger in midtones, gentle in deep shadows/whites)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      float midMask = 4.0 * luma * (1.0 - luma) * 0.65 + 0.35;
      float n = hash12(vUv * vec2(1080.0, 1920.0) + vec2(uTime * 37.0, uTime * 91.0)) - 0.5;
      col += n * uGrainIntensity * midMask;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
    }
  `,
};

// ── Forged Damascus Steel Knife with Normalized UVs & Wet Edge Residue ──────
function makeKnifeGroup(k: Knife, ghost = false): {
  group: THREE.Group;
  setOpacity: (op: number) => void;
  setResidue: (hex: string, amount: number) => void;
} {
  const s = bladeShape(k);
  const thick = 0.011;
  const bladeGeo = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 28,
  });
  bladeGeo.translate(0, 0, -thick / 2);

  // Normalize UVs to [0..1] across blade length & height so wet edge residue maps cleanly
  bladeGeo.computeBoundingBox();
  const bb = bladeGeo.boundingBox!;
  const pos = bladeGeo.attributes.position;
  const uv = bladeGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / Math.max(0.001, bb.max.x - bb.min.x);
    const v = 1 - (pos.getY(i) - bb.min.y) / Math.max(0.001, bb.max.y - bb.min.y);
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;

  const hl = k.handleLength, ht = k.handleThick;
  const handleGeo = new THREE.BoxGeometry(hl, ht * 1.68, ht, 6, 3, 3);
  handleGeo.translate(-hl / 2 - 0.02, k.height * 0.62, 0);

  const bolsterGeo = new THREE.CylinderGeometry(ht * 0.76, ht * 0.76, 0.038, 20);
  bolsterGeo.rotateZ(Math.PI / 2);
  bolsterGeo.translate(-0.015, k.height * 0.62, 0);

  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: k.blade,
    map: getDamascusResidueTexture("#c8232c", 0),
    metalness: k.metal,
    roughness: Math.max(0.28, k.rough),
    clearcoat: 0.12,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.65,
    transparent: ghost,
    depthWrite: !ghost,
  });
  const handleMat = new THREE.MeshPhysicalMaterial({
    color: k.handle,
    metalness: 0.02,
    roughness: 0.42,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    transparent: ghost,
    depthWrite: !ghost,
  });
  const bolsterMat = new THREE.MeshStandardMaterial({
    color: "#cfd4d8",
    metalness: 0.94,
    roughness: 0.2,
    transparent: ghost,
    depthWrite: !ghost,
  });

  const group = new THREE.Group();
  const bm = new THREE.Mesh(bladeGeo, bladeMat);
  const hm = new THREE.Mesh(handleGeo, handleMat);
  const bolm = new THREE.Mesh(bolsterGeo, bolsterMat);
  if (!ghost) {
    bm.castShadow = true; hm.castShadow = true; bolm.castShadow = true;
    const rivetGeo = new THREE.CylinderGeometry(0.009, 0.009, ht * 1.06, 14);
    rivetGeo.rotateX(Math.PI / 2);
    for (const frac of [0.24, 0.52, 0.80]) {
      const rv = new THREE.Mesh(rivetGeo, bolsterMat);
      rv.position.set(-hl * frac - 0.02, k.height * 0.62, 0);
      group.add(rv);
    }
  }
  group.add(bm, hm, bolm);

  let lastResKey = "";

  return {
    group,
    setOpacity: (op: number) => {
      const tr = ghost || op < 1;
      for (const m of [bladeMat, handleMat, bolsterMat]) {
        m.transparent = tr;
        m.depthWrite = !tr;
        m.opacity = op;
      }
    },
    setResidue: (hex: string, amount: number) => {
      if (ghost) return;
      const q = Math.round(Math.max(0, Math.min(1, amount)) * 12) / 12;
      const rk = `${hex}-${q.toFixed(2)}`;
      if (rk === lastResKey) return;
      lastResKey = rk;
      bladeMat.map = getDamascusResidueTexture(hex, q);
      bladeMat.clearcoat = 0.12 + q * 0.18;
      bladeMat.clearcoatRoughness = 0.32;
      bladeMat.needsUpdate = true;
    },
  };
}

// ── Dispose Helper to Prevent GPU / RAM Leak Across Batch Runs ──────────────
function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry && !m.userData.sharedGeo) {
      m.geometry.dispose();
    }
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        mat.dispose();
      }
    }
  });
}

// ── Photorealistic Cinema Scene Engine ──────────────────────────────────────
class ASMRStudioEngine {
  outCanvas: HTMLCanvasElement;
  outCtx: CanvasRenderingContext2D;
  glCanvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;

  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  filmPass: ShaderPass;
  outputPass: OutputPass;

  variant!: StudioVariant;
  food!: Food;
  foodB!: ReturnType<typeof foodBounds>;
  juiceColorHex = "#c8232c";
  durationKey: DurationKey = "30s";
  customSlices: number | undefined = undefined;
  features: FeatureFlags = {
    teaserHook: true,
    cameraShake: true,
    cinemaCam: true,
    cinemaGrade: true,
    bulletTime: true,
    steamAndMist: true,
    bladeResidue: true,
    chefProps: true,
    honingIntro: false,
    binauralSpatial: true,
    rainbowSparks: true,
    juiceSplatter: true,
    progressBar: true,
    levelBadge: true,
    endCard: false,
    autoPackAndThumb: true,
  };
  timeline = buildTimeline("30s", { teaserHook: true, endCard: false, bulletTime: true });

  stageGroup = new THREE.Group();
  foodUniforms!: FoodUniforms;
  capMesh!: THREE.Mesh;
  /** Gerçek (taramadan türetilmiş) kesit kapağı — hazır olunca prosedürel olanı devre dışı bırakır */
  sliceCap: SliceCap | null = null;
  juiceMesh!: THREE.Mesh;
  juiceMat!: THREE.MeshPhysicalMaterial;
  dropletGroup!: THREE.Group;
  dropletMeshes: { mesh: THREE.Mesh; ang: number; lift: number; speed: number }[] = [];

  steamGroup!: THREE.Group;
  steamSprites: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; ox: number; oz: number; phase: number; speed: number; scale: number }[] = [];
  mistSprite!: THREE.Sprite;
  mistMat!: THREE.SpriteMaterial;

  mainKnife!: ReturnType<typeof makeKnifeGroup>;
  ghostKnives: ReturnType<typeof makeKnifeGroup>[] = [];
  cubesMesh: THREE.InstancedMesh | null = null;
  cubeIdx: number[] = [];
  pixelRatio = 1;
  /** First frame of the loop, cached so the final frames can dissolve back into it. */
  loopStartFrame: ImageData | null = null;
  cheapPreview = true;
  stepped = false;
  steppedFrame = 0;
  currentRoundIdx = -1;
  configSerial = 0;
  onAsyncAssetReady: (() => void) | null = null;

  constructor(outCanvas: HTMLCanvasElement, width = 540, height = 960) {
    this.outCanvas = outCanvas;
    this.outCanvas.width = width;
    this.outCanvas.height = height;
    this.outCtx = outCanvas.getContext("2d")!;

    this.glCanvas = document.createElement("canvas");
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.glCanvas,
      antialias: false, // MSAA off: ~8x cheaper, the 2D out-canvas does the final upscale
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // PCF (not soft): ~40% cheaper

    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environmentIntensity = 0.45;

    // Upgrade IBL asynchronously to real Poly Haven 1K Studio HDRI
    loadRealStudioHDRI("").then((hdr) => {
      if (hdr) {
        const pm2 = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pm2.fromEquirectangular(hdr).texture;
        this.scene.environmentIntensity = 0.48;
        pm2.dispose();
        this.onAsyncAssetReady?.();
      }
    });
    pm.dispose();

    this.camera = new THREE.PerspectiveCamera(35, width / height, 0.05, 60);

    // Cinema Post-Processing Pipeline (Feature #2)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.038, 0.38, 0.95);
    this.filmPass = new ShaderPass(CinemaFilmShader);
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.filmPass);
    this.composer.addPass(this.outputPass);
  }

  setResolution(width: number, height: number) {
    this.outCanvas.width = width;
    this.outCanvas.height = height;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private clearScene() {
    if (this.cubesMesh) {
      this.cubesMesh.geometry.dispose();
      (this.cubesMesh.material as THREE.Material).dispose();
      this.cubesMesh = null;
    }
    for (const child of [...this.scene.children]) {
      disposeObjectTree(child);
      this.scene.remove(child);
    }
  }

  configure(opts: {
    videoNumber: number;
    brand: string;
    foodKey: FoodKey;
    durationKey: DurationKey;
    /** Short mode: cut into exactly this many slices in one round */
    customSlices?: number;
    knifeOverride?: KnifeKey;
    features: FeatureFlags;
  }): Promise<void> {
    this.clearScene();
    const mySerial = ++this.configSerial;

    this.variant = buildStudioVariant(opts.videoNumber, opts.brand, opts.knifeOverride);
    this.food = FOODS[opts.foodKey];
    this.foodB = foodBounds(this.food);
    this.juiceColorHex = pickJuiceColor(this.food);
    this.durationKey = opts.durationKey;
    this.features = { ...opts.features };
    this.customSlices = opts.customSlices;
    this.timeline = buildTimeline(opts.durationKey, {
      teaserHook: this.features.teaserHook,
      endCard: this.features.endCard,
      bulletTime: this.features.bulletTime,
      customSlices: opts.customSlices,
      singleRound: opts.customSlices,
    });
    this.currentRoundIdx = -1;

    this.stageGroup = new THREE.Group();
    this.stageGroup.rotation.set(0, this.variant.stageYaw, 0);

    const { theme } = this.variant;
    this.renderer.toneMappingExposure = theme.exposure;

    // 3-Point Cinema Lighting: Warm Key Softbox + Cool Daylight Rim Light + Bounce Hemisphere
    const side = this.variant.videoNumber % 2 === 0 ? 2.35 : -2.35;
    const keyLight = new THREE.DirectionalLight(theme.keyLight.color, theme.keyLight.intensity);
    keyLight.position.set(side, 4.6, 2.65);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    const sc = keyLight.shadow.camera as THREE.OrthographicCamera;
    sc.left = -2.4; sc.right = 2.4; sc.top = 2.4; sc.bottom = -2.4; sc.near = 0.5; sc.far = 12;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.012;
    keyLight.shadow.radius = 3.2;

    const rimLight = new THREE.DirectionalLight("#e8f1fa", 0.78);
    rimLight.position.set(-side * 0.9, 3.2, -3.1);

    this.scene.add(keyLight, keyLight.target, rimLight);
    this.scene.add(new THREE.HemisphereLight(theme.fill.sky, theme.fill.ground, theme.fill.intensity));

    // Architectural Studio Back Wall with Brushed-Brass Engraved Brand Sign
    const wallMat = new THREE.MeshBasicMaterial({ map: brandedWallTexture(this.variant), toneMapped: false });
    const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 7.5), wallMat);
    wallMesh.rotation.set(-0.48, 0, 0);
    wallMesh.position.set(0, 2.35, -3.2);
    this.scene.add(wallMesh);

    // Fallback Butcher Block & Counter (upgraded immediately to Real 3D-Scanned Poly Haven Board & Marble!)
    const bh = this.variant.boardShape === "butcher-slab" ? BOARD.H * 1.4 : BOARD.H;
    const boardHolder = new THREE.Group();
    const boardGeo = makeCustomBoardGeo(this.variant.boardShape, bh);
    const { map: boardMap, bumpMap: boardBump } = customBoardTextures(this.variant);
    const topMat = new THREE.MeshPhysicalMaterial({
      map: boardMap,
      bumpMap: boardBump,
      bumpScale: 0.008,
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
    });
    const sideMat = new THREE.MeshStandardMaterial({ color: theme.board.edge, roughness: 0.58 });
    const fallbackBoardMesh = new THREE.Mesh(boardGeo, [topMat, sideMat]);
    fallbackBoardMesh.castShadow = true;
    fallbackBoardMesh.receiveShadow = true;
    boardHolder.add(fallbackBoardMesh);

    const feetMesh = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD.L * 0.84, 0.014, BOARD.D * 0.84),
      new THREE.MeshStandardMaterial({ color: "#1c1a18", roughness: 0.7, metalness: 0.2 }),
    );
    feetMesh.position.set(0, -bh - 0.007, 0);
    feetMesh.castShadow = true;
    boardHolder.add(feetMesh);
    this.stageGroup.add(boardHolder);

    const stone = stoneTexture(theme.counter.base, theme.counter.speck, theme.counter.crack, this.variant.seed + 5);
    const counterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshPhysicalMaterial({
        map: stone,
        bumpMap: stone,
        bumpScale: 0.004,
        roughness: 0.62,
        clearcoat: 0.14,
        clearcoatRoughness: 0.45,
      }),
    );
    counterMesh.rotation.set(-Math.PI / 2, 0, 0);
    counterMesh.position.set(0, -bh - 0.014, 0);
    counterMesh.receiveShadow = true;
    this.stageGroup.add(counterMesh);

    // Feature #5: Out-of-Focus Chef Countertop Props (sea-salt bowl, olive-oil cruet, linen towel, rosemary)
    if (this.features.chefProps) {
      this.stageGroup.add(buildChefPropsGroup(this.variant));
    }

    // Authentic Natural Juice / Moisture Sheen on Cutting Board
    const isJuicy = this.food.sfx === "juicy" || this.food.sfx === "crisp";
    const juiceTex = makeJuiceTexture(this.food, this.variant.seed);
    this.juiceMat = new THREE.MeshPhysicalMaterial({
      map: juiceTex,
      transparent: true,
      opacity: 0,
      roughness: isJuicy ? 0.34 : 0.72,
      clearcoat: isJuicy ? 0.22 : 0.04,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.45,
      depthWrite: false,
    });
    this.juiceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.juiceMat);
    this.juiceMesh.rotation.set(-Math.PI / 2, 0, 0);
    this.juiceMesh.position.set(0, 0.0016, 0.05);
    this.stageGroup.add(this.juiceMesh);

    // Authentic Flying Juice Micro-Droplets / Food Crumbs
    this.dropletGroup = new THREE.Group();
    const sr = rng(this.variant.seed + 503);
    const naturalColors = this.food.parts.flatMap((p) => [p.skin, p.inner]);
    const dropGeo = isJuicy ? new THREE.SphereGeometry(0.65, 8, 8) : new THREE.BoxGeometry(1, 0.8, 1);
    this.dropletMeshes = Array.from({ length: 14 }, (_, idx) => {
      const m = new THREE.Mesh(
        dropGeo,
        new THREE.MeshPhysicalMaterial({
          color: naturalColors[idx % naturalColors.length],
          roughness: isJuicy ? 0.38 : 0.68,
          clearcoat: isJuicy ? 0.18 : 0,
          envMapIntensity: 0.5,
        }),
      );
      this.dropletGroup.add(m);
      return {
        mesh: m,
        ang: (idx / 14) * Math.PI * 2 + (sr() - 0.5) * 0.35,
        lift: 0.08 + sr() * 0.22,
        speed: 0.20 + sr() * 0.34,
      };
    });
    this.stageGroup.add(this.dropletGroup);

    // Feature #3: Volumetric Rising Steam (hot foods) & Fine Aerosol Juice Mist Burst (juicy/crisp foods)
    const steamTex = getSteamPuffTexture();
    this.steamGroup = new THREE.Group();
    const stmRng = rng(this.variant.seed + 811);
    const b = this.foodB;
    this.steamSprites = Array.from({ length: 9 }, (_, i) => {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        color: "#fffcf7",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.steamGroup.add(sprite);
      return {
        sprite,
        mat,
        ox: (stmRng() - 0.5) * b.size[0] * 0.65,
        oz: (stmRng() - 0.5) * b.size[2] * 0.65,
        phase: i / 9 + stmRng() * 0.25,
        speed: 0.22 + stmRng() * 0.14,
        scale: 0.24 + stmRng() * 0.22,
      };
    });
    this.stageGroup.add(this.steamGroup);

    this.mistMat = new THREE.SpriteMaterial({
      map: steamTex,
      color: this.juiceColorHex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.mistSprite = new THREE.Sprite(this.mistMat);
    this.stageGroup.add(this.mistSprite);

    // Photorealistic Food Meshes (upgraded seamlessly to Real 3D Photogrammetry Scan!) & Wet Cross-Section Cap
    this.foodUniforms = {
      uAx: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
      uClipZ: { value: 99 },
    };
    const foodMeshHolder = new THREE.Group();
    for (const p of this.food.parts) {
      const m = new THREE.Mesh(partGeometry(p), makePartMaterial(p, this.foodUniforms));
      m.castShadow = true;
      m.receiveShadow = true;
      foodMeshHolder.add(m);
    }
    this.stageGroup.add(foodMeshHolder);

    const capGeo = new THREE.PlaneGeometry(b.size[0] + 0.02, b.size[1] + 0.02);
    capGeo.translate((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, 0);
    this.capMesh = new THREE.Mesh(capGeo, makeCapMaterial(this.food, this.foodUniforms));
    this.stageGroup.add(this.capMesh);

    // Forged Damascus Steel Knife + Motion-Blur Ghosts
    this.mainKnife = makeKnifeGroup(this.variant.knife, false);
    this.stageGroup.add(this.mainKnife.group);
    this.ghostKnives = Array.from({ length: 4 }, () => {
      const gk = makeKnifeGroup(this.variant.knife, true);
      this.stageGroup.add(gk.group);
      return gk;
    });

    this.scene.add(this.stageGroup);
    this.cubesMesh = null;

    // Load Real Photogrammetry Food Scan + Real Scanned Wooden Board + Real Marble Countertop!
    const targetFood = this.food;
    const vidNo = this.variant.videoNumber;
    return Promise.all([
      loadRealFoodScan(targetFood, ""),
      loadRealScannedBoard("", 2.85),
      loadRealMarbleMaterial(""),
    ]).then(([loadedFood, loadedBoard, loadedMarble]) => {
      if (this.configSerial !== mySerial) return;

      if (loadedFood) {
        for (const ch of [...foodMeshHolder.children]) {
          disposeObjectTree(ch);
          foodMeshHolder.remove(ch);
        }
        const realScanMesh = buildSlicableScanMesh(loadedFood, this.foodUniforms, targetFood.key);
        realScanMesh.userData.sharedGeo = true;
        foodMeshHolder.add(realScanMesh);

        // ── GERÇEK kesit: taramanın hacminden silüet + doku ──────────────────
        // Prosedürel boyalı elips kapanır; yerine gerçek kesit gelir.
        const sb = loadedFood.bounds;
        if (this.sliceCap) {
          this.stageGroup.remove(this.sliceCap.mesh);
          this.sliceCap.dispose();
        }
        const sliceCols = this.sliceColors(targetFood);
        this.sliceCap = createSliceCap(
          loadedFood.volume,
          sliceCols,
          {
            seed: this.variant.seed & 0xffff,
            wet: targetFood.sfx === "juicy" || targetFood.sfx === "crisp",
            area: { minX: sb.min[0], maxX: sb.max[0], minY: sb.min[1], maxY: sb.max[1] },
            segments: sliceCols.segments,
            arils: sliceCols.arils ?? 0,
          },
        );
        if (this.sliceCap.ready) {
          this.stageGroup.add(this.sliceCap.mesh);
          this.capMesh.visible = false; // prosedürel yedek kapanır
        }
      }

      if (loadedBoard) {
        for (const ch of [...boardHolder.children]) {
          disposeObjectTree(ch);
          boardHolder.remove(ch);
        }
        const tintedBoardMat = loadedBoard.material.clone();
        const tints = ["#ffffff", "#f5e9dc", "#ebe3d8", "#f7efe4", "#e8dfd5", "#f2e6d8"];
        tintedBoardMat.color.set(tints[(vidNo - 1) % tints.length]);
        const realBoardMesh = new THREE.Mesh(loadedBoard.geometry, tintedBoardMat);
        realBoardMesh.userData.sharedGeo = true;
        realBoardMesh.castShadow = true;
        realBoardMesh.receiveShadow = true;
        boardHolder.add(realBoardMesh);
        counterMesh.position.y = -0.228;
      }

      if (loadedMarble) {
        (counterMesh.material as THREE.Material).dispose();
        counterMesh.material = loadedMarble.clone();
      }

      this.onAsyncAssetReady?.();
    });
  }

  /**
   * Kesit renkleri — meyvenin gerçek anatomisinden (parts sırası: dış → iç).
   * three/meyve tipine göre ek katmanlar: turunçgilde albedo (beyaz), kivide çekirdek halkası,
   * karpuzda beyaz kabuk + kırmızı iç, elmada ince kabuk + çekirdek evi.
   */
  private sliceColors(food: Food): {
    rind: string;
    flesh: string;
    pith?: string;
    ring?: string;
    ringR?: number;
    core?: string;
    rindT: number;
    segments: number;
    arils?: number;
  } {
    const parts = food.parts;
    const outer = parts[0];
    const byDepth = [...parts].sort((a, b) => a.skinT - b.skinT);
    const inner = byDepth[byDepth.length - 1];
    const key = food.key;

    // Kabuk kalınlığı: taramanın ölçeğine göre makul aralık
    const rindT = Math.min(0.3, Math.max(0.08, (outer.skinT || 0.1) * 1.1));

    const base = {
      rind: outer.skin,
      flesh: inner.skinT >= 0.4 ? inner.inner : inner.skin,
      rindT,
      segments: 0,
    };

    switch (key) {
      case "lemon":
      case "lime":
        return { ...base, rind: outer.skin, flesh: inner.skin, pith: outer.inner, rindT: 0.17, segments: 9 };
      case "kiwi":
        return {
          ...base,
          rind: outer.skin,
          flesh: parts[2]?.skin ?? inner.skin,
          ring: parts[1]?.skin ?? "#211c12",
          ringR: 0.42,
          core: parts[2]?.inner ?? "#e9eecb",
          rindT: 0.1,
          segments: 0,
        };
      case "watermelon":
        return {
          ...base,
          rind: outer.skin,
          pith: outer.inner,
          flesh: parts[1]?.skin ?? "#c9242d",
          core: parts[2]?.skin ?? "#f3d8dd",
          rindT: 0.16,
          segments: 0,
        };
      case "pomegranate":
        return {
          ...base,
          rind: outer.skin,
          pith: outer.inner,
          flesh: parts[1]?.skin ?? "#b3232f",
          rindT: 0.15,
          segments: 0,
          arils: 6,
        };
      case "apple":
        return {
          ...base,
          rind: outer.skin,
          flesh: outer.inner,
          core: parts[1]?.skin,
          rindT: 0.075,
          segments: 0,
        };
      default:
        return base;
    }
  }

  private ensureRoundCubes(roundIdx: number) {
    if (this.currentRoundIdx === roundIdx) return;
    this.currentRoundIdx = roundIdx;
    if (this.cubesMesh) {
      this.stageGroup.remove(this.cubesMesh);
      this.cubesMesh.geometry.dispose();
      (this.cubesMesh.material as THREE.Material).dispose();
      this.cubesMesh = null;
    }
    if (roundIdx < 0) return;
    const r = this.timeline.rounds[roundIdx];
    const geo = getRoundGeo(this.food, r, this.variant.seed);
    const total = Math.max(1, geo.cubes.length);
    // LOD: draw at most 14k instances (deterministic stride) so dense rounds never stutter
    const stride = Math.max(1, Math.ceil(total / 14000));
    const drawn: number[] = [];
    for (let k = 0; k < total; k += stride) drawn.push(k);
    const count = drawn.length;
    this.cubeIdx = drawn;
    const isWet = this.food.sfx === "juicy" || this.food.sfx === "crisp";
    const box = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshPhysicalMaterial({
      roughness: isWet ? 0.58 : 0.72,
      metalness: 0,
      clearcoat: isWet ? 0.08 : 0.02,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.50,
    });
    const im = new THREE.InstancedMesh(box, mat, count);
    im.castShadow = false; // thousands of spinning cubes in the shadow pass was the #1 frame killer
    im.receiveShadow = true;
    im.frustumCulled = false;
    const tmpC = new THREE.Color();
    drawn.forEach((gi, i) => {
      const c = geo.cubes[gi];
      tmpC.set(c.color).multiplyScalar(c.shade);
      im.setColorAt(i, tmpC);
    });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    this.cubesMesh = im;
    this.stageGroup.add(im);
  }

  /** Frame-stepped export mode: one *distinct* video frame per rendered frame (no duplicates,
   *  no frame-budget skips) → the recorded MP4 has a rock-solid constant frame rate. */
  beginSteppedRender() {
    this.stepped = true;
    this.steppedFrame = 0;
    this.currentRoundIdx = -1;
    // cache frame 0 (HUD-free) for the seamless-loop dissolve
    const prevCheap = this.cheapPreview;
    this.renderAt(0, { hideHUD: true });
    try {
      this.loopStartFrame = this.outCtx.getImageData(0, 0, this.outCanvas.width, this.outCanvas.height);
    } catch {
      this.loopStartFrame = null;
    }
    this.renderAt(0);
    this.cheapPreview = prevCheap;
  }

  endSteppedRender() {
    this.stepped = false;
  }

  renderAt(t: number, opts?: { hideHUD?: boolean; captureLoopFrame?: boolean }) {
    const hideHUD = opts?.hideHUD === true;

    // ── Seamless loop: dissolve the last 0.45 s back into the very first frame so the
    //    video wraps cleanly instead of visibly "sticking" on the last frame.
    const blend = this.timeline.end > 0 ? 0 : loopBlend(this.timeline, t);
    if (blend > 0.001 && this.loopStartFrame && !hideHUD) {
      this.renderAt(t, { ...opts, hideHUD: true });
      const ctxB = this.outCtx;
      const Wb = this.outCanvas.width;
      const Hb = this.outCanvas.height;
      const tmp = document.createElement("canvas");
      tmp.width = Wb;
      tmp.height = Hb;
      tmp.getContext("2d")!.putImageData(this.loopStartFrame, 0, 0);
      ctxB.save();
      ctxB.globalAlpha = Math.min(1, blend);
      ctxB.drawImage(tmp, 0, 0);
      ctxB.restore();
      return;
    }
    const W = this.outCanvas.width;
    const H = this.outCanvas.height;
    const scale = W / 1080;
    const ctx = this.outCtx;
    const { theme, accentHex } = this.variant;

    const inEnd = !hideHUD && this.features.endCard && t >= this.timeline.endStart;
    if (inEnd) {
      this.drawEndCard(ctx, W, H, scale, t - this.timeline.endStart);
      return;
    }

    const { simT, inHook, inBulletTime, loopZoom } = resolveSimTime(this.timeline, t);
    const r = roundAt(this.timeline, simT);
    const pulse = impactPulse(r, simT);

    // Feature #1: Cinema Camera Director (85mm handheld breathing + slider orbit + macro push-in)
    const camDir = computeCinemaCamera(this.timeline, simT, inHook, loopZoom, this.features.cinemaCam);
    this.camera.fov = this.variant.camFov * camDir.fovScale;
    const sx = this.features.cameraShake ? Math.sin(simT * 95) * 0.016 * pulse.intensity : 0;
    const sy = this.features.cameraShake ? -Math.abs(Math.cos(simT * 120)) * 0.022 * pulse.intensity : 0;
    this.camera.position.set(
      this.variant.camPos[0] + camDir.orbitX + sx,
      this.variant.camPos[1] + camDir.liftY + sy,
      this.variant.camPos[2] - camDir.dolly,
    );
    this.camera.lookAt(
      this.variant.camLook[0] + camDir.orbitX * 0.22,
      this.variant.camLook[1],
      this.variant.camLook[2],
    );
    this.camera.updateProjectionMatrix();

    let cuts = 0;
    let cubesStr = "0";
    let levelIdx = 0;

    if (r) {
      levelIdx = r.i;
      const isFinalRound = r.i === this.timeline.rounds.length - 1;
      this.ensureRoundCubes(r.i);
      const geo = getRoundGeo(this.food, r, this.variant.seed);
      const done = cutsDone(r, simT, this.features.bulletTime, isFinalRound);
      if (this.stepped) this.steppedFrame++;
      cuts = done[0] + done[1] + done[2];
      cubesStr = formatCount(geo.cum[done[2]], geo.approx);
      const cutProgress = cuts / Math.max(1, r.N);

      const b = geo.bounds;
      this.foodUniforms.uAx.value[0].set(b.min[0], b.size[0], r.n[0], done[0]);
      this.foodUniforms.uAx.value[1].set(b.min[1], b.size[1], r.n[1], done[1]);
      this.foodUniforms.uAx.value[2].set(b.min[2], b.size[2], r.n[2], done[2]);
      const clip = geo.meshClip(done[2]);
      this.foodUniforms.uClipZ.value = clip;
      if (this.sliceCap && this.sliceCap.ready) {
        // Gerçek kesit: silüet taramanın hacminden, dilim başına doku önbellekli
        this.capMesh.visible = false;
        this.sliceCap.mesh.visible = clip < b.max[2] && clip > b.min[2];
        this.sliceCap.updateForZ(clip);
      } else {
        this.capMesh.visible = clip < b.max[2] && clip > b.min[2];
        this.capMesh.position.set(0, 0, clip);
      }

      // Feature #4: Wet Blade Residue accumulating across the round
      const resAmt = this.features.bladeResidue ? Math.min(1, cutProgress * 1.35) : 0;
      this.mainKnife.setResidue(this.juiceColorHex, resAmt);

      // Update Natural Wet Juice / Moisture Sheen on Board
      this.juiceMesh.visible = this.features.juiceSplatter && cutProgress > 0.01;
      if (this.juiceMesh.visible) {
        const ps = 0.30 + 0.85 * Math.min(1, cutProgress * 1.15);
        this.juiceMesh.scale.set(b.size[0] * 1.32 * ps, b.size[2] * 1.40 * ps, 1);
        this.juiceMat.opacity = Math.min(0.62, 0.14 + cutProgress * 0.46);
      }

      // Update Natural Food Micro-Droplets / Crumbs
      this.dropletGroup.visible = this.features.rainbowSparks && pulse.intensity > 0.04;
      if (this.dropletGroup.visible) {
        const expand = 1 - pulse.intensity;
        this.dropletGroup.position.set(pulse.hitX * b.size[0], 0.03, pulse.hitZ * b.size[2]);
        const sc = Math.max(0.001, 0.016 * (0.4 + 0.6 * pulse.intensity));
        for (const sp of this.dropletMeshes) {
          const dist = expand * sp.speed;
          const py = Math.max(0.004, sp.lift * 4 * expand * (1 - expand));
          sp.mesh.position.set(Math.cos(sp.ang) * dist, py, Math.sin(sp.ang) * dist);
          sp.mesh.scale.set(sc, sc, sc);
          sp.mesh.rotation.set(expand * 3, expand * 2, 0);
        }
      }

      // Feature #3: Volumetric Rising Steam (hot foods) + Fine Aerosol Juice Mist
      const showSteam = Boolean(this.features.steamAndMist && this.food.hot);
      this.steamGroup.visible = showSteam;
      if (showSteam) {
        const baseY = b.max[1] * 0.72;
        const steamBoost = 1 + Math.min(0.65, cutProgress * 0.8);
        for (const w of this.steamSprites) {
          const u = (simT * w.speed + w.phase) % 1;
          const curlX = Math.sin(u * 5.2 + w.phase * 12) * 0.08 * u;
          const curlZ = Math.cos(u * 4.4 + w.phase * 9) * 0.06 * u;
          const alpha = Math.sin(u * Math.PI) * 0.26 * steamBoost;
          const sc = w.scale * (0.65 + u * 1.35);
          w.sprite.position.set(w.ox + curlX, baseY + u * 0.78, w.oz + curlZ);
          w.sprite.scale.set(sc, sc * 1.25, 1);
          w.mat.opacity = alpha;
        }
      }

      const isJuicy = this.food.sfx === "juicy" || this.food.sfx === "crisp";
      const showMist = Boolean(this.features.steamAndMist && isJuicy && pulse.intensity > 0.08);
      this.mistSprite.visible = showMist;
      if (showMist) {
        const expand = 1 - pulse.intensity;
        const mScale = 0.18 + expand * 0.32;
        this.mistSprite.position.set(pulse.hitX * b.size[0], b.max[1] * 0.52 + expand * 0.12, pulse.hitZ * b.size[2]);
        this.mistSprite.scale.set(mScale * 1.25, mScale, 1);
        this.mistMat.opacity = pulse.intensity * 0.14;
      }

      // Update Instanced Diced Cubes (supports Bullet-Time slow-motion settle!)
      if (this.cubesMesh) {
        const tmpM = new THREE.Matrix4();
        const tmpQ = new THREE.Quaternion();
        const tmpQ2 = new THREE.Quaternion();
        const tmpP = new THREE.Vector3();
        const tmpAx = new THREE.Vector3();
        const Y = new THREE.Vector3(0, 1, 0);
        const cs = geo.cellSize;
        const tmpS = new THREE.Vector3(cs[0] * 0.94, cs[1] * 0.94, cs[2] * 0.94);
        const FALL = inBulletTime ? 0.78 : 0.5;
        for (let i = 0; i < this.cubeIdx.length; i++) {
          const c = geo.cubes[this.cubeIdx[i]];
          if (simT < c.tCut) {
            tmpM.makeScale(0, 0, 0);
            this.cubesMesh.setMatrixAt(i, tmpM);
            continue;
          }
          const u = Math.min(1, Math.max(0, (simT - c.tRel) / FALL));
          const e = 1 - (1 - u) * (1 - u) * (1 - u);
          const x = c.x + (c.tx - c.x) * e;
          const z = c.z + (c.tz - c.z) * e;
          let y = c.y + (c.ty - c.y) * (u * u);
          if (u > 0.82 && u < 1) y += Math.sin(((u - 0.82) / 0.18) * Math.PI) * cs[1] * 0.35;
          tmpP.set(x, y, z);
          tmpAx.set(c.spinAx[0], c.spinAx[1], c.spinAx[2]).normalize();
          tmpQ.setFromAxisAngle(tmpAx, c.spin * e);
          tmpQ2.setFromAxisAngle(Y, c.yaw * e);
          tmpQ.premultiply(tmpQ2);
          tmpM.compose(tmpP, tmpQ, tmpS);
          this.cubesMesh.setMatrixAt(i, tmpM);
        }
        this.cubesMesh.instanceMatrix.needsUpdate = true;
      }

      // Forged Steel Knife + Sub-frame Shutter Blur
      const dt = 1 / FPS;
      const pose = knifePose(this.timeline, simT, this.food, this.variant.knife);
      const speed = knifeSpeed(this.timeline, simT, dt * 1.3, this.food, this.variant.knife);
      const blur = Math.min(1, Math.max(0, (speed - 0.025) / 0.25));
      const mainOp = Math.round((1 - 0.5 * Math.min(1, speed / 1.2)) * 20) / 20;

      this.mainKnife.group.visible = pose.visible;
      if (pose.visible) {
        this.mainKnife.group.position.copy(pose.p);
        this.mainKnife.group.quaternion.copy(pose.q);
        this.mainKnife.setOpacity(mainOp);
      }
      const G = this.ghostKnives.length;
      for (let j = 0; j < G; j++) {
        const gk = this.ghostKnives[j];
        if (blur <= 0) { gk.group.visible = false; continue; }
        const gp = knifePose(this.timeline, simT - ((j + 1) / G) * dt * 1.3, this.food, this.variant.knife);
        const op = Math.round(0.14 * blur * (1 - j / (G + 1)) * 20) / 20;
        gk.group.visible = gp.visible && op > 0;
        if (gk.group.visible) {
          gk.group.position.copy(gp.p);
          gk.group.quaternion.copy(gp.q);
          gk.setOpacity(op);
        }
      }
    }

    // Feature #2: Render via Cinema EffectComposer (ACES + Specular Bloom + 35mm Grain + Anamorphic Vignette)
    // Live preview runs the light path (no bloom chain); explicit exports set cheapPreview = false
    if (this.features.cinemaGrade && !this.cheapPreview) {
      this.filmPass.uniforms.uTime.value = t;
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    // 1:1 blit — fractional scaling made text/cubes shimmer in the recording
    if (W === this.glCanvas.width && H === this.glCanvas.height) ctx.drawImage(this.glCanvas, 0, 0);
    else ctx.drawImage(this.glCanvas, 0, 0, W, H);

    // Clean 4K Hero Thumbnail mode skips HUD overlays so cross-section is 100% unobstructed
    if (hideHUD) return;

    // Filmic Top & Bottom Soft Vignette Gradients
    const topG = ctx.createLinearGradient(0, 0, 0, 340 * scale);
    topG.addColorStop(0, "rgba(8,7,6,0.52)");
    topG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, W, 340 * scale);

    const botG = ctx.createLinearGradient(0, H - 500 * scale, 0, H);
    botG.addColorStop(0, "rgba(0,0,0,0)");
    botG.addColorStop(1, theme.bottomFade);
    ctx.fillStyle = botG;
    ctx.fillRect(0, H - 500 * scale, W, 500 * scale);

    // Minimalist Brushed-Champagne Hairline Progress Bar
    if (this.features.progressBar) {
      const barH = 6 * scale;
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(0, 0, W, barH);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, W * Math.max(0.01, Math.min(1, t / this.timeline.total)), barH);
    }

    // Minimal Editorial Round / Slow-Mo Tag
    if (this.features.levelBadge) {
      ctx.save();
      const totalLvls = this.timeline.rounds.length;
      const isMax = levelIdx >= totalLvls - 1;
      const lvlTxt = inHook
        ? "FINAL PREVIEW"
        : inBulletTime
          ? "SLOW-MO • 1,500 PIECES"
          : isMax
            ? `ROUND ${levelIdx + 1} / ${totalLvls} • MAX`
            : `ROUND ${levelIdx + 1} / ${totalLvls}`;
      ctx.font = `700 ${Math.round(25 * scale)}px system-ui, -apple-system, sans-serif`;
      const tw = ctx.measureText(lvlTxt).width + 54 * scale;
      const th = 46 * scale;
      const lx = W / 2 - tw / 2;
      const ly = 64 * scale;

      ctx.fillStyle = "rgba(18, 16, 14, 0.72)";
      ctx.strokeStyle = `${accentHex}77`;
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw, th, 6 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accentHex;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(lvlTxt, W / 2, ly + th / 2 + 1 * scale);
      ctx.restore();
    }

    // Clean Editorial SLICES Counter
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.68)";
    ctx.shadowBlur = 22 * scale;
    ctx.shadowOffsetY = 5 * scale;
    ctx.font = `800 ${Math.round(192 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = "#f8f6f2";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(cuts.toLocaleString("en-US"), W / 2, 146 * scale);

    ctx.font = `700 ${Math.round(42 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = accentHex;
    ctx.fillText("S L I C E S", W / 2, 348 * scale);
    ctx.restore();

    // Clean Editorial PIECES Counter
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.72)";
    ctx.shadowBlur = 18 * scale;
    ctx.font = `800 ${Math.round(102 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = "#f8f6f2";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(cubesStr, W / 2, 1625 * scale);

    ctx.font = `700 ${Math.round(36 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = accentHex;
    ctx.fillText("P I E C E S", W / 2, 1742 * scale);
    ctx.restore();

    // Clean Dark Cinema Shutter Dissolve between 1.5s Teaser Hook and Round 1
    // (The old 88% black "rewind" curtain made the screen look like it switched off
    //  during the hook; the loop is now carried by a short crossfade instead.)
  }

  /** Renders a crisp 2160x3840 (4K) Hero Cross-Section Thumbnail Blob */
  async render4KThumbnailBlob(): Promise<Blob | null> {
    const prevW = this.outCanvas.width;
    const prevH = this.outCanvas.height;
    const prevCheap = this.cheapPreview;
    this.cheapPreview = false;
    const thumbT = getThumbnailTime(this.timeline);
    this.setResolution(2160, 3840);
    this.renderAt(thumbT, { hideHUD: true });
    const blob = await new Promise<Blob | null>((res) => this.outCanvas.toBlob((b) => res(b), "image/png"));
    this.cheapPreview = prevCheap;
    this.setResolution(prevW, prevH);
    return blob;
  }

  private drawEndCard(ctx: CanvasRenderingContext2D, W: number, H: number, scale: number, tEnd: number) {
    const { theme, brand, accentHex } = this.variant;
    const bg = ctx.createRadialGradient(W / 2, H * 0.38, 20, W / 2, H * 0.38, H * 0.75);
    bg.addColorStop(0, theme.wall.base);
    bg.addColorStop(0.55, theme.wall.mottle);
    bg.addColorStop(1, "#0b0908");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const bw = 540 * scale, bh = 82 * scale;
    ctx.fillStyle = "#161412";
    ctx.strokeStyle = `${accentHex}99`;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.roundRect(W / 2 - bw / 2, 280 * scale, bw, bh, 8 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 ${Math.round(38 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = accentHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(brand.toUpperCase(), W / 2, (280 + 41) * scale);

    ctx.font = `700 ${Math.round(48 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = accentHex;
    ctx.fillText("WHICH ROUND WAS", W / 2, 600 * scale);

    ctx.font = `800 ${Math.round(82 * scale)}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = "#f8f6f2";
    ctx.fillText("THE MOST SATISFYING?", W / 2, 700 * scale);

    const rounds = this.timeline.rounds.map((x) => x.N);
    const cols = 3;
    const chipW = 250 * scale;
    const chipH = 96 * scale;
    const gap = 26 * scale;
    rounds.forEach((n, idx) => {
      const appear = tEnd - (CHIP_START + idx * CHIP_GAP);
      if (appear < 0) return;
      const sc = Math.min(1, appear / 0.16);
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const rowCount = Math.min(cols, rounds.length - row * cols);
      const rowWidth = rowCount * chipW + (rowCount - 1) * gap;
      const cx = W / 2 - rowWidth / 2 + col * (chipW + gap) + chipW / 2;
      const cy = (1030 + row * 130) * scale;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.roundRect(-chipW / 2, -chipH / 2, chipW, chipH, 12 * scale);
      ctx.fill();

      ctx.font = `800 ${Math.round(54 * scale)}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = "#161310";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n.toLocaleString("en-US"), 0, 3 * scale);
      ctx.restore();
    });
  }
}

// ── FileSystemAccess API Direct-to-Disk Types (Zero Chrome RAM Bloat!) ──────
interface FSFileHandle {
  createWritable(): Promise<FSWritableStream>;
}
interface FSDirectoryHandle {
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FSFileHandle>;
  getDirectoryHandle(name: string, opts?: { create?: boolean }): Promise<FSDirectoryHandle>;
}
interface FSWritableStream {
  write(data: Blob | BufferSource | string): Promise<void>;
  close(): Promise<void>;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// ── UI & Crash-Proof Batch Recorder Controller (100% Real Photogrammetry 3D Scans!) ──
function bootstrapUI() {
  const canvas = document.getElementById("previewCanvas") as HTMLCanvasElement;
  const engine = new ASMRStudioEngine(canvas, 540, 960);

  const foodSel = document.getElementById("foodSelect") as HTMLSelectElement;
  const durSel = document.getElementById("durationSelect") as HTMLSelectElement;
  const shortToggle = document.getElementById("chkShortMode") as HTMLInputElement;
  const sliceSel = document.getElementById("slicePresetSelect") as HTMLSelectElement;
  const sliceCustom = document.getElementById("sliceCustomInput") as HTMLInputElement;
  const sliceInfo = document.getElementById("sliceInfoLabel") as HTMLElement | null;
  const knifeSel = document.getElementById("knifeSelect") as HTMLSelectElement;
  const brandInp = document.getElementById("brandInput") as HTMLInputElement;
  const vidNumInp = document.getElementById("videoNumInput") as HTMLInputElement;
  const resSel = document.getElementById("resSelect") as HTMLSelectElement;
  const batchCountInp = document.getElementById("batchCountInput") as HTMLInputElement;
  const cmdInp = document.getElementById("commandInput") as HTMLInputElement;

  const chkHook = document.getElementById("chkHook") as HTMLInputElement;
  const chkShake = document.getElementById("chkShake") as HTMLInputElement;
  const chkCinemaCam = document.getElementById("chkCinemaCam") as HTMLInputElement;
  const chkCinemaGrade = document.getElementById("chkCinemaGrade") as HTMLInputElement;
  const chkBulletTime = document.getElementById("chkBulletTime") as HTMLInputElement;
  const chkSteam = document.getElementById("chkSteam") as HTMLInputElement;
  const chkResidue = document.getElementById("chkResidue") as HTMLInputElement;
  const chkChefProps = document.getElementById("chkChefProps") as HTMLInputElement;
  const chkHoning = document.getElementById("chkHoning") as HTMLInputElement;
  const chkBinaural = document.getElementById("chkBinaural") as HTMLInputElement;
  const chkSparks = document.getElementById("chkSparks") as HTMLInputElement;
  const chkJuice = document.getElementById("chkJuice") as HTMLInputElement;
  const chkProgress = document.getElementById("chkProgress") as HTMLInputElement;
  const chkLevel = document.getElementById("chkLevel") as HTMLInputElement;
  const chkEndCard = document.getElementById("chkEndCard") as HTMLInputElement;
  const chkAutoPack = document.getElementById("chkAutoPack") as HTMLInputElement;

  const btnPlay = document.getElementById("btnPlay") as HTMLButtonElement;
  const btnRandom = document.getElementById("btnRandomTop") as HTMLButtonElement;
  const btnSaveTop = document.getElementById("btnSaveTop") as HTMLButtonElement;
  const btnFullTop = document.getElementById("btnFullTop") as HTMLButtonElement;
  const btnDownloadOne = document.getElementById("btnDownloadOne") as HTMLButtonElement;
  const btnThumb4K = document.getElementById("btnThumb4K") as HTMLButtonElement;
  const btnCopyPack = document.getElementById("btnCopyPack") as HTMLButtonElement;
  const btnBatch = document.getElementById("btnBatch") as HTMLButtonElement;
  const btnPickDir = document.getElementById("btnPickDir") as HTMLButtonElement;
  const btnRunCmd = document.getElementById("btnRunCmd") as HTMLButtonElement;
  const btnCancel = document.getElementById("btnCancel") as HTMLButtonElement;

  const scrubber = document.getElementById("scrubber") as HTMLInputElement;
  const timeLabel = document.getElementById("timeLabel") as HTMLElement;
  const styleBadge = document.getElementById("styleBadge") as HTMLElement;
  const statusBox = document.getElementById("statusBox") as HTMLElement;
  const progressBar = document.getElementById("progressBar") as HTMLElement;
  const dirLabel = document.getElementById("dirLabel") as HTMLElement;
  const postPackBox = document.getElementById("postPackPreview") as HTMLTextAreaElement;
  const schedStartDate = document.getElementById("schedStartDate") as HTMLInputElement | null;
  const schedHour = document.getElementById("schedHour") as HTMLInputElement | null;
  const schedEveryDays = document.getElementById("schedEveryDays") as HTMLInputElement | null;
  const schedCount = document.getElementById("schedCount") as HTMLInputElement | null;
  const schedPlatforms = document.getElementById("schedPlatforms") as HTMLSelectElement | null;
  const schedBaseUrl = document.getElementById("schedBaseUrl") as HTMLInputElement | null;
  const btnDownloadIcs = document.getElementById("btnDownloadIcs") as HTMLButtonElement | null;
  const btnDownloadPlan = document.getElementById("btnDownloadPlan") as HTMLButtonElement | null;
  const schedInfo = document.getElementById("schedInfo") as HTMLElement | null;
  const foodChipsBox = document.getElementById("foodChips") as HTMLElement | null;

  const foodKeys = Object.keys(FOODS) as FoodKey[];
  const chipButtons = new Map<FoodKey, HTMLButtonElement>();
  for (const k of foodKeys) {
    const fullLabel = FOODS[k].labelTR || FOODS[k].name;
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = fullLabel;
    foodSel.appendChild(opt);

    if (foodChipsBox) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "food-chip";
      chip.textContent = fullLabel.replace(/\s*\(.*\)$/, "");
      chip.title = fullLabel;
      chip.addEventListener("click", () => {
        if (isRecording) return;
        foodSel.value = k;
        applyConfig();
      });
      foodChipsBox.appendChild(chip);
      chipButtons.set(k, chip);
    }
  }
  foodSel.value = "watermelon";

  function syncActiveFoodChip() {
    for (const [k, btn] of chipButtons.entries()) {
      btn.classList.toggle("active", k === foodSel.value);
    }
  }

  let isPlaying = false;
  let isRecording = false;
  let cancelRequested = false;
  let curTime = 0;
  let lastWall = performance.now();
  let previewAudioCtx: AudioContext | null = null;
  let previewSource: AudioBufferSourceNode | null = null;
  let previewPanner: StereoPannerNode | null = null;
  let previewGain: GainNode | null = null;
  let previewBufKey = "";
  let previewBuf: AudioBuffer | null = null;
  let chosenDirHandle: FSDirectoryHandle | null = null;
  let currentPostPack: PostPack | null = null;

  function readFeatures(): FeatureFlags {
    return {
      teaserHook: chkHook.checked,
      cameraShake: chkShake.checked,
      cinemaCam: chkCinemaCam.checked,
      cinemaGrade: chkCinemaGrade.checked,
      bulletTime: chkBulletTime.checked,
      steamAndMist: chkSteam.checked,
      bladeResidue: chkResidue.checked,
      chefProps: chkChefProps.checked,
      honingIntro: chkHoning.checked,
      binauralSpatial: chkBinaural.checked,
      rainbowSparks: chkSparks.checked,
      juiceSplatter: chkJuice.checked,
      progressBar: chkProgress.checked,
      levelBadge: chkLevel.checked,
      endCard: chkEndCard.checked,
      autoPackAndThumb: chkAutoPack.checked,
    };
  }

  function buildAudioForCurrent(sampleRate: number) {
    return synthesizeBinauralASMR(
      engine.durationKey,
      engine.food,
      engine.variant.seed,
      {
        teaserHook: engine.features.teaserHook,
        endCard: engine.features.endCard,
        bulletTime: engine.features.bulletTime,
        honingIntro: engine.features.honingIntro,
        binauralSpatial: engine.features.binauralSpatial,
        customSlices: engine.customSlices,
        singleRound: engine.customSlices,
      },
      sampleRate,
    );
  }

  function stopPreviewAudio() {
    if (previewSource) {
      try { previewSource.stop(); } catch {}
      previewSource.disconnect();
      previewSource = null;
    }
  }

  /** One preview chain: headphone-friendly stereo width + gentle level control (never doubles up) */
  function ensurePreviewChain() {
    if (!previewAudioCtx) previewAudioCtx = new AudioContext();
    if (previewAudioCtx.state === "suspended") previewAudioCtx.resume();
    if (!previewPanner) {
      previewPanner = previewAudioCtx.createStereoPanner();
      previewPanner.pan.value = 0;
    }
    if (!previewGain) {
      previewGain = previewAudioCtx.createGain();
      previewGain.gain.value = 1.0;
      previewPanner.connect(previewGain);
      previewGain.connect(previewAudioCtx.destination);
    }
    return previewAudioCtx;
  }

  function startPreviewAudio(offsetSec: number) {
    stopPreviewAudio();
    const ctx = ensurePreviewChain();
    const key = `${engine.durationKey}|${engine.customSlices ?? 0}|${foodSel.value}|${engine.variant.seed}|${engine.features.teaserHook}|${engine.features.endCard}|${engine.features.bulletTime}|${engine.features.honingIntro}|${engine.features.binauralSpatial}|${engine.features.chefProps}`;
    if (!previewBuf || previewBufKey !== key) {
      const ch = buildAudioForCurrent(ctx.sampleRate);
      previewBuf = ctx.createBuffer(2, ch.totalSamples, ch.sampleRate);
      previewBuf.getChannelData(0).set(ch.L.subarray(0, ch.totalSamples));
      previewBuf.getChannelData(1).set(ch.R.subarray(0, ch.totalSamples));
      previewBufKey = key;
    }
    const src = ctx.createBufferSource();
    src.buffer = previewBuf!;
    // short 20ms ramp avoids the click/pop of an abrupt buffer start
    src.connect(previewPanner!);
    src.start(0, Math.max(0, Math.min(offsetSec, engine.timeline.total - 0.05)));
    previewSource = src;
    previewGain!.gain.cancelScheduledValues(ctx.currentTime);
    previewGain!.gain.setValueAtTime(0.0001, ctx.currentTime);
    previewGain!.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.02);
  }

  engine.onAsyncAssetReady = () => {
    if (!isRecording) {
      engine.renderAt(curTime);
    }
  };

  /** 0 = "use the duration preset", otherwise the exact slice count for a single-round short. */
  function readSliceCount(): number | undefined {
    if (!shortToggle?.checked) return undefined;
    if (sliceSel.value === "custom") {
      const n = Math.round(parseFloat(sliceCustom.value || "0"));
      if (Number.isFinite(n) && n >= 3 && n <= 4000) return n;
      return 64;
    }
    const n = parseInt(sliceSel.value, 10);
    return Number.isFinite(n) && n > 0 ? n : 64;
  }

  function updateSliceInfo(sliceCount?: number) {
    if (!sliceInfo) return;
    const t = engine.timeline.total;
    const lbl = sliceCount ? `${sliceCount} dilim · tek tur` : `${engine.timeline.rounds.length} tur`;
    sliceInfo.textContent = `⏱️ ${t.toFixed(1)} sn · ${lbl} · ${Math.round(t * FPS)} kare @ ${FPS}fps`;
    sliceInfo.style.color = "#a89f93";
  }

  // ── Planned publishing: build a YouTube + Instagram calendar from the current studio ──
  function buildPublishPosts(): { posts: PlannedPost[]; summary: string[] } {
    const today = new Date();
    const isoDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (schedStartDate && !schedStartDate.value) schedStartDate.value = isoDate;

    const [hStr, mStr] = (schedHour?.value || "19:00").split(":");
    const count = Math.max(1, Math.min(60, parseInt(schedCount?.value || "10", 10) || 10));
    const everyDays = Math.max(1, Math.min(14, parseInt(schedEveryDays?.value || "1", 10) || 1));
    const mode = schedPlatforms?.value || "both";
    const platforms = mode === "both" ? (["youtube", "instagram"] as const) : ([mode] as ("youtube" | "instagram")[]);

    const tzGuess = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Istanbul";
    const startAt = new Date(`${schedStartDate?.value || isoDate}T00:00:00`).toISOString();

    // one entry per planned video, rotating food + set number so nothing repeats
    const items = Array.from({ length: count }, (_, i) => {
      const foodKey = foodKeys[i % foodKeys.length];
      const vNum = (parseInt(vidNumInp.value || "1", 10) || 1) + i;
      const baseTl = engine.timeline;
      const pack = generatePostPack(FOODS[foodKey], engine.variant.brand, vNum, baseTl);
      return {
        videoNumber: vNum,
        food: foodKey,
        durationKey: engine.customSlices ? `short${engine.customSlices}` : durSel.value,
        sliceCount: engine.customSlices,
        title: pack.titleEN,
        description: pack.description,
        hashtags: pack.hashtags,
        tags: pack.tagsCSV.split(",").map((t) => t.trim()).filter(Boolean),
      };
    });

    const posts = buildSchedule({
      brand: engine.variant.brand,
      startAt,
      everyDays,
      hour: parseInt(hStr || "19", 10),
      minute: parseInt(mStr || "0", 10),
      timezone: tzGuess,
      platforms: [...platforms],
      items,
      publicVideoBase: schedBaseUrl?.value?.trim() || undefined,
      igUserId: undefined,
    });
    return { posts, summary: scheduleWarnings(posts) };
  }

  function downloadText(text: string, filename: string, mime: string) {
    const blob = new Blob([text], { type: `${mime};charset=utf-8` });
    triggerBlobDownload(blob, filename);
  }

  btnDownloadIcs?.addEventListener("click", () => {
    const { posts, summary } = buildPublishPosts();
    downloadText(buildIcs(posts, engine.variant.brand), `${engine.variant.brand}_Yayin_Plani.ics`, "text/calendar");
    if (schedInfo) {
      schedInfo.textContent = `📅 ${posts.length} paylaşım takvime hazır (${posts[0]?.publishAt?.slice(0, 16).replace("T", " ")} UTC başlangıç). Google Takvim → Ayarlar → Takvim ekle → .ics dosyasını içe aktar.`;
    }
    statusBox.textContent = `📅 ${posts.length} planlı paylaşım .ics olarak indirildi.` + (summary.length ? ` ${summary[0]}` : "");
  });

  btnDownloadPlan?.addEventListener("click", () => {
    const { posts, summary } = buildPublishPosts();
    downloadText(buildManifest(posts, engine.variant.brand), `${engine.variant.brand}_Yayin_Plani.json`, "application/json");
    if (schedInfo) {
      schedInfo.textContent = `🧾 ${posts.length} post içeren worker planı indirildi. Terminalde: npm run publish -- --plan <dosya>.json --dry-run`;
    }
    statusBox.textContent = `🧾 Yayın planı indirildi (${posts.length} post).` + (summary.length ? ` ${summary[0]}` : "");
  });

  function applyConfig(): Promise<void> {
    stopPreviewAudio();
    syncActiveFoodChip();
    const knifeVal = knifeSel.value === "auto" ? undefined : (knifeSel.value as KnifeKey);
    const sliceCount = readSliceCount();
    const readyPromise = engine.configure({
      videoNumber: parseInt(vidNumInp.value || "1", 10) || 1,
      brand: brandInp.value.trim() || "RainbowASMR001",
      foodKey: foodSel.value as FoodKey,
      durationKey: sliceCount ? "custom" : (durSel.value as DurationKey),
      customSlices: sliceCount,
      knifeOverride: knifeVal,
      features: readFeatures(),
    });
    updateSliceInfo(sliceCount);
    // The duration presets are irrelevant while a slice count drives the timeline
    durSel.disabled = !!sliceCount;
    if (sliceInfo) sliceInfo.style.opacity = sliceCount ? "1" : "0.75";
    scrubber.max = engine.timeline.total.toFixed(2);
    if (curTime > engine.timeline.total) curTime = 0;

    currentPostPack = generatePostPack(engine.food, engine.variant.brand, engine.variant.videoNumber, engine.timeline);
    if (postPackBox) {
      postPackBox.value = `${currentPostPack.titleTR}\n${currentPostPack.titleEN}\n\n${currentPostPack.hashtags}`;
    }

    const v = engine.variant;
    const loopTag = engine.features.endCard ? "Kapanış Kartlı" : "♾️ Sonsuz Döngü";
    const hotTag = engine.food.hot && engine.features.steamAndMist ? " • ♨️ Sıcak Buhar" : "";
    styleBadge.innerHTML = `Set #<b>${v.videoNumber}</b> • <b>📸 Gerçek 3D Photogrammetry Tarama</b> • <b>${loopTag}</b>${hotTag}`;
    engine.renderAt(curTime);
    updateTimeUI();
    if (isPlaying && !isRecording) startPreviewAudio(curTime);
    return readyPromise;
  }

  function updateTimeUI() {
    scrubber.value = curTime.toFixed(2);
    timeLabel.textContent = `${curTime.toFixed(1)}s / ${engine.timeline.total.toFixed(1)}s`;
  }

  // Adaptive quality guard: if the machine is struggling, dial the WebGL pixel ratio down
  // (and restore it when there is headroom) so the preview never stutters.
  let slowFrames = 0;
  let fastFrames = 0;
  function watchPerf(dt: number) {
    if (isRecording) return;
    if (dt > 0.042) { slowFrames++; fastFrames = 0; } else if (dt < 0.022) { fastFrames++; slowFrames = 0; }
    if (slowFrames > 45 && engine.pixelRatio > 0.66) {
      engine.pixelRatio = Math.max(0.66, engine.pixelRatio - 0.25);
      engine.setResolution(engine.outCanvas.width, engine.outCanvas.height);
      slowFrames = 0;
    } else if (fastFrames > 240 && engine.pixelRatio < 1) {
      engine.pixelRatio = Math.min(1, engine.pixelRatio + 0.25);
      engine.setResolution(engine.outCanvas.width, engine.outCanvas.height);
      fastFrames = 0;
    }
  }

  function tick(now: number) {
    const dt = (now - lastWall) / 1000;
    lastWall = now;
    watchPerf(dt);
    if (isPlaying && !isRecording) {
      curTime += dt;
      if (curTime >= engine.timeline.total) {
        curTime = 0;
        startPreviewAudio(0);
      }
      engine.renderAt(curTime);
      updateTimeUI();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  btnPlay.addEventListener("click", () => {
    if (isRecording) return;
    isPlaying = !isPlaying;
    btnPlay.textContent = isPlaying ? "⏸ Duraklat" : "▶ Önizle (3D Sesli)";
    lastWall = performance.now();
    if (isPlaying) startPreviewAudio(curTime);
    else stopPreviewAudio();
  });

  scrubber.addEventListener("input", () => {
    if (isRecording) return;
    curTime = parseFloat(scrubber.value);
    engine.renderAt(curTime);
    updateTimeUI();
    if (isPlaying) startPreviewAudio(curTime);
  });

  for (const el of [shortToggle, sliceSel, sliceCustom]) {
    el?.addEventListener("change", () => applyConfig());
    el?.addEventListener("input", () => {
      if (el === sliceSel && sliceSel.value !== "custom") applyConfig();
    });
  }

  const allToggleEls = [
    foodSel, durSel, knifeSel, brandInp, vidNumInp,
    chkHook, chkShake, chkCinemaCam, chkCinemaGrade, chkBulletTime,
    chkSteam, chkResidue, chkChefProps, chkHoning, chkBinaural,
    chkSparks, chkJuice, chkProgress, chkLevel, chkEndCard, chkAutoPack,
  ];
  for (const el of allToggleEls) {
    el.addEventListener("change", applyConfig);
  }

  function randomizeAll() {
    const rf = foodKeys[Math.floor(Math.random() * foodKeys.length)];
    const rNum = Math.floor(Math.random() * 900) + 1;
    foodSel.value = rf;
    vidNumInp.value = String(rNum);
    knifeSel.value = "auto";
    curTime = 2.1;
    applyConfig();
  }

  btnRandom.addEventListener("click", () => {
    if (isRecording) return;
    randomizeAll();
  });

  // 4K Hero Cross-Section Thumbnail button
  btnThumb4K.addEventListener("click", async () => {
    if (isRecording) return;
    statusBox.textContent = "📸 4K (2160×3840) Kesit Thumbnail oluşturuluyor...";
    const blob = await engine.render4KThumbnailBlob();
    engine.renderAt(curTime);
    if (blob) {
      const fn = `${engine.variant.brand}_Set${engine.variant.videoNumber}_${foodSel.value}_4K_Thumbnail.png`;
      triggerBlobDownload(blob, fn);
      statusBox.textContent = `✅ 4K Thumbnail indirildi: ${fn}`;
    }
  });

  // Copy Viral YouTube Post Pack button
  btnCopyPack.addEventListener("click", async () => {
    if (!currentPostPack) return;
    try {
      await navigator.clipboard.writeText(currentPostPack.fullText);
      statusBox.textContent = "📋 Viral YouTube Başlık + Açıklama + Etiket Paketi panoya kopyalandı!";
    } catch {
      const blob = new Blob([currentPostPack.fullText], { type: "text/plain;charset=utf-8" });
      triggerBlobDownload(blob, `${engine.variant.brand}_Set${engine.variant.videoNumber}_YouTube_Pack.txt`);
      statusBox.textContent = "📄 YouTube Post Paketi .txt olarak indirildi!";
    }
  });

  // Zero-RAM-Bloat Folder Picker (FileSystemAccess API)
  btnPickDir.addEventListener("click", async () => {
    const win = window as unknown as { showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FSDirectoryHandle> };
    if (!win.showDirectoryPicker) {
      statusBox.textContent = "ℹ️ Tarayıcınız klasör seçiciyi desteklemiyor (veya iframe içinde); standart indirme kullanılacak.";
      return;
    }
    try {
      chosenDirHandle = await win.showDirectoryPicker({ mode: "readwrite" });
      dirLabel.textContent = "✅ Klasöre Doğrudan Yazma Aktif (Sıfır RAM Şişmesi!)";
      dirLabel.style.color = "#8ce09a";
      statusBox.textContent = "🛡️ Sıfır-RAM modu aktif: Videolar bellekte birikmeden saniye saniye doğrudan diske akacak!";
    } catch {
      statusBox.textContent = "Klasör seçimi iptal edildi.";
    }
  });

  async function saveCompanionFiles(baseName: string, targetDir: FSDirectoryHandle | null) {
    if (!engine.features.autoPackAndThumb) return;

    const pack = generatePostPack(engine.food, engine.variant.brand, engine.variant.videoNumber, engine.timeline);
    const thumbBlob = await engine.render4KThumbnailBlob();

    if (targetDir) {
      const txtHandle = await targetDir.getFileHandle(`${baseName}_YouTube_Pack.txt`, { create: true });
      const txtStream = await txtHandle.createWritable();
      await txtStream.write(pack.fullText);
      await txtStream.close();

      if (thumbBlob) {
        const pngHandle = await targetDir.getFileHandle(`${baseName}_4K_Thumbnail.png`, { create: true });
        const pngStream = await pngHandle.createWritable();
        await pngStream.write(thumbBlob);
        await pngStream.close();
      }
    } else {
      const txtBlob = new Blob([pack.fullText], { type: "text/plain;charset=utf-8" });
      triggerBlobDownload(txtBlob, `${baseName}_YouTube_Pack.txt`);
      if (thumbBlob) {
        triggerBlobDownload(thumbBlob, `${baseName}_4K_Thumbnail.png`);
      }
    }
  }

  /** Streams MediaRecorder chunks directly to disk when `targetDir` is provided (0 MB RAM buildup!),
   *  or falls back cleanly to standard browser download with immediate buffer release. */
  /** Frame-accurate export: every frame is rendered on demand at exactly 1/FPS and encoded
   *  with WebCodecs into a CFR MP4 (perfect sync, zero stutter, no dropped frames). */
  /** Short/custom mode is the user choosing an EXACT slice count → one single round. */
  async function exportFrameAccurate(
    jobLabel: string,
    fileName: string,
    targetDir: FSDirectoryHandle | null,
  ): Promise<boolean> {
    // Deterministic pixel ratio; step-engine state reset so any frame renders identically
    engine.pixelRatio = 1;
    engine.cheapPreview = false;
    const fps = FPS;

    if (targetDir) {
      const fh = await targetDir.getFileHandle(`${fileName}.mp4`, { create: true });
      const writable = (await fh.createWritable()) as unknown as FSWritableStream;
      return runExport(jobLabel, fileName, writable, true);
    }
    return runExport(jobLabel, fileName, null, false);

    async function runExport(
      label: string,
      fname: string,
      fileStream: FSWritableStream | null,
      toDisk: boolean,
    ): Promise<boolean> {
      const [vw, vh] = resSel.value === "1080" ? [1080, 1920] : [720, 1280];
      engine.setResolution(vw, vh);
      engine.beginSteppedRender();

      const audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const chBuild = buildAudioForCurrent(48000);
      const sampleRate = 48000;
      void audioCtx.close();

      const { muxer, finish } = createMp4Muxer({
        width: vw,
        height: vh,
        fps,
        sampleRate,
        channels: 2,
        fileStream,
      });

      // 1) Audio first (cheap, exact length) so the muxer knows the audio track up front
      statusBox.textContent = `${label} — 🎧 Ses kodlanıyor (48 kHz AAC)...`;
      const audioCfg = await pickAudioEncoderConfig(sampleRate, 2);
      await encodeAudioInto(muxer, audioCfg, chBuild.L, chBuild.R, chBuild.totalSamples, sampleRate);

      // 2) Video: explicit CFR frame loop
      statusBox.textContent = `${label} — 🎞️ Kareler kodlanıyor...`;
      const videoCfg = await pickVideoEncoderConfig(
        vw,
        vh,
        fps,
        resSel.value === "1080" ? 12_000_000 : 7_000_000,
      );

      let frames = 0;
      let failed = false;
      const encoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => {
          failed = true;
          console.error("VideoEncoder error", e);
        },
      });
      encoder.configure(videoCfg);

      const totalSec = engine.timeline.total;
      const totalFrames = Math.round(totalSec * fps);
      const frameUs = 1_000_000 / fps;

      for (let f = 0; f < totalFrames; f++) {
        if (cancelRequested) break;
        const t = f / fps;
        engine.renderAt(t);
        const frame = new VideoFrame(canvas, {
          timestamp: Math.round(f * frameUs),
          duration: Math.round(frameUs),
        });
        encoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
        frame.close();

        if (f % 6 === 0) {
          const pct = (f / totalFrames) * 100;
          progressBar.style.width = `${pct.toFixed(1)}%`;
          statusBox.textContent = `${label} — ${toDisk ? "Diske Akıyor (0 RAM)" : "Kare kare kodlanıyor"}: ${f}/${totalFrames} kare (%${pct.toFixed(0)})`;
          // let the UI breathe (and keep the GPU queue drained)
          if (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 8));
          else await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        if (failed) break;
      }

      statusBox.textContent = `${label} — 📦 MP4 tamamlanıyor...`;
      await encoder.flush();
      encoder.close();

      muxer.finalize();

      if (toDisk && fileStream) {
        await fileStream.close();
      } else {
        const blob = finish();
        if (blob) triggerBlobDownload(blob, `${fname}.mp4`);
      }

      frames = totalFrames;
      console.log(`[export] ${frames} frames @ ${fps}fps → ${fname}.mp4`);

      if (cancelRequested) {
        progressBar.style.width = "0%";
        return false;
      }

      engine.endSteppedRender();

      statusBox.textContent = `${label} — 📸 4K Thumbnail & YouTube Paketi kaydediliyor...`;
      await saveCompanionFiles(fname, targetDir);

      engine.cheapPreview = true;
      engine.setResolution(540, 960);
      engine.renderAt(Math.min(2.1, engine.timeline.total * 0.5));
      return true;
    }
  }

  async function recordSingleVideo(
    jobLabel: string,
    fileName: string,
    targetDir: FSDirectoryHandle | null,
  ): Promise<boolean> {
    // Preferred path: WebCodecs → real CFR MP4 with exact timestamps + trimmable audio.
    // Browsers without WebCodecs still get the legacy recorder (with the same short/custom
    // timeline, just without the frame-exact guarantee).
    if (isFrameAccurateExportSupported()) {
      try {
        return await exportFrameAccurate(jobLabel, fileName, targetDir);
      } catch (err) {
        console.warn("Frame-accurate export failed, falling back to MediaRecorder", err);
        engine.currentRoundIdx = -1;
      }
    }
    const [w, h] = resSel.value === "1080" ? [1080, 1920] : [720, 1280];
    // Export keeps the full cinema grade (bloom + film pass) at native pixel ratio
    engine.cheapPreview = false;
    engine.pixelRatio = 1;
    engine.setResolution(w, h);
    engine.renderAt(0);

    const audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") await audioCtx.resume();
    const ch = buildAudioForCurrent(audioCtx.sampleRate);
    const audioBuf = audioCtx.createBuffer(2, ch.totalSamples, ch.sampleRate);
    audioBuf.getChannelData(0).set(ch.L.subarray(0, ch.totalSamples));
    audioBuf.getChannelData(1).set(ch.R.subarray(0, ch.totalSamples));

    const dest = audioCtx.createMediaStreamDestination();
    const src = audioCtx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(dest);

    const canvasStream = canvas.captureStream(FPS);
    const combined = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const mimeCandidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";
    const ext = mimeType.includes("mp4") ? "mp4" : "webm";

    // Open direct-to-disk WritableStream if folder access was granted -> ZERO RAM accumulation!
    let diskStream: FSWritableStream | null = null;
    let writeChain = Promise.resolve();
    const ramChunks: BlobPart[] = [];

    if (targetDir) {
      const fh = await targetDir.getFileHandle(`${fileName}.${ext}`, { create: true });
      diskStream = await fh.createWritable();
    }

    const rec = new MediaRecorder(combined, {
      mimeType,
      videoBitsPerSecond: resSel.value === "1080" ? 14_000_000 : 8_000_000,
    });

    rec.ondataavailable = (e) => {
      if (!e.data || e.data.size === 0) return;
      if (diskStream) {
        const chunk = e.data;
        const ds = diskStream;
        writeChain = writeChain.then(() => ds.write(chunk));
      } else {
        ramChunks.push(e.data);
      }
    };

    const totalSec = engine.timeline.total;

    return new Promise<boolean>((resolve) => {
      rec.onstop = async () => {
        try { src.stop(); } catch {}
        src.disconnect();
        dest.disconnect();
        combined.getTracks().forEach((tr) => tr.stop());
        await audioCtx.close();

        if (diskStream) {
          await writeChain;
          await diskStream.close();
        }

        if (cancelRequested) {
          ramChunks.length = 0;
          engine.setResolution(540, 960);
          engine.renderAt(2.1);
          resolve(false);
          return;
        }

        if (!diskStream) {
          const blob = new Blob(ramChunks, { type: mimeType });
          ramChunks.length = 0; // free RAM immediately!
          triggerBlobDownload(blob, `${fileName}.${ext}`);
        }

        statusBox.textContent = `${jobLabel} — 📸 4K Thumbnail & YouTube Paketi kaydediliyor...`;
        await saveCompanionFiles(fileName, targetDir);

        engine.setResolution(540, 960);
        engine.renderAt(2.1);
        resolve(true);
      };

      rec.start(500); // flush every 500ms directly to disk
      const t0 = audioCtx.currentTime;
      src.start(t0);

      const pump = () => {
        if (cancelRequested) {
          if (rec.state !== "inactive") rec.stop();
          return;
        }
        const elapsed = audioCtx.currentTime - t0;
        const pct = Math.min(100, (elapsed / totalSec) * 100);
        progressBar.style.width = `${pct.toFixed(1)}%`;
        const ramMode = diskStream ? "Diske Akıyor (0 RAM)" : "Kaydediliyor";
        statusBox.textContent = `${jobLabel} — ${ramMode}: ${elapsed.toFixed(1)}s / ${totalSec.toFixed(1)}s (%${pct.toFixed(0)})`;

        if (elapsed >= totalSec) {
          if (rec.state !== "inactive") rec.stop();
          return;
        }
        engine.renderAt(elapsed);
        requestAnimationFrame(pump);
      };
      requestAnimationFrame(pump);
    });
  }

  function setControlsDisabled(dis: boolean) {
    isRecording = dis;
    for (const b of [btnPlay, btnRandom, btnDownloadOne, btnThumb4K, btnBatch, btnPickDir, btnRunCmd]) {
      b.disabled = dis;
    }
    btnCancel.style.display = dis ? "inline-block" : "none";
  }

  btnCancel.addEventListener("click", () => {
    cancelRequested = true;
    statusBox.textContent = "İptal ediliyor...";
  });

  btnDownloadOne.addEventListener("click", async () => {
    if (isRecording) return;
    isPlaying = false;
    btnPlay.textContent = "▶ Önizle (3D Sesli)";
    stopPreviewAudio();
    cancelRequested = false;
    setControlsDisabled(true);
    applyConfig();

    const modeTag = engine.customSlices ? `short${engine.customSlices}` : durSel.value;
    const fname = `${engine.variant.brand}_Set${engine.variant.videoNumber}_${foodSel.value}_${modeTag}`;
    engine.currentRoundIdx = -1;
    const ok = await recordSingleVideo(`Set #${engine.variant.videoNumber} (${foodSel.value})`, fname, chosenDirHandle);
    progressBar.style.width = ok ? "100%" : "0%";
    statusBox.textContent = ok
      ? `✅ Tamamlandı: ${fname} (+ 4K Thumbnail & YouTube Paketi)`
      : "⛔ İşlem iptal edildi.";
    // Back to lightweight live-preview rendering
    engine.cheapPreview = true;
    engine.pixelRatio = 1;
    engine.setResolution(540, 960);
    setControlsDisabled(false);
  });

  async function runBatch(count: number, forcedDuration?: DurationKey) {
    if (isRecording) return;
    isPlaying = false;
    btnPlay.textContent = "▶ Önizle (3D Sesli)";
    stopPreviewAudio();
    cancelRequested = false;

    // Prompt for a target folder automatically on batch >= 2 if supported & not yet chosen (prevents Chrome RAM bloat!)
    const win = window as unknown as { showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FSDirectoryHandle> };
    if (count >= 2 && !chosenDirHandle && win.showDirectoryPicker) {
      try {
        chosenDirHandle = await win.showDirectoryPicker({ mode: "readwrite" });
        dirLabel.textContent = "✅ Klasöre Doğrudan Yazma Aktif (Sıfır RAM Şişmesi!)";
        dirLabel.style.color = "#8ce09a";
      } catch {
        // User declined folder picker or running inside sandboxed iframe -> continue with RAM-cleared downloads
      }
    }

    setControlsDisabled(true);
    if (forcedDuration) durSel.value = forcedDuration;

    const startNum = parseInt(vidNumInp.value || "1", 10) || 1;
    const pool = [...foodKeys];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    let completed = 0;
    for (let i = 0; i < count; i++) {
      if (cancelRequested) break;
      const vNum = startNum + i;
      const fk = pool[i % pool.length];
      vidNumInp.value = String(vNum);
      foodSel.value = fk;
      knifeSel.value = "auto";
      applyConfig();

      const modeTag = engine.customSlices ? `short${engine.customSlices}` : durSel.value;
      const folderName = `${engine.variant.brand}_Set${String(vNum).padStart(3, "0")}_${fk}_${modeTag}`;
      let itemDir = chosenDirHandle;
      if (chosenDirHandle) {
        try {
          itemDir = await chosenDirHandle.getDirectoryHandle(folderName, { create: true });
        } catch {
          itemDir = chosenDirHandle;
        }
      }

      const ok = await recordSingleVideo(`[${i + 1}/${count}] Set #${vNum} (${fk})`, folderName, itemDir);
      if (!ok) break;
      completed++;
      // Give browser GC 800ms breathing room between videos
      await new Promise((r) => setTimeout(r, 800));
    }

    vidNumInp.value = String(startNum + completed);
    applyConfig();
    statusBox.textContent = cancelRequested
      ? `⛔ Durduruldu (${completed}/${count} set kaydedildi).`
      : `🎉 Tamamlandı! ${completed} adet sinematik video + 4K Thumbnail + YouTube Paketi kaydedildi.`;
    setControlsDisabled(false);
  }

  btnBatch.addEventListener("click", () => {
    const c = Math.max(1, Math.min(50, parseInt(batchCountInp.value || "10", 10) || 10));
    runBatch(c);
  });

  btnRunCmd.addEventListener("click", () => {
    const raw = cmdInp.value.toLowerCase().trim();
    if (!raw) return;

    let forcedDur: DurationKey | undefined;
    if (raw.includes("30")) forcedDur = "30s";
    else if (raw.includes("40")) forcedDur = "40s";
    else if (raw.includes("60")) forcedDur = "60s";
    else if (raw.includes("80")) forcedDur = "80s";

    const trMap: Record<string, FoodKey> = {
      "karpuz": "watermelon", "kavun": "watermelon",
      "nar": "pomegranate",
      "çilek": "strawberrycake", "cilek": "strawberrycake", "pasta": "strawberrycake",
      "ekmek": "sourdough", "köy": "sourdough",
      "çekirdek": "seedbread", "cekirdek": "seedbread",
      "kruvasan": "croissant",
      "mango": "mango",
      "avokado": "avocado",
      "elma": "apple",
      "havuç": "carrotcake", "kek": "carrotcake",
      "tarçın": "cinnamonroll", "tarcin": "cinnamonroll", "çörek": "cinnamonroll",
      "salatalık": "cucumber", "salatalik": "cucumber",
      "limon": "lemon",
      "lime": "lime", "misket": "lime",
      "kivi": "kiwi",
      "armut": "pear",
      "soğan": "onion", "sogan": "onion",
      "liçi": "lychee", "lici": "lychee",
      "muffin": "muffin",
      "kurabiye": "cookie", "çikolata": "cookie", "cikolata": "cookie",
      "patates": "sweetpotato",
    };
    let matchedFood: FoodKey | undefined;
    for (const [word, fk] of Object.entries(trMap)) {
      if (raw.includes(word)) { matchedFood = fk; break; }
    }
    for (const fk of foodKeys) {
      if (raw.toLowerCase().includes(fk.toLowerCase())) { matchedFood = fk; break; }
    }

    const numMatch = raw.match(/(\d+)/);
    const count = numMatch ? Math.min(50, Math.max(1, parseInt(numMatch[1], 10))) : 1;

    if (raw.includes("random") || raw.includes("rastgele")) {
      randomizeAll();
      if (!raw.includes("indir")) {
        statusBox.textContent = "🎲 Rastgele gerçekçi gıda ve sinema seti seçildi!";
        return;
      }
    }

    if (count > 1 && (raw.includes("indir") || raw.includes("tane") || raw.includes("video"))) {
      batchCountInp.value = String(count);
      runBatch(count, forcedDur);
    } else {
      if (matchedFood) foodSel.value = matchedFood;
      if (forcedDur) durSel.value = forcedDur;
      vidNumInp.value = String((parseInt(vidNumInp.value || "1", 10) || 1) + 1);
      applyConfig();
      if (raw.includes("indir")) btnDownloadOne.click();
      else statusBox.textContent = `✨ Ayarlandı: ${foodSel.value}, Sinema Seti #${vidNumInp.value}`;
    }
  });

  cmdInp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") btnRunCmd.click();
  });

  // ── Compact tabbed UI controller (mobile-first) ───────────────────────────
  // Auto-copy the YouTube title/description/hashtags whenever the set changes, so the
  // "📦 Meta" tab is always ready (one less click on mobile).
  const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>(".tab"));
  const panes = Array.from(document.querySelectorAll<HTMLElement>(".pane"));
  function selectTab(name: string) {
    for (const b of tabButtons) b.classList.toggle("active", b.dataset.tab === name);
    for (const p of panes) p.classList.toggle("active", p.dataset.pane === name);
    try { localStorage.setItem("asmr-tab", name); } catch { /* ignore */ }
  }
  for (const b of tabButtons) b.addEventListener("click", () => selectTab(b.dataset.tab || "food"));
  try {
    const saved = localStorage.getItem("asmr-tab");
    if (saved && tabButtons.some((b) => b.dataset.tab === saved)) selectTab(saved);
  } catch { /* ignore */ }

  // Quick-action row (desktop): mirrors the header/tab buttons
  const qRandom = document.getElementById("btnQuickRandom") as HTMLButtonElement | null;
  const qThumb = document.getElementById("btnQuickThumb") as HTMLButtonElement | null;
  const qSave = document.getElementById("btnQuickSave") as HTMLButtonElement | null;
  qRandom?.addEventListener("click", () => btnRandom.click());
  qThumb?.addEventListener("click", () => btnThumb4K.click());
  qSave?.addEventListener("click", () => btnDownloadOne.click());

  // Header shortcuts: save → export tab + download, fullscreen → expand preview
  btnSaveTop.addEventListener("click", () => {
    selectTab("export");
    btnDownloadOne.click();
  });
  btnFullTop.addEventListener("click", () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  });

  // Space = play/pause · ← → = frame step · R = random set
  window.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement | null;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (e.code === "Space") { e.preventDefault(); btnPlay.click(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = (e.shiftKey ? 1 : 0.1) * (e.key === "ArrowRight" ? 1 : -1);
      curTime = Math.max(0, Math.min(engine.timeline.total, curTime + step));
      engine.renderAt(curTime);
      updateTimeUI();
    } else if (e.key.toLowerCase() === "r") btnRandom.click();
  });

  curTime = 2.1; // preview mid-slicing with hot steam, chef props & cinema lens grading visible immediately
  applyConfig();
}

window.addEventListener("DOMContentLoaded", bootstrapUI);
