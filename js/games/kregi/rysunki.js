// Grafika Kręgów: postacie, teren, mapa i pogoda z pikseli. Pole ma T jednostek, ekran 320×400.
import { TILE, CLS, PERKS } from './dane.js';
import { coverAt, ix, inside } from './pole.js';
import { rect } from '../rubiez/ui.js';

export const T = 32;
const SKIN = '#f0c9a4', DARK = '#10141f', LINE = '#0a0d18';

/* ---------- postacie ---------- */
// # kolor główny, h nakrycie głowy, o skóra, e oko, - broń, x pas i cienie, * akcent, r krzyż, c torba, l nogi, b buty
const ART = {
  str: ['....hhhh....', '...hhhhhh...', '..hhhhhhhh..', '....oeoe....', '....oooo....', '...##**##...', '..###**###..', '..##o-------', '..####o#--..', '...xxxxxx...', '...ll..ll...', '...ll..ll...', '...bb..bb...'],
  zwi: ['.....hhh....', '....hhhhh...', '....hhhhhhh.', '....ooeoe...', '....oooo....', '...***##....', '..##***##...', '..##o------.', '...###o---..', '...xxxxx....', '...ll.ll....', '..ll...ll...', '..bb...bb...'],
  mys: ['..*..hhh....', '..**hhhhh...', '..hhhhhhhhh.', '....oeoe....', '....oooo....', '...######...', '..##*##*##..', '..##o-------', '..##*#o--...', '...xxxxxx...', '...ll..ll...', '...ll..ll...', '...bb..bb...'],
  san: ['....hhhh....', '...hhrrhh...', '...hrrrrh...', '....oeoe....', '....oooo....', '...##rr##...', '..##rrrr##..', '..###rr#o--.', '..cc####-...', '..ccxxxxx...', '..ccl..ll...', '...ll..ll...', '...bb..bb...'],
  cho: ['.....##.....', '....####....', '...#*##*#...', '...######...', '....xxxx....', '...######...', '..###*####--', '..#*####---.', '.####*###...', '.#*####*##..', '.##########.', '.#.##.##.##.', '.#..#..#..#.'],
  kos: ['..*......*..', '...##..##...', '...######...', '-..#x##x#..-', '--..####..--', '.--..##..--.', '..-######-..', '...######...', '....####....', '...##..##...', '..##....##..', '..#......#..', '.##......##.'],
  pur: ['............', '....*..*....', '...######...', '..###*####..', '.#*#######*.', '.####x#x###.', '.##########.', '.###*####*#.', '.##########.', '..##*#####..', '...######...', '....x..x....', '...xx..xx...'],
  sta: ['...xxxxxx...', '....xxxx....', '..xxxxxxxx..', '....#**#....', '....####....', '############', '#-########-#', '#..##*###..#', '...#####*...', '...######...', '.....--.....', '.....--.....', '.....--.....'],
  sie: ['.*...**...*.', '..*.####.*..', '...######...', '...#*##*#...', '....####....', '-.########.-', '--###**###--', '-.##****##.-', '..##****##..', '..###**###..', '..########..', '.##.#..#.##.', '##..#..#..##'],
};
const HAT = { str: '#3f5f94', zwi: '#2f7f74', mys: '#6d4b2a', san: '#f4f6ee' };
const PAL = { cho: ['#d6a94a', '#8a6426', '#ff6b57'], kos: ['#7fae4f', '#dfe8f0', '#ffcf5a'], pur: ['#b98fc9', '#6d4b80', '#f0dcff'], sta: ['#9a7b5a', '#6b4d33', '#ff8a3c'], sie: ['#c4566a', '#f2b84b', '#ffe27a'] };
const mix = (c, to, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// Sprajt to poziome odcinki [x, y, długość, barwa]. Światło pada z lewej, cień z prawej i od dołu, a całość ma ciemny obrys.
function sprite(art, pal) {
  const at = (x, y) => art[y]?.[x] ?? '.', full = (x, y) => at(x, y) !== '.', out = [];
  for (let y = -1; y <= art.length; y++) {
    let run = null;
    for (let x = -1; x <= 12; x++) {
      const c = at(x, y); let v = null;
      if (c !== '.') { v = pal[c]; if ('#hc'.includes(c)) v = !full(x - 1, y) || !full(x, y - 1) ? mix(v, '#ffffff', 0.24) : !full(x + 1, y) || !full(x, y + 1) ? mix(v, '#0a0d18', 0.34) : v; }
      else if (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1)) v = LINE;
      if (run && run[3] === v) run[2]++; else { run = v ? [x, y, 1, v] : null; if (run) out.push(run); }
    }
  }
  return out;
}
const SPR = {}, GREY = Object.fromEntries([...'#ho-*rclbex'].map(c => [c, 'xebl'.includes(c) ? '#3a4157' : '#59617a']));
for (const k in ART) {
  const me = !!CLS[k], [col, gun, acc] = me ? [CLS[k].col, '#c3ccdc', '#f2b84b'] : PAL[k];
  SPR[k] = [sprite(ART[k], { '#': col, h: HAT[k], o: SKIN, e: '#33261f', '-': gun, x: me ? '#2c3550' : DARK, '*': acc, r: '#d8483c', c: '#8a5f3a', l: '#3b4668', b: '#1d2233' }), sprite(ART[k], GREY)];
}
// bob: oddech w jednostkach, step: 1 albo 2 unosi jedną ze stóp w marszu.
export function figure(cx, kind, x, y, s = 2, flip = false, ghost = false, bob = 0, step = 0) {
  for (const [i, j, n, c] of SPR[kind][ghost ? 1 : 0]) {
    if (step && j > 11 && (i < 6) === (step === 1)) continue;
    rect(cx, x + (flip ? 12 - i - n : i) * s, y + j * s + (j < 9 ? bob : 0), n * s + 0.2, s + 0.2, c);
  }
}

/* ---------- teren ---------- */
// h: stała przypadkowość pola, żeby trawa się nie powtarzała.
const hash = i => (i * 2654435761 >>> 0) % 97;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function ground(cx, B, x, y, px, py, t = 0) {
  const c = B.t[ix(x, y)], i = ix(x, y), h = hash(i + 7), g = hash(i * 3 + 1);
  rect(cx, px, py, T + 0.3, T + 0.3, '#2b4a38');
  rect(cx, px + h % 18, py + g % 22, 12, 6, '#2f5240'); rect(cx, px + g % 20, py + h * 3 % 24, 9, 5, '#274334');
  if (c === 'w' || c === ',') field(cx, B, c, x, y, px, py, h, t);
  else {
    for (let k = 0; k < 4; k++) { const a = px + (h + k * 13) % 29, b = py + (g + k * 9) % 26; rect(cx, a, b, 2, 4, '#41694d'); rect(cx, a + 2, b + 2, 2, 2, '#365a44'); }
    if (h % 9 === 0) { rect(cx, px + 6 + g % 18, py + 8 + g % 14, 2, 2, g % 2 ? '#e8d27a' : '#d7dfe8'); rect(cx, px + 10 + g % 14, py + 14 + g % 9, 2, 2, '#d7dfe8'); }
  }
  rect(cx, px - 1, py - 1, 2, 2, '#ffffff24');                                 // narożniki pól zamiast szachownicy
  if (TILE[c].cover) object(cx, B, c, x, y, px, py, h);
}
// Zboże i ściernisko: poszarpany brzeg tam, gdzie obok jest coś innego.
function field(cx, B, c, x, y, px, py, h, t) {
  const open = SIDES.map(([dx, dy]) => inside(x + dx, y + dy) && !'w,'.includes(B.t[ix(x + dx, y + dy)])), [u, r, d, l] = open.map(o => o ? 3 : 0), wheat = c === 'w', base = wheat ? '#6f5520' : '#584b2c';
  rect(cx, px + l, py + u, T + 0.3 - l - r, T + 0.3 - u - d, base);
  for (let k = 0; k < 4; k++) { const a = (h + k * 9) % 24; if (u) rect(cx, px + a, py + 1, 5, 3, base); if (d) rect(cx, px + a, py + 28, 5, 3, base); if (l) rect(cx, px + 1, py + a, 3, 5, base); if (r) rect(cx, px + 28, py + a, 3, 5, base); }
  if (wheat) for (let k = 0; k < 6; k++) {
    const top = py - 3 + (h + k * 7) % 8, a = px + 2 + k * 5.1, sway = Math.sin(t * 1.3 + x * 0.9 + y * 0.5 + k) * 1.1;
    rect(cx, a, top + 6, 2, 24, k % 2 ? '#9c7a2e' : '#866726'); rect(cx, a - 0.5 + sway, top, 3, 8, k % 3 ? '#d6ab45' : '#e8c566'); rect(cx, a + 0.5 + sway, top + 13, 3, 6, '#b78f38');
  } else for (let k = 0; k < 3; k++) { rect(cx, px + 3, py + 6 + k * 10, 26, 2, '#4a3f25'); for (let j = 0; j < 4; j++) rect(cx, px + 4 + (h + j * 7 + k * 3) % 24, py + 3 + k * 10, 2, 4, j % 2 ? '#8d7b45' : '#75663a'); }
}
// Noc na polach, których nikt nie widzi. Na granicy wzroku cień przechodzi stopniowo.
export function shade(cx, vis, x, y, px, py) {
  if (!vis.has(ix(x, y))) { rect(cx, px, py, T + 0.3, T + 0.3, '#0a1128a0'); return; }
  for (const [dx, dy] of SIDES) if (inside(x + dx, y + dy) && !vis.has(ix(x + dx, y + dy))) for (const [w, c] of [[8, '#0a112830'], [4, '#0a112838']])
    rect(cx, px + (dx > 0 ? T - w : 0), py + (dy > 0 ? T - w : 0), dx ? w : T, dy ? w : T, c);
}
function object(cx, B, c, x, y, px, py, h) {
  const R = (a, b, w, k, col) => rect(cx, px + a, py + b, w, k, col), same = (dx, dy) => inside(x + dx, y + dy) && B.t[ix(x + dx, y + dy)] === c;
  if (c !== 'm') { R(3, 26, 28, 5, '#0a0d1866'); R(6, 30, 22, 2, '#0a0d1840'); }
  if (c === 'p') { R(0, 13, T, 5, LINE); R(0, 20, T, 5, LINE); R(0, 14, T, 3, '#c0925c'); R(0, 21, T, 3, '#96703f'); for (let i = 0; i < 4; i++) { R(1 + i * 8, 7, 6, 22, LINE); R(2 + i * 8, 8 + (h + i) % 2, 4, 20, '#a87c4a'); R(2 + i * 8, 8 + (h + i) % 2, 1.5, 20, '#cfa36b'); } }
  else if (c === 'k') { const a = same(-1, 0) ? 0 : 1, w = T - a - (same(1, 0) ? 0 : 1); R(a, 9, w, 20, LINE); R(a, 10, w, 18, '#5b6377'); for (const [p, q, n, i] of [[1, 11, 9, 0], [11, 11, 11, 1], [23, 11, 8, 2], [1, 17, 6, 3], [8, 17, 12, 4], [21, 17, 10, 5], [1, 23, 10, 6], [12, 23, 9, 7], [22, 23, 9, 8]]) { R(p, q, n, 5, (h + i) % 3 ? '#8e97ab' : '#7d869b'); R(p, q, n, 1.5, '#b3bbcb'); } }
  else if (c === 'b') { R(2, 4, 28, 26, LINE); R(4, 2, 24, 30, LINE); R(3, 5, 26, 24, '#c2933a'); R(5, 3, 22, 28, '#c2933a'); R(5, 3, 22, 4, '#eccb73'); R(3, 7, 3, 18, '#dcb354'); R(26, 8, 3, 20, '#93702a'); R(8, 9, 16, 16, '#a67d2f'); R(10, 11, 12, 12, '#d3a647'); R(13, 14, 6, 6, '#8f6b27'); R(15, 16, 3, 2, '#e6c063'); }
  else if (c === 'd') {
    R(12, 19, 8, 12, LINE); R(13, 19, 6, 11, '#6b4a2c'); R(13, 19, 2, 11, '#8d653d');
    for (const [a, b, w, k] of [[4, 5, 24, 15], [8, 0, 16, 23], [1, 9, 30, 8]]) R(a - 1, b - 1, w + 2, k + 2, LINE);
    for (const [a, b, w, k, q] of [[1, 9, 30, 8, '#2c6540'], [4, 5, 24, 15, '#2c6540'], [8, 0, 16, 23, '#2c6540'], [4, 6, 18, 9, '#3f8a56'], [8, 1, 12, 13, '#3f8a56'], [7, 5, 7, 5, '#63ad73'], [12, 2, 5, 3, '#63ad73'], [19, 12, 6, 3, '#3a7d4e'], [9, 16, 5, 2, '#3a7d4e']]) R(a, b, w, k, q);
  } else if (c === 'm') {
    R(0, 0, T + 0.3, T + 0.3, '#5e2e27');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const o = j % 2, a = o ? i * 12 - 6 : i * 12, l = Math.max(0, a), w = Math.min(T, a + 11) - l; R(l, j * 8 + 1, w, 6, ['#a55d50', '#96534a', '#b06a5a'][(h + i * 5 + j * 3) % 3]); R(l, j * 8 + 1, w, 1.5, '#c07c6b'); }
    if (coverAt(B, x, y - 1) < 2) { R(0, 0, T + 0.3, 5, '#d8b39a'); R(0, 4, T + 0.3, 1.5, '#7a3f35'); }
    if (coverAt(B, x, y + 1) < 2) R(0, 26, T + 0.3, 6.3, '#3d1d19');
    if (!same(-1, 0)) R(0, 0, 2, T, '#d49a86'); if (!same(1, 0)) R(30, 0, 2.3, T, '#3d1d19');
  } else if (c === 't') {
    R(2, 9, 23, 15, LINE); R(13, 0, 15, 19, LINE); R(12, 13, 18, 18, LINE); R(1, 18, 12, 13, LINE); R(4, 3, 5, 8, LINE);
    R(3, 11, 20, 11, '#c2453a'); R(3, 11, 20, 3, '#e2705c'); R(3, 18, 8, 2, '#8d2c25'); R(14, 1, 13, 4, '#e2705c'); R(15, 5, 11, 9, '#8fc4d8'); R(15, 5, 4, 5, '#d2eef6'); R(5, 4, 3, 8, '#6b7285');
    R(14, 14, 14, 16, '#252a38'); R(12, 17, 18, 10, '#252a38'); R(17, 18, 8, 8, '#f2b84b'); R(19, 20, 4, 4, '#8b6a2a'); R(2, 20, 10, 10, '#252a38'); R(5, 23, 4, 4, '#f2b84b');
  } else if (c === 's') {
    const on = !B.off; R(3, 9, 26, 20, LINE); R(7, 1, 18, 28, LINE); R(4, 10, 24, 18, '#4b4468'); R(8, 2, 16, 26, '#6d6396'); R(8, 2, 4, 26, '#8d82ba'); R(12, 4, 8, 22, LINE); R(13, 5, 6, 20, on ? '#ff6b57' : '#3d4a70'); if (on) R(14, 7, 2, 14, '#ffc2a8'); R(0, 24, T, 6, LINE); R(1, 25, 30, 4, '#8c80bd'); R(1, 25, 30, 1.5, '#b6abdf');
  }
}
// Kłosy przed postacią: widać tylko głowę, więc od razu wiadomo, kto się chowa.
export function stalks(cx, px, py, i, t = 0) { for (let k = 0; k < 7; k++) { const a = px + 1 + k * 4.5, b = py + 14 + hash(i + k) % 5, w = Math.sin(t * 1.3 + i + k) * 0.9; rect(cx, a, b + 5, 2.4, 11, k % 2 ? '#a88232' : '#8f6e29'); rect(cx, a - 0.5 + w, b, 3.4, 7, k % 3 ? '#d6ab45' : '#ecca6c'); } }
// Poświata leży na ziemi pod postaciami, płomień i dym nad nimi.
export function glow(cx, px, py, t, i) { for (const [r, c] of [[52, '#ff8a3c12'], [38, '#ff8a3c1c'], [24, '#ffb04a2a']]) { cx.fillStyle = c; cx.beginPath(); cx.arc(px + 16, py + 18, r + Math.sin(t * 2.5 + i) * 1.5, 0, 7); cx.fill(); } }
export function flame(cx, px, py, t, i) {
  for (let k = 0; k < 3; k++) { const u = (t * 0.45 + k / 3 + hash(i) / 97) % 1; rect(cx, px + 11 + k * 4 + Math.sin(t + k * 2) * 4, py + 4 - u * 30, 4 + u * 5, 4 + u * 5, u < 0.5 ? '#8b96b038' : '#8b96b01c'); }
  for (let k = 0; k < 6; k++) { const h = 13 + (k % 2) * 6 + 5 * Math.sin(t * 6 + k * 2.1 + i); rect(cx, px + 1 + k * 5, py + 30 - h, 5.2, h, '#d9481f'); rect(cx, px + 2 + k * 5, py + 30 - h * 0.72, 3.4, h * 0.72, '#ff8a2e'); if (k % 5) rect(cx, px + 2.5 + k * 5, py + 30 - h * 0.4, 2.4, h * 0.4, '#ffe08a'); }
}
export function person(cx, px, py, t) { const up = Math.sin(t * 6) > 0 ? 2 : 0; rect(cx, px + 12, py + 5, 8, 7, SKIN); rect(cx, px + 11, py + 3, 10, 3, '#7a4a2c'); rect(cx, px + 10, py + 12, 12, 10, '#e07fa0'); rect(cx, px + 6, py + 6 - up, 4, 9, SKIN); rect(cx, px + 22, py + 6 - up, 4, 9, SKIN); rect(cx, px + 11, py + 22, 4, 7, '#4b5575'); rect(cx, px + 17, py + 22, 4, 7, '#4b5575'); }
export function shield(cx, x, y, lvl) { const c = lvl > 1 ? '#6fb7ff' : '#f2b84b'; rect(cx, x - 5, y - 5, 10, 7, '#0a0d18'); rect(cx, x - 3, y + 2, 6, 4, '#0a0d18'); rect(cx, x - 4, y - 4, lvl > 1 ? 8 : 4, 5, c); rect(cx, x - 2, y + 1, lvl > 1 ? 4 : 2, 3, c); }
export function perk(cx, k, x, y, s = 2, off = false) { PERKS[k].art.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === '#') rect(cx, x + i * s, y + j * s, s + 0.2, s + 0.2, off ? '#4a5270' : PERKS[k].col); }); }

/* ---------- mapa gminy ---------- */
const LAND = [[4, 40, 34, 26], [100, 38, 34, 22], [196, 40, 36, 24], [104, 104, 46, 32], [208, 118, 34, 30], [6, 128, 36, 26], [110, 196, 34, 30], [214, 200, 30, 32], [4, 206, 34, 26], [286, 112, 32, 36]], WOODS = [[20, 104], [30, 112], [10, 114], [204, 100], [214, 106], [300, 44], [308, 54], [296, 56], [92, 142], [150, 214], [160, 222], [202, 186], [308, 222], [300, 214], [100, 86], [48, 216], [122, 170]];
export function map(cx, roads) {
  rect(cx, 0, 34, 320, 204, '#24402f'); for (let i = 0; i < 90; i++) rect(cx, hash(i * 5) * 3.3, 36 + hash(i * 7 + 3) * 2.05, 5, 2, i % 2 ? '#2b4a38' : '#1f3829');
  LAND.forEach(([x, y, w, h], i) => { const [a, b] = [['#7d6427', '#94772f'], ['#54482a', '#625431'], ['#3a5e35', '#456c3e']][i % 3]; rect(cx, x - 1, y - 1, w + 2, h + 2, '#1a2f23'); rect(cx, x, y, w, h, a); for (let k = 2; k < h - 1; k += 4) rect(cx, x + 1, y + k, w - 2, 2, b); });
  for (let y = 34; y < 238; y += 4) { const x = 118 + Math.sin(y / 23) * 12 - (y - 34) * 0.12; rect(cx, x - 1, y, 11, 4.3, '#1b3a4a'); rect(cx, x + 1, y, 7, 4.3, '#3b7489'); if (y % 12 === 2) rect(cx, x + 3, y + 1, 3, 1.5, '#7fb6c6'); }
  for (const [w, c] of [[6, '#1d2c22'], [4, '#8a7a58']]) for (const [[a, b], [d, e]] of roads) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(a, b); cx.lineTo(d, e); cx.stroke(); }
  for (const [x, y] of WOODS) { rect(cx, x - 1, y - 1, 10, 9, '#14261b'); rect(cx, x, y, 8, 7, '#2c6540'); rect(cx, x + 1, y, 4, 3, '#4a9560'); rect(cx, x + 3, y + 7, 2, 3, '#5a3f26'); }
}
export function village(cx, x, y, dead, t) {
  for (const [dx, dy, w] of [[-18, 0, 14], [6, 2, 14], [-6, -7, 13]]) {
    const a = x + dx, b = y + dy; rect(cx, a - 3, b - 8, w + 6, 21, LINE); rect(cx, a, b, w, 12, dead ? '#3a4055' : '#c9b896'); rect(cx, a + w - 3, b, 3, 12, dead ? '#2c3145' : '#a08e6d');
    rect(cx, a - 2, b - 4, w + 4, 5, dead ? '#262b3c' : '#a5564b'); rect(cx, a, b - 7, w, 3, dead ? '#30364a' : '#c47263'); rect(cx, a + 2, b + 4, 3, 4, dead ? LINE : '#ffd873'); rect(cx, a + 7, b + 4, 3, 8, dead ? LINE : '#6b4a2c');
    if (!dead && dx === 6) for (let k = 0; k < 3; k++) { const u = (t * 0.25 + k / 3) % 1; rect(cx, a + 9 + u * 5, b - 10 - u * 14, 2 + u * 3, 2 + u * 3, u < 0.6 ? '#c9d1dd50' : '#c9d1dd24'); }
  }
}

/* ---------- pogoda ---------- */
// Spokojna, bez błysków, żeby nie zasłaniała postaci.
export function sky(cx, w, t, y, h) {
  if (w === 'deszcz') { rect(cx, 0, y, 320, h, '#1b356020'); for (let i = 0; i < 60; i++) { const v = 200 + i % 4 * 40, a = (i * 73.7 + t * 30) % 320, b = (i * 47.3 + t * v) % (h - 10); rect(cx, a, y + b, 1.2, 5, '#a8d4e660'); rect(cx, a + 1, y + b + 5, 1.2, 5, '#a8d4e648'); } }
  else if (w === 'mgla') {
    rect(cx, 0, y, 320, h, '#aeb8cc1c');
    for (let i = 0; i < 9; i++) { const l = 90 + i % 3 * 46, a = (i * 97 + t * (4 + i % 3 * 3)) % (340 + l) - l, b = y + 10 + i * 33; for (const [k, dy, n] of [[0.24, 0, 5], [0.08, 5, 6], [0, 11, 7], [0.14, 18, 5]]) if (b + dy + n < y + h) rect(cx, a + l * k, b + dy, l * (1 - 2 * k), n, '#c3ccdc17'); }
  } else if (w === 'pelnia') { rect(cx, 0, y, 320, h, '#a9c4ff1a'); for (let i = 0; i < 4; i++) rect(cx, 40 + i * 70, y, 26, h, '#dce8ff08'); }
  else if (w === 'susza') { rect(cx, 0, y, 320, h, '#ff9a3c14'); for (let i = 0; i < 18; i++) rect(cx, (i * 53.1 + t * (9 + i % 3 * 4)) % 320, y + (i * 61.7 + Math.sin(t + i) * 6 + 8) % (h - 4), 2, 2, '#ffd28a55'); }
}
export function rings(cx, x, y, n) { for (let i = 0; i < 3; i++) { cx.strokeStyle = i < n ? '#ff6b57' : '#3d4a70'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x + i * 13, y, 4.5, 0, 7); cx.stroke(); if (i < n) rect(cx, x + i * 13 - 1, y - 1, 2, 2, '#ff6b57'); } }
