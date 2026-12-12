// Game state and rules: movement, the explored map that fills as you go, timer and step
// counting, shades that punish wrong turns, and the flare / hint / chalk tools.
import { LEVELS } from './config.js';
import { generateMaze, placeRun, bfs, pathTo, neighbours, cellKey } from './maze.js';
import { makeRandom } from './random.js';

export function newGame(levelIndex = 0, seed = 1) {
  const level = LEVELS[levelIndex];
  const maze = generateMaze(level.cols, level.rows, seed + levelIndex * 101);
  const run = placeRun(maze, level, seed + levelIndex * 101);
  const rand = makeRandom(seed * 31 + levelIndex);
  const shades = [];
  const farCells = maze.cells.filter(c =>
    Math.abs(c.x - run.start.x) + Math.abs(c.y - run.start.y) > level.cols * 0.7);
  for (let i = 0; i < level.shades; i++) {
    const c = farCells[Math.floor(rand() * farCells.length)] || run.exit;
    shades.push({ x: c.x, y: c.y, px: c.x, py: c.y, tx: c.x, ty: c.y, wait: rand() * 0.6 });
  }
  const state = {
    levelIndex, level, seed, maze, ...run, shades,
    player: { x: run.start.x, y: run.start.y, px: run.start.x, py: run.start.y, tx: run.start.x, ty: run.start.y, face: 1 },
    queue: [], explored: new Set(), trail: [], chalk: new Set(),
    steps: 0, time: 0, started: false, won: false, paused: false,
    hasKey: false, embersGot: 0, flares: level.flares, hints: level.hints,
    flareUntil: 0, hintPath: [], hintUntil: 0, message: '', messageUntil: 0,
    bump: 0, caughtFlash: 0, best: null,
  };
  revealAround(state, state.player.x, state.player.y, 2);
  state.trail.push(cellKey(state.player.x, state.player.y));
  return state;
}

// The map fills as you go: every cell within lantern reach of where you stand is inked in.
export function revealAround(state, cx, cy, radius) {
  for (let y = cy - radius; y <= cy + radius; y++)
    for (let x = cx - radius; x <= cx + radius; x++)
      if (state.maze.at(x, y) && Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1)
        state.explored.add(cellKey(x, y));
}
export const exploredPct = s => Math.round(100 * s.explored.size / (s.maze.cols * s.maze.rows));

export function canEnter(state, x, y) {
  const c = state.maze.at(x, y);
  if (!c) return false;
  if (x === state.exit.x && y === state.exit.y && !state.hasKey) return false;
  return true;
}

export function tryStep(state, dx, dy, events) {
  const p = state.player;
  if (p.tx !== p.x || p.ty !== p.y || state.won) return false;
  const cur = state.maze.at(p.x, p.y);
  const dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
  if (dx) p.face = dx;
  if (cur.walls[dir]) { state.bump = 0.18; events.push('bump'); return false; }
  const nx = p.x + dx, ny = p.y + dy;
  if (!canEnter(state, nx, ny)) {
    say(state, 'The exit gate is locked — find the brass key first.');
    events.push('locked'); return false;
  }
  p.tx = nx; p.ty = ny; state.started = true;
  return true;
}

export function say(state, text) { state.message = text; state.messageUntil = state.time + 3.2; }

// Click-to-walk: BFS route to the clicked cell (the locked exit is never routed through).
export function routeTo(state, x, y) {
  if (!canEnter(state, x, y)) { say(state, 'The exit gate is locked — find the brass key first.'); return; }
  const blocked = state.hasKey ? new Set() : new Set([cellKey(state.exit.x, state.exit.y)]);
  const path = pathTo(bfs(state.maze, state.maze.at(state.player.x, state.player.y), blocked),
    state.maze.at(x, y));
  state.queue = path.slice(1).map(c => ({ x: c.x, y: c.y }));
}

export function useFlare(state, events) {
  if (state.flares <= 0 || state.won) { say(state, 'No flares left.'); return; }
  state.flares--; state.flareUntil = state.time + 4;
  revealAround(state, state.player.x, state.player.y, 6);
  say(state, 'Flare lit — the map drinks in the light.');
  events.push('flare');
}

export function useHint(state, events) {
  if (state.hints <= 0 || state.won) { say(state, 'No hints left. Trust the map you have filled.'); return; }
  state.hints--; state.time += 5;
  const goal = state.hasKey ? state.exit : state.keyCell;
  const blocked = state.hasKey ? new Set() : new Set([cellKey(state.exit.x, state.exit.y)]);
  state.hintPath = pathTo(bfs(state.maze, state.maze.at(state.player.x, state.player.y), blocked), goal);
  state.hintUntil = state.time + 4;
  say(state, state.hasKey ? 'A thread of light runs to the exit. (+5s)' : 'A thread of light runs to the brass key. (+5s)');
  events.push('hint');
}

function arrive(state, events) {
  const p = state.player;
  state.steps++;
  state.trail.push(cellKey(p.x, p.y));
  revealAround(state, p.x, p.y, 2);
  if (!state.hasKey && p.x === state.keyCell.x && p.y === state.keyCell.y) {
    state.hasKey = true; say(state, 'Brass key found — the exit gate will open now.');
    events.push('key');
  }
  for (const e of state.embers)
    if (!e.taken && e.x === p.x && e.y === p.y) {
      e.taken = true; state.embersGot++;
      say(state, `Ember gathered (${state.embersGot}/${state.embers.length}).`);
      events.push('ember');
    }
  if (p.x === state.exit.x && p.y === state.exit.y && state.hasKey) {
    state.won = true; events.push('win');
  }
}

function moveShades(state, dt, events) {
  const p = state.player;
  for (const s of state.shades) {
    const speed = 2.1 + state.levelIndex * 0.35;
    if (s.px !== s.tx || s.py !== s.ty) {
      const dx = s.tx - s.px, dy = s.ty - s.py, d = Math.hypot(dx, dy), step = speed * dt;
      if (step >= d) { s.px = s.tx; s.py = s.ty; s.x = s.tx; s.y = s.ty; }
      else { s.px += dx / d * step; s.py += dy / d * step; }
      continue;
    }
    s.wait -= dt;
    if (s.wait > 0) continue;
    s.wait = 0.12;
    // Shades drift toward your lantern when close, wander otherwise: wrong turns cost.
    const near = Math.abs(s.x - p.x) + Math.abs(s.y - p.y) <= 7;
    const options = neighbours(state.maze, state.maze.at(s.x, s.y))
      .filter(c => !(c.x === state.exit.x && c.y === state.exit.y));
    if (!options.length) continue;
    let next = options[Math.floor(Math.random() * options.length)];
    if (near) {
      const fromShade = bfs(state.maze, state.maze.at(s.x, s.y));
      const toPlayer = bfs(state.maze, state.maze.at(p.x, p.y));
      next = options.sort((a, b) =>
        (toPlayer.dist.get(cellKey(a.x, a.y)) ?? 99) - (toPlayer.dist.get(cellKey(b.x, b.y)) ?? 99))[0];
      void fromShade;
    }
    s.tx = next.x; s.ty = next.y;
  }
  for (const s of state.shades) {
    if (!state.won && Math.hypot(s.px - p.px, s.py - p.py) < 0.45) {
      state.time += 10; state.caughtFlash = 0.7; state.queue = [];
      p.x = p.tx = p.px = state.start.x; p.y = p.ty = p.py = state.start.y;
      revealAround(state, p.x, p.y, 2);
      say(state, 'A shade caught your lantern! Back to the start. (+10s)');
      events.push('caught');
      for (const sh of state.shades) sh.wait = 1.2;
      break;
    }
  }
}

export function update(state, dt) {
  const events = [];
  if (state.paused || state.won) return events;
  if (state.started) state.time += dt;
  state.bump = Math.max(0, state.bump - dt);
  state.caughtFlash = Math.max(0, state.caughtFlash - dt);
  const p = state.player, speed = 7.5;
  if (p.px !== p.tx || p.py !== p.ty) {
    const dx = p.tx - p.px, dy = p.ty - p.py, d = Math.hypot(dx, dy), step = speed * dt;
    if (step >= d) { p.px = p.tx; p.py = p.ty; p.x = p.tx; p.y = p.ty; arrive(state, events); }
    else { p.px += dx / d * step; p.py += dy / d * step; }
  } else if (state.queue.length) {
    const next = state.queue.shift();
    if (!tryStep(state, next.x - p.x, next.y - p.y, events)) state.queue = [];
  }
  if (state.started) moveShades(state, dt, events);
  return events;
}

export function score(state) {
  const timePenalty = Math.floor(state.time) * 4;
  const stepPenalty = Math.max(0, state.steps - state.par) * 6;
  return Math.max(0, 2000 + state.embersGot * 250 + exploredPct(state) * 5 - timePenalty - stepPenalty);
}
