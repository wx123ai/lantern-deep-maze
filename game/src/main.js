// Lantern Deep entry point: owns the mode (title / play / paused / win), the frame loop,
// level progression and wiring input + sound into the rules in state.js.
import { newGame, update, tryStep, useFlare, useHint } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { sounds } from './audio.js';
import { stagedShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  state: newGame(0, 7),
  mode: 'title',
  heldDirection: () => null,
  onMoveKey([dx, dy]) {
    sounds.unlock();
    if (this.mode === 'title') { this.mode = 'play'; return; }
    if (this.mode !== 'play') return;
    this.state.queue = [];
    const events = [];
    if (tryStep(this.state, dx, dy, events)) sounds.step();
    else if (events.includes('locked')) sounds.locked();
    else sounds.bump();
  },
  onAction(action) {
    sounds.unlock();
    const events = [];
    if (action === 'advance') {
      if (this.mode === 'title') this.mode = 'play';
      else if (this.mode === 'win') {
        const next = this.state.levelIndex >= 2 ? 0 : this.state.levelIndex + 1;
        this.state = newGame(next, 7 + next * 4);
        this.mode = 'play';
      }
      return;
    }
    if (action === 'pause' && (this.mode === 'play' || this.mode === 'paused')) {
      this.mode = this.mode === 'play' ? 'paused' : 'play';
      this.state.paused = this.mode === 'paused';
      return;
    }
    if (action.startsWith('level')) {
      this.state = newGame(Number(action.slice(5)) - 1, 7);
      this.mode = 'play';
      return;
    }
    if (this.mode !== 'play') return;
    if (action === 'flare') { useFlare(this.state, events); if (events.length) sounds.flare(); }
    if (action === 'hint') { useHint(this.state, events); if (events.length) sounds.hint(); }
    if (action === 'restart') {
      this.state = newGame(this.state.levelIndex, this.state.seed);
    }
  },
};

if (shot) {
  const staged = stagedShot(shot);
  game.state = staged.state;
  game.mode = staged.mode;
  render(ctx, game.state, game.mode, 1200);
} else {
  attachInput(canvas, game);
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.mode === 'play') {
      const dir = game.heldDirection();
      const p = game.state.player;
      if (dir && p.tx === p.x && p.ty === p.y && !game.state.queue.length) {
        const events = [];
        if (tryStep(game.state, dir[0], dir[1], events)) sounds.step();
      }
      for (const e of update(game.state, dt)) {
        if (e === 'key') sounds.key();
        else if (e === 'ember') sounds.ember();
        else if (e === 'caught') sounds.caught();
        else if (e === 'win') { sounds.win(); game.mode = 'win'; }
      }
    }
    render(ctx, game.state, game.mode, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
