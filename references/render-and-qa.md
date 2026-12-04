# Render and QA

## Setup
```bash
cp -r <skill>/template ./cuts-video && cd cuts-video
npm install
```
If Remotion cannot download its own headless Chrome (offline sandbox: `ENOTFOUND remotion.media`),
add `--browser-executable=$(which google-chrome || which chromium)` to every `remotion` command.
Always render WebGL with `--gl=angle`.

## Order
1. Edit `src/video.config.ts`.
2. `npm run audio` → `public/audio/sfx.wav` (built from the same timeline; rerun after ANY config change).
3. Stills at half scale for QA (each ~5–10 s):
   `npx remotion still src/index.ts CutsVideo out/f.jpg --frame=<F> --scale=0.5 --gl=angle --timeout=240000`
4. Full render:
   `npx remotion render src/index.ts CutsVideo out/video.mp4 --gl=angle --timeout=240000 --codec=h264 --crf=18`
   Speed: about 0.7 s per frame at half scale on 2 CPU cores with software WebGL (≈ 30 min for 80 s);
   full 1080×1920 is ~3–4× slower without a GPU. On a normal PC with a GPU it is a few minutes.
   If the sandbox can't finish it, render a half-scale preview and hand over the project (zip without
   node_modules / out) for the user to render locally with `npm install && npm run render`.

## QA frames (30 fps; 80 s preset — scale times for other presets with `buildTimeline`)
| Check | Frame | Look for |
|---|---|---|
| hook | 0 | knife already mid-chop, 0 / 0 counters |
| grooves | ~60 | dark chop lines right → left, counter ticks with each landing |
| slice | ~100 | knife flat, sweeping through, horizontal grooves |
| crumble | ~165 | front slab gone, cut face shows inside, cubes falling forward, CUBES counting |
| round end | ~205 | neat mound, CUTS 10 |
| round 3 crumble | ~780 | colourful mound, cross-section with the true grid |
| 1000 chops | ~1800 | ghost-stack knife, fine mesh lines, no shimmer |
| 1000 end | ~2235 | dome-shaped mound, "≈ 2x,xxx,xxx" |
| end card | ~2330 | question + chips |

Also: watch a few seconds of the MP4 with sound — each hit must land on the counter tick; holds must be
silent; round changes silent.

## Known gotchas (lessons)
- Portrait frames are narrow: horizontal field of view is only 9/16 of the vertical one. The camera in
  `CutsVideo.tsx → CAM` is set so the object is ~40 % of the width — don't move it closer.
- The cut face cap and the clip both live in food space; if you move/scale the food group, move the
  cap with it.
- Visual cubes are capped (~70k cells) so 1000 cuts still renders; the counter uses the true grid.
- Cube colours come from the part each cube's centre falls in; shuffle is per slab so layer colours
  don't print stripes into the pile.
- Groove lines switch to every 2nd/4th/… plane when they get denser than ~5 px (no shimmer).
