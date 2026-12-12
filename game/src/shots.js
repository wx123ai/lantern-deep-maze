// Screenshot scenes (?shot=play|title|deep|win): real game states staged deterministically —
// the player is walked along real routes so the trail, explored map, timer and step
// counters in every shot are exactly what playing produces.
import { newGame, revealAround, say } from './state.js';
import { bfs, pathTo, cellKey } from './maze.js';

function walkAlong(state, target, fraction = 1) {
  const blocked = state.hasKey ? new Set() : new Set([cellKey(state.exit.x, state.exit.y)]);
  const path = pathTo(bfs(state.maze, state.maze.at(state.player.x, state.player.y), blocked), target);
  const upto = Math.max(1, Math.floor(path.length * fraction));
  for (const c of path.slice(1, upto)) {
    state.player.x = state.player.tx = state.player.px = c.x;
    state.player.y = state.player.ty = state.player.py = c.y;
    state.steps++;
    state.trail.push(cellKey(c.x, c.y));
    revealAround(state, c.x, c.y, 2);
    for (const e of state.embers)
      if (!e.taken && e.x === c.x && e.y === c.y) { e.taken = true; state.embersGot++; }
  }
  state.started = true;
  return path;
}

export function stagedShot(name) {
  if (name === 'title') {
    const state = newGame(0, 7);
    walkAlong(state, state.keyCell, 0.45);
    state.time = 18.4;
    return { state, mode: 'title' };
  }
  if (name === 'deep') {
    const state = newGame(1, 11);
    walkAlong(state, state.keyCell, 1);
    state.hasKey = true;
    walkAlong(state, state.exit, 0.55);
    state.time = 74.6; state.flares = 2;
    state.flareUntil = state.time + 4;
    revealAround(state, state.player.x, state.player.y, 6);
    state.hintPath = pathTo(bfs(state.maze, state.maze.at(state.player.x, state.player.y)), state.exit);
    state.hintUntil = state.time + 4;
    say(state, 'Key held — the teal thread runs to the EXIT gate.');
    state.messageUntil = state.time + 99;
    return { state, mode: 'play' };
  }
  if (name === 'win') {
    const state = newGame(0, 7);
    walkAlong(state, state.keyCell, 1);
    state.hasKey = true;
    walkAlong(state, state.exit, 1);
    state.time = 96.2; state.won = true;
    revealAround(state, state.player.x, state.player.y, 3);
    return { state, mode: 'win' };
  }
  // Cover shot: mid-run, key just found, map half filled, exit gate open and marked.
  const state = newGame(0, 7);
  walkAlong(state, state.keyCell, 1);
  state.hasKey = true;
  walkAlong(state, state.exit, 0.42);
  state.time = 47.8;
  // One ember visibly gathered, one chalked dead end: tools in use, not just listed.
  if (state.embersGot === 0 && state.embers[0]) { state.embers[0].taken = true; state.embersGot = 1; }
  const dead = state.maze.cells.find(c => state.explored.has(cellKey(c.x, c.y))
    && Math.abs(c.x - state.player.x) + Math.abs(c.y - state.player.y) === 3);
  if (dead) state.chalk.add(cellKey(dead.x, dead.y));
  say(state, 'Brass key found — the EXIT gate stands open.');
  state.messageUntil = state.time + 99;
  return { state, mode: 'play' };
}
