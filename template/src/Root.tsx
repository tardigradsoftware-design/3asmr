import { Composition, Folder } from "remotion";
import { z } from "zod";
import { CutsVideo, CutsVideoProps } from "./CutsVideo";
import { FOODS, FoodKey } from "./engine/foods";
import { FPS, buildTimeline } from "./engine/timeline";
import { VideoConfig, VIDEO } from "./video.config";

const foodKeys = Object.keys(FOODS) as [FoodKey, ...FoodKey[]];

export const cutsVideoSchema = z.object({
  food: z.enum(foodKeys).optional(),
  duration: z
      .enum(["30s", "40s", "60s", "80s", "single12", "single24", "single36", "single64", "single90", "single120", "custom"])
      .optional(),
  customSlices: z.number().min(3).max(4000).optional(),
  videoNumber: z.number().int().min(1).max(99999).optional(),
  brand: z.string().optional(),
  knife: z.enum(["auto", "chef", "santoku", "yanagiba", "cleaver", "ceramic", "nakiri"]).optional(),
  teaserHook: z.boolean().optional(),
  cinemaCamera: z.boolean().optional(),
  cinemaGrade: z.boolean().optional(),
  bulletTime: z.boolean().optional(),
  steamAndMist: z.boolean().optional(),
  bladeResidue: z.boolean().optional(),
  chefProps: z.boolean().optional(),
  honingIntro: z.boolean().optional(),
  binauralAudio: z.boolean().optional(),
  cameraShake: z.boolean().optional(),
  rainbowSparks: z.boolean().optional(),
  juiceSplatter: z.boolean().optional(),
  progressBar: z.boolean().optional(),
  levelBadge: z.boolean().optional(),
  showEndCard: z.boolean().optional(),
  hideHUD: z.boolean().optional(),
  audioFile: z.string().optional(),
  config: z.any().optional(),
});

export function resolveVideoConfig(p: CutsVideoProps): VideoConfig {
  const base: VideoConfig = p.config ?? VIDEO;
  const knifeOverride =
    p.knife === "auto"
      ? undefined
      : (p.knife ?? base.knifeOverride);
  return {
    ...base,
    videoNumber: p.videoNumber ?? base.videoNumber,
    brand: p.brand ?? base.brand,
    food: p.food ?? base.food,
    duration: p.duration ?? base.duration,
    knifeOverride,
    features: {
      teaserHook: p.teaserHook ?? base.features.teaserHook,
      cinemaCamera: p.cinemaCamera ?? base.features.cinemaCamera,
      cinemaGrade: p.cinemaGrade ?? base.features.cinemaGrade,
      bulletTime: p.bulletTime ?? base.features.bulletTime,
      steamAndMist: p.steamAndMist ?? base.features.steamAndMist,
      bladeResidue: p.bladeResidue ?? base.features.bladeResidue,
      chefProps: p.chefProps ?? base.features.chefProps,
      honingIntro: p.honingIntro ?? base.features.honingIntro,
      binauralAudio: p.binauralAudio ?? base.features.binauralAudio,
      cameraShake: p.cameraShake ?? base.features.cameraShake,
      rainbowSparks: p.rainbowSparks ?? base.features.rainbowSparks,
      juiceSplatter: p.juiceSplatter ?? base.features.juiceSplatter,
      progressBar: p.progressBar ?? base.features.progressBar,
      levelBadge: p.levelBadge ?? base.features.levelBadge,
    },
    endCard: {
      ...base.endCard,
      show: p.showEndCard ?? base.endCard.show,
    },
  };
}

function makeDefaultProps(food: FoodKey, setNo: number): CutsVideoProps {
  return {
    food,
    duration: "30s",
    videoNumber: setNo,
    brand: VIDEO.brand,
    knife: "auto",
    teaserHook: VIDEO.features.teaserHook,
    cinemaCamera: VIDEO.features.cinemaCamera,
    cinemaGrade: VIDEO.features.cinemaGrade,
    bulletTime: VIDEO.features.bulletTime,
    steamAndMist: VIDEO.features.steamAndMist,
    bladeResidue: VIDEO.features.bladeResidue,
    chefProps: VIDEO.features.chefProps,
    honingIntro: VIDEO.features.honingIntro,
    binauralAudio: VIDEO.features.binauralAudio,
    cameraShake: VIDEO.features.cameraShake,
    rainbowSparks: VIDEO.features.rainbowSparks,
    juiceSplatter: VIDEO.features.juiceSplatter,
    progressBar: VIDEO.features.progressBar,
    levelBadge: VIDEO.features.levelBadge,
    showEndCard: VIDEO.endCard.show,
    hideHUD: false,
    audioFile: "audio/sfx.wav",
  };
}

export const RemotionRoot: React.FC = () => {
  const defaultTl = buildTimeline("30s", {
    teaserHook: VIDEO.features.teaserHook,
    endCard: VIDEO.endCard.show,
    bulletTime: VIDEO.features.bulletTime,
  });

  const calcMeta = ({ props }: { props: Record<string, unknown> }) => {
    const cfg = resolveVideoConfig(props as CutsVideoProps);
    const tl = buildTimeline(cfg.duration, {
      teaserHook: cfg.features.teaserHook,
      endCard: cfg.endCard.show,
      bulletTime: cfg.features.bulletTime,
      customSlices: (props as { customSlices?: number }).customSlices,
    });
    return {
      durationInFrames: Math.round(tl.total * FPS),
      fps: FPS,
      width: 1080,
      height: 1920,
    };
  };

  return (
    <>
      <Composition
        id="CutsVideo"
        schema={cutsVideoSchema}
        component={CutsVideo as React.ComponentType<Record<string, unknown>>}
        durationInFrames={Math.round(defaultTl.total * FPS)}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={makeDefaultProps(VIDEO.food, VIDEO.videoNumber)}
        calculateMetadata={calcMeta}
      />
      <Folder name="Gercek-3D-Taranmis-Gidalar">
        {foodKeys.map((fk, idx) => (
          <Composition
            key={fk}
            id={`Scan-${fk}`}
            schema={cutsVideoSchema}
            component={CutsVideo as React.ComponentType<Record<string, unknown>>}
            durationInFrames={Math.round(defaultTl.total * FPS)}
            fps={FPS}
            width={1080}
            height={1920}
            defaultProps={makeDefaultProps(fk, idx + 1)}
            calculateMetadata={calcMeta}
          />
        ))}
      </Folder>
    </>
  );
};
