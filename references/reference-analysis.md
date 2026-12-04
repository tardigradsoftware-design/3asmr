# Reference analysis — "How many cuts can a ___ take?"

Three reference reels were studied frame by frame (burger, cucumber, egg; 720×1280, 30 fps, 82.2 s each).
**All three use the identical template**: same timings to the frame, same camera, same set, same sound
track structure. Only the object changes. That is the core insight: this format is a *template*, and the
skill's starter project reproduces it.

## 1. Structure (80 s preset = the reference)

| Round | Cuts | Starts | Length | Axis split (cuts) |
|---|---|---|---|---|
| 1 | 10 | 0.0 s | 7.0 s | 4 / 3 / 3 |
| 2 | 50 | 7.0 s | 11.0 s | 17 / 16 / 17 |
| 3 | 100 | 18.0 s | 12.0 s | 34 / 33 / 33 |
| 4 | 250 | 30.0 s | 13.5 s | 84 / 83 / 83 |
| 5 | 500 | 43.5 s | 14.5 s | 167 / 166 / 167 |
| 6 | 1000 | 58.0 s | 17.0 s | 334 / 333 / 333 |
| end | — | 75.0 s | ~7 s | end card |

- **No intro, no title card.** Frame 0 already shows the knife mid-chop with the counter at 0 — instant hook.
- **Hard cut between rounds** to a fresh, whole object; both counters snap back to 0.
- Inside every round the same three phases, separated by short **silent holds** (knife repositions):
  1. **Axis 1 – vertical chops** across the object's long axis (blade side-on, handle high at the back,
     tip down at the front; rocking chop). Each chop leaves a thin dark **groove line** on the surface;
     the object stays whole.
  2. **Axis 2 – horizontal slices**: the knife lies flat and sweeps front→back / back→front through the
     object at each height, alternating direction, with a little sawing. Leaves horizontal grooves.
     The surface now shows a grid.
  3. **Axis 3 – vertical chops facing the camera, front → back.** Every landing frees the slab in front
     of it, which **crumbles into its cubes**; they tumble forward into a growing mound and the
     **cut face shows the inside** (egg white + yolk, burger crumb/patty/cheese, cucumber flesh + seeds).
     The CUBES counter only runs in this phase.
  4. Short tail hold on the finished mound.
- Phase shares of a round (measured): axis 1 ≈ 26 %, hold ≈ 6 %, axis 2 ≈ 24 %, hold ≈ 6 %,
  axis 3 ≈ 30 %, tail ≈ 8 %.

## 2. The numbers (why they are "honest")

- **CUTS** = cuts made so far in this round (ticks when the blade lands). Big, white, centred near the top.
- **CUBES** = pieces that exist so far = grid cells that actually contain food, counted slab by slab in
  axis 3. Corners of a round object are empty, so: burger 10 cuts → 64, cucumber 10 → 44, egg 10 → 44,
  burger 1000 → ≈ 24,384,000 (≈ 65 % of 335³). The starter computes exactly this from the shape
  (cucumber 10 cuts → 44, matching the reference).
- Up to 100 cuts the number is exact with thousands separators (26,486). From 250 cuts up it is shown as
  **"≈ 1,688,000"** (rounded to the nearest thousand) — the reference does this, and it keeps the claim true.

## 3. Screen layout (1080×1920, scaled from the 720×1280 reference)

| Element | Position (centre y) | Size | Colour |
|---|---|---|---|
| CUTS number | ≈ 256 px | digits ≈ 153 px tall (font ≈ 212 px), heavy grotesque | warm white #F7F1E8 |
| "CUTS" label | ≈ 396 px | ≈ 48 px caps | amber #E9A83E |
| Object centre | ≈ 54 % of height | object ≈ 39 % of frame width | — |
| CUBES number | ≈ 1695 px | digits ≈ 75 px tall | warm white |
| "CUBES" label | ≈ 1780 px | ≈ 35 px caps | amber |
| Bottom fade | lower ~27 % | dark gradient so the lower counter always reads | — |

Numbers never animate (no pop, no roll) — they just change. No other text on screen during the rounds.

## 4. Set, camera, light

- **Camera locked** for the whole video: high 3/4 view, ≈ 40° down, never moves, never cuts closer.
- Set: brown mottled plaster wall (top ~25 %, soft & dark), grey speckled concrete counter with
  hairline cracks, long walnut cutting board running diagonally (back-left → front-right), object in the
  middle of the board.
- One warm key light from the front-left, soft shadows falling back-right (knife casts a long shadow),
  warm fill. Slightly stylised, clean CG look — smooth objects, flat interior colours, no gore, no mess
  outside the pile.

## 5. The knife

- Long, slim, light-steel chef knife (blade ≈ 1.45× the object width), thin wooden handle.
- Slow rounds: every stroke is distinct — lift, chop, rock flat on the board, lift.
- Fast rounds: the lift shrinks with the stroke time, and the knife turns into a **stack of translucent
  ghost copies** (motion blur) — at 1000 cuts it reads as a translucent sheet of steel sweeping through.
- Between phases the knife swings to its next orientation in the silent hold; after axis 3 it leaves frame.

## 6. Sound (measured from the audio track)

- **Only sound effects. No music, no ambience, no voice.** True digital silence in every hold and at
  every round change — the silence makes the next burst satisfying.
- One dry **chop** per cut: short wood "thock", a crunch of the food, and a faint steel ring with two
  clear partials at **≈ 1.2 kHz and ≈ 1.6 kHz**; decays in ≈ 0.15 s; peaks ≈ −16 dBFS RMS.
- Slow phases: separate hits (≈ 3 per second in round 1). Fast phases: a dense, continuous chopping
  texture at **≈ 20–30 audible hits per second** (never one per cut once cuts outrun the frame rate).
- Axis-3 crumble adds pieces landing on wood.
- The same sound bed serves every object; the starter varies only the crunch layer by material
  (crunchy / crisp / soft / juicy).

## 7. End card in the reference

The reference ends on an ad for a cutting game ("Don't just watch. Show the world how fast you can cut",
phone mock-up, leaderboard, "PLAY FREE – link in bio"). **Do not copy it.** The skill ends on its own
question card instead ("WHICH ROUND WAS THE MOST SATISFYING?" + the round numbers as chips), which turns
the post title into a comment prompt. It can be switched off.

## 8. Post title formula (from the reference uploads)

`How many cuts can {a/an} {object} take? From 10 cuts all the way to 1000. Which round was the most satisfying?`
