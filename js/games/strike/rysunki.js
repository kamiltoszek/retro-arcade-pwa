// Tactical Strike: pasek stanu, komunikaty i sklep na ekranie 320×400. Samo pole walki rysuje bryly.js.
import { GUNS, VEST, NADE, MAX_NADES, HALF } from './dane.js';
import { SITES } from './mapa.js';
import { field, box, circle } from './bryly.js';

export const W = 160, H = 200, BAR = 20;                                    // BAR: miejsce na paski u góry i na dole, w jednostkach świata
const C = { bg: '#12151ce0', ink: '#f2ecda', dim: '#a8a38f', off: '#3a4050', us: '#6fc0e8', them: '#f0705a', gold: '#ffc94d', green: '#7fbf6a', armor: '#7fc4d8', red: '#c8432f' };
// Napis wyrównany w pionie do środka; max: zmniejsza się, aż się zmieści.
function text(c, t, x, y, col = C.ink, size = 12, align = 'left', max = 0, w = 700) {
  t = String(t); const set = () => { c.font = `${w} ${size}px system-ui, sans-serif`; };
  set(); while (max && size > 8 && c.measureText(t).width > max) { size--; set(); }
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y + 0.5);
}

const cap = t => t[0].toUpperCase() + t.slice(1);
export function painter() {
  const world = field(W, H);
  // main: ekran 320×400; S: mecz { us, them }; tip i note: podpowiedź i komunikat.
  function round(main, R, S, cam, tip, note, night) {
    const me = R.me, g = GUNS[me.w], b = R.bomb;
    world(main, R, cam, night, g.spread[0] + (g.spread[1] - g.spread[0]) * Math.min(1, me.v / 52) + me.heat);
    const at = (x, y) => [(x - cam.x) * 2, (y - cam.y) * 2];
    if (me.hp > 0) {
      const [x, y] = at(me.x, me.y), meter = (k, c) => { box(main, x - 27, y - 33, 54, 9, C.bg, 4); box(main, x - 25, y - 31, Math.max(0, Math.min(1, k)) * 50, 5, c, 2); };
      if (b.user === me) meter(b.prog, C.armor); else if (me.rel > 0) meter(1 - me.rel / g.reload, C.ink);
    }
    // Litery celów i ładunku na krawędzi, gdy są poza ekranem.
    const edge = (p, q, t, c) => {
      const [X, Y] = at(p, q); if (X > 4 && X < 316 && Y > 38 && Y < 362) return;
      const x = Math.max(14, Math.min(306, X)), y = Math.max(52, Math.min(348, Y)); circle(main, x, y, 11, C.bg); text(main, t, x, y, c, 13, 'center');
    };
    if (b.st === 'set' || (b.st === 'ground' && R.att === 0)) edge(b.x, b.y, '!', '#ff7a5e');
    if (b.st !== 'set') for (const k in SITES) edge(SITES[k].x0 + 25, SITES[k].y0 + 25, k, C.gold);
    hud(main, R, S);
    if (tip) { box(main, 60, 334, 200, 24, C.bg, 8); text(main, cap(tip), 160, 346, C.gold, 12, 'center', 188); }
    if (note) { box(main, 30, 46, 260, note[1] ? 50 : 34, C.bg, 9); text(main, cap(note[0]), 160, 63, note[2] ?? C.ink, 18, 'center', 240); if (note[1]) text(main, cap(note[1]), 160, 83, C.dim, 12, 'center', 244, 500); }
  }
  function hud(c, R, S) {
    const me = R.me, b = R.bomb, s = Math.max(0, Math.ceil(b.st === 'set' ? b.left : R.left)), set = b.st === 'set', n = [R.alive(0).length, R.alive(1).length];
    box(c, 8, 8, 304, 28, C.bg, 9);
    for (let i = 0; i < 4; i++) for (const t of [0, 1]) { const x = t ? 298 - i * 13 : 22 + i * 13, col = i < n[t] ? (t ? C.them : C.us) : C.off; circle(c, x, 19, 3, col); c.beginPath(); c.arc(x, 28, 4.5, Math.PI, Math.PI * 2); c.fillStyle = col; c.fill(); }
    text(c, S.us, 104, 22, C.us, 17, 'center'); text(c, S.them, 216, 22, C.them, 17, 'center');
    if (set) { box(c, 122, 12, 76, 20, '#a8321f', 5); circle(c, 134, 22, 3.5, b.left % 1 > 0.5 ? '#ffe38a' : '#6d1f14'); }
    text(c, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), set ? 166 : 160, 22, !set && s <= 10 ? '#ff7a5e' : '#fff', 14, 'center');
    box(c, 8, 364, 150, 28, C.bg, 9); text(c, Math.ceil(me.hp), 42, 378, me.hp < 35 ? '#ff7a5e' : C.ink, 15, 'right');
    box(c, 48, 375, 102, 7, C.off, 3); if (me.hp > 0) box(c, 48, 375, me.hp * 1.02, 7, me.hp < 35 ? C.them : C.green, 3); if (me.ar > 0) box(c, 48, 370, me.ar * 1.02, 2.5, C.armor, 1);
    box(c, 176, 364, 136, 28, C.bg, 9);
    if (b.st === 'carry' && b.by === me) { box(c, 184, 373, 13, 11, C.red, 2); box(c, 188, 370, 5, 3, C.gold); }
    me.g.forEach((k, i) => { circle(c, 209 + i * 14, 380, 4.5, k === 'dym' ? '#8a9a6a' : '#e9e2cf'); box(c, 207 + i * 14, 373, 4, 3, C.ink); });
    text(c, me.mag, 270, 378, me.mag <= GUNS[me.w].mag * 0.25 ? '#ff7a5e' : C.ink, 17, 'right'); text(c, '/ ' + me.res, 275, 378, C.dim, 11);
  }
  return { round };
}

/* ---------- sklep ---------- */
// Sylwetki z boku: [x, y, szerokość, wysokość, kolor, zaokrąglenie] na polu 46×20.
const M = '#8b93a3', D = '#5d6577', WOOD = '#a8713f';
const ICON = {
  klamka: [[14, 5, 19, 5, M, 1], [15, 9, 6, 8, D, 2]], terkotka: [[10, 5, 24, 6, M, 2], [33, 7, 6, 2, D], [15, 10, 5, 7, D, 1], [23, 10, 4, 9, D, 1], [4, 6, 7, 3, D, 1]],
  dwururka: [[14, 5, 30, 2, M], [14, 8, 30, 2, D], [12, 5, 9, 6, M, 1], [22, 9, 10, 3, WOOD, 1], [2, 7, 11, 6, WOOD, 2]], karabin: [[12, 5, 20, 6, M, 1], [31, 7, 13, 2, D], [1, 6, 12, 6, D, 2], [15, 10, 5, 7, D, 1], [23, 10, 5, 9, D, 2]],
  dluga: [[12, 7, 14, 5, M, 1], [25, 8, 20, 2, D], [0, 8, 13, 6, '#6c7d52', 2], [14, 2, 13, 4, D, 2], [16, 11, 4, 6, D, 1]],
  vest: [[14, 2, 5, 7, '#cfc7ae', 1], [27, 2, 5, 7, '#cfc7ae', 1], [13, 7, 20, 12, '#cfc7ae', 3], [16, 11, 14, 5, '#8f886f', 1]], dym: [[18, 6, 10, 13, '#8a9a6a', 3], [20, 2, 6, 4, M, 1], [18, 11, 10, 2, '#5f6d45']], huk: [[18, 6, 10, 13, '#e9e2cf', 2], [20, 2, 6, 4, M, 1], [21, 9, 4, 7, '#a8a38f', 1]],
};
export const ROWS = [...Object.keys(GUNS), 'vest', 'dym', 'huk', 'plan', 'start'];
export const rowAt = i => i < 8 ? { x: 12, y: 62 + i * 34, w: 296, h: 31 } : { x: i === 8 ? 12 : 164, y: 340, w: 144, h: 46 };
export const PLANS = { att: { A: 'idziemy na A', B: 'idziemy na B', AB: 'rozdzielamy się' }, def: { A: 'pilnują A', B: 'pilnują B', AB: 'po równo' } };
export function shop(cx, S, K, money, sel, left, plan) {
  const side = S.att === 0 ? 'att' : 'def';
  cx.fillStyle = '#14171f'; cx.fillRect(0, 0, 320, 404);
  text(cx, 'Zakupy', 14, 21, C.ink, 20, 'left', 0, 800); text(cx, money + ' zł', 306, 21, C.gold, 19, 'right', 0, 800);
  text(cx, `Runda ${S.n + 1}, ${S.n === HALF ? 'zamiana stron: ' : ''}${side === 'att' ? 'atakujesz' : 'bronisz'}`, 14, 45, C.dim, 12, 'left', 220, 500);
  text(cx, S.us, 280, 45, C.us, 14, 'right'); text(cx, ':', 287, 44, C.dim, 13, 'center'); text(cx, S.them, 306, 45, C.them, 14, 'right');
  ROWS.forEach((k, i) => {
    const r = rowAt(i), my = r.y + r.h / 2;
    if (k === 'plan' || k === 'start') {
      const go = k === 'start'; box(cx, r.x, r.y, r.w, r.h, go ? C.red : '#232833', 8);
      text(cx, go ? 'Start' : 'Plan ekipy', r.x + r.w / 2, my - 9, go ? '#fff' : C.dim, go ? 17 : 11, 'center', 0, go ? 800 : 500);
      text(cx, go ? `za ${Math.ceil(left)} s` : PLANS[side][plan], r.x + r.w / 2, my + 10, go ? '#ffe0d8' : C.us, 13, 'center', r.w - 12);
    } else {
      const g = GUNS[k], n = K.g.filter(q => q === k).length, own = g ? K.w === k : k === 'vest' ? K.ar >= 100 : n > 0, cost = g?.cost ?? (k === 'vest' ? VEST : NADE), off = !own && (cost > money || (!g && k !== 'vest' && K.g.length >= MAX_NADES));
      box(cx, r.x, r.y, r.w, r.h, own ? '#2a3d35' : '#232833', 7);
      cx.globalAlpha = off ? 0.4 : 1; for (const [x, y, w, h, c, q] of ICON[k]) box(cx, r.x + 10 + x, my - 10 + y, w, h, c, q);
      const name = g?.name ?? { vest: 'Kamizelka', dym: 'Dym', huk: 'Huk' }[k], sub = g?.sub ?? { vest: K.ar > 0 && K.ar < 100 ? `zużyta, zostało ${Math.ceil(K.ar)}` : 'słabsze trafienia', dym: 'zasłania widok', huk: 'ogłusza rywali' }[k];
      cx.globalAlpha = off ? 0.5 : 1; text(cx, name, r.x + 68, my - 6, C.ink, 13); text(cx, sub, r.x + 68, my + 8, C.dim, 11, 'left', 160, 500);
      text(cx, own ? (n > 1 ? 'masz 2' : 'masz') : cost, r.x + r.w - 10, my, own ? '#8fd07a' : C.gold, 14, 'right'); cx.globalAlpha = 1;
    }
    if (i === sel) { cx.strokeStyle = C.gold; cx.lineWidth = 2; cx.beginPath(); if (cx.roundRect) cx.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 7); else cx.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); cx.stroke(); }
  });
}
