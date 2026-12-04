import * as THREE from "three";
import { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { VIDEO, VideoConfig } from "./video.config";
import { FOODS, FoodKey } from "./engine/foods";
import { KnifeKey } from "./engine/knives";
import { buildStudioVariant, StudioVariant } from "./engine/studio";
import {
  DurationKey,
  FPS,
  buildTimeline,
  cutsDone,
  roundAt,
  resolveSimTime,
  impactPulse,
  computeCinemaCamera,
  Timeline,
} from "./engine/timeline";
import { getRoundGeo, formatCount } from "./engine/voxels";
import { knifePose, knifeSpeed } from "./engine/knifePath";
import { useFoodAssets } from "./scene/Food";
import { Cubes } from "./scene/Cubes";
import { KnifeMesh } from "./scene/KnifeMesh";
import { ImpactEffects, pickJuiceColor } from "./scene/Effects";
import { Environment, Lights, SetPieces, Wall, ChefProps } from "./scene/Stage";
import { Counters } from "./overlay/Counters";
import { EndCard } from "./overlay/EndCard";

export type CutsVideoProps = {
  food?: FoodKey;
  duration?: DurationKey;
  /** Short mode: exactly this many slices, single round (e.g. 64) */
  customSlices?: number;
  videoNumber?: number;
  brand?: string;
  knife?: "auto" | KnifeKey;
  teaserHook?: boolean;
  cinemaCamera?: boolean;
  cinemaGrade?: boolean;
  bulletTime?: boolean;
  steamAndMist?: boolean;
  bladeResidue?: boolean;
  chefProps?: boolean;
  honingIntro?: boolean;
  binauralAudio?: boolean;
  cameraShake?: boolean;
  rainbowSparks?: boolean;
  juiceSplatter?: boolean;
  progressBar?: boolean;
  levelBadge?: boolean;
  showEndCard?: boolean;
  config?: VideoConfig;
  audioFile?: string;
  hideHUD?: boolean; // true when exporting clean 4K Thumbnail PNG!
};

function Camera({
  variant,
  tl,
  simT,
  inHook,
  loopZoom,
  shakeIntensity,
  cfg,
}: {
  variant: StudioVariant;
  tl: Timeline;
  simT: number;
  inHook: boolean;
  loopZoom: number;
  shakeIntensity: number;
  cfg: VideoConfig;
}) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const cin = computeCinemaCamera(tl, simT, inHook, loopZoom, cfg.features.cinemaCamera);
  cam.fov = variant.camFov * cin.fovScale;
  cam.aspect = size.width / size.height;
  cam.near = 0.05;
  cam.far = 60;

  const sx = cfg.features.cameraShake ? Math.sin(simT * 95) * 0.016 * shakeIntensity : 0;
  const sy = cfg.features.cameraShake ? -Math.abs(Math.cos(simT * 120)) * 0.022 * shakeIntensity : 0;

  cam.position.set(
    variant.camPos[0] + cin.orbitX + sx,
    variant.camPos[1] + cin.liftY + sy,
    variant.camPos[2] - cin.dolly,
  );
  cam.lookAt(...variant.camLook);
  cam.updateProjectionMatrix();
  return null;
}

function World({
  simT,
  inHook,
  loopZoom,
  variant,
  tl,
  cfg,
}: {
  simT: number;
  inHook: boolean;
  loopZoom: number;
  variant: StudioVariant;
  tl: Timeline;
  cfg: VideoConfig;
}) {
  const food = FOODS[cfg.food];
  const { knife } = variant;
  const assets = useFoodAssets(food);
  const r = roundAt(tl, simT);
  const geo = r ? getRoundGeo(food, r, variant.seed) : null;
  const isFinalRound = !!r && r.i === tl.rounds.length - 1;

  let cutProgress = 0;
  if (r && geo) {
    const done = cutsDone(r, simT, cfg.features.bulletTime, isFinalRound);
    cutProgress = (done[0] + done[1] + done[2]) / Math.max(1, r.N);
    const b = geo.bounds;
    assets.uniforms.uAx.value[0].set(b.min[0], b.size[0], r.n[0], done[0]);
    assets.uniforms.uAx.value[1].set(b.min[1], b.size[1], r.n[1], done[1]);
    assets.uniforms.uAx.value[2].set(b.min[2], b.size[2], r.n[2], done[2]);
    assets.uniforms.uClipZ.value = geo.meshClip(done[2]);
  }
  const clip = assets.uniforms.uClipZ.value;
  const capOn = !!geo && clip < geo.bounds.max[2] && clip > geo.bounds.min[2];

  const pulse = impactPulse(r, simT);

  const dt = 1 / FPS;
  const pose = knifePose(tl, simT, food, knife);
  const speed = knifeSpeed(tl, simT, dt * 1.3, food, knife);
  const G = 4;
  const blur = Math.min(1, Math.max(0, (speed - 0.025) / 0.25));
  const mainOpacity = Math.round((1 - 0.5 * Math.min(1, speed / 1.2)) * 20) / 20;

  const residueAmt = cfg.features.bladeResidue ? Math.min(1, cutProgress * 1.25) : 0;
  const residueHex = pickJuiceColor(food);

  return (
    <>
      <Camera
        variant={variant}
        tl={tl}
        simT={simT}
        inHook={inHook}
        loopZoom={loopZoom}
        shakeIntensity={pulse.intensity}
        cfg={cfg}
      />
      <Environment />
      <Lights variant={variant} />
      <Wall variant={variant} />
      <group rotation={[0, variant.stageYaw, 0]}>
        <SetPieces variant={variant} />
        {cfg.features.chefProps && <ChefProps variant={variant} />}
        {r && (
          <group>
            <ImpactEffects
              food={food}
              seed={variant.seed}
              simT={simT}
              cutProgress={cutProgress}
              pulseIntensity={pulse.intensity}
              hitX={pulse.hitX}
              hitZ={pulse.hitZ}
              enableJuice={cfg.features.juiceSplatter}
              enableSparks={cfg.features.rainbowSparks}
              enableSteam={cfg.features.steamAndMist}
            />
            {assets.scanMesh ? (
              <primitive object={assets.scanMesh} />
            ) : (
              assets.parts.map((p, i) => (
                <mesh key={i} geometry={p.geo} material={p.mat} castShadow receiveShadow />
              ))
            )}
            {capOn && <mesh geometry={assets.capGeo} material={assets.capMat} position={[0, 0, clip]} />}
            {geo && <Cubes geo={geo} t={simT} />}
            <KnifeMesh
              knife={knife}
              pose={pose}
              castShadow
              opacity={mainOpacity}
              residueColor={residueHex}
              residueAmount={residueAmt}
            />
            {blur > 0 &&
              Array.from({ length: G }, (_, j) => {
                const gp = knifePose(tl, simT - ((j + 1) / G) * dt * 1.3, food, knife);
                const op = Math.round(0.14 * blur * (1 - j / (G + 1)) * 20) / 20;
                return op > 0 ? <KnifeMesh key={j} knife={knife} pose={gp} opacity={op} ghost /> : null;
              })}
          </group>
        )}
      </group>
    </>
  );
}

/** Feature #2: 35mm Film Grain + Anamorphic Cinema Vignette & Specular Warmth Overlay */
const CinemaGradeOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const grainOffset = `${(frame * 37) % 120}px ${(frame * 73) % 120}px`;
  return (
    <>
      {/* Subtle Anamorphic Oval Lens Vignette + Warm Highlight Softening */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(255,244,228,0.03) 48%, rgba(8,6,5,0.42) 100%)",
        }}
      />
      {/* Organic 35mm SVG Film Grain */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: 0.045,
          mixBlendMode: "overlay",
          backgroundPosition: grainOffset,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />
    </>
  );
};

export const CutsVideo: React.FC<CutsVideoProps> = (props) => {
  const { audioFile = "audio/sfx.wav", hideHUD = false } = props;
  const base = props.config ?? VIDEO;
  const knifeOverride = props.knife === "auto" ? undefined : (props.knife ?? base.knifeOverride);
  const cfg: VideoConfig = {
    ...base,
    videoNumber: props.videoNumber ?? base.videoNumber,
    brand: props.brand ?? base.brand,
    food: props.food ?? base.food,
    duration: props.duration ?? base.duration,
    knifeOverride,
    features: {
      teaserHook: props.teaserHook ?? base.features.teaserHook,
      cinemaCamera: props.cinemaCamera ?? base.features.cinemaCamera,
      cinemaGrade: props.cinemaGrade ?? base.features.cinemaGrade,
      bulletTime: props.bulletTime ?? base.features.bulletTime,
      steamAndMist: props.steamAndMist ?? base.features.steamAndMist,
      bladeResidue: props.bladeResidue ?? base.features.bladeResidue,
      chefProps: props.chefProps ?? base.features.chefProps,
      honingIntro: props.honingIntro ?? base.features.honingIntro,
      binauralAudio: props.binauralAudio ?? base.features.binauralAudio,
      cameraShake: props.cameraShake ?? base.features.cameraShake,
      rainbowSparks: props.rainbowSparks ?? base.features.rainbowSparks,
      juiceSplatter: props.juiceSplatter ?? base.features.juiceSplatter,
      progressBar: props.progressBar ?? base.features.progressBar,
      levelBadge: props.levelBadge ?? base.features.levelBadge,
    },
    endCard: {
      ...base.endCard,
      show: props.showEndCard ?? base.endCard.show,
    },
  };
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;

  const variant = useMemo(
    () => buildStudioVariant(cfg.videoNumber, cfg.brand, cfg.knifeOverride),
    [cfg.videoNumber, cfg.brand, cfg.knifeOverride],
  );
  const tl = useMemo(
    () =>
      buildTimeline(cfg.duration, {
        teaserHook: cfg.features.teaserHook,
        endCard: cfg.endCard.show,
        bulletTime: cfg.features.bulletTime,
        customSlices: props.customSlices,
      }),
    [cfg.duration, cfg.features.teaserHook, cfg.endCard.show, cfg.features.bulletTime, props.customSlices],
  );

  const { theme } = variant;
  const food = FOODS[cfg.food];
  const inEnd = cfg.endCard.show && t >= tl.endStart;

  const { simT, inHook, rewindFlash, loopZoom } = resolveSimTime(tl, t);
  const r = roundAt(tl, simT);
  const isFinalRound = !!r && r.i === tl.rounds.length - 1;

  let cuts = 0;
  let cubes = "0";
  let levelIdx = 0;
  if (r) {
    levelIdx = r.i;
    const geo = getRoundGeo(food, r, variant.seed);
    const d = cutsDone(r, simT, cfg.features.bulletTime, isFinalRound);
    cuts = d[0] + d[1] + d[2];
    cubes = formatCount(geo.cum[d[2]], geo.approx);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: theme.wall.base }}>
      {!inEnd && (
        <ThreeCanvas
          width={width}
          height={height}
          shadows
          gl={{ antialias: true, preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = theme.exposure;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
          }}
        >
          <World simT={simT} inHook={inHook} loopZoom={loopZoom} variant={variant} tl={tl} cfg={cfg} />
        </ThreeCanvas>
      )}
      {!inEnd && cfg.features.cinemaGrade && <CinemaGradeOverlay frame={frame} />}
      {!inEnd && !hideHUD && (
        <Counters
          cuts={cuts}
          cubes={cubes}
          variant={variant}
          inHook={inHook}
          rewindFlash={rewindFlash}
          levelIndex={levelIdx}
          totalLevels={tl.rounds.length}
          overallProgress={t / tl.total}
          showProgressBar={cfg.features.progressBar}
          showLevelBadge={cfg.features.levelBadge}
        />
      )}
      {inEnd && !hideHUD && (
        <EndCard variant={variant} t={t - tl.endStart} rounds={tl.rounds.map((x) => x.N)} />
      )}
      <Audio src={staticFile(audioFile)} />
    </AbsoluteFill>
  );
};
