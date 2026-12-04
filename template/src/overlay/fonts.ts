import { continueRender, delayRender, staticFile } from "remotion";

export const FONT = "CutsDisplay";
let started = false;
export function loadFonts() {
  if (started || typeof document === "undefined") return;
  started = true;
  const h = delayRender("fonts");
  const faces = [
    new FontFace(FONT, `url(${staticFile("fonts/Poppins-ExtraBold.ttf")})`, { weight: "800" }),
    new FontFace(FONT, `url(${staticFile("fonts/Poppins-Bold.ttf")})`, { weight: "700" }),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((fs) => { fs.forEach((f) => document.fonts.add(f)); continueRender(h); })
    .catch(() => continueRender(h));
}
