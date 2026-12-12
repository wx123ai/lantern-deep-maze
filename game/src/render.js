// All painting: the maze board with its lantern glow and trail, the marked exit gate,
// the explored map that fills as you go, and the timer / step counters in the HUD.
import { W, H, BOARD, SIDE, COLORS, formatTime } from './config.js';
import { cellKey } from './maze.js';
import { exploredPct, score } from './state.js';

export function cellSize(state) {
  return Math.min(BOARD.w / state.maze.cols, BOARD.h / state.maze.rows);
}
export function boardOrigin(state) {
  const cs = cellSize(state);
  return { x: BOARD.x + (BOARD.w - cs * state.maze.cols) / 2, y: BOARD.y + (BOARD.h - cs * state.maze.rows) / 2, cs };
}
export function cellAtPixel(state, px, py) {
  const o = boardOrigin(state);
  const x = Math.floor((px - o.x) / o.cs), y = Math.floor((py - o.y) / o.cs);
  return state.maze.at(x, y) ? { x, y } : null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawMaze(ctx, state, now) {
  const o = boardOrigin(state), cs = o.cs;
  panel(ctx, BOARD.x - 8, BOARD.y - 8, BOARD.w + 16, BOARD.h + 16);
  const trailSet = new Set(state.trail);
  for (const c of state.maze.cells) {
    const x = o.x + c.x * cs, y = o.y + c.y * cs, k = cellKey(c.x, c.y);
    const seen = state.explored.has(k);
    ctx.fillStyle = trailSet.has(k) ? COLORS.trail : seen ? COLORS.floorSeen : COLORS.floor;
    ctx.fillRect(x, y, cs + 0.5, cs + 0.5);
    if ((c.x * 7 + c.y * 13) % 5 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.arc(x + cs * 0.7, y + cs * 0.3, cs * 0.06, 0, 7); ctx.fill();
    }
  }
  // Hint thread
  if (state.hintPath.length && state.time < state.hintUntil) {
    ctx.strokeStyle = COLORS.teal; ctx.lineWidth = Math.max(3, cs * 0.14);
    ctx.setLineDash([cs * 0.3, cs * 0.22]); ctx.beginPath();
    state.hintPath.forEach((c, i) => {
      const x = o.x + (c.x + 0.5) * cs, y = o.y + (c.y + 0.5) * cs;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  // Chalk marks the player left with the mouse
  ctx.strokeStyle = 'rgba(244,236,216,0.85)'; ctx.lineWidth = 2.4;
  for (const k of state.chalk) {
    const [cx, cy] = k.split(',').map(Number);
    const x = o.x + cx * cs, y = o.y + cy * cs, m = cs * 0.28;
    ctx.beginPath();
    ctx.moveTo(x + m, y + m); ctx.lineTo(x + cs - m, y + cs - m);
    ctx.moveTo(x + cs - m, y + m); ctx.lineTo(x + m, y + cs - m); ctx.stroke();
  }
  drawExit(ctx, state, o, now);
  drawKeyAndEmbers(ctx, state, o, now);
  // Walls as raised stone: dark base, lighter cap so corridors read instantly.
  const wt = Math.max(4, cs * 0.2);
  for (const c of state.maze.cells) {
    const x = o.x + c.x * cs, y = o.y + c.y * cs;
    ctx.fillStyle = COLORS.wall;
    if (c.walls.up) ctx.fillRect(x - wt / 2, y - wt / 2, cs + wt, wt);
    if (c.walls.left) ctx.fillRect(x - wt / 2, y - wt / 2, wt, cs + wt);
    if (c.y === state.maze.rows - 1 && c.walls.down) ctx.fillRect(x - wt / 2, y + cs - wt / 2, cs + wt, wt);
    if (c.x === state.maze.cols - 1 && c.walls.right) ctx.fillRect(x + cs - wt / 2, y - wt / 2, wt, cs + wt);
  }
  ctx.fillStyle = COLORS.wallTop;
  for (const c of state.maze.cells) {
    const x = o.x + c.x * cs, y = o.y + c.y * cs;
    if (c.walls.up) ctx.fillRect(x - wt / 2, y - wt / 2, cs + wt, wt * 0.38);
    if (c.walls.left) ctx.fillRect(x - wt / 2, y - wt / 2, wt * 0.38, cs + wt);
  }
  // Start marker
  text(ctx, 'START', o.x + (state.start.x + 0.5) * cs, o.y + (state.start.y + 0.82) * cs,
    Math.max(9, cs * 0.3), COLORS.muted, 'center', 800);
  for (const s of state.shades) drawShade(ctx, state, o, s, now);
  drawPlayer(ctx, state, o, now);
  // Lantern glow (and a wider one while a flare burns)
  const p = state.player;
  const gx = o.x + (p.px + 0.5) * cs, gy = o.y + (p.py + 0.5) * cs;
  const radius = cs * (state.time < state.flareUntil ? 7 : 3.6);
  const grad = ctx.createRadialGradient(gx, gy, cs * 0.4, gx, gy, radius);
  grad.addColorStop(0, 'rgba(255,200,87,0.30)');
  grad.addColorStop(1, 'rgba(255,200,87,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(o.x - 8, o.y - 8, cs * state.maze.cols + 16, cs * state.maze.rows + 16);
  if (state.caughtFlash > 0) {
    ctx.fillStyle = `rgba(123,92,255,${state.caughtFlash * 0.35})`;
    ctx.fillRect(BOARD.x - 8, BOARD.y - 8, BOARD.w + 16, BOARD.h + 16);
  }
}

function drawExit(ctx, state, o, now) {
  const cs = o.cs, e = state.exit;
  const x = o.x + e.x * cs, y = o.y + e.y * cs;
  const pulse = 0.75 + 0.25 * Math.sin(now / 280);
  ctx.fillStyle = state.hasKey ? COLORS.teal : COLORS.coral;
  ctx.globalAlpha = pulse;
  roundRect(ctx, x + cs * 0.08, y + cs * 0.08, cs * 0.84, cs * 0.84, cs * 0.18); ctx.fill();
  ctx.globalAlpha = 1;
  // Gate bars while locked, open doorway once the key is held
  ctx.fillStyle = '#17203c';
  if (!state.hasKey) {
    for (let i = 0; i < 3; i++) ctx.fillRect(x + cs * (0.28 + i * 0.22), y + cs * 0.18, cs * 0.09, cs * 0.5);
  } else {
    roundRect(ctx, x + cs * 0.3, y + cs * 0.2, cs * 0.4, cs * 0.55, cs * 0.16); ctx.fill();
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath(); ctx.arc(x + cs * 0.5, y + cs * 0.48, cs * 0.1, 0, 7); ctx.fill();
  }
  text(ctx, 'EXIT', x + cs / 2, y + cs * 0.86, Math.max(10, cs * 0.34), '#10162c', 'center', 900);
  roundRect(ctx, x - cs * 0.55, y - cs * 1.02, cs * 2.1, cs * 0.52, cs * 0.2);
  ctx.fillStyle = state.hasKey ? COLORS.teal : COLORS.coral; ctx.fill();
  text(ctx, state.hasKey ? 'EXIT OPEN' : 'EXIT · LOCKED', x + cs * 0.5, y - cs * 0.75,
    Math.max(11, cs * 0.36), '#10162c', 'center', 900);
  // Flag so the way out is findable at a glance
  ctx.strokeStyle = COLORS.paper; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + cs * 0.5, y + cs * 0.1); ctx.lineTo(x + cs * 0.5, y - cs * 0.55); ctx.stroke();
  ctx.fillStyle = state.hasKey ? COLORS.teal : COLORS.coral;
  ctx.beginPath();
  ctx.moveTo(x + cs * 0.5, y - cs * 0.55); ctx.lineTo(x + cs * 1.15, y - cs * 0.4);
  ctx.lineTo(x + cs * 0.5, y - cs * 0.25); ctx.closePath(); ctx.fill();
}

function drawKeyAndEmbers(ctx, state, o, now) {
  const cs = o.cs;
  if (!state.hasKey) {
    const x = o.x + (state.keyCell.x + 0.5) * cs, y = o.y + (state.keyCell.y + 0.5) * cs;
    const bob = Math.sin(now / 300) * cs * 0.06;
    ctx.strokeStyle = COLORS.amber; ctx.lineWidth = Math.max(3, cs * 0.13);
    ctx.beginPath(); ctx.arc(x - cs * 0.14, y + bob, cs * 0.17, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + bob); ctx.lineTo(x + cs * 0.34, y + bob);
    ctx.moveTo(x + cs * 0.24, y + bob); ctx.lineTo(x + cs * 0.24, y + bob + cs * 0.16);
    ctx.moveTo(x + cs * 0.34, y + bob); ctx.lineTo(x + cs * 0.34, y + bob + cs * 0.2);
    ctx.stroke();
    text(ctx, 'KEY', x, y + cs * 0.42, Math.max(9, cs * 0.28), COLORS.amber, 'center', 900);
  }
  for (const e of state.embers) {
    if (e.taken) continue;
    const x = o.x + (e.x + 0.5) * cs, y = o.y + (e.y + 0.5) * cs;
    const r = cs * (0.16 + 0.03 * Math.sin(now / 220 + e.x));
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.6);
    g.addColorStop(0, 'rgba(255,180,84,0.95)'); g.addColorStop(1, 'rgba(255,159,69,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
  }
}

function drawShade(ctx, state, o, s, now) {
  const cs = o.cs;
  const x = o.x + (s.px + 0.5) * cs, y = o.y + (s.py + 0.5) * cs + Math.sin(now / 260 + s.x) * cs * 0.05;
  ctx.fillStyle = 'rgba(90,64,220,0.9)';
  ctx.beginPath();
  ctx.arc(x, y - cs * 0.08, cs * 0.3, Math.PI, 0);
  for (let i = 0; i <= 4; i++) {
    const fx = x + cs * 0.3 - i * cs * 0.15;
    ctx.lineTo(fx, y + cs * (i % 2 ? 0.22 : 0.36));
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9e2ff';
  ctx.beginPath(); ctx.arc(x - cs * 0.11, y - cs * 0.12, cs * 0.055, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + cs * 0.11, y - cs * 0.12, cs * 0.055, 0, 7); ctx.fill();
}

function drawPlayer(ctx, state, o, now) {
  const cs = o.cs, p = state.player;
  const bumpX = state.bump > 0 ? Math.sin(now / 18) * 2 : 0;
  const x = o.x + (p.px + 0.5) * cs + bumpX, y = o.y + (p.py + 0.5) * cs;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + cs * 0.34, cs * 0.26, cs * 0.1, 0, 0, 7); ctx.fill();
  // Cloak
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath();
  ctx.moveTo(x, y - cs * 0.38);
  ctx.quadraticCurveTo(x + cs * 0.34, y - cs * 0.1, x + cs * 0.28, y + cs * 0.36);
  ctx.lineTo(x - cs * 0.28, y + cs * 0.36);
  ctx.quadraticCurveTo(x - cs * 0.34, y - cs * 0.1, x, y - cs * 0.38);
  ctx.fill();
  // Hood + face
  ctx.fillStyle = '#8a5a1d';
  ctx.beginPath(); ctx.arc(x, y - cs * 0.2, cs * 0.21, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd9a8';
  ctx.beginPath(); ctx.arc(x + p.face * cs * 0.04, y - cs * 0.18, cs * 0.13, 0, 7); ctx.fill();
  // Lantern in hand
  const lx = x + p.face * cs * 0.36, ly = y + cs * 0.08;
  ctx.strokeStyle = '#5a3c10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + p.face * cs * 0.18, y + cs * 0.02); ctx.lineTo(lx, ly - cs * 0.14); ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  roundRect(ctx, lx - cs * 0.1, ly - cs * 0.14, cs * 0.2, cs * 0.28, 3); ctx.fill();
  ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2; ctx.stroke();
}

// The sidebar map: only explored cells are inked, so it visibly fills as you go.
function drawExploredMap(ctx, state, x, y, w) {
  const cs = Math.min(w / state.maze.cols, 176 / state.maze.rows);
  const mw = cs * state.maze.cols, mh = cs * state.maze.rows;
  const mx = x + (w - mw) / 2;
  roundRect(ctx, mx - 6, y - 6, mw + 12, mh + 12, 10);
  ctx.fillStyle = '#0d1428'; ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  for (const c of state.maze.cells) {
    const k = cellKey(c.x, c.y);
    if (!state.explored.has(k)) continue;
    ctx.fillStyle = state.trail.includes(k) ? COLORS.teal : '#33507e';
    ctx.fillRect(mx + c.x * cs, y + c.y * cs, cs - 0.6, cs - 0.6);
  }
  const dot = (cx, cy, color, r = 4) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(mx + (cx + 0.5) * cs, y + (cy + 0.5) * cs, r, 0, 7); ctx.fill();
  };
  if (state.explored.has(cellKey(state.keyCell.x, state.keyCell.y)) && !state.hasKey)
    dot(state.keyCell.x, state.keyCell.y, COLORS.amber, 4.5);
  dot(state.exit.x, state.exit.y, state.hasKey ? COLORS.teal : COLORS.coral, 5);
  dot(state.player.x, state.player.y, '#ffffff', 4.5);
  return mh + 12;
}

export const BUTTONS = [
  { id: 'flare', label: 'Flare  [Space]', y: 0 },
  { id: 'hint', label: 'Hint thread  [H]  +5s', y: 0 },
  { id: 'restart', label: 'Restart level  [R]', y: 0 },
];
export function buttonRects() {
  return BUTTONS.map((b, i) => ({ ...b, x: SIDE.x + 18, y: 566 + i * 42, w: SIDE.w - 36, h: 34 }));
}

function drawSidebar(ctx, state) {
  panel(ctx, SIDE.x, SIDE.y, SIDE.w, SIDE.h);
  const x = SIDE.x + 18, w = SIDE.w - 36;
  text(ctx, `LEVEL ${state.levelIndex + 1} · ${state.level.name.toUpperCase()}`, x, SIDE.y + 26, 15, COLORS.amber);
  text(ctx, state.hasKey ? 'Key held — reach the EXIT gate' : 'Find the brass KEY, then the EXIT',
    x, SIDE.y + 52, 15, COLORS.paper, 'left', 600);
  // Timer and step counters, big enough to read in a thumbnail
  const stat = (label, value, sx) => {
    roundRect(ctx, sx, SIDE.y + 72, (w - 12) / 2, 66, 10);
    ctx.fillStyle = '#0d1428'; ctx.fill(); ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
    text(ctx, label, sx + 14, SIDE.y + 92, 13, COLORS.muted);
    text(ctx, value, sx + 12, SIDE.y + 118, 23, COLORS.paper, 'left', 900);
  };
  stat('TIME', formatTime(state.time), x);
  stat('STEPS / PAR', `${state.steps} / ${state.par}`, x + (w + 12) / 2);
  text(ctx, `Embers  ${'●'.repeat(state.embersGot)}${'○'.repeat(state.embers.length - state.embersGot)}   ${state.embersGot}/${state.embers.length}`,
    x, SIDE.y + 162, 16, COLORS.ember);
  text(ctx, `Key  ${state.hasKey ? '● held' : '○ not yet'}      Flares ${state.flares} · Hints ${state.hints}`,
    x, SIDE.y + 188, 16, state.hasKey ? COLORS.teal : COLORS.muted);
  text(ctx, 'EXPLORED MAP — fills as you go', x, SIDE.y + 224, 14, COLORS.paper, 'left', 900);
  text(ctx, `${exploredPct(state)}%`, SIDE.x + SIDE.w - 18, SIDE.y + 224, 16, COLORS.teal, 'right', 900);
  drawExploredMap(ctx, state, x, SIDE.y + 244, w);
  text(ctx, 'WASD / arrows move · click to walk there', x, SIDE.y + 438, 13.5, COLORS.muted, 'left', 600);
  text(ctx, 'Right-click chalks · shades cost +10s', x, SIDE.y + 458, 13.5, COLORS.muted, 'left', 600);
  for (const b of buttonRects()) {
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = '#1d2a4a'; ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 15, COLORS.paper, 'center', 700);
  }
}

function drawHeader(ctx, state) {
  text(ctx, 'LANTERN DEEP', 28, 38, 34, COLORS.paper, 'left', 900);
  text(ctx, 'a maze of embers', 30, 68, 16, COLORS.muted, 'left', 600);
  text(ctx, `TIME ${formatTime(state.time)}`, 700, 38, 24, COLORS.amber, 'center', 900);
  text(ctx, `STEPS ${state.steps}`, 880, 38, 24, COLORS.teal, 'center', 900);
  text(ctx, `MAP ${exploredPct(state)}%`, 1060, 38, 24, COLORS.paper, 'center', 900);
  text(ctx, `SCORE ${score(state)}`, 1210, 38, 20, COLORS.muted, 'center', 800);
  if (state.message && state.time < state.messageUntil) {
    roundRect(ctx, 300, 54, 680, 30, 15);
    ctx.fillStyle = 'rgba(19,26,48,0.92)'; ctx.fill();
    ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, state.message, 640, 70, 15, COLORS.paper, 'center', 700);
  }
}

export function drawOverlay(ctx, state, mode) {
  ctx.fillStyle = 'rgba(7,10,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  const bw = 620, bh = mode === 'win' ? 400 : 360, bx = (W - bw) / 2, by = (H - bh) / 2;
  panel(ctx, bx, by, bw, bh);
  if (mode === 'title') {
    text(ctx, 'LANTERN DEEP', W / 2, by + 64, 46, COLORS.paper, 'center', 900);
    text(ctx, 'Three sunken mazes. One lantern. A map that only', W / 2, by + 112, 18, COLORS.muted, 'center', 600);
    text(ctx, 'fills in where your feet have actually been.', W / 2, by + 138, 18, COLORS.muted, 'center', 600);
    const lines = [
      'Find the brass KEY — the EXIT gate stays locked without it.',
      'Gather embers in the dead ends. Shades hunt your light (+10s).',
      'Every run is timed and step-counted against par.',
    ];
    lines.forEach((l, i) => text(ctx, l, W / 2, by + 186 + i * 30, 16.5, COLORS.paper, 'center', 600));
    roundRect(ctx, W / 2 - 150, by + bh - 76, 300, 48, 12);
    ctx.fillStyle = COLORS.amber; ctx.fill();
    text(ctx, 'ENTER THE MAZE  →', W / 2, by + bh - 51, 19, '#201503', 'center', 900);
  } else {
    const last = state.levelIndex >= 2;
    text(ctx, last ? 'THE SUNKEN HEART, LIT' : 'YOU FOUND THE WAY OUT', W / 2, by + 58, 34, COLORS.teal, 'center', 900);
    const rows = [
      ['Time', formatTime(state.time)],
      ['Steps', `${state.steps}  (par ${state.par})`],
      ['Embers', `${state.embersGot} / ${state.embers.length}`],
      ['Map filled', `${exploredPct(state)}%`],
      ['Score', `${score(state)}`],
    ];
    rows.forEach(([k, v], i) => {
      text(ctx, k, bx + 150, by + 118 + i * 38, 19, COLORS.muted);
      text(ctx, v, bx + bw - 150, by + 118 + i * 38, 21, COLORS.paper, 'right', 900);
    });
    roundRect(ctx, W / 2 - 160, by + bh - 72, 320, 48, 12);
    ctx.fillStyle = COLORS.amber; ctx.fill();
    text(ctx, last ? 'PLAY AGAIN  →' : 'NEXT MAZE  →', W / 2, by + bh - 47, 19, '#201503', 'center', 900);
  }
}

export function render(ctx, state, mode, now) {
  ctx.fillStyle = COLORS.ink; ctx.fillRect(0, 0, W, H);
  // Faint stars / dust so the frame never looks empty
  ctx.fillStyle = 'rgba(180,195,255,0.35)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.fillRect(x, y, 2, 2);
  }
  drawHeader(ctx, state);
  drawMaze(ctx, state, now);
  drawSidebar(ctx, state);
  if (mode === 'title' || mode === 'win') drawOverlay(ctx, state, mode);
  if (mode === 'paused') {
    ctx.fillStyle = 'rgba(7,10,22,0.55)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — press P to keep walking', W / 2, H / 2, 30, COLORS.paper, 'center', 900);
  }
}
