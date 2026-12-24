// Tactical Strike: rysowanie. Akcja powstaje na buforze 160×200 i jest powiększana, a napisy trafiają już na ekran 320×400.
import { digits } from '../../px.js';
import { text, fit, rect } from '../rubiez/ui.js';
import { GUNS, VEST, NADE, MAX_NADES, HALF } from './dane.js';
import { T, MW, MH, cell, SITES, ray, smokeCut, sees, SMOKE_R } from './mapa.js';

export const W = 160, H = 200, TOP = 13, BOT = 13;
const VIEW = 175, US = ['#2f86b0', '#1f5670', '#e6cfa0'], THEM = ['#c4452f', '#7d2a1f', '#3a2320'];
const BOX = { r: ['#a34a35', '#c2614a', '#7c3425'], b: ['#33647a', '#4a8199', '#234a5c'], s: ['#9a7440', '#bd9455', '#6b4e28'] };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const LETTER = { A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'] };
function letter(cx, k, x, y, c, s = 1) { cx.fillStyle = c; LETTER[k].forEach((r, j) => [...r].forEach((h, i) => h === '#' && cx.fillRect(x + i * s, y + j * s, s, s))); }

function floor(cx) {
  const px = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(x, y, w, h); };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = cell(x, y), X = x * T, Y = y * T;
    if (k === '#') {
      px(X, Y, T, T, '#565b66'); if ((x + y) % 2) px(X + 2, Y + 2, 2, 1, '#656b77');
      if (y < MH - 1 && cell(x, y + 1) !== '#') px(X, Y + 6, T, 4, '#363a44');
      continue;
    }
    px(X, Y, T, T, '#a8a08c');
    if ((x * 7 + y * 13) % 5 === 0) px(X + 3, Y + 5, 3, 1, '#9e9682');
    if ((x * 5 + y * 3) % 7 === 0) px(X + 7, Y + 2, 1, 2, '#9e9682');
    if (y % 4 === 0) px(X, Y, T, 1, '#9b937f');
    if (cell(x, y - 1) !== '.') px(X, Y, T, 2, '#857d6c');
    const c = BOX[k]; if (!c) continue;
    px(X, Y, T, T, c[0]);
    if (k === 's') { px(X + 1, Y + 1, 8, 1, c[1]); px(X + 1, Y + 1, 1, 7, c[1]); px(X + 4, Y + 3, 2, 4, c[1]); } else { px(X + 2, Y, 1, 7, c[1]); px(X + 6, Y, 1, 7, c[1]); }
    if (cell(x, y + 1) !== k) px(X, Y + 7, T, 3, c[2]);
  }
  for (const k in SITES) {
    const s = SITES[k];
    for (let i = 0; i < 50; i += 6) { px(s.x0 + i, s.y0, 3, 1, '#e0b040'); px(s.x0 + i, s.y1 - 1, 3, 1, '#e0b040'); px(s.x0, s.y0 + i, 1, 3, '#e0b040'); px(s.x1 - 1, s.y0 + i, 1, 3, '#e0b040'); }
    letter(cx, k, s.x0 + 21, s.y0 + 36, '#e0b040', 2);
  }
}

export function painter() {
  const buf = canvas(W, H), cx = buf.getContext('2d'), map = canvas(MW * T, MH * T);
  floor(map.getContext('2d'));
  const px = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h); };

  function man(m, ox, oy, me) {
    const x = Math.round(m.x) - ox, y = Math.round(m.y) - oy, [a, b, head] = m.t ? THEM : US, c = Math.cos(m.a), s = Math.sin(m.a), len = m.w === 'klamka' ? 7 : m.w === 'dluga' ? 11 : 9;
    px(x - 4, y, 9, 5, '#14121859');
    for (let i = 3; i < len; i++) px(x + c * i - s * 1.5 - 1, y + s * i + c * 1.5 - 1, 2, 2, '#1b1c22');
    if (m.flash > 0) px(x + c * (len + 2) - s * 1.5 - 1, y + s * (len + 2) + c * 1.5 - 1, 3, 3, '#ffc94d');
    const st = m.v > 5 && m.walk % 12 < 6 ? 1 : 0;
    px(x - 4, y - 3 + st, 9, 7 - st, b); px(x - 4, y - 3 + st, 9, 5 - st, a); if (m.ar > 0) px(x - 3, y + 1, 7, 1, '#d9d2bd');
    px(x - 2, y - 3, 5, 5, head); px(x - 1, y - 2, 3, 3, a);
    if (m.stun > 0) for (let i = 0; i < 3; i++) px(x + Math.cos(m.stun * 7 + i * 2.1) * 6, y - 6 + Math.sin(m.stun * 7 + i * 2.1) * 2, 1, 1, '#ffe9a0');
    if (me) { px(x - 6, y - 6, 3, 1, '#fff'); px(x - 6, y - 6, 1, 3, '#fff'); px(x + 4, y - 6, 3, 1, '#fff'); px(x + 6, y - 6, 1, 3, '#fff'); px(x - 6, y + 6, 3, 1, '#fff'); px(x - 6, y + 4, 1, 3, '#fff'); px(x + 4, y + 6, 3, 1, '#fff'); px(x + 6, y + 4, 1, 3, '#fff'); }
  }
  const meter = (x, y, k, c) => { px(x - 13, y, 26, 4, '#14161c'); px(x - 12, y + 1, Math.round(24 * Math.min(1, k)), 2, c); };

  // main: ekran 320×400; S: mecz { us, them }; hud: podpowiedź i komunikat.
  function round(main, R, S, cam, tip, note) {
    const ox = Math.round(cam.x), oy = Math.round(cam.y), me = R.me, dead = me.hp <= 0;
    px(0, 0, W, H, '#363a44'); cx.drawImage(map, -ox, -oy);
    for (const m of R.men) if (m.hp <= 0) { const x = Math.round(m.x) - ox, y = Math.round(m.y) - oy, c = m.t ? THEM : US; px(x - 6, y - 1, 12, 5, '#6e2a2055'); px(x - 5, y - 2, 8, 4, c[1]); px(x + 3, y - 2, 3, 3, c[2]); }
    const b = R.bomb;
    const bag = () => { px(b.x - ox - 4, b.y - oy - 2, 8, 5, '#2a1c1a'); px(b.x - ox - 3, b.y - oy - 1, 6, 3, '#d8573f'); if (b.st === 'set' && b.left % 1 > 0.5) px(b.x - ox + 1, b.y - oy - 1, 2, 2, '#ffe9a0'); };
    if (b.st === 'set' || b.st === 'ground') bag();
    for (const e of R.men) if (e.t === 1 && e.hp > 0 && sees(me, e, R.smokes)) man(e, ox, oy);
    for (const s of R.smokes) {
      const r = SMOKE_R * Math.min(1, s.age * 2.5), n = Math.min(1, (9 - s.age) / 1.5) * 52;
      for (let i = 0; i < n; i++) { const a = i * 2.4 + s.age * 0.15, q = Math.sqrt(i / 52) * r; px(s.x - ox + Math.cos(a) * q - 3, s.y - oy + Math.sin(a) * q - 3, 7, 7, ['#d6d3c8', '#c4c1b6', '#e4e1d6'][i % 3]); }
    }
    // Ciemność poza polem widzenia: wielokąt z promieni, wokół całej postaci. Huk na chwilę go zwęża.
    const reach = me.stun > 0 ? Math.max(24, VIEW * (1 - me.stun / 2)) : VIEW;
    cx.beginPath(); cx.rect(0, 0, W, H);
    for (let i = 0; i < 360; i++) {
      const a = i / 360 * Math.PI * 2, wall = ray(me.x, me.y, a, reach), d = Math.min(wall + 8, smokeCut(me.x, me.y, a, 999, R.smokes)), x = me.x - ox + Math.cos(a) * d, y = me.y - oy + Math.sin(a) * d;
      if (i) cx.lineTo(x, y); else cx.moveTo(x, y);
    }
    cx.closePath(); cx.fillStyle = '#0b0d18b0'; cx.fill('evenodd');
    for (const m of R.men) if (m.t === 0 && m.hp > 0) man(m, ox, oy, m === me);
    if (R.att === 0 && b.st === 'carry') px(b.by.x - ox + 3, b.by.y - oy + 1, 3, 3, '#ffc94d');
    for (const k of R.marks) if (k.e.hp > 0 && !sees(me, k.e, R.smokes)) { const x = k.x - ox, y = k.y - oy; px(x - 1, y - 3, 2, 6, '#ff7a5e'); px(x - 3, y - 1, 6, 2, '#ff7a5e'); }
    for (const s of R.shots) if (s.by.t === 0 || sees(me, s, R.smokes)) for (let i = 0; i < 4; i++) px(s.x - ox - Math.cos(s.a) * i * 2, s.y - oy - Math.sin(s.a) * i * 2, 1, 1, i ? '#ffe9a0' : '#fff');
    for (const n of R.nades) if (n.t === 0 || sees(me, n, R.smokes)) { const z = Math.sin(Math.min(1, n.age / 0.6) * Math.PI) * 9; px(n.x - ox - 1, n.y - oy, 3, 1, '#00000066'); px(n.x - ox - 1, n.y - oy - 2 - z, 3, 4, n.kind === 'dym' ? '#8a9a6a' : '#e9e2cf'); }
    for (const r of R.rings) if (r.t && r.age > 0 && !(r.t === 1 && sees(me, r, R.smokes)) && Math.hypot(r.x - me.x, r.y - me.y) < 150) for (const q of [3, 8]) for (let a = 0; a < 6.28; a += 0.45) px(r.x - ox + Math.cos(a) * (q + r.age * 6), r.y - oy + Math.sin(a) * (q + r.age * 6), 1, 1, '#ffc94d');
    for (const q of R.bits) px(q.x - ox, q.y - oy, 2, 2, q.c);
    if (R.aim?.hp > 0 && !dead && sees(me, R.aim, R.smokes)) { const x = Math.round(R.aim.x) - ox, y = Math.round(R.aim.y) - oy; for (const s of [-1, 1]) { px(x + s * 8 - 1, y - 2, 2, 5, '#ff5a44'); px(x - 2, y + s * 8 - 1, 5, 2, '#ff5a44'); } }   // namierzony rywal
    const mx = Math.round(me.x) - ox, my = Math.round(me.y) - oy;
    if (!dead) {
      if (b.user === me) meter(mx, my - 14, b.prog, '#7fc4d8'); else if (me.rel > 0) meter(mx, my - 14, 1 - me.rel / GUNS[me.w].reload, '#e9e2cf');
      if (R.hurtT > 0) for (let i = -3; i <= 3; i++) px(mx + Math.cos(R.hurtA + i * 0.13) * 17, my + Math.sin(R.hurtA + i * 0.13) * 17, 2, 2, '#ff5a44');
      // Celownik: kreski na linii strzału, tym szerzej, im większy rozrzut.
      const g = GUNS[me.w], sp = g.spread[0] + (g.spread[1] - g.spread[0]) * Math.min(1, me.v / 52) + me.heat, far = Math.min(48, ray(me.x, me.y, me.a, 48));
      for (const k of [-1, 1]) { const a = me.a + k * (sp + 0.04); px(mx + Math.cos(a) * far, my + Math.sin(a) * far, 2, 2, R.hitT > 0 ? '#ff5a44' : '#ffffffb0'); }
    }
    hud(R, S);
    main.imageSmoothingEnabled = false; main.drawImage(buf, 0, 0, 320, 400);
    // Litery celów i ładunku na krawędzi, gdy są poza ekranem.
    const edge = (x, y, t, c) => {
      const X = (x - ox) * 2, Y = (y - oy) * 2; if (X > 4 && X < 316 && Y > 30 && Y < 370) return;
      const ex = Math.max(13, Math.min(307, X)), ey = Math.max(40, Math.min(360, Y)); rect(main, ex - 10, ey - 9, 20, 18, '#14161cd0'); text(main, t, ex, ey, c, 13, 'center');
    };
    if (b.st === 'set' || (b.st === 'ground' && R.att === 0)) edge(b.x, b.y, '!', '#ff7a5e');
    if (b.st !== 'set') for (const k in SITES) edge(SITES[k].x0 + 25, SITES[k].y0 + 25, k, '#ffc94d');
    if (tip) { rect(main, 60, 350, 200, 20, '#14161cd8'); fit(main, tip, 160, 360, 190, '#ffc94d', 11, 'center'); }
    if (note) { rect(main, 0, 62, 320, note[1] ? 48 : 32, '#14161ce8'); fit(main, note[0], 160, 78, 300, note[2] ?? '#e9e2cf', 18, 'center'); if (note[1]) fit(main, note[1], 160, 98, 300, '#9a957f', 11, 'center'); }
  }
  function hud(R, S) {
    const me = R.me, b = R.bomb, us = R.alive(0).length, them = R.alive(1).length, s = Math.ceil(b.st === 'set' ? b.left : R.left), g = GUNS[me.w];
    px(0, 0, W, TOP, '#14161c');
    for (let i = 0; i < 4; i++) { px(4 + i * 6, 4, 4, 5, i < us ? '#5fb0d4' : '#343843'); px(W - 8 - i * 6, 4, 4, 5, i < them ? '#d8573f' : '#343843'); }
    digits(cx, S.us, 48, 4, '#5fb0d4'); digits(cx, S.them, W - 51, 4, '#d8573f');
    if (b.st === 'set') { px(68, 5, 5, 4, '#d8573f'); px(72, 3, 1, 2, '#ffc94d'); digits(cx, s, 77, 4, b.left < 8 ? '#ff7a5e' : '#ffc94d'); }
    else digits(cx, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 73, 4, s <= 10 ? '#ff7a5e' : '#e9e2cf');
    px(0, H - BOT, W, BOT, '#14161c');
    px(4, H - 8, 50, 4, '#343843'); px(4, H - 8, Math.ceil(me.hp / 2), 4, me.hp < 35 ? '#d8573f' : '#7fbf6a'); px(4, H - 10, Math.ceil(me.ar / 2), 1, '#7fc4d8');
    me.g.forEach((k, i) => { px(62 + i * 7, H - 9, 4, 5, k === 'dym' ? '#8a9a6a' : '#e9e2cf'); px(63 + i * 7, H - 10, 2, 1, '#ffc94d'); });
    if (b.st === 'carry' && b.by === me) { px(84, H - 9, 7, 5, '#d8573f'); px(90, H - 11, 1, 2, '#ffc94d'); }
    const t = me.mag + '/' + me.res; digits(cx, t, W - 3 - t.length * 4, H - 9, me.mag <= g.mag * 0.25 ? '#ff7a5e' : '#e9e2cf');
  }
  return { round };
}

/* ---------- sklep ---------- */
const ICON = {
  klamka: [[7, 3, 9, 2], [7, 5, 2, 3]], terkotka: [[5, 3, 12, 2], [7, 5, 2, 3], [11, 5, 2, 4]], dwururka: [[2, 3, 18, 1], [2, 4, 8, 2], [1, 5, 3, 2]],
  karabin: [[1, 3, 20, 2], [1, 4, 3, 3], [8, 5, 2, 2], [12, 5, 2, 4]], dluga: [[0, 4, 23, 1], [1, 5, 8, 2], [7, 2, 6, 1]],
  vest: [[8, 1, 2, 8], [13, 1, 2, 8], [9, 3, 5, 6]], dym: [[9, 3, 5, 6], [10, 1, 3, 2]], huk: [[9, 2, 5, 7], [8, 4, 7, 1], [10, 0, 2, 2]],
};
export const ROWS = [...Object.keys(GUNS), 'vest', 'dym', 'huk', 'plan', 'start'];
export const rowAt = i => i < 8 ? { x: 12, y: 62 + i * 34, w: 296, h: 31 } : { x: i === 8 ? 12 : 164, y: 340, w: 144, h: 46 };
export const PLANS = { att: { A: 'idziemy na A', B: 'idziemy na B', AB: 'rozdzielamy się' }, def: { A: 'pilnują A', B: 'pilnują B', AB: 'po równo' } };
export function shop(cx, S, K, money, sel, left, plan) {
  const side = S.att === 0 ? 'att' : 'def';
  rect(cx, 0, 0, 320, 400, '#14161c');
  text(cx, 'zakupy', 14, 20, '#ffc94d', 18); text(cx, money + ' zł', 306, 20, '#ffc94d', 18, 'right');
  text(cx, `runda ${S.n + 1}, ${S.n === HALF ? 'zamiana stron: ' : ''}${side === 'att' ? 'atakujesz' : 'bronisz'}`, 14, 44, '#e9e2cf', 11); text(cx, `${S.us} : ${S.them}`, 306, 44, '#7fc4d8', 11, 'right');
  ROWS.forEach((k, i) => {
    const r = rowAt(i), on = i === sel, my = r.y + r.h / 2;
    if (k === 'plan' || k === 'start') {
      rect(cx, r.x, r.y, r.w, r.h, k === 'start' ? '#c8432f' : '#20242d');
      text(cx, k === 'start' ? 'start' : 'plan ekipy', r.x + r.w / 2, my - 9, k === 'start' ? '#fff' : '#9a957f', k === 'start' ? 14 : 9, 'center');
      fit(cx, k === 'start' ? `za ${Math.ceil(left)} s` : PLANS[side][plan], r.x + r.w / 2, my + 10, r.w - 12, k === 'start' ? '#ffd9cf' : '#7fc4d8', 11, 'center');
    } else {
      const g = GUNS[k], n = K.g.filter(q => q === k).length, own = g ? K.w === k : k === 'vest' ? K.ar >= 100 : n > 0, cost = g?.cost ?? (k === 'vest' ? VEST : NADE), poor = !own && cost > money, full = !g && k !== 'vest' && K.g.length >= MAX_NADES && !n;
      rect(cx, r.x, r.y, r.w, r.h, own ? '#2b3a34' : '#20242d');
      cx.fillStyle = poor || full ? '#6a6658' : '#e9e2cf'; for (const [x, y, w, h] of ICON[k]) cx.fillRect(r.x + 8 + x * 2, my - 9 + y * 2, w * 2, h * 2);
      const name = g?.name ?? { vest: 'Kamizelka', dym: 'Dym', huk: 'Huk' }[k], sub = g?.sub ?? { vest: K.ar > 0 && K.ar < 100 ? `zużyta, zostało ${Math.ceil(K.ar)}` : 'słabsze trafienia', dym: 'zasłania widok', huk: 'ogłusza rywali' }[k];
      text(cx, name, r.x + 66, my - 6, poor || full ? '#6a6658' : '#e9e2cf', 12); fit(cx, sub, r.x + 66, my + 8, 160, '#9a957f', 9);
      text(cx, own ? (n > 1 ? 'masz 2' : 'masz') : cost, r.x + r.w - 8, my, own ? '#7fbf6a' : poor || full ? '#6a6658' : '#ffc94d', 12, 'right');
    }
    if (on) { cx.strokeStyle = '#ffc94d'; cx.lineWidth = 2; cx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2); }
  });
}
