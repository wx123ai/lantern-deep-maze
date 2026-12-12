# Lantern Deep — a maze of embers

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/wx123ai/lantern-deep-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/wx123ai/lantern-deep-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

An original maze game for the make.fun "Make the best maze game" bounty.
Three sunken mazes, one lantern, and a map that only fills in where your
feet have actually been.

## How to play

- **WASD / arrow keys** walk; **click a corridor** to walk there.
- Find the **brass key** first — the marked **EXIT gate** stays locked
  without it, and the key is never on the direct route.
- The **explored map** (right) inks in as you go, with your trail,
  the key and the exit marked once seen. Every run is **timed** and
  **step-counted** against par.
- **Embers** hide in dead ends worth detouring for. **Shades** hunt
  your lantern; being caught sends you back to the start (+10s).
- Tools that change the route: **Space** lights a flare that floods
  the map, **H** spends a hint thread to the key/exit (+5s),
  **right-click** chalks a dead end so you never re-walk it.
- Three levels grow larger, darker and more haunted. **P** pauses,
  **R** restarts, **1/2/3** jump between levels.

## Play it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network: `game/` is plain static files
(`game/index.html` and its ES modules), all art drawn on canvas,
all sound synthesized with WebAudio.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the kit's `vendor/makefun-game.ts`.

## Files

- `game/index.html` — the page, a full-screen canvas.
- `game/src/config.js` — layout, palette, level table.
- `game/src/random.js` — seeded randomness.
- `game/src/maze.js` — procedural maze generation, BFS, placement.
- `game/src/state.js` — rules: movement, explored map, timer/steps, shades, tools.
- `game/src/render.js` — maze, exit gate, filling map, HUD counters.
- `game/src/input.js` — keyboard and mouse.
- `game/src/actions.js` — flare / hint / chalk actions.
- `game/src/audio.js` — synthesized sound, no audio files.
- `game/src/shots.js` — the four screenshot scenes (`?shot=`).
- `game/src/main.js` — modes, frame loop, level progression.
- `shots.json` — which shot each screenshot is.
- `serve.ts` — local static server for play-testing.
- `main.ts` — the hand-in program.
