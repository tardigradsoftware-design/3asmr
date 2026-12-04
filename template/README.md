# How Many Cuts — starter project

Remotion + React Three Fiber (@remotion/three) project for "How many cuts can a ___ take?" ASMR shorts.

```bash
npm install
# edit src/video.config.ts  (food, duration, theme, knife)
npm run audio      # builds public/audio/sfx.wav from the same timeline
npm run studio     # optional live preview
npm run render     # → out/video.mp4 (1080×1920, 30 fps)
```
If Remotion can't download its headless Chrome, append
`-- --browser-executable=/path/to/chrome` (or put it in remotion.config.ts with
`Config.setBrowserExecutable(...)`).

Files:
- `src/video.config.ts` — the only file to edit per video
- `src/engine/` — timeline, foods (shape language), cube maths, knife path, themes, knives
- `src/scene/` — 3D: food mesh + grooves + cut-face cap, instanced cubes, knife, set
- `src/overlay/` — counters, end card, fonts (Poppins, OFL — see public/fonts/OFL-Poppins.txt)
- `scripts/make-audio.ts` — synthesised ASMR sound track (no samples, no licences needed)
