// Mapa „Port”: kafle 10×10. # mur, r i b kontener (zasłaniają widok), s skrzynia (widać nad nią, nie da się przejść).
export const T = 10, MW = 30, MH = 34;
const RECTS = [
  '0 0 29 0 #', '0 33 29 33 #', '0 0 0 33 #', '29 0 29 33 #',
  '12 5 17 7 #', '9 13 11 17 #', '7 20 11 27 #', '18 12 21 16 #', '18 19 22 27 #',
  '1 12 3 12 #', '6 12 8 13 #', '25 13 28 13 #', '22 13 22 13 #',
  '9 2 10 2 r', '19 1 20 1 b', '10 4 10 5 #', '19 4 19 5 #',                       // osłony między startem obrońców a celami
  '4 7 5 7 r', '2 9 2 9 s', '7 5 7 5 s', '1 5 1 6 b',                               // cel A
  '24 6 24 7 b', '27 9 27 9 s', '22 9 22 9 s', '27 5 28 5 r', '21 6 21 6 s',       // cel B
  '11 8 11 9 b', '18 8 18 9 r', '12 10 13 10 s', '15 12 15 13 b', '14 17 15 17 r', '12 22 13 22 s', '16 25 17 25 b', '14 20 14 20 s',   // środek
  '3 16 3 18 b', '5 21 6 21 r', '1 24 2 24 s', '4 26 4 27 b',                       // lewa droga
  '26 16 26 17 r', '24 21 25 21 b', '27 24 28 24 s', '25 26 25 27 r',               // prawa droga
  '9 29 9 30 b', '20 29 20 30 r', '14 28 15 28 r',
];
const M = Array.from({ length: MH }, () => Array(MW).fill('.'));
for (const r of RECTS) { const [a, b, c, d, k] = r.split(' '); for (let y = +b; y <= +d; y++) for (let x = +a; x <= +c; x++) M[y][x] = k; }
export const BOXES = RECTS.map(r => r.split(' ')).filter(r => r[4] !== '#').map(([a, b, c, d, k]) => ({ x0: a * T, y0: b * T, x1: (+c + 1) * T, y1: (+d + 1) * T, k }));   // kontenery i skrzynie w całości, do rysowania
export const cell = (x, y) => M[y]?.[x] ?? '#';
export const at = (x, y) => cell(Math.floor(x / T), Math.floor(y / T));
export const tall = k => k === '#' || k === 'r' || k === 'b';
export const solid = k => k !== '.';
const mid = ([x, y]) => ({ x: x * T + 5, y: y * T + 5 });

export const SITES = { A: { x0: 30, y0: 50, x1: 80, y1: 100 }, B: { x0: 220, y0: 50, x1: 270, y1: 100 } };
export const siteAt = (x, y) => Object.keys(SITES).find(k => { const s = SITES[k]; return x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1; }) ?? null;
export const SPAWN = { att: [[12, 31], [13, 31], [16, 31], [17, 31]].map(mid), def: [[13, 2], [14, 2], [15, 2], [16, 2]].map(mid) };
// Stanowiska przy celach: [kafel, kafel, na który patrzy].
const spots = l => l.map(([x, y, a, b]) => ({ ...mid([x, y]), look: mid([a, b]) }));
export const SPOTS = {
  A: spots([[2, 8, 5, 13], [7, 6, 5, 13], [3, 5, 5, 12], [9, 8, 13, 13], [6, 9, 9, 11]]),
  B: spots([[27, 8, 24, 14], [22, 7, 24, 14], [25, 5, 24, 12], [20, 8, 16, 13], [25, 9, 22, 11]]),
};
export const PLANT_AT = { A: [[4, 8], [6, 8], [3, 6], [6, 6]].map(mid), B: [[25, 8], [23, 8], [25, 6], [23, 6]].map(mid) };
// Punkty pośrednie: trzy drogi, każdy cel osiągalny dwiema.
export const ROUTES = {
  A: [[[3, 22], [4, 14]], [[14, 23], [13, 18], [8, 18], [4, 14]], [[14, 23], [13, 15], [11, 10]]].map(r => r.map(mid)),
  B: [[[26, 22], [24, 15]], [[14, 23], [16, 18], [24, 18], [24, 15]], [[14, 23], [16, 15], [18, 10]]].map(r => r.map(mid)),
};

// Odległość promienia do pierwszej wysokiej przeszkody, przechodzi kafel po kaflu.
export function ray(x, y, a, max) {
  const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9, sx = Math.sign(dx), sy = Math.sign(dy), tx = Math.abs(T / dx), ty = Math.abs(T / dy);
  let cx = Math.floor(x / T), cy = Math.floor(y / T), nx = ((sx > 0 ? cx + 1 : cx) * T - x) / dx, ny = ((sy > 0 ? cy + 1 : cy) * T - y) / dy, d = 0;
  while (d < max) {
    if (nx < ny) { d = nx; nx += tx; cx += sx; } else { d = ny; ny += ty; cy += sy; }
    if (tall(cell(cx, cy))) return Math.min(d, max);
  }
  return max;
}
export const SMOKE_R = 21;
// Wejście promienia w chmurę dymu; kto stoi w dymie, widzi tylko na krok.
export function smokeCut(x, y, a, max, smokes) {
  const dx = Math.cos(a), dy = Math.sin(a);
  for (const s of smokes) {
    const r = SMOKE_R * Math.min(1, s.age * 2.5), ex = s.x - x, ey = s.y - y, d2 = ex * ex + ey * ey;
    if (d2 < r * r) { max = Math.min(max, 13); continue; }
    const k = ex * dx + ey * dy, h = r * r - (d2 - k * k);
    if (k > 0 && h > 0) max = Math.min(max, k - Math.sqrt(h) + 5);
  }
  return max;
}
export function sees(p, q, smokes, max = 190) {
  const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > max) return false; if (d < 6) return true;
  const a = Math.atan2(q.y - p.y, q.x - p.x);
  return ray(p.x, p.y, a, d) >= d - 0.01 && smokeCut(p.x, p.y, a, d, smokes) >= d - 0.01;
}
const HALF = 3.4;
export const fits = (x, y) => !solid(at(x - HALF, y - HALF)) && !solid(at(x + HALF, y - HALF)) && !solid(at(x - HALF, y + HALF)) && !solid(at(x + HALF, y + HALF));

// Pole odległości (w krokach) do kafla celu, liczone raz i pamiętane.
const cache = new Map();
export function field(x, y) {
  const goal = Math.floor(y / T) * MW + Math.floor(x / T);
  let f = cache.get(goal); if (f) return f;
  f = new Float32Array(MW * MH).fill(Infinity); f[goal] = 0;
  const q = [goal];
  for (let i = 0; i < q.length; i++) {
    const c = q[i], cx = c % MW, cy = (c - cx) / MW;
    for (const [dx, dy, w] of DIRS) if (step(cx, cy, dx, dy)) { const n = c + dy * MW + dx; if (f[c] + w < f[n] - 1e-3) { f[n] = f[c] + w; q.push(n); } }
  }
  cache.set(goal, f); return f;
}
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [-1, 1, 1.41], [1, -1, 1.41], [-1, -1, 1.41]];
const step = (x, y, dx, dy) => !solid(cell(x + dx, y + dy)) && (!dx || !dy || (!solid(cell(x + dx, y)) && !solid(cell(x, y + dy))));   // bez ścinania rogów
export function nextCell(f, x, y) {
  const cx = Math.floor(x / T), cy = Math.floor(y / T); let best = f[cy * MW + cx], to = null;
  for (const [dx, dy] of DIRS) { const v = f[(cy + dy) * MW + cx + dx]; if (v < best && step(cx, cy, dx, dy)) { best = v; to = [cx + dx, cy + dy]; } }
  return to && mid(to);
}
