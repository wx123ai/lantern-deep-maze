// Procedural maze generation and pathfinding: recursive backtracker, a few loops knocked
// through so wrong turns can be recovered from, then key / embers / exit placed by distance.
import { makeRandom, shuffle } from './random.js';

export const cellKey = (x, y) => `${x},${y}`;

export function generateMaze(cols, rows, seed) {
  const rand = makeRandom(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    cells.push({ x, y, walls: { up: true, down: true, left: true, right: true }, seen: false });
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, 0)]; at(0, 0).seen = true;
  const opp = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = shuffle(Object.keys(delta).filter(d => {
      const n = at(cur.x + delta[d][0], cur.y + delta[d][1]);
      return n && !n.seen;
    }), rand);
    if (!options.length) { stack.pop(); continue; }
    const d = options[0], n = at(cur.x + delta[d][0], cur.y + delta[d][1]);
    cur.walls[d] = false; n.walls[opp[d]] = false; n.seen = true; stack.push(n);
  }
  // Knock through ~7% of remaining inner walls: loops make chases and shortcuts possible.
  for (const c of cells) for (const d of ['right', 'down']) {
    const n = at(c.x + delta[d][0], c.y + delta[d][1]);
    if (n && c.walls[d] && rand() < 0.07) { c.walls[d] = false; n.walls[opp[d]] = false; }
  }
  return { cols, rows, cells, at };
}

export function neighbours(maze, c) {
  const out = [];
  if (!c.walls.up) out.push(maze.at(c.x, c.y - 1));
  if (!c.walls.down) out.push(maze.at(c.x, c.y + 1));
  if (!c.walls.left) out.push(maze.at(c.x - 1, c.y));
  if (!c.walls.right) out.push(maze.at(c.x + 1, c.y));
  return out.filter(Boolean);
}

// Breadth-first distances + parents from a start cell; `blocked` cells are never entered.
export function bfs(maze, start, blocked = new Set()) {
  const dist = new Map([[cellKey(start.x, start.y), 0]]);
  const parent = new Map();
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift(), d = dist.get(cellKey(cur.x, cur.y));
    for (const n of neighbours(maze, cur)) {
      const k = cellKey(n.x, n.y);
      if (dist.has(k) || blocked.has(k)) continue;
      dist.set(k, d + 1); parent.set(k, cur); queue.push(n);
    }
  }
  return { dist, parent };
}

export function pathTo(bfsResult, target) {
  const path = []; let cur = target;
  if (!bfsResult.dist.has(cellKey(target.x, target.y))) return path;
  while (cur) { path.push(cur); cur = bfsResult.parent.get(cellKey(cur.x, cur.y)); }
  return path.reverse();
}

// Place the run: start top-left, exit at the farthest cell, the brass key off the direct
// route (so the exit gate forces a detour), embers scattered in dead ends worth visiting.
export function placeRun(maze, level, seed) {
  const rand = makeRandom(seed * 7919 + 13);
  const start = maze.at(0, 0);
  const fromStart = bfs(maze, start);
  let exit = start, best = -1;
  for (const c of maze.cells) {
    const d = fromStart.dist.get(cellKey(c.x, c.y)) ?? 0;
    if (d > best) { best = d; exit = c; }
  }
  const solution = pathTo(fromStart, exit);
  const onSolution = new Set(solution.map(c => cellKey(c.x, c.y)));
  const deadEnds = shuffle(maze.cells.filter(c =>
    neighbours(maze, c).length === 1 && c !== start && c !== exit), rand);
  const far = shuffle(maze.cells.filter(c =>
    (fromStart.dist.get(cellKey(c.x, c.y)) ?? 0) > best * 0.35 && c !== exit), rand);
  const keyCell = deadEnds.find(c => !onSolution.has(cellKey(c.x, c.y))) || far[0] || exit;
  const used = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y), cellKey(keyCell.x, keyCell.y)]);
  const embers = [];
  for (const c of [...deadEnds, ...far]) {
    if (embers.length >= level.embers) break;
    const k = cellKey(c.x, c.y);
    if (used.has(k)) continue;
    used.add(k); embers.push({ x: c.x, y: c.y, taken: false });
  }
  const par = (fromStart.dist.get(cellKey(keyCell.x, keyCell.y)) ?? 0)
    + (bfs(maze, keyCell).dist.get(cellKey(exit.x, exit.y)) ?? best);
  return { start, exit, keyCell, embers, solution, par };
}
