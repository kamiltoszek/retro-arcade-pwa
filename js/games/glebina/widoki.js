// Głębina: rysunki. Obraz powstaje na buforze 160×200, a napisy trafiają na ekran 320×400.
import { text, fit, rect, bar, wrap } from '../rubiez/ui.js';
import { PERI, FLOOR, BLAST, TUBES, PORY, clamp, turn, far, solve } from './morze.js';

export const FOV = [0.8, 0.38];
const W = 160, H = 200, TOP = 14, CUT = 122, SEA = 134, BOTT = 180, HOR = 94, RAD = 76, SEC = 0.38;
const INK = '#050b10', FOAM = '#cfe6df', AMBER = '#f2b84b', RED = '#ff6b57', TEAL = '#5fc7b5', DIM = '#7f9aa3';
// Pory dnia: niebo od góry do horyzontu, morze od horyzontu w dół, grzbiety fal, statki z bliska i mgiełka z daleka
const SKY = {
  dzien: { sky: ['#5f9fc0', '#7fb5cc', '#a3cbd6', '#c9e0df'], sea: ['#4f8d9c', '#3a7688', '#2a6076', '#1d4a61'], crest: '#a9d3d3', hull: '#39434d', lit: '#8d8f86', deck: '#5d666c', haze: '#b5d2d6', orb: '#fff4c4' },
  zmierzch: { sky: ['#3b3a63', '#6e4a6e', '#b8635a', '#eda05c'], sea: ['#a8664f', '#6a4a5a', '#45395a', '#2a2a4a'], crest: '#e9a878', hull: '#241d2c', lit: '#6e4a48', deck: '#3b2c3a', haze: '#c97a5c', orb: '#ffd98a' },
  noc: { sky: ['#070c1c', '#0c1528', '#132036', '#1d2f47'], sea: ['#1a2f42', '#122536', '#0d1c2b', '#081420'], crest: '#53748a', hull: '#04070d', lit: '#2c3f52', deck: '#0d1622', haze: '#192a40', orb: '#e6ecd8' },
};
// Bryły statków: [od, do (ułamek długości, dziób dodatni), dół, góra, ton, szerokość]. Ton: 0 kadłub, 1 pokład, 2 nadbudówka.
const HULLS = {
  frach: [[-0.33, -0.31, 4, 13, 0, 0.1], [0.27, 0.29, 4, 14, 0, 0.1], [-0.5, 0.5, 0, 4.2, 0, 1], [0.38, 0.5, 4, 5.6, 0, 0.8], [-0.5, -0.4, 4, 5.6, 0, 0.8], [0.14, 0.24, 4, 5.4, 1, 0.7], [-0.12, 0.08, 4, 9, 2, 0.8], [-0.07, -0.01, 9, 13, 0, 0.4]],
  tank: [[-0.5, 0.5, 0, 3.4, 0, 1], [0.42, 0.5, 3, 5, 0, 0.8], [-0.25, 0.4, 3.4, 4.2, 1, 0.3], [-0.47, -0.29, 3, 8, 2, 0.8], [-0.41, -0.35, 8, 12, 0, 0.4], [0.05, 0.13, 3, 9, 2, 0.8], [0.09, 0.1, 9, 13, 0, 0.1]],
  krazownik: [[-0.5, 0.5, 0, 4.4, 0, 1], [0.27, 0.36, 4, 6.4, 1, 0.6], [0.34, 0.45, 5.4, 6, 0, 0.1], [0.17, 0.26, 4, 8, 1, 0.6], [0.04, 0.16, 4, 13, 2, 0.6], [0.09, 0.11, 13, 20, 0, 0.1], [-0.08, 0, 4, 12, 0, 0.4], [-0.22, -0.14, 4, 11, 0, 0.4], [-0.36, -0.26, 4, 7, 1, 0.6], [-0.44, -0.35, 5.6, 6.2, 0, 0.1]],
  eskorta: [[-0.5, 0.5, 0, 2.8, 0, 1], [0.12, 0.5, 2.6, 4, 0, 0.8], [0.3, 0.38, 4, 5.4, 1, 0.5], [0.12, 0.23, 4, 8, 2, 0.7], [0.15, 0.17, 8, 14, 0, 0.1], [-0.04, 0.03, 2.6, 7.4, 0, 0.4], [-0.2, -0.13, 2.6, 6.8, 0, 0.4], [-0.42, -0.34, 2.6, 4.4, 1, 0.5]],
};
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixes = new Map();
function mix(a, b, k) { k = Math.round(clamp(k, 0, 1) * 12); const id = a + b + k; if (!mixes.has(id)) { const p = hex(a), q = hex(b); mixes.set(id, `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k / 12)).join()})`); } return mixes.get(id); }
const compass = a => Math.round(a * 180 / Math.PI + 450) % 360;

export function painter() {
  const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
  const cx = buf.getContext('2d'); let zoom = 0.13;
  const px = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const line = (x0, y0, x1, y1, c, gap = 1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let i = 0; i <= n; i += gap) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, c); };
  const ring = (x, y, r, c, step = 2) => { const n = Math.max(8, Math.round(r * 6.28 / step)); for (let i = 0; i < n; i++) px(x + Math.cos(i / n * 6.283) * r, y + Math.sin(i / n * 6.283) * r, 1, 1, c); };

  /* ---------- peryskop ---------- */
  function scope(R, V) {
    const P = SKY[R.kind], me = R.me, fov = FOV[V.zoom], K = W / fov, hor = HOR + Math.sin(R.t * 0.9) * 1.6, sx = a => 80 + turn(a - V.a) * K;
    P.sky.forEach((c, i) => px(0, TOP + i * 21 - 4, W, 26, c)); px(0, hor - 3, W, 3, P.haze);
    if (R.kind === 'noc') for (let i = 0; i < 90; i++) { const x = sx(i * 2.399); if (x > 0 && x < W) px(x, 18 + i * 37 % 62, 1, 1, i % 4 ? '#5c6f8c' : '#c9d4e0'); }
    const ox = sx(1.1), oy = R.kind === 'zmierzch' ? hor - 7 : 40, or = R.kind === 'noc' ? 6 : 8;
    for (let j = -or; j <= or; j++) { const w = Math.sqrt(or * or - j * j); if (oy + j < hor) px(ox - w, oy + j, w * 2, 1, P.orb); }
    for (let i = 0; i < 9; i++) { const x = sx(i * 0.7 + R.t * 0.002), y = 34 + i * 23 % 38, w = (18 + i * 7 % 16) * (V.zoom ? 1.6 : 1); if (x > -60 && x < 220) { px(x - w / 2, y, w, 2, mix(P.sky[3], P.sky[1], 0.35)); px(x - w / 4, y - 2, w / 2, 2, mix(P.sky[3], P.sky[1], 0.2)); } }
    P.sea.forEach((c, i) => px(0, hor + [0, 5, 16, 36][i], W, 80, c));
    // Fale: każdy grzbiet ma stały namiar i odległość, więc przesuwa się razem z obrotem peryskopu.
    for (let i = 0; i < 420; i++) {
      const v = i * 0.7548777 % 1, y = hor + 3 + v ** 1.5 * 78, x = sx(i * 0.5698403 % 1 * 6.28319 + Math.sin(R.t * 0.35 + i) * 0.03 * (0.3 + v)); if (x < -14 || x > 174) continue;
      px(x, y + Math.sin(R.t * 1.3 + i * 1.7) * 2 * v, 2 + v * 10, v > 0.55 ? 2 : 1, i % 4 ? mix(P.sea[1], P.crest, 0.28) : mix(P.sea[1], P.crest, 0.75));
    }
    if (ox > -20 && ox < 180) for (let i = 0; i < 26; i++) px(ox - 2 - i * 0.25 + Math.sin(i * 5 + R.t * 2) * (2 + i * 0.3), hor + 1 + i * 2.6, 3 + i % 4, 1, mix(P.sea[0], P.orb, 0.6));
    const wy = d => hor + 3.4 * K * 0.5 / Math.max(d, 8);
    for (const s of [...R.ships].sort((a, b) => far(b, me) - far(a, me))) {
      const d = far(s, me), b = Math.atan2(s.y - me.y, s.x - me.x), x = sx(b); if (d > PORY[R.kind].see || d < 6 || x < -140 || x > 300) continue;
      const k = K / d, th = s.a - b, sd = Math.sin(th), cd = Math.abs(Math.cos(th)), y = wy(d), haze = clamp(d / PORY[R.kind].see, 0, 1) ** 1.6 * 0.85;
      const tone = [mix(P.hull, P.haze, haze), mix(P.deck, P.haze, haze), mix(P.lit, P.haze, haze)], low = s.sink * 17, tilt = s.sink * 9;
      const foam = mix(P.sea[0], P.crest, 0.8);
      if (s.hp > 0) px(x - s.len * k * (sd > 0 ? 0.8 * sd : -0.5 * sd), y, Math.abs(s.len * sd) * k * 1.3, 1, foam);   // kilwater za rufą
      if (s.hp > 0) for (let i = 0; i < 7; i++) { const q = (R.t * 0.35 + i / 7) % 1; px(x - 0.05 * s.len * sd * k - sd * q * 26 * k, y - (12 + q * 7) * k, (1 + q * 3.5) * k, (1 + q * 2) * k, mix(P.hull, P.sky[3], 0.45 + q * 0.5)); }
      cx.save(); cx.beginPath(); cx.rect(0, 0, W, Math.max(1, Math.round(y + 1))); cx.clip();
      for (const [a, z, lo, hi, t, wide] of HULLS[s.k]) {
        const m = s.beam / 2 * cd * wide, x0 = Math.min(a * s.len * sd, z * s.len * sd) - m, x1 = Math.max(a * s.len * sd, z * s.len * sd) + m, sag = -(a + z) / 2 * tilt - low;
        px(x + x0 * k, y - (hi + sag) * k, (x1 - x0) * k, (hi - lo) * k, tone[t]);
        if (t === 2 && k > 0.5) for (let u = x0 + 1; u < x1 - 1; u += 2.4) px(x + u * k, y - (hi + sag - 1.6) * k, 0.9 * k, 0.9 * k, R.kind === 'dzien' ? tone[0] : mix('#f2c86a', P.haze, haze));
      }
      if (s.burn) for (let i = 0; i < 12; i++) { const q = (R.t * 0.8 + i * 0.37) % 1; px(x + Math.sin(i * 9) * 5 * k, y - (5 - low * 0.6 + q * 15) * k, (3 - q) * k, (3 - q) * k, q < 0.3 ? '#ffd27a' : q < 0.55 ? '#ee7a36' : mix('#2a2524', P.haze, haze)); }
      cx.restore();
      if (s.sink > 0.1) for (let i = 0; i < 10; i++) px(x + Math.sin(i * 4 + R.t) * s.len * 0.4 * Math.abs(sd || 1) * k, y + i % 3, 2, 1, P.crest);
    }
    for (const b of R.booms) if (b.z < 60) {                              // słup wody
      const d = Math.max(14, far(b, me)), x = sx(Math.atan2(b.y - me.y, b.x - me.x)), y = wy(d), k = K / d, h = Math.sin(Math.min(1, b.t / 1.8) * Math.PI) * (b.big ? 34 : 24) * k;
      if (x > -30 && x < 190 && h > 0) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, t = h * (1 - Math.abs(u) * 0.7); px(x + u * 7 * k, y - t, 1.9 * k, t, i % 2 ? P.crest : mix(P.crest, '#ffffff', 0.5)); }
    }
    for (const q of R.torps) for (let r = 12; r < q.run; r += Math.max(5, r * 0.05)) {   // ślad bąbli
      const x = sx(Math.atan2(q.oy + Math.sin(q.a) * r - me.y, q.ox + Math.cos(q.a) * r - me.x)), d = Math.hypot(q.oy + Math.sin(q.a) * r - me.y, q.ox + Math.cos(q.a) * r - me.x);
      if (x > 0 && x < W && q.run - r < 330) px(x, wy(d), clamp(30 / d, 1, 3), 1, mix(P.crest, '#ffffff', 0.4));
    }
    // Podziałka i znacznik wyprzedzenia
    const ink = R.kind === 'dzien' ? '#10212b' : '#9fc4b8';
    px(80, 26, 1, 56, ink); px(80, 106, 1, 58, ink); px(8, HOR, 60, 1, ink); px(93, HOR, 60, 1, ink);
    for (let i = 1; i <= 6; i++) { const w = i % 3 ? 3 : 6; px(80 - i * 12, HOR - w / 2, 1, w, ink); px(80 + i * 12, HOR - w / 2, 1, w, ink); }
    const s = V.target, sol = s && s.hp > 0 && s.plot >= R.F.plot ? solve(me, s) : null;
    if (sol) {
      const raw = 80 + turn(sol.a - V.a) * K, x = clamp(raw, 12, 148), on = Math.abs(raw - 80) < 3.5, c = on ? '#8dff9a' : AMBER;
      if (raw === x) { for (let i = 0; i < 4; i++) { px(x - i, HOR - 12 - i, i * 2 + 1, 1, c); px(x - i, HOR + 12 + i, i * 2 + 1, 1, c); } }
      else { const f = Math.sign(raw - x); for (let i = 0; i < 6; i++) px(x + f * i, HOR - 5 + i, 1, 11 - i * 2, c); }
    }
    for (let y = 0; y < H; y++) { const j = y - HOR, w = Math.abs(j) < RAD ? Math.round(Math.sqrt(RAD * RAD - j * j)) : 0; px(0, y, 80 - w, 1, INK); px(80 + w, y, 80, 1, INK); if (w) { px(80 - w, y, 1, 1, '#24414a'); px(79 + w, y, 1, 1, '#24414a'); } }
    // Taśma namiarów: czerwone to polujące niszczyciele, bursztynowe reszta, turkusowy dziób okrętu. Co jest poza taśmą, dostaje strzałkę na jej brzegu
    px(20, TOP + 2, 120, 7, '#0d1c24');
    const mark = (x, y, c) => { if (x > 21 && x < 139) px(x - 1, y, 2, 3, c); else { const f = x < 80 ? -1 : 1; for (let i = 0; i < 3; i++) px(80 + f * (62 + i) - (f < 0 ? 1 : 0), y - 1 + i, 1, 5 - i * 2, c); } };
    for (let g = 0; g < 360; g += 15) { const x = 80 + turn((g - 90) * Math.PI / 180 - V.a) * 60; if (x > 21 && x < 139) px(x, TOP + (g % 45 ? 6 : 4), 1, g % 45 ? 2 : 4, DIM); }
    for (const q of R.ships) if (q.hp > 0 && q.c) { const x = 80 + turn(Math.atan2(q.y - me.y, q.x - me.x) - V.a) * 60; mark(x, TOP + 2, q.mode === 'hunt' ? RED : AMBER); }
    mark(80 + turn(me.a - V.a) * 60, TOP + 6, TEAL);
    px(80, TOP + 1, 1, 9, FOAM);
  }

  /* ---------- mapa i przekrój ---------- */
  function boat(x, y, a, len, wide, c) { for (let i = -len; i <= len; i++) { const w = i > len * 0.4 ? 0 : wide; for (let j = -w; j <= w; j++) px(x + Math.cos(a) * i - Math.sin(a) * j, y + Math.sin(a) * i + Math.cos(a) * j, 1, 1, c); } }
  function chart(R, dt) {
    const me = R.me, close = R.hunters().some(e => far(e, me) < 330) || R.charges.length;
    zoom += ((close ? SEC : 0.125) - zoom) * Math.min(1, dt * 2.2);
    const cy = (TOP + CUT) / 2, X = q => 80 + (q.x - me.x) * zoom, Y = q => cy + (q.y - me.y) * zoom;
    cx.save(); cx.beginPath(); cx.rect(0, TOP, W, CUT - TOP); cx.clip();
    px(0, TOP, W, CUT - TOP, '#0c222c');
    const g = 200 * zoom, gx = ((80 - me.x * zoom) % g + g) % g, gy = ((cy - me.y * zoom) % g + g) % g;
    for (let x = gx; x < W; x += g) px(x, TOP, 1, CUT, '#14323f'); for (let y = gy - g; y < CUT; y += g) px(0, y, W, 1, '#14323f');
    ring(80, cy, (1.6 - R.sweep) / 1.6 * 130, '#1d4a55', 3);
    ring(80, cy, R.noise() * R.F.hear * (me.z > R.layer ? 0.55 : 1) * zoom, me.fast ? '#8a4a3c' : '#2f6a68', 4);      // stąd słychać okręt
    for (let i = 8; i < 60; i += 4) px(80 + Math.cos(me.a) * i, cy + Math.sin(me.a) * i, 1, 1, '#4c8c88');
    for (const q of R.decoys) for (let i = 0; i < 9; i++) px(X(q) + Math.sin(i * 7 + R.t * 3) * 5, Y(q) + Math.cos(i * 5 + R.t * 2) * 5, 1, 1, FOAM);
    for (const q of R.torps) { line(80 + (q.ox - me.x) * zoom, cy + (q.oy - me.y) * zoom, X(q), Y(q), '#3f7f86', 3); px(X(q) - 1, Y(q) - 1, 2, 2, '#fff'); }
    for (const s of R.ships) {
      const c = s.c; if (!c || s.hp <= 0) continue;
      const near = s.mode === 'hunt' && far(s, me) < 330, p = near ? s : c, col = s.mode === 'hunt' ? RED : s.mode ? '#e8893f' : AMBER, k = Math.max(zoom / SEC, 0.45);
      if (!near && c.e > 4) ring(X(c), Y(c), c.e * zoom + 3, col, 3);
      boat(X(p), Y(p), p.a, s.len / 2 * SEC * k, s.mode ? 0 : 1, c.old ? '#6d6a4c' : col);
      if (s.mode === 'hunt') { const q = (2.7 - s.ping) / 1.6; if (q < 1 && q > 0) ring(X(p), Y(p), q * 290 * zoom, '#7a3a38', 5); }
    }
    for (const b of R.charges) { px(X(b) - 1, Y(b) - 1, 3, 3, FOAM); ring(X(b), Y(b), BLAST * zoom, '#5b7f88', 4); }
    for (const b of R.booms) { const r = (b.big ? 8 : BLAST * zoom) * Math.min(1, b.t * 2.4); if (b.t < 1.2) ring(X(b), Y(b), r, b.t < 0.5 ? '#ffd27a' : '#7fa6a8', 2); }
    boat(80, cy, me.a, 5, 1, me.hurt > 0 ? RED : TEAL); px(80, cy, 1, 1, '#fff');
    cx.restore();
  }
  function section(R) {                                                   // przekrój morza przez okręt, w tej samej skali co mapa z bliska
    const me = R.me, Y = z => SEA + z / FLOOR * (BOTT - SEA - 3), X = q => 80 + (q.x - me.x) * SEC, d = Y(me.z);
    px(0, CUT, W, SEA - CUT, SKY[R.kind].sky[2]); ['#27667a', '#1d5066', '#153c50', '#0e2a3b', '#091c29'].forEach((c, i) => px(0, SEA + i * 9.4, W, 12, c));
    for (let x = 0; x < W; x += 6) px(x + Math.sin(R.t * 1.4 + x) * 1.5, SEA - (x % 4 ? 0 : 1), 4, 1, FOAM);
    for (let x = 1; x < W; x += 5) px(x, Y(R.layer) + Math.sin(x * 0.2 + R.t * 0.6), 3, 1, '#58a6a4');
    const s = Y(R.safe()); for (let y = Math.round(s); y < BOTT; y++) for (let x = y % 6; x < W; x += 6) px(x, y, 2, 1, '#6e2f35'); px(0, s, W, 1, '#a8433f');
    for (const e of R.ships) {
      const dy = Math.abs(e.y - me.y), x = X(e); if (x < -14 || x > 174 || dy > 230 || !e.c && e.hp > 0) continue;
      const side = Math.cos(e.a), l = Math.max(3, e.len / 2 * SEC * Math.abs(side)), c = dy > 90 ? '#4a6a74' : e.mode === 'hunt' ? '#c4463c' : '#2a3036', z = e.sink * 30;
      px(x - l, SEA - 2 + z, l * 2, 3, c); px(x - l * 0.3, SEA - 5 + z, l * 0.7, 3, c); px(x - 1, SEA - 8 + z, 1, 3, c);
      if (e.mode === 'hunt' && dy < 90) for (let i = 1; i < 8; i++) px(x + (i % 2 ? i : -i) * 1.2, SEA + 2 + i * 4, 1, 1, '#6fb0b0');
    }
    for (const q of R.decoys) for (let i = 0; i < 10; i++) px(X(q) + Math.sin(i * 7 + R.t * 3) * 4, Y(q.z) - i * 3 % 14, 1, 1, FOAM);
    for (const b of R.charges) { const near = Math.abs(b.y - me.y) < BLAST; px(X(b) - 1, Y(b.z) - 1, 2, 3, near ? '#ffd27a' : '#8a8f86'); px(X(b), Y(b.z) - 4, 1, 2, '#9fc4c8'); }
    for (const b of R.booms) if (!b.big) { const q = Math.min(1, b.t * 2.2), rx = BLAST * SEC * q; for (let i = 0; i < 18; i++) { const a = i * 2.4, u = 0.35 + (i % 5) / 7; px(X(b) + Math.cos(a) * rx * u, Y(b.z) + Math.sin(a) * 8 * q * u - b.t * 4, 2, 2, b.t < 0.35 ? '#ffd27a' : b.t < 0.8 ? '#cfe6df' : '#5d8f98'); } }
    const f = Math.cos(me.a) < 0 ? -1 : 1, c = me.hurt > 0 ? '#ffb09a' : '#9fb0a6';
    px(71, d - 1, 18, 3, c); px(f > 0 ? 89 : 69, d, 2, 1, c); px(73, d + 2, 14, 1, '#5b6a66'); px(79, d - 4, 5, 3, c); px(f > 0 ? 70 : 88, d - 2, 2, 5, c);
    if (me.scope) px(81, d - 7, 1, 3, c);
    if (me.fast) for (let i = 0; i < 5; i++) px(80 - f * (12 + (R.t * 14 + i * 3) % 14), d - 1 + i % 3, 1, 1, FOAM);
    if (Math.abs(me.want - me.z) > 2) { const w = Y(me.want); px(0, w, 5, 1, FOAM); px(155, w, 5, 1, FOAM); }
    px(0, CUT, W, 1, INK);
  }

  function round(main, R, V, S, note, dt) {
    px(0, 0, W, H, INK);
    if (V.on) scope(R, V); else { chart(R, dt); section(R); }
    main.imageSmoothingEnabled = false; main.drawImage(buf, 0, 0, 320, 400);
    const me = R.me, t = V.target;
    rect(main, 0, 0, 320, 27, INK);
    text(main, `patrol ${R.n + 1}`, 6, 13, FOAM, 9); text(main, `cel ${R.sunk}/${R.need}`, 76, 13, R.sunk >= R.need ? TEAL : AMBER, 9);
    text(main, 'kadłub', 138, 13, DIM, 9); bar(main, 184, 9, 40, 8, me.hull / 100, me.hull < 35 ? RED : TEAL, '#1a2c34');
    text(main, 'prąd', 234, 13, DIM, 9); bar(main, 268, 9, 46, 8, me.bat / 100, me.bat < 25 ? RED : AMBER, '#1a2c34');
    if (V.on) {
      rect(main, 0, 344, 320, 56, INK);
      const known = t && t.hp > 0;
      text(main, known ? t.name : 'szukaj celu na horyzoncie', 160, 352, known ? FOAM : DIM, 10, 'center');
      if (known) text(main, t.plot < R.F.plot ? 'mierzę kurs…' : 'krzyż na znacznik i A', 160, 367, t.plot < R.F.plot ? DIM : AMBER, 9, 'center');
      text(main, `${compass(V.a)}°`, 314, 44, FOAM, 9, 'right');
      if (known) text(main, `${Math.round(far(t, me) / 10) * 50} m`, 314, 352, DIM, 9, 'right');
      text(main, V.zoom ? 'x2' : 'x1', 6, 352, DIM, 9);
    } else {
      text(main, `warstwa ${R.layer} m`, 316, 268 + R.layer / FLOOR * 86 - 8, '#8fd0cc', 8, 'right');
      rect(main, 0, 246, 46, 18, INK); text(main, `${Math.round(me.z)} m`, 6, 255, me.z > R.safe() ? RED : FOAM, 9);
      const n = R.hunters().length;
      text(main, R.echo > 0 ? 'mają cię na sonarze' : n ? 'szukają cię' : '', 160, 38, R.echo > 0 ? RED : AMBER, 9, 'center');
      if (me.z > R.safe()) text(main, 'kadłub trzeszczy', 160, 52, RED, 9, 'center');
    }
    // Dół: wyrzutnie i zapas, obroty, co robi A
    rect(main, 0, 376, 320, 24, INK);
    for (let i = 0; i < TUBES; i++) { rect(main, 6 + i * 9, 382, 6, 12, '#22363e'); if (i < R.stock || R.tubes[i] > 0) { const k = 1 - R.tubes[i] / 9; rect(main, 6 + i * 9, 382 + 12 * (1 - k), 6, 12 * k, R.tubes[i] > 0 ? '#5d7078' : AMBER); } }
    text(main, `${R.stock} torp.`, 46, 388, FOAM, 9);
    text(main, me.bat <= 0 ? 'brak prądu' : me.fast ? 'cała naprzód' : 'cicho', 160, 388, me.bat <= 0 ? RED : me.fast ? '#e8893f' : TEAL, 9, 'center');
    text(main, V.on ? 'A: torpeda' : `A: wabik ${R.lures}`, 314, 388, V.on || R.lures ? FOAM : '#4c626a', 9, 'right');
    if (note) { const y = V.on ? 76 : 62; rect(main, 30, y, 260, note[1] ? 42 : 26, '#050b10e6'); fit(main, note[0], 160, y + 13, 250, note[2], 13, 'center'); if (note[1]) fit(main, note[1], 160, y + 30, 250, FOAM, 9, 'center'); }
  }

  function port(main, S, items, sel, left) {
    px(0, 0, W, H, '#132036'); px(0, 30, W, 26, '#1d2f47');
    for (let i = 0; i < 40; i++) px(i * 53 % 160, i * 17 % 44, 1, 1, '#5c6f8c');
    px(0, 56, W, 24, '#0d1c2b'); px(0, 44, 38, 12, '#0a1220'); px(6, 34, 3, 12, '#0a1220'); px(6, 34, 26, 2, '#0a1220'); px(30, 36, 1, 7, '#0a1220'); for (let i = 0; i < 4; i++) px(12 + i * 6, 48, 2, 2, '#f2c86a');
    px(60, 56, 72, 5, '#4f6068'); px(56, 57, 80, 2, '#4f6068'); px(90, 47, 14, 9, '#5d6f76'); px(96, 38, 1, 9, '#5d6f76'); px(62, 55, 68, 1, '#7d9096');
    for (let i = 0; i < 30; i++) px(i * 47 % 160, 62 + i * 7 % 17, 5, 1, '#1f3a50');
    px(0, 80, W, 120, INK);
    main.imageSmoothingEnabled = false; main.drawImage(buf, 0, 0, 320, 400);
    text(main, S.last.ok ? 'rozkaz wykonany' : 'konwój uciekł', 160, 20, S.last.ok ? TEAL : RED, 15, 'center');
    text(main, S.last.ok ? `zatopione: ${S.last.sunk}, premia ${S.last.bonus}` : S.last.left > 1 ? 'jeszcze dwie porażki i tracisz okręt' : 'następna porażka odbierze ci okręt', 160, 42, FOAM, 9, 'center');
    text(main, `kadłub ${Math.round(S.hull)}%`, 14, 174, FOAM, 10); text(main, `torpedy ${S.torps}`, 306, 174, FOAM, 10, 'right');
    text(main, 'wybierz jedno i wypływamy', 160, 194, DIM, 9, 'center');
    items.forEach((it, i) => {
      const y = 208 + i * 54, on = i === sel;
      rect(main, 12, y, 296, 48, on ? AMBER : '#1b2f3a'); if (!on) rect(main, 14, y + 2, 292, 44, '#0d1c24');
      text(main, it.t, 24, y + 15, on ? INK : FOAM, 12); wrap(main, it.d, 24, y + 33, 276, on ? '#4a3510' : DIM, 9);
    });
    text(main, `następny patrol: ${S.next}`, 14, 384, DIM, 9); text(main, `${Math.ceil(left)} s`, 306, 384, DIM, 9, 'right');
  }
  return { round, port };
}
