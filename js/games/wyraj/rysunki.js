// Rysunki Wyraju: ludzie z bronią, ikony broni, grody pięciu epok i specjalizacje ziemi. Same prostokąty, bez zasad.
import { C, rect, bar } from '../rubiez/ui.js';

const DARK = '#2a2320', WOOD = '#8a5f38', PALE = '#e3e8d6', STEEL = '#c9d3dd', BRONZE = '#e0a04a';
const paint = (cx, x, y, s, list) => { for (const [a, b, w, h, c] of list) rect(cx, x + a * s, y + b * s, w * s, h * s, c); };

// Ikony 12×12 w kolejności epok: maczuga, włócznia, miecz, kusza, armata.
const ICON = [
  [[2, 9, 2, 2, WOOD], [3, 7, 2, 3, WOOD], [5, 5, 2, 3, WOOD], [6, 1, 4, 5, '#a87545'], [5, 2, 6, 3, '#a87545'], [7, 0, 1, 1, PALE], [10, 1, 1, 1, PALE], [8, 3, 1, 1, PALE]],
  [[1, 10, 2, 2, WOOD], [3, 8, 2, 2, WOOD], [5, 6, 2, 2, WOOD], [7, 3, 3, 3, BRONZE], [9, 1, 2, 3, BRONZE], [10, 0, 2, 2, '#ffd08a']],
  [[1, 9, 2, 2, WOOD], [2, 6, 2, 3, BRONZE], [3, 8, 3, 2, BRONZE], [4, 6, 2, 2, STEEL], [6, 4, 2, 2, STEEL], [8, 2, 2, 2, STEEL], [9, 0, 3, 3, '#ffffff']],
  [[5, 1, 2, 10, WOOD], [1, 3, 10, 1, STEEL], [0, 4, 2, 2, STEEL], [10, 4, 2, 2, STEEL], [2, 6, 3, 1, PALE], [7, 6, 3, 1, PALE], [5, 0, 2, 2, '#ffffff']],
  [[1, 3, 10, 4, '#59616e'], [1, 3, 10, 1, '#8d97a5'], [10, 2, 2, 6, '#59616e'], [0, 4, 1, 2, '#59616e'], [3, 6, 5, 5, WOOD], [4, 7, 3, 3, DARK], [5, 8, 1, 1, PALE]],
];
export const icon = (cx, k, x, y, s = 1) => paint(cx, x, y, s, ICON[k]);

// Człowiek 4×8: nakrycie głowy zależy od epoki, a broń trzyma tylko wojsko. arm = -1 to gołe ręce.
const HAT = ['#6b4a2b', BRONZE, '#8d97a5', STEEL, '#23262e'];
export function man(cx, x, y, c, era = 0, arm = -1) {
  rect(cx, x, y, 2, 2, '#f0c9a4'); rect(cx, x - (era ? 1 : 0), y - 1, era ? 4 : 2, 1, HAT[era]); if (era > 2) rect(cx, x, y - 2, 2, 1, HAT[era]);
  rect(cx, x - 1, y + 2, 4, 3, c); rect(cx, x - 1, y + 5, 1, 2, DARK); rect(cx, x + 2, y + 5, 1, 2, DARK);
  if (arm === 0) { rect(cx, x + 4, y + 1, 1, 4, WOOD); rect(cx, x + 3, y - 3, 3, 4, '#a87545'); }
  else if (arm === 1) { rect(cx, x + 4, y - 3, 1, 10, WOOD); rect(cx, x + 4, y - 7, 1, 1, '#ffd08a'); rect(cx, x + 3, y - 6, 3, 3, BRONZE); }
  else if (arm === 2) { rect(cx, x + 4, y - 5, 2, 7, '#eef3f7'); rect(cx, x + 3, y + 2, 4, 1, BRONZE); rect(cx, x + 4, y + 3, 2, 1, WOOD); rect(cx, x - 3, y + 1, 3, 4, '#8d97a5'); }
  else if (arm === 3) { rect(cx, x + 3, y + 2, 6, 1, WOOD); rect(cx, x + 6, y - 1, 1, 7, STEEL); rect(cx, x + 5, y - 2, 1, 1, STEEL); rect(cx, x + 5, y + 6, 1, 1, STEEL); rect(cx, x + 9, y + 2, 1, 1, '#ffffff'); }
  else if (arm === 4) { rect(cx, x + 4, y + 1, 8, 3, '#3b414c'); rect(cx, x + 4, y + 1, 8, 1, '#8d97a5'); rect(cx, x + 11, y, 1, 5, '#59616e'); rect(cx, x + 5, y + 4, 4, 4, WOOD); rect(cx, x + 6, y + 5, 2, 2, DARK); }
}
// Kilka postaci zamiast całego oddziału: broń dzieli się między nie tak, jak w oddziale, najlepsza na przedzie.
const GAP = 13;
export function troop(cx, a, x, y, c, t) {
  const m = Math.min(4, Math.ceil(a.n / 4));
  for (let k = 0; k < m; k++) {
    let left = (m - k - 0.5) / m * a.n, arm = -1; for (let i = a.w.length - 1; i >= 0 && arm < 0; i--) { if (left < a.w[i]) arm = i; left -= a.w[i]; }
    cx.save(); cx.translate(x + k * GAP, y + (Math.sin(t * 9 + k * 2) > 0 ? 1 : 0)); cx.scale(1.25, 1.25); man(cx, 0, 0, c, Math.max(0, arm), arm); cx.restore();
  }
}
export const width = a => Math.min(4, Math.ceil(a.n / 4)) * GAP;

// Gród w kolejnych epokach: szałasy, palisada, wieże z ostrokołem, kamienny zamek, ceglana twierdza z działami. y to grunt.
const FORT = [
  [[-17, -9, 11, 9, WOOD], [-15, -12, 7, 3, '#c7a052'], [-13, -14, 3, 2, '#c7a052'], [-13, -5, 3, 5, DARK], [5, -9, 11, 9, WOOD], [7, -12, 7, 3, '#c7a052'], [9, -14, 3, 2, '#c7a052'], [9, -5, 3, 5, DARK], [-3, -3, 6, 2, '#6b4a2b'], [-1, -6, 2, 3, '#ffcf5a']],
  [[-10, -19, 20, 9, '#6b4a2b'], [-12, -21, 24, 4, '#d8b35e'], [-8, -24, 16, 3, '#d8b35e'], ...[-17, -13, -9, -5, 1, 5, 9, 13].flatMap(x => [[x, -11, 3, 11, '#b98a52'], [x + 1, -13, 1, 2, '#b98a52'], [x + 3, -9, 1, 9, '#6b4a2b']]), [-3, -7, 6, 7, DARK]],
  [[-14, -13, 28, 13, '#7a4f2e'], ...[-14, -8, -2, 4, 10].map(x => [x, -16, 3, 3, '#7a4f2e']), [-14, -9, 28, 1, STEEL], [-14, -4, 28, 1, STEEL], ...[-20, 11].flatMap(x => [[x, -21, 9, 21, '#8f6038'], [x - 1, -24, 11, 3, '#b5483c'], [x + 1, -27, 7, 3, '#b5483c'], [x + 3, -17, 3, 4, DARK], [x, -9, 9, 1, '#5e3f25']]), [-3, -8, 6, 8, DARK]],
  [[-9, -27, 18, 27, '#aab2ba'], ...[-9, -3, 3].map(x => [x + 1, -30, 4, 3, '#aab2ba']), [-2, -23, 4, 5, DARK], [-15, -15, 30, 15, '#8c949d'], ...[-10, -4, 2, 8].map(x => [x - 1, -18, 3, 3, '#8c949d']), ...[-21, 12].flatMap(x => [[x, -22, 9, 22, '#aab2ba'], [x, -25, 3, 3, '#aab2ba'], [x + 6, -25, 3, 3, '#aab2ba'], [x + 3, -17, 3, 5, DARK]]), [-12, -11, 5, 1, '#6b727a'], [6, -6, 5, 1, '#6b727a'], [-4, -9, 8, 9, DARK], [-3, -9, 1, 9, '#6b727a'], [2, -9, 1, 9, '#6b727a']],
  [[-8, -28, 16, 28, '#b0604a'], [-10, -31, 20, 4, '#3f5570'], [-6, -34, 12, 3, '#3f5570'], [-3, -24, 6, 5, '#ffcf5a'], [-17, -16, 34, 16, '#9a4d3b'], [-17, -17, 34, 2, '#d9c9a8'], ...[-24, 13].flatMap(x => [[x, -21, 11, 21, '#b0604a'], [x - 1, -23, 13, 3, '#d9c9a8'], [x + 2, -28, 7, 5, '#3f5570']]), [-31, -15, 11, 4, '#23262e'], [20, -15, 11, 4, '#23262e'], [-12, -10, 4, 4, '#23262e'], [8, -10, 4, 4, '#23262e'], [-4, -9, 8, 9, DARK]],
];
const PEAK = [-14, -24, -27, -30, -34];
// up: sekundy do końca przebudowy po zmianie epoki. Najpierw rusztowanie na starym grodzie, potem nowy gród i kurz.
export const BUILD = 2.4;
export function fort(cx, x, y, tech, c, k, up = 0) {
  const p = up > 0 ? 1 - up / BUILD : 1, e = p < 0.5 ? Math.max(0, tech - 1) : tech, top = PEAK[e];
  rect(cx, x - 20, y - 1, 42, 3, '#0a0d1840'); paint(cx, x, y, 1, FORT[e]);
  rect(cx, x, y + top - 7, 1, 7, PALE); rect(cx, x + 1, y + top - 7, 9, 5, c);
  if (p < 1) {
    if (p < 0.75) { for (const i of [-22, -8, 7, 21]) rect(cx, x + i, y - 34, 1, 34, '#e0c08a'); for (const j of [-32, -22, -11]) rect(cx, x - 24, y + j, 48, 1, '#e0c08a'); }
    for (let i = 0; i < 10; i++) { const q = (p * 2 + i * 0.1) % 1; rect(cx, x - 24 + i * 5, y - q * 12, 4 * (1 - q) + 1, 4 * (1 - q) + 1, '#d9c9a8'); }
  }
  if (k < 0.99) bar(cx, x - 16, y + 3, 32, 3, k, k < 0.35 ? C.red : c);
}

// Znak specjalizacji 22×16, widoczny na mapie i w panelu: kamienny krąg, ruda, święty gaj.
const MARK = {
  nauka: [[0, 12, 22, 3, '#0a0d1830'], [1, 5, 4, 9, '#aab2ba'], [17, 5, 4, 9, '#8c949d'], [6, 2, 3, 9, '#8c949d'], [13, 2, 3, 9, '#aab2ba'], [5, 0, 12, 3, '#c9d3dd'], [9, 10, 4, 4, C.teal]],
  kuznia: [[0, 12, 22, 3, '#0a0d1830'], [1, 7, 10, 7, '#4b4f5c'], [3, 4, 6, 3, '#4b4f5c'], [10, 9, 11, 5, '#3a3e4a'], [12, 6, 6, 3, '#3a3e4a'], [4, 6, 3, 3, C.gold], [8, 10, 2, 2, C.gold], [14, 8, 3, 3, C.gold], [18, 11, 2, 2, C.gold]],
  modly: [[0, 12, 22, 3, '#0a0d1830'], [4, 9, 2, 5, '#6b4a2b'], [15, 9, 2, 5, '#6b4a2b'], [0, 3, 10, 7, '#2c6b3a'], [2, 0, 6, 4, '#3f8a4c'], [11, 3, 10, 7, '#2c6b3a'], [13, 0, 6, 4, '#3f8a4c'], [9, 8, 4, 6, '#c58bf2'], [10, 6, 2, 2, '#f0dcff']],
};
export const mark = (cx, spec, x, y) => { if (spec) paint(cx, x, y, 1, MARK[spec]); };
