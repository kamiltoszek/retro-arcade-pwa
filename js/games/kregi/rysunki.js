// Grafika Kręgów: postacie i teren z pikseli. Pole ma T jednostek, ekran 320×400.
import { TILE, CLS, W } from './dane.js';
import { coverAt, ix } from './pole.js';
import { rect } from '../rubiez/ui.js';

export const T = 32;
const SKIN = '#f0c9a4', DARK = '#10141f';
// # kolor główny, o skóra, - broń, x ciemne, * akcent
const ART = {
  man: ['....####....', '...######...', '...#oooo#...', '....oooo....', '...xxxxxx...', '..########..', '..##*##*##--', '..##*##*---.', '..o######...', '....xxxx....', '....xx.xx...', '...xx..xx...', '...xx..xx...'],
  cho: ['.....##.....', '....####....', '...#*##*#...', '...######...', '....xxxx....', '...######...', '..###*####--', '..#*####---.', '.####*###...', '.#*####*##..', '.##########.', '.#.##.##.##.', '.#..#..#..#.'],
  kos: ['..*......*..', '...##..##...', '...######...', '-..#x##x#..-', '--..####..--', '.--..##..--.', '..-######-..', '...######...', '....####....', '...##..##...', '..##....##..', '..#......#..', '.##......##.'],
  pur: ['............', '....*..*....', '...######...', '..###*####..', '.#*#######*.', '.####x#x###.', '.##########.', '.###*####*#.', '.##########.', '..##*#####..', '...######...', '....x..x....', '...xx..xx...'],
  sta: ['...xxxxxx...', '....xxxx....', '..xxxxxxxx..', '....#**#....', '....####....', '############', '#-########-#', '#..##*###..#', '...#####*...', '...######...', '.....--.....', '.....--.....', '.....--.....'],
  sie: ['.*...**...*.', '..*.####.*..', '...######...', '...#*##*#...', '....####....', '-.########.-', '--###**###--', '-.##****##.-', '..##****##..', '..###**###..', '..########..', '.##.#..#.##.', '##..#..#..##'],
};
const PAL = { cho: ['#d6a94a', '#8a6426', '#ff6b57'], kos: ['#7fae4f', '#dfe8f0', '#ffcf5a'], pur: ['#b98fc9', '#6d4b80', '#f0dcff'], sta: ['#9a7b5a', '#6b4d33', '#ff8a3c'], sie: ['#c4566a', '#f2b84b', '#ffe27a'] };
export function figure(cx, kind, x, y, s = 2, flip = false, ghost = false) {
  const me = !!CLS[kind], [col, gun, acc] = me ? [CLS[kind].col, '#aeb8cc', '#f2b84b'] : PAL[kind];
  const pal = ghost ? { '#': '#59617a', o: '#59617a', '-': '#59617a', x: '#3a4157', '*': '#59617a' } : { '#': col, o: SKIN, '-': gun, x: me ? '#2c3550' : DARK, '*': acc };
  ART[me ? 'man' : kind].forEach((r, j) => { for (let i = 0; i < 12; i++) if (pal[r[i]]) rect(cx, x + (flip ? 11 - i : i) * s, y + j * s, s + 0.2, s + 0.2, pal[r[i]]); });
}

// Teren pod postacią. h: stała przypadkowość pola, żeby trawa się nie powtarzała.
const hash = i => (i * 2654435761 >>> 0) % 97;
export function ground(cx, B, x, y, px, py, seen) {
  const c = B.t[ix(x, y)], h = hash(ix(x, y) + 7);
  rect(cx, px, py, T + 0.3, T + 0.3, c === ',' ? '#4a4228' : (x + y) % 2 ? '#24382c' : '#263c2f');
  if (c === ',') for (let i = 0; i < 4; i++) rect(cx, px + (h + i * 11) % 28, py + (h * 3 + i * 9) % 28, 4, 2, '#645a35');
  else if (c === 'w') { rect(cx, px, py, T + 0.3, T + 0.3, '#5e4c1e'); for (let i = 0; i < 6; i++) rect(cx, px + 1 + i * 5.4, py + (h + i * 7) % 9, 3, 22, i % 2 ? '#a07f2e' : '#8a6c26'); }
  else for (let i = 0; i < 3; i++) rect(cx, px + (h + i * 13) % 29, py + (h * 5 + i * 7) % 27, 2, 4, '#35523d');
  if (TILE[c].cover) object(cx, B, c, x, y, px, py, h);
  if (!seen) rect(cx, px, py, T + 0.3, T + 0.3, '#090c18a6');
}
function object(cx, B, c, x, y, px, py, h) {
  rect(cx, px + 2, py + 25, 28, 5, '#0a0d1870');
  if (c === 'p') { for (let i = 0; i < 4; i++) rect(cx, px + 2 + i * 8, py + 10, 4, 18, '#9b7348'); rect(cx, px, py + 14, T, 3, '#b98a57'); rect(cx, px, py + 22, T, 3, '#7e5c38'); }
  else if (c === 'k') { rect(cx, px + 1, py + 12, 30, 16, '#6d7486'); for (const [a, b, w] of [[2, 13, 9], [13, 13, 10], [24, 13, 6], [2, 20, 5], [9, 20, 11], [22, 20, 8]]) rect(cx, px + a, py + b, w, 6, h % 2 ? '#98a0b3' : '#8b93a7'); }
  else if (c === 'b') { rect(cx, px + 2, py + 3, 28, 26, '#c79a3f'); rect(cx, px + 2, py + 3, 28, 4, '#e6c063'); rect(cx, px + 8, py + 9, 16, 14, '#a97f2e'); rect(cx, px + 12, py + 13, 8, 6, '#d8ac4c'); }
  else if (c === 'd') { rect(cx, px + 13, py + 18, 6, 12, '#6b4a2c'); rect(cx, px + 3, py + 5, 26, 15, '#2f6b43'); rect(cx, px + 8, py + 1, 16, 21, '#3c8052'); rect(cx, px + 10, py + 4, 6, 5, '#58a06a'); }
  else if (c === 'm') { rect(cx, px, py, T + 0.3, T + 0.3, '#7a3f35'); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) rect(cx, px + (j % 2 ? -5 : 0) + i * 12 + (j % 2 && !i ? 5 : 0), py + j * 8, j % 2 && !i ? 5 : 10, 6, '#96534a'); if (coverAt(B, x, y + 1) < 2) rect(cx, px, py + 26, T, 6, '#532a24'); }
  else if (c === 't') { rect(cx, px + 3, py + 12, 20, 10, '#c2453a'); rect(cx, px + 14, py + 3, 12, 14, '#df6a55'); rect(cx, px + 17, py + 6, 7, 6, '#8fc4d8'); rect(cx, px + 5, py + 6, 3, 7, '#4a4f5e'); rect(cx, px + 14, py + 16, 14, 13, '#1c202c'); rect(cx, px + 18, py + 20, 6, 5, '#8b96b0'); rect(cx, px + 2, py + 20, 9, 9, '#1c202c'); }
  else if (c === 's') { const on = !B.off; rect(cx, px + 4, py + 10, 24, 18, '#4b4468'); rect(cx, px + 8, py + 4, 16, 24, '#6d6396'); rect(cx, px + 13, py, 6, 28, on ? '#ff6b57' : '#3d4a70'); rect(cx, px + 1, py + 24, 30, 5, '#8c80bd'); }
}
// Kłosy przed postacią: widać tylko głowę, więc od razu wiadomo, kto się chowa.
export function stalks(cx, px, py, i) { for (let k = 0; k < 6; k++) rect(cx, px + 1 + k * 5.4, py + 15 + hash(i + k) % 5, 3.4, 13, k % 2 ? '#b8933a' : '#9d7b2c'); }
export function flame(cx, px, py, t, i) { for (let k = 0; k < 4; k++) { const h = 12 + 7 * Math.sin(t * 7 + k * 2 + i); rect(cx, px + 2 + k * 7, py + 28 - h, 7, h, '#e0632c'); rect(cx, px + 4 + k * 7, py + 28 - h * 0.6, 3, h * 0.6, '#ffcf5a'); } }
export function person(cx, px, py, t) { const up = Math.sin(t * 6) > 0 ? 2 : 0; rect(cx, px + 12, py + 5, 8, 7, SKIN); rect(cx, px + 11, py + 3, 10, 3, '#7a4a2c'); rect(cx, px + 10, py + 12, 12, 10, '#e07fa0'); rect(cx, px + 6, py + 6 - up, 4, 9, SKIN); rect(cx, px + 22, py + 6 - up, 4, 9, SKIN); rect(cx, px + 11, py + 22, 4, 7, '#4b5575'); rect(cx, px + 17, py + 22, 4, 7, '#4b5575'); }
export function shield(cx, x, y, lvl) { const c = lvl > 1 ? '#6fb7ff' : '#f2b84b'; rect(cx, x - 5, y - 5, 10, 7, '#0a0d18'); rect(cx, x - 3, y + 2, 6, 4, '#0a0d18'); rect(cx, x - 4, y - 4, lvl > 1 ? 8 : 4, 5, c); rect(cx, x - 2, y + 1, lvl > 1 ? 4 : 2, 3, c); }
export function rings(cx, x, y, n) { for (let i = 0; i < 3; i++) { cx.strokeStyle = i < n ? '#ff6b57' : '#3d4a70'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x + i * 13, y, 4.5, 0, 7); cx.stroke(); if (i < n) rect(cx, x + i * 13 - 1, y - 1, 2, 2, '#ff6b57'); } }
