// Keyboard and mouse: WASD/arrows walk, click walks a corridor, right-click chalks,
// Space flares, H spends a hint, R restarts, P pauses, Enter advances overlays.
import { cellAtPixel, buttonRects } from './render.js';
import { routeTo, cellKeyToggle } from './actions.js';

export function attachInput(canvas, game) {
  const held = new Set();
  const keyDir = {
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  };
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (keyDir[k]) { held.add(k); e.preventDefault(); game.onMoveKey(keyDir[k]); }
    else if (k === ' ') { e.preventDefault(); game.onAction('flare'); }
    else if (k === 'h') game.onAction('hint');
    else if (k === 'r') game.onAction('restart');
    else if (k === 'p') game.onAction('pause');
    else if (k === 'enter') game.onAction('advance');
    else if (k === '1' || k === '2' || k === '3') game.onAction(`level${k}`);
  });
  window.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
  game.heldDirection = () => {
    for (const k of held) if (keyDir[k]) return keyDir[k];
    return null;
  };
  const toCanvas = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => {
    const p = toCanvas(e);
    if (game.mode !== 'play') { game.onAction('advance'); return; }
    for (const b of buttonRects())
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        game.onAction(b.id); return;
      }
    const cell = cellAtPixel(game.state, p.x, p.y);
    if (!cell) return;
    if (e.button === 2) cellKeyToggle(game.state, cell);
    else routeTo(game.state, cell.x, cell.y);
  });
}
