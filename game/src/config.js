// Lantern Deep layout, palette and level table: one place for every number the game draws with.
export const W = 1280, H = 720;
export const BOARD = { x: 28, y: 96, w: 884, h: 596 };
export const SIDE = { x: 936, y: 96, w: 316, h: 596 };
export const COLORS = {
  ink: '#0b1020', panel: '#131a30', panelEdge: '#2a3560',
  floor: '#1d2a4a', floorSeen: '#2c4470', trail: '#3f7f8c',
  wall: '#46548c', wallTop: '#5d6fb3', wallDark: '#2c3763',
  amber: '#ffc857', ember: '#ff9f45', coral: '#ff6b6b',
  teal: '#4fe3c1', paper: '#f4ecd8', muted: '#9aa7cc', shade: '#7b5cff',
};
export const LEVELS = [
  { name: 'The Shallows', cols: 21, rows: 15, embers: 4, shades: 1, flares: 3, hints: 2 },
  { name: 'The Ember Vault', cols: 25, rows: 17, embers: 5, shades: 2, flares: 3, hints: 2 },
  { name: 'The Sunken Heart', cols: 29, rows: 19, embers: 6, shades: 3, flares: 2, hints: 1 },
];
export const DIRS = [
  { x: 1, y: 0, key: 'right' }, { x: -1, y: 0, key: 'left' },
  { x: 0, y: 1, key: 'down' }, { x: 0, y: -1, key: 'up' },
];
export function formatTime(sec) {
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}
