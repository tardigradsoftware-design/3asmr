---
name: how-many-cuts-asmr
description: Make "How many cuts can a ___ take? 10 to 1000" ASMR cutting shorts (9:16, 3D knife, cube counters, synced chop SFX) — suggests 10 ideas, asks duration and theme, then builds the MP4.
---

# How Many Cuts — ASMR cutting shorts

A vertical 9:16 short where a knife cuts one object in rounds of **10 → 50 → 100 → 250 → 500 → 1000**
cuts. Each round: vertical chops, then horizontal slices, then chops front-to-back that crumble the
object into a mound of cubes and reveal its inside. A big **CUTS** counter at the top and a **CUBES**
counter at the bottom; only ASMR chop sounds, no music. Built with the user's stack: **Three.js via
@remotion/three (React Three Fiber) for the 3D, Remotion for text and audio**.

The `template/` folder is a working Remotion project that already reproduces the reference reels
(frame-matched timings, layout, knife moves, honest cube maths, synthesised ASMR track). Per video you
only edit `src/video.config.ts` (and add an object preset when the idea needs a new one).

Read before working:
- `references/reference-analysis.md` — what the reference reels do, measured (timings, layout, sound).
- `references/ideas.md` — what makes a good object, logic checks, idea bank, title formula.
- `references/customizing.md` — adding objects / themes / knives / round line-ups.
- `references/render-and-qa.md` — commands, QA frames, gotchas.

## Flow (one step per turn — wait for the user's choice each time)

### Step 1 — On "generate" (or any start): suggest 10 ideas
Read `references/ideas.md`. Present 10 numbered ideas, strongest first. Each idea:
- **Title** in the formula: `How many cuts can {a/an} {object} take? From 10 cuts all the way to 1000. Which round was the most satisfying?`
- **What happens** (1–2 lines): the inside that gets revealed and what the final mound looks like.
- **Why it works / logic**: which parts produce that reveal, which sound material it uses.
- Tag: `ready` (already in the library) or `new preset` (needs a new entry in foods.ts).
Check every idea against the logic checks in ideas.md (buildable shape, inside really in the parts, no
brands/characters, numbers stay honest). Then ask the user to pick one (or give their own).

### Step 2 — Ask the duration
Use AskUserQuestion (header "Duration") with these options:
- **30s** — 3 rounds: 10 / 100 / 1000
- **40s** — 4 rounds: 10 / 50 / 250 / 1000
- **60s** — 5 rounds: 10 / 50 / 100 / 500 / 1000
- **1:20 (80s)** — 6 rounds: 10 / 50 / 100 / 250 / 500 / 1000 (the reference)

### Step 3 — Suggest themes
Use AskUserQuestion (header "Theme"), up to 4 options, best fits for this object first; list the others
in the question text so the user can type one. Themes in `src/engine/themes.ts`:
`rustic-kitchen` (reference look) · `white-marble` · `chef-noir` · `pastel-candy` · `sunny-butcher` ·
`neon-night` · `hinoki-zen` · `studio-white`.
In the same call ask the knife (header "Knife"): `chef` (reference) · `cleaver` · `santoku` ·
`yanagiba` · `ceramic`. Suggest a natural pair (sushi → yanagiba + hinoki-zen; cheese → cleaver +
sunny-butcher; cake → santoku + pastel-candy).

### Step 4 — Build the video
1. Create a task list (setup, config, audio, QA stills, render, deliver).
2. `cp -r <this skill>/template ./how-many-cuts-<object> && cd` into it; `npm install`.
3. If the object is new, add its preset to `src/engine/foods.ts` (customizing.md). Keep the inside the
   title promises.
4. Edit `src/video.config.ts`: `food`, `duration` (`"30s" | "40s" | "60s" | "80s"`), `theme`, `knife`.
   Keep the end card unless the user says otherwise.
5. `npm run audio` (regenerate after every config change).
6. QA stills at half scale (render-and-qa.md table, times scaled to the preset). Look at each one:
   object framed ~40 % of width, grooves visible, inside visible on the cut face, mound shape and
   colours, counters correct and readable, knife not floating. Fix and re-check before rendering.
7. Render the MP4 (`npm run render`, add `--browser-executable=…` if Remotion cannot download Chrome).
   If the full render cannot finish in this environment, render a half-scale preview for review and
   hand over the project folder as a zip (without `node_modules` and `out`) so the user can run
   `npm install && npm run render` on their own machine — the user renders finals locally.
8. Deliver: the MP4 (or preview) and/or project zip, plus a post pack: the title, a 1-line caption
   question, and 5–8 hashtags (#asmr #satisfying #cutting #oddlysatisfying #{object} …).

## The look and sound rules (don't drift from the reference)
- Locked camera, high 3/4 view; object centred at ~54 % height, ~40 % of the frame width.
- No intro: frame 0 is already mid-chop. Hard cut between rounds to a whole object, counters back to 0.
- Phases per round: chops (axis 1, right→left) → silent hold → flat slices (axis 2, top→bottom) →
  silent hold → chops front→back that crumble slabs into cubes (axis 3) → short tail on the mound.
- CUTS ticks on every landing. CUBES = real cells that contain the object, counted slab by slab;
  exact up to 100 cuts, "≈ 1,234,000" from 250 up. Never invent or round these by hand.
- Fast strokes become stacked translucent ghost knives; at 1000 cuts the knife is a sheet of steel.
- Sound: only SFX — chop = wood thock + food crunch + faint steel ring (~1.2 & ~1.6 kHz); slow rounds
  separate hits, fast rounds a dense chopping texture (≤ 30 hits/s); pieces pattering onto wood in the
  crumble; true silence in every hold. No music, no voice-over.
- Don't copy the reference's end card (it is an app ad); use the question card.

## Lessons log
Add a dated line here whenever the user corrects something, so the next video starts right.
- 2026-11-21: built from three reference reels (burger, cucumber, egg); timings, layout and sound
  measured from them.
