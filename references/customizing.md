# Customising the starter

Everything per video lives in `src/video.config.ts` (food, duration, theme, knife, end card, seed).
Everything else derives from it — never hand-edit timings or counts.

## Adding a new object (src/engine/foods.ts)
Add an entry to `FOODS`. Units: the object rests on the board (y = 0), centred at x = z = 0, about
1.0 wide (0.8–1.6 along its long axis is fine; keep it under ~0.9 tall so the knife clears it).
A food is an ordered list of **parts**; later parts win where they overlap (yolk after white).

| field | meaning |
|---|---|
| kind | `ellipsoid` (optionally `taper` for egg/pear shapes), `dome` (ellipsoid kept above `cut`), `rcyl` (rounded cylinder, `bevel` 0–1), `torus` (`k` = ring share 0.4–0.75, optional `cut`), `box` |
| axis | lathe axis `x` / `y` / `z` — lying objects (cucumber, egg, loaf) use `x` |
| c, r | centre and radii along x, y, z |
| skin / inner / skinT | outside colour, inside colour, skin thickness in normalised depth (0.03 thin peel … 0.15 thick crust) |
| speck | seeds / sprinkles on the intact surface: colour + density 0–1 |
| gloss | 0 matte … 1 shiny |

Rules that keep it right:
- Max 8 parts (the cap shader's limit).
- The bottom of the lowest part must sit at y ≈ 0 (`c.y − r.y = 0`), or the object floats / sinks.
- Put every inside promised in the title/summary in as a part — the cross-section and the mound only
  show what the parts contain.
- `sfx`: crunchy / crisp / soft / juicy.
- Check it with a still at an axis-3 frame of round 3 (the cut face must show the inside) and the last
  frame of round 6 (the mound colours).

## Adding a theme (src/engine/themes.ts)
Copy a theme and change colours. Keep the text readable: on light walls darken the wall a little and
keep a text shadow; `studio-white` uses dark numbers instead.

## Adding a knife (src/engine/knives.ts)
Blade along +X from the bolster to the tip, `tip`: chef / square / sheepsfoot / slim. Keep the blade
length ≥ 1.1 so a chop crosses the whole object.

## Changing round line-ups
`src/engine/timeline.ts → DURATIONS`. Each preset has round cut counts, round lengths and the end-card
length; they must add up to the target duration. Keep 10 first and 1000 last. Give bigger rounds
longer lengths (the crumble needs time). PHASES sets the share of each phase inside a round.
