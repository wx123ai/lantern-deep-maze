# TEST.md — Lantern Deep

## How the game was tested

Play-tested in headless Chrome over CDP (requests fulfilled from the
local `game/` files), driving the real game, and by running `main.ts`
twice and comparing the outputs byte for byte.

## Play-through

1. Open the game: title overlay over the level-1 maze, explored map
   already partly inked, TIME / STEPS counters visible.
2. Enter starts play; arrow keys walk the lantern keeper cell to cell,
   the trail and explored map fill behind each step.
3. Space lights a flare (map floods, counter drops); H draws the hint
   thread to the brass key and adds +5s to the timer.
4. Screenshot scenes walk real BFS routes (start -> key -> exit), so
   trail, map %, timer and step counts are what playing produces:
   `?shot=play` cover (key held, EXIT OPEN, map 44%, 00:47.8, 46 steps),
   `?shot=title`, `?shot=deep` (level 2, hint thread, shades),
   `?shot=win` (finish panel with time/steps/embers/map/score).

## Checks

- Zero external network requests while playing (CDP Network log shows
  only the game's own local files); zero console errors/exceptions.
- `main.ts` run twice to `out/` and `out2/`: `dossier.json`
  byte-identical.
- Screenshots: 4 real renders of the game's own code at 1280x720,
  each under 256 KiB, showing maze, marked exit, filling map and
  timer/step counters.
- `vendor/makefun-game.ts` is the kit's copy, unchanged
  (verified with `diff` against the latest kit).
