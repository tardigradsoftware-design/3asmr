// Branded EndCard for RainbowASMR001
import { interpolate, spring } from "remotion";
import { StudioVariant } from "../engine/studio";
import { FONT, loadFonts } from "./fonts";
import { VIDEO } from "../video.config";
import { CHIP_START, CHIP_GAP } from "../engine/timeline";

loadFonts();

export const EndCard: React.FC<{ variant: StudioVariant; t: number; rounds: number[] }> = ({ variant, t, rounds }) => {
  const { theme, brand, accentHex, secondaryHex } = variant;
  const fps = 30;
  const f = Math.round(t * fps);
  const a = interpolate(t, [0, 0.35], [0, 1], { extrapolateRight: "clamp" });
  const s1 = spring({ frame: f, fps, config: { damping: 14 } });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: a,
        fontFamily: FONT,
        textAlign: "center",
        background: `radial-gradient(ellipse at 50% 38%, ${theme.wall.base} 0%, ${theme.wall.mottle} 55%, #09090f 100%)`,
      }}
    >
      {/* Brand header on end card */}
      <div style={{ position: "absolute", top: 280, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            padding: "14px 44px",
            borderRadius: 999,
            background: "rgba(15, 16, 24, 0.8)",
            border: `3px solid ${accentHex}`,
            color: "#ffffff",
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: 1.5,
            boxShadow: `0 0 28px ${accentHex}55`,
          }}
        >
          {brand}
        </div>
      </div>

      <div style={{ position: "absolute", top: 560, left: 60, right: 60, transform: `scale(${0.85 + 0.15 * s1})` }}>
        <div style={{ fontSize: 60, fontWeight: 800, color: accentHex, letterSpacing: 2 }}>{VIDEO.endCard.line1}</div>
        <div style={{ fontSize: 100, fontWeight: 800, color: "#ffffff", lineHeight: 1.05, marginTop: 18 }}>{VIDEO.endCard.line2}</div>
      </div>

      {VIDEO.endCard.chips && (
        <div
          style={{
            position: "absolute",
            top: 1010,
            left: 70,
            right: 70,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 28,
          }}
        >
          {rounds.map((n, i) => {
            const k = spring({ frame: f - Math.round((CHIP_START + i * CHIP_GAP) * fps), fps, config: { damping: 11, stiffness: 160 } });
            return (
              <div
                key={n}
                style={{
                  transform: `scale(${k})`,
                  padding: "22px 44px",
                  borderRadius: 999,
                  fontSize: 68,
                  fontWeight: 800,
                  background: `linear-gradient(135deg, ${accentHex}, ${secondaryHex})`,
                  color: "#111218",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
                }}
              >
                {n.toLocaleString("en-US")}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
