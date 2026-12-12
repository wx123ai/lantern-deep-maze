// Small player actions shared by input and the main loop.
import { routeTo as route, useFlare, useHint, say } from './state.js';
import { cellKey } from './maze.js';
export { useFlare, useHint };
export function routeTo(state, x, y) { route(state, x, y); }
export function cellKeyToggle(state, cell) {
  const k = cellKey(cell.x, cell.y);
  if (state.chalk.has(k)) state.chalk.delete(k);
  else { state.chalk.add(k); say(state, 'Chalked — that way is a dead end.'); }
}
