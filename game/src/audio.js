// Synthesized WebAudio sounds: footsteps, key, ember, shade, win. No audio files.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sounds = {
  unlock() { ensure(); },
  step() { tone(180 + Math.random() * 40, 0.05, 'triangle', 0.015); },
  bump() { tone(90, 0.09, 'square', 0.03, -30); },
  locked() { tone(140, 0.16, 'square', 0.05); tone(110, 0.2, 'square', 0.05, 0, 0.12); },
  key() { [660, 880, 1320].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, 0, i * 0.09)); },
  ember() { tone(1046, 0.22, 'sine', 0.07, 500); },
  flare() { tone(300, 0.5, 'sawtooth', 0.03, 900); },
  hint() { tone(523, 0.3, 'sine', 0.05, 260); },
  caught() { tone(220, 0.6, 'sawtooth', 0.08, -160); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.08, 0, i * 0.13)); },
};
