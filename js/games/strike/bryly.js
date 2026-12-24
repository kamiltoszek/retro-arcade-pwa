// Tactical Strike: obraz pola walki. Ściany i kontenery to bryły, które „rosną” od oczu gracza, więc zasłaniają tylko to, czego i tak nie widać.
// Rysuje w jednostkach świata (kafel = 10), dzień i noc różnią się paletą i mapą świateł.
import { T, MW, MH, cell, tall, SITES, BOXES, ray, smokeCut, sees, SMOKE_R } from './mapa.js';

const TAU = Math.PI * 2, VIEW = 175, FONT = 'system-ui, sans-serif';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; if (r && c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); } else c.fillRect(x, y, w, h); };
export const circle = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); };
const line = (c, pts, col, w, cap = 'round') => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); };
const arc = (c, x, y, r, a, b, col, w) => { c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };   // stały szum, żeby podłoga nie migotała

/* ---------- palety ---------- */
const DAY = {
  floor: ['#bdb49e', '#b4ab95', '#c3baa5'], joint: '#8f8672', paint: '#e3a92c', shade: '#20223a55', fog: '#1c213c8c', top: '#707a8c', rim: '#a5afbf',
  r: ['#b9502f', '#e08a62', '#d06a45', '#8a3820'], b: ['#2f7693', '#7cc0da', '#4a96b4', '#1f5670'], s: ['#c99f60', '#8f6a38', '#dcb67a'], smoke: ['#e6e3d8', '#cfccc0', '#f3f0e6'],
  face: { '#': ['#49505f', '#5a6273', '#3d4350', '#535b6b'], r: ['#7d3019', '#96401f', '#6b2814', '#8a3a20'], b: ['#1d4f66', '#28637d', '#184356', '#235a72'], s: ['#805c2e', '#93703c', '#6e4d24', '#89653a'] },
};
// Nocą bryły mają od razu ciemne kolory, a ziemię i postacie przyciemnia mapa świateł.
const dim = (v, by = [0.3, 0.36, 0.58]) => typeof v === 'string' ? '#' + by.map((k, i) => Math.round(parseInt(v.slice(1 + i * 2, 3 + i * 2), 16) * k).toString(16).padStart(2, '0')).join('') : Array.isArray(v) ? v.map(c => dim(c, by)) : Object.fromEntries(Object.entries(v).map(([k, c]) => [k, dim(c, by)]));
const SOFT = [0.56, 0.5, 0.62];
const NIGHT = { ...DAY, night: true, floor: ['#adacb0', '#a5a4a9', '#b3b2b5'], joint: '#77767c', shade: '#0a0c1a77', fog: '#0a0e26a0', top: '#1d2647', rim: '#46558a',
  r: dim(DAY.r, SOFT), b: dim(DAY.b, SOFT), s: dim(DAY.s, SOFT), face: dim(DAY.face) };
// Lampy nocne: [x, y, zasięg, kolor].
const WARM = '#ffb35c', COLD = '#6fd0ff';
export const LAMPS = [
  [86, 14, 70, WARM], [45, 60, 62, WARM], [116, 108, 56, WARM], [134, 97, 52, COLD], [28, 140, 60, WARM], [60, 172, 48, '#ff8a4a'], [214, 14, 70, WARM], [255, 60, 62, WARM], [203, 96, 52, WARM],
  [272, 150, 60, WARM], [236, 176, 52, COLD], [285, 226, 56, WARM], [150, 186, 60, WARM], [124, 252, 52, COLD], [48, 234, 60, WARM], [28, 306, 60, WARM], [118, 308, 60, WARM], [184, 308, 60, WARM], [262, 300, 62, WARM],
];
const TEAM = [{ body: '#2f7fb0', dark: '#1c4d6e', vest: '#24384a', helm: '#4fa3cf', hi: '#8fd0ee', skin: '#e2b78f' }, { body: '#b5492f', dark: '#6e2a1c', vest: '#3b2a25', helm: '#8a3323', hi: '#e08a5f', skin: '#d6a47c' }];
// Broń z góry: [długość, kolor kolby, czy z lunetą].
const ARMS = { klamka: [8, '#2a2d35'], terkotka: [9.5, '#2a2d35'], dwururka: [11, '#7a4f2c'], karabin: [12, '#2a2d35'], dluga: [14.5, '#4b5a3a', true] };

/* ---------- geometria mapy, liczona raz ---------- */
const HT = { '#': 0.17, r: 0.14, b: 0.14, s: 0.055 };                       // wysokość jako przesunięcie dachu w perspektywie
const runs = [], faces = [], corners = [];
for (let y = -4; y < MH + 4; y++) for (let x = -4, from = null; x <= MW + 4; x++) {   // mur ciągnie się poza mapę, żeby przy krawędzi nie było dziury
  const wall = x < MW + 4 && cell(x, y) === '#';
  if (wall) from ??= x; else if (from !== null) { runs.push([from * T, y * T, (x - from) * T]); from = null; }
}
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
  const k = cell(x, y); if (k === '.') continue;
  const X = x * T, Y = y * T, open = (a, b) => cell(a, b) !== k && (k === '#' || k === 's' || cell(a, b) !== '#');
  if (open(x, y + 1)) faces.push([k, X, Y + T, X + T, Y + T, 0, 1]); if (open(x, y - 1)) faces.push([k, X, Y, X + T, Y, 0, -1]);
  if (open(x + 1, y)) faces.push([k, X + T, Y, X + T, Y + T, 1, 0]); if (open(x - 1, y)) faces.push([k, X, Y, X, Y + T, -1, 0]);
}
for (let y = 0; y <= MH; y++) for (let x = 0; x <= MW; x++) {
  const [a, b, c, d] = [cell(x - 1, y - 1), cell(x, y - 1), cell(x - 1, y), cell(x, y)].map(tall), n = a + b + c + d;
  if (n === 1 || n === 3 || (n === 2 && a === d)) corners.push([x * T, y * T]);
}
// Kształt pola widzenia: promienie w narożniki ścian (ostre krawędzie cienia) i równomiernie dookoła. Zwraca [cos, sin, odległość].
export function vision(x, y, reach, smokes) {
  const A = []; for (let i = 0; i < 120; i++) A.push(i / 120 * TAU - Math.PI);
  for (const [cx, cy] of corners) if (Math.abs(cx - x) < reach && Math.abs(cy - y) < reach) { const a = Math.atan2(cy - y, cx - x); A.push(a - 1e-4, a, a + 1e-4); }
  for (const s of smokes) { const d = Math.hypot(s.x - x, s.y - y); if (d > SMOKE_R) { const a = Math.atan2(s.y - y, s.x - x), w = Math.asin(SMOKE_R / d); for (let i = -12; i <= 12; i++) { const q = a + w * i / 12; A.push(Math.atan2(Math.sin(q), Math.cos(q))); } } }
  return A.sort((a, b) => a - b).map(a => { const wall = ray(x, y, a, reach); return [Math.cos(a), Math.sin(a), wall, smokeCut(x, y, a, 999, smokes)]; });
}
function trace(c, x, y, V, extra, max = 999) { V.forEach(([cos, sin, wall, cut], i) => { const d = Math.min(wall + extra, cut, max); c[i ? 'lineTo' : 'moveTo'](x + cos * d, y + sin * d); }); c.closePath(); }

function ground(o) {
  const Z = 4, map = canvas(MW * T * Z, MH * T * Z), m = map.getContext('2d'), w = MW * T, h = MH * T; m.scale(Z, Z);
  for (let y = 0; y < h / 30; y++) for (let x = 0; x < w / 30; x++) box(m, x * 30, y * 30, 30, 30, o.floor[Math.floor(rnd(x, y + 3) * 3)]);
  for (let y = 0; y <= h; y += 30) line(m, [[0, y], [w, y]], o.joint, 0.5); for (let x = 0; x <= w; x += 30) line(m, [[x, 0], [x, h]], o.joint, 0.5);
  for (let i = 0; i < 1800; i++) circle(m, rnd(i, 1) * w, rnd(i, 2) * h, 0.25 + rnd(i, 3) * 0.4, i % 2 ? '#00000014' : '#ffffff18');
  for (let i = 0; i < 26; i++) { const x = rnd(i, 11) * w, y = rnd(i, 12) * h, r = 5 + rnd(i, 13) * 9; circle(m, x, y, r, glow(m, x, y, r, '#2a2220', 0.14)); }
  for (let i = 0; i < 14; i++) { let x = rnd(i, 21) * w, y = rnd(i, 22) * h; const p = [[x, y]]; for (let j = 0; j < 5; j++) p.push([x += rnd(i, j) * 6 - 2, y += rnd(j, i) * 6 - 2]); line(m, p, '#00000030', 0.35); }
  for (const k in SITES) {
    const s = SITES[k]; m.strokeStyle = o.paint; m.lineWidth = 1.6; m.lineCap = 'butt'; m.setLineDash([4, 2.5]); m.strokeRect(s.x0 + 1, s.y0 + 1, 48, 48); m.setLineDash([]);
    m.font = `800 20px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'alphabetic'; m.fillStyle = o.paint; m.globalAlpha = 0.85; m.fillText(k, s.x0 + 25, s.y0 + 46); m.globalAlpha = 1;
  }
  if (!o.night) {                                                          // cienie od słońca: jeden kształt, więc nakładające się nie ciemnieją
    m.beginPath();
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const k = cell(x, y); if (k === '.') continue;
      const X = x * T, Y = y * T, a = k === 's' ? 2.7 : 6, b = a * 4 / 3;
      [[X, Y], [X + T, Y], [X + T + a, Y + b], [X + T + a, Y + T + b], [X + a, Y + T + b], [X, Y + T]].forEach(([p, q], i) => i ? m.lineTo(p, q) : m.moveTo(p, q)); m.closePath();
    }
    m.fillStyle = '#2a2c4452'; m.fill();
  }
  return map;
}
function glow(c, x, y, r, col, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r), hex = n => Math.round(n * 255).toString(16).padStart(2, '0');
  g.addColorStop(0, col + hex(a)); g.addColorStop(0.45, col + hex(a * 0.42)); g.addColorStop(1, col + '00'); return g;
}

/* ---------- postacie i rzeczy ---------- */
function soldier(c, m, o, pack) {                                          // z góry, twarzą w +x
  const q = TEAM[m.t], st = m.v > 5 ? Math.sin(m.walk * 0.32) : 0, [L, stock, scope] = ARMS[m.w];
  c.save(); c.translate(m.x, m.y);
  c.save(); c.translate(1.8, 2.4); c.rotate(m.a); c.beginPath(); c.ellipse(0, 0, 4.4, 6, 0, 0, TAU); c.fillStyle = o.shade; c.fill(); box(c, 3, -1, L - 2, 2, o.shade); c.restore();
  c.rotate(m.a); c.scale(1.12, 1.12);
  box(c, -2 + st * 2.4, -3.6, 4.6, 2.6, '#1d1f27', 1.2); box(c, -2 - st * 2.4, 1, 4.6, 2.6, '#1d1f27', 1.2);
  if (m.w !== 'klamka') box(c, 1.5, -0.9, 4.5, 1.9, stock, 0.5);
  box(c, 5, -0.6, L - 5, 1.2, '#15171c'); if (m.w === 'terkotka' || m.w === 'karabin') box(c, 4.6, 0.7, 1.4, 1.5, '#15171c'); box(c, 4, -0.35, scope ? 5 : 3, scope ? 1 : 0.5, '#5d6370');
  c.beginPath(); c.ellipse(-0.3, 0, 3, 5.3, 0, 0, TAU); c.fillStyle = q.body; c.fill();
  line(c, [[0.2, -4.2], [3.6, -3.4], [6.6, -0.5]], q.dark, 2.3); line(c, [[0.2, 4.2], [2.6, 3], [3.6, 0.9]], q.dark, 2.3);
  line(c, [[0.2, -4.2], [3.4, -3.5], [6.2, -0.8]], q.body, 1.5); line(c, [[0.2, 4.2], [2.5, 3], [3.3, 1.3]], q.body, 1.5);
  circle(c, 6.6, -0.6, 0.95, q.skin); circle(c, 3.5, 0.9, 0.95, q.skin);
  box(c, -3.2, -2.9, 4.4, 5.8, q.vest, 1.2); box(c, -4.3, -2, 2, 4, q.dark, 0.8);
  if (m.ar > 0) { box(c, -1.8, -4.6, 2.6, 1.1, '#cfc7ae', 0.4); box(c, -1.8, 3.5, 2.6, 1.1, '#cfc7ae', 0.4); }
  if (pack) { box(c, -6, -2.6, 3.4, 5.2, '#26221f', 0.8); box(c, -5.4, -1.9, 2.2, 1.5, '#d8573f'); box(c, -5.4, 0.4, 2.2, 1.5, '#d8573f'); }
  circle(c, 0.5, 0, 2.75, '#00000055'); circle(c, 0.4, 0, 2.5, q.helm);
  if (m.t) box(c, 1.3, -1.6, 1.2, 3.2, '#1a1416', 0.5); else { c.beginPath(); c.arc(0.4, 0, 2.5, -1, 1); c.fillStyle = q.dark; c.fill(); box(c, -1.8, -0.35, 3, 0.7, q.hi); }
  circle(c, -0.5, -0.9, 0.7, q.hi);
  if (m.flash > 0) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? 1.1 : i ? 2.6 : 5; c[i ? 'lineTo' : 'moveTo'](L + 1.5 + Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffd867'; c.fill(); circle(c, L + 1.5, 0, 1, '#fff'); }
  c.restore();
}
function fallen(c, m) {
  const q = TEAM[m.t]; c.save(); c.translate(m.x, m.y); c.rotate(m.a); c.beginPath(); c.ellipse(-1, 1, 8, 5.4, 0.3, 0, TAU); c.fillStyle = '#6e1f1888'; c.fill();
  line(c, [[-3, -1.5], [-8, -3]], '#1d1f27', 2.4); line(c, [[-3, 1.5], [-8.5, 2]], '#1d1f27', 2.4); line(c, [[1, -3], [4, -6]], q.dark, 2); line(c, [[1, 3], [-1, 6.5]], q.dark, 2);
  box(c, -4, -3, 7, 6, q.vest, 2); circle(c, 5, 0.4, 2.5, q.helm); c.restore();
}
function bag(c, b) {
  box(c, b.x - 4.4, b.y - 2.6, 9, 6, '#00000055', 1); box(c, b.x - 4.5, b.y - 3.4, 9, 6, '#26221f', 1);
  for (const i of [-3.4, -1.3, 0.8]) box(c, b.x + i, b.y - 2.7, 1.8, 4.6, '#c8432f', 0.5); box(c, b.x + 2.2, b.y - 2.2, 1.9, 2.6, '#0f1512');
  if (b.st === 'set' && b.left % 1 > 0.5) { circle(c, b.x + 3.1, b.y - 1.2, 3.5, '#ff6a4a44'); circle(c, b.x + 3.1, b.y - 1.2, 0.9, '#ffe38a'); }
}
function cloud(c, s, cols) {
  const r = SMOKE_R * Math.min(1, s.age * 2.5) - 3; if (r <= 0) return;
  c.globalAlpha = 0.6 * Math.max(0, Math.min(1, (9 - s.age) / 1.5));
  for (let i = 0; i < 34; i++) { const a = i * 2.4 + s.age * 0.12, q = Math.sqrt(i / 34) * r; circle(c, s.x + Math.cos(a) * q, s.y + Math.sin(a) * q, (6.5 + rnd(i, 1) * 3) * Math.min(1, r / 15), cols[i % 3]); }
  c.globalAlpha = 1;
}

/* ---------- bryły ---------- */
function roof(c, b, o, vx, vy) {
  const s = 1 + HT[b.k], w = b.x1 - b.x0, h = b.y1 - b.y0, k = o[b.k]; c.save(); c.translate(vx, vy); c.scale(s, s); c.translate(b.x0 - vx, b.y0 - vy);
  if (b.k === 's') for (let j = 0; j < h; j += T) for (let i = 0; i < w; i += T) {
    box(c, i + 0.3, j + 0.3, 9.4, 9.4, k[0], 0.5); for (let q = 2.6; q < 9; q += 2.3) box(c, i + 0.6, j + q, 8.8, 0.35, k[1]);
    box(c, i + 0.3, j + 0.3, 1.7, 9.4, k[2]); box(c, i + 8, j + 0.3, 1.7, 9.4, k[2]); line(c, [[i + 2, j + 8.6], [i + 8, j + 1.4]], k[2], 1.3);
  } else {
    box(c, 0, 0, w, h, k[0]);
    if (h > w) for (let j = 1.6; j < h - 1; j += 2) box(c, 1, j, w - 2, 1, k[2]); else for (let i = 1.6; i < w - 1; i += 2) box(c, i, 1, 1, h - 2, k[2]);
    c.strokeStyle = k[3]; c.lineWidth = 0.9; c.strokeRect(0.45, 0.45, w - 0.9, h - 0.9);
    for (const x of [0, w - 1.8]) for (const y of [0, h - 1.8]) box(c, x, y, 1.8, 1.8, k[1]);
  }
  c.restore();
}
// Światło na boku bryły: lampy policzone raz, latarka co klatkę. Zwraca [kolor, siła].
let lit = null;
function lamplight() {
  return new Map(faces.map(f => {
    const [, x0, y0, x1, y1, nx, ny] = f, x = (x0 + x1) / 2 + nx * 0.5, y = (y0 + y1) / 2 + ny * 0.5; let best = [WARM, 0];
    for (const [lx, ly, r, col] of LAMPS) { const d = Math.hypot(x - lx, y - ly), k = 0.6 * (1 - d / r); if (k > best[1] && (lx - x) * nx + (ly - y) * ny > 0 && ray(lx, ly, Math.atan2(y - ly, x - lx), d) >= d - 0.01) best = [col, k]; }
    return [f, best];
  }));
}
function torch(me, f) {
  const [, x0, y0, x1, y1, nx, ny] = f, x = (x0 + x1) / 2 + nx * 0.5, y = (y0 + y1) / 2 + ny * 0.5, d = Math.hypot(x - me.x, y - me.y), a = Math.atan2(y - me.y, x - me.x), off = Math.abs(Math.atan2(Math.sin(a - me.a), Math.cos(a - me.a)));
  return off < 0.5 && d < 140 && ray(me.x, me.y, a, d) >= d - 0.01 ? 0.45 * (1 - d / 140) * Math.min(1, (0.5 - off) / 0.15) : 0;
}
function blocks(c, o, vx, vy, view, me) {
  const out = (x, y, h) => [vx + (x - vx) * (1 + h), vy + (y - vy) * (1 + h)], list = [];
  // Dach bywa na ekranie, gdy podstawa już nie, i odwrotnie, więc porównujemy oba.
  const seen = (x0, y0, x1, y1, h) => { const [a, b] = out(x0, y0, h), [d, e] = out(x1, y1, h); return Math.max(x1, d) > view.x0 && Math.min(x0, a) < view.x1 && Math.max(y1, e) > view.y0 && Math.min(y0, b) < view.y1; };
  for (const f of faces) {
    const [k, x0, y0, x1, y1, nx, ny] = f; if ((vx - x0) * nx + (vy - y0) * ny <= 0 || !seen(x0, y0, x1, y1, HT[k])) continue;
    list.push([Math.hypot((x0 + x1) / 2 - vx, (y0 + y1) / 2 - vy), f]);
  }
  const boxes = BOXES.filter(b => seen(b.x0, b.y0, b.x1, b.y1, HT[b.k]));
  for (const b of boxes) if (b.k === 's') list.push([Math.hypot(Math.max(b.x0, Math.min(vx, b.x1)) - vx, Math.max(b.y0, Math.min(vy, b.y1)) - vy) - 0.01, b]);
  list.sort((a, b) => b[0] - a[0]);                                         // od najdalszych
  for (const [, f] of list) {
    if (f.k) { roof(c, f, o, vx, vy); continue; }
    const [k, x0, y0, x1, y1, nx, ny] = f, h = HT[k], a = out(x0, y0, h), b = out(x1, y1, h), col = o.face[k][ny > 0 ? 0 : nx > 0 ? 1 : nx < 0 ? 2 : 3];
    const quad = (p, q, s) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(q[0], q[1]); c.lineTo(p[0], p[1]); c.closePath(); c.fillStyle = s; c.fill(); };
    quad(a, b, col); c.strokeStyle = col; c.lineWidth = 0.25; c.stroke();
    if (o.night) {
      lit ??= lamplight(); const [lamp, p] = lit.get(f), t = me.hp > 0 ? torch(me, f) : 0;
      if (p > 0) { c.globalAlpha = p; quad(a, b, lamp); } if (t > 0) { c.globalAlpha = t; quad(a, b, '#fff0cf'); } c.globalAlpha = 1;
    }
    if (k === '#') quad(out(x0, y0, h * 0.28), out(x1, y1, h * 0.28), '#00000030');
    else if (k !== 's') for (let i = 0.1; i < 1; i += 0.25) { const x = x0 + (x1 - x0) * i, y = y0 + (y1 - y0) * i; line(c, [[x, y], out(x, y, h)], '#00000038', 0.8, 'butt'); }
  }
  for (const b of boxes) if (b.k !== 's') roof(c, b, o, vx, vy);
  const s = 1 + HT['#']; c.save(); c.translate(vx, vy); c.scale(s, s); c.translate(-vx, -vy);
  c.beginPath(); for (const [x, y, w] of runs) c.rect(x - 0.05, y - 0.05, w + 0.1, T + 0.1); c.fillStyle = o.top; c.fill();
  c.beginPath(); for (const [k, x0, y0, x1, y1, nx, ny] of faces) if (k === '#') { c.moveTo(x0 - nx * 0.7, y0 - ny * 0.7); c.lineTo(x1 - nx * 0.7, y1 - ny * 0.7); }
  c.strokeStyle = o.rim; c.lineWidth = 1.4; c.lineCap = 'square'; c.stroke(); c.restore();
}

export function field(W, H) {
  const maps = {}, light = canvas(W * 2, H * 2), l = light.getContext('2d'); let lamps, eye = null;
  // Oko perspektywy to gracz; po przejęciu kolegi płynnie przechodzi do niego.
  function look(R) {
    const me = R.me; if (eye?.R !== R) eye = { R, me, x: me.x, y: me.y, t: -9 };
    if (eye.me !== me) Object.assign(eye, { me, fx: eye.x, fy: eye.y, t: R.time });
    const k = Math.min(1, (R.time - eye.t) / 0.4), e = k * k * (3 - 2 * k);
    eye.x = k < 1 ? eye.fx + (me.x - eye.fx) * e : me.x; eye.y = k < 1 ? eye.fy + (me.y - eye.fy) * e : me.y; return eye;
  }
  function lights(R, V, cam, seen) {
    const me = R.me, near = (x, y, r) => x > cam.x - r && x < cam.x + W + r && y > cam.y - r && y < cam.y + H + r;
    lamps ??= LAMPS.map(p => ({ p, V: vision(p[0], p[1], p[2], []) }));
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.fillStyle = '#2b3566'; l.fillRect(0, 0, W * 2, H * 2);
    l.setTransform(2, 0, 0, 2, -cam.x * 2, -cam.y * 2); l.globalCompositeOperation = 'lighter';
    for (const { p: [x, y, r, col], V } of lamps) if (near(x, y, r)) { l.beginPath(); trace(l, x, y, V, 0.6); l.fillStyle = glow(l, x, y, r, col, 0.95); l.fill(); }
    l.beginPath(); trace(l, me.x, me.y, V, 0.6); l.fillStyle = '#4a4f63'; l.fill();
    if (me.hp > 0) {                                                         // latarka na broni
      l.save(); l.beginPath(); trace(l, me.x, me.y, V, 0.6); l.clip(); l.beginPath(); l.moveTo(me.x, me.y); l.arc(me.x, me.y, 140, me.a - 0.42, me.a + 0.42); l.closePath(); l.fillStyle = glow(l, me.x, me.y, 140, '#fff0cf', 0.75); l.fill(); l.restore();
    }
    for (const m of seen) circle(l, m.x, m.y, 13, glow(l, m.x, m.y, 13, '#ffffff', 0.75));
    const b = R.bomb; if (b.st === 'set' || b.st === 'ground') circle(l, b.x, b.y, 18, glow(l, b.x, b.y, 18, '#ff5a3c', 0.4 + 0.4 * (b.st === 'set' ? b.left % 1 : 0.5)));
  }
  // c: ekran w jednostkach świata po przesunięciu kamery; aim: { spread, far } celownika.
  return function draw(c, R, cam, night, aim) {
    const o = night ? NIGHT : DAY, me = R.me, b = R.bomb, dead = me.hp <= 0, eyeAt = look(R), vis = p => sees(me, p, R.smokes);
    const V = vision(me.x, me.y, me.stun > 0 ? Math.max(24, VIEW * (1 - me.stun / 2)) : VIEW, R.smokes);   // huk na chwilę zwęża widok
    const live = R.men.filter(m => m.hp > 0), foes = live.filter(m => m.t && vis(m)), ours = live.filter(m => !m.t), pack = m => R.att === m.t && b.st === 'carry' && b.by === m;
    c.save(); c.scale(2, 2); c.translate(-cam.x, -cam.y);
    c.fillStyle = o.top; c.fillRect(cam.x, cam.y, W, H + 2); c.imageSmoothingEnabled = true; c.drawImage(maps[night] ??= ground(o), 0, 0, MW * T, MH * T);
    for (const m of R.men) if (m.hp <= 0) fallen(c, m);
    if (b.st === 'set' || b.st === 'ground') bag(c, b);
    for (const m of foes) soldier(c, m, o, pack(m));
    c.beginPath(); c.rect(cam.x - 20, cam.y - 20, W + 40, H + 40); trace(c, me.x, me.y, V, 0.6); c.fillStyle = o.fog; c.fill('evenodd');
    for (const s of R.smokes) cloud(c, s, o.smoke);
    if (!dead) arc(c, me.x, me.y, 8.6, 0, TAU, '#ffffff80', 0.8);
    const hidden = ours.filter(m => m !== me && !vis(m)); for (const m of ours) if (!hidden.includes(m)) soldier(c, m, o, pack(m));
    if (night) { lights(R, V, cam, [...foes, ...ours]); c.globalCompositeOperation = 'multiply'; c.drawImage(light, cam.x, cam.y, W, H); c.globalCompositeOperation = 'source-over'; }
    blocks(c, o, eyeAt.x, eyeAt.y, { x0: cam.x, y0: cam.y, x1: cam.x + W, y1: cam.y + H }, me);
    c.globalAlpha = 0.6; for (const m of hidden) soldier(c, m, o, pack(m)); c.globalAlpha = 1;   // kolegę za ścianą widać przez nią
    if (night) {
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, , col] of LAMPS) if (x > cam.x - 9 && x < cam.x + W + 9 && y > cam.y - 9 && y < cam.y + H + 9) { circle(c, x, y, 9, glow(c, x, y, 9, col, 0.5)); circle(c, x, y, 1.3, '#fff2d6'); }
      c.globalCompositeOperation = 'source-over';
    }
    for (const s of R.shots) if (s.by.t === 0 || vis(s)) { const x = Math.cos(s.a), y = Math.sin(s.a), n = Math.min(14, Math.hypot(s.x - s.by.x, s.y - s.by.y)); line(c, [[s.x - x * n, s.y - y * n], [s.x, s.y]], '#ffc94d80', 0.9); line(c, [[s.x - x * n * 0.4, s.y - y * n * 0.4], [s.x, s.y]], '#fff3c4', 0.9); }
    for (const n of R.nades) if (n.t === 0 || vis(n)) { const z = Math.sin(Math.min(1, n.age / 0.6) * Math.PI) * 9; circle(c, n.x, n.y, 1.6, '#00000066'); circle(c, n.x, n.y - 1 - z, 2.1, n.kind === 'dym' ? '#8a9a6a' : '#e9e2cf'); box(c, n.x - 0.7, n.y - 4 - z, 1.4, 1.3, '#3a4050'); }
    for (const q of R.bits) circle(c, q.x, q.y, 1, q.c);
    for (const m of [...foes, ...ours]) if (m.stun > 0) for (let i = 0; i < 3; i++) circle(c, m.x + Math.cos(m.stun * 7 + i * 2.1) * 6, m.y - 7 + Math.sin(m.stun * 7 + i * 2.1) * 2, 0.8, '#ffe9a0');
    for (const r of R.rings) if (r.t && r.age > 0 && !(r.t === 1 && vis(r)) && Math.hypot(r.x - me.x, r.y - me.y) < 150) for (const q of [3, 8]) arc(c, r.x, r.y, q + r.age * 6, 0, TAU, '#ffc94d', 0.9);
    for (const { e, x, y } of R.marks) if (e.hp > 0 && !vis(e)) { box(c, x - 0.9, y - 3.6, 1.8, 4.6, '#ff7a5e', 0.8); circle(c, x, y + 2.8, 1.1, '#ff7a5e'); }
    if (!dead) {
      if (R.aim?.hp > 0 && vis(R.aim)) for (let i = 0; i < 4; i++) arc(c, R.aim.x, R.aim.y, 9.5, i * TAU / 4 + 0.45, (i + 1) * TAU / 4 - 0.45, '#ff5a44', 1.2);   // namierzony rywal
      if (R.hurtT > 0) arc(c, me.x, me.y, 17, R.hurtA - 0.4, R.hurtA + 0.4, '#ff5a44', 2);
      // Celownik: kreski na linii strzału, tym szerzej, im większy rozrzut.
      const d = Math.min(48, ray(me.x, me.y, me.a, 48)); for (const k of [-1, 1]) { const a = me.a + k * (aim + 0.04), x = Math.cos(a), y = Math.sin(a); line(c, [[me.x + x * (d - 4), me.y + y * (d - 4)], [me.x + x * d, me.y + y * d]], R.hitT > 0 ? '#ff5a44' : '#ffffffd0', 1); }
    }
    c.restore();
  };
}
