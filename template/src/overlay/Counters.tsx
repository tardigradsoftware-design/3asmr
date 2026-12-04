// Clean, Editorial Cinema Typography HUD (zero rainbow / zero cartoon styling)
// Warm ivory numbers + understated brushed-champagne labels + subtle filmic top/bottom vignette.

import { StudioVariant } from "../engine/studio";
import { FONT, loadFonts } from "./fonts";

loadFonts();

const center: React.CSSProperties = {
  position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: FONT, lineHeight: 1,
};

export const Counters: React.FC<{
  cuts: number;
  cubes: string;
  variant: StudioVariant;
  inHook: boolean;
  rewindFlash: number;
  levelIndex: number;
  totalLevels: number;
  overallProgress: number;
  showProgressBar: boolean;
  showLevelBadge: boolean;
}> = ({
  cuts,
  cubes,
  variant,
  inHook,
  rewindFlash,
  levelIndex,
  totalLevels,
  overallProgress,
  showProgressBar,
  showLevelBadge,
}) => {
  const { theme, accentHex } = variant;
  const shadow = `0 6px 28px ${theme.text.shadow}`;
  const isMax = levelIndex >= totalLevels - 1;
  const levelText = inHook
    ? "FINAL PREVIEW"
    : isMax
      ? `ROUND ${levelIndex + 1} / ${totalLevels} • MAX`
      : `ROUND ${levelIndex + 1} / ${totalLevels}`;

  return (
    <>
      {/* Subtle top & bottom cinema readability vignettes */}
      <div
        style={{
          position: "absolute", left: 0, right: 0, top: 0, height: 340,
          background: "linear-gradient(to top, rgba(0,0,0,0), rgba(8,7,6,0.52))",
        }}
      />
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 0, height: 500,
          background: `linear-gradient(to bottom, rgba(0,0,0,0), ${theme.bottomFade})`,
        }}
      />

      {/* Minimalist Brushed-Gold Hairline Progress Bar */}
      {showProgressBar && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6, background: "rgba(255,255,255,0.12)" }}>
          <div
            style={{
              height: "100%",
              width: `${Math.max(1, Math.min(100, overallProgress * 100))}%`,
              background: accentHex,
            }}
          />
        </div>
      )}

      {/* Clean Minimal Editorial Round Tag */}
      {showLevelBadge && (
        <div style={{ ...center, top: 68, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              padding: "8px 26px",
              borderRadius: 6,
              background: "rgba(18, 16, 14, 0.72)",
              border: `1px solid ${accentHex}66`,
              color: accentHex,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: 3.5,
            }}
          >
            {levelText}
          </div>
        </div>
      )}

      {/* Clean Cinema CUTS Counter */}
      <div
        style={{
          ...center,
          top: 150,
          fontSize: 196,
          fontWeight: 800,
          color: theme.text.number,
          textShadow: shadow,
          letterSpacing: -4,
        }}
      >
        {cuts.toLocaleString("en-US")}
      </div>
      <div
        style={{
          ...center,
          top: 346,
          fontSize: 46,
          fontWeight: 700,
          color: accentHex,
          textShadow: shadow,
          letterSpacing: 6,
        }}
      >
        SLICES
      </div>

      {/* Clean Cinema PIECES Counter */}
      <div
        style={{
          ...center,
          top: 1628,
          fontSize: 102,
          fontWeight: 800,
          color: theme.text.number,
          textShadow: shadow,
          letterSpacing: -2,
        }}
      >
        {cubes}
      </div>
      <div
        style={{
          ...center,
          top: 1742,
          fontSize: 38,
          fontWeight: 700,
          color: accentHex,
          textShadow: shadow,
          letterSpacing: 5,
        }}
      >
        PIECES
      </div>

      {/* Clean Film Shutter Cross-Fade between 1.5s Teaser Hook and Round 1 (no colored flash) */}
      {rewindFlash > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(12, 10, 9, ${0.88 * rewindFlash})`,
            pointerEvents: "none",
          }}
        />
      )}
    </>
  );
};
