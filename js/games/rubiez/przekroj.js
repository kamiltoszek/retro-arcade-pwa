// Przekrój statku w walce: kadłub, pokoje, drzwi i ludzie. Statek gracza patrzy w prawo, wroga w lewo.
import { ROOM, SKILLS, WEAPONS } from './dane.js';
import { guests, inRoom, cap, step, ROOMS, FLY, ROCK } from './walka.js';
import { C, rect, text, fit, bar, pips, man } from './ui.js';

const H = 94, TOP = { me: 153, foe: 38 }, BLUE = '#6fb7ff';
const PLAN = { sil: [22, 14, 58, 66], tar: [84, 4, 116, 42], lad: [84, 48, 56, 42], med: [144, 48, 56, 42], dzi: [204, 14, 62, 66] };
const DOORS = [[80, 24, 4, 14], [80, 58, 4, 14], [200, 24, 4, 14], [200, 58, 4, 14], [140, 62, 4, 14], [104, 46, 14, 2], [164, 46, 14, 2]];
// nos: szerokość dziobu przy nasadzie i na końcu; ogon: wysokość płatów rufowych; dzioby: kolce na dziobie
const LOOK = {
  me0: { col: '#8b98b3', nos: [32, 8], ogon: 0 }, me1: { col: '#93a6c4', nos: [36, 4], ogon: 47 }, me2: { col: '#a9b4c9', nos: [39, 18], ogon: 47 },
  pirat: { col: '#a8705f', nos: [30, 4], ogon: 47 }, taran: { col: '#8a6a58', nos: [39, 36], ogon: 0, kolce: true }, widmo: { col: '#6d6a94', nos: [24, 2], ogon: 44 },
  podpa: { col: '#a85f3c', nos: [34, 16], ogon: 0 }, korsa: { col: '#7c8a5c', nos: [38, 26], ogon: 47, kolce: true }, patrol: { col: '#6f86a8', nos: [36, 10], ogon: 47 }, krol: { col: '#7a5f86', nos: [39, 28], ogon: 47, kolce: true },
};
// Prostokąt liczony na planie statku gracza, odbity dla wroga.
const at = (own, x, y, w, h) => [own ? x : 320 - x - w, (own ? TOP.me : TOP.foe) + y, w, h];
export function room(own, k) { const [x, y, w, h] = at(own, ...PLAN[k]); return { x, y, w, h }; }
export const middle = (own, k) => { const r = room(own, k); return [r.x + r.w / 2, r.y + r.h / 2]; };

function hull(cx, own, L, t) {
  const box = (x, y, w, h, c) => rect(cx, ...at(own, x, y, w, h), c), mid = H / 2;
  for (const y of [22, 58]) { const n = 5 + (t * 9 + y | 0) % 3 * 3; box(14 - n, y + 3, n, 8, '#d8743a'); box(14 - n / 2, y + 5, n / 2, 4, C.gold); box(13, y, 8, 14, '#4a5270'); }
  const col = (x, w, half) => { box(x, mid - half, w + 0.6, half * 2, L.col); box(x, mid - half, w, 2, '#ffffff38'); box(x, mid + half - 3, w, 3, '#00000050'); };
  if (L.ogon) col(26, 30, L.ogon);
  col(18, 64, 38); col(80, 124, 47); col(202, 68, 38);
  for (let i = 0; i < 6; i++) { const [a, b] = L.nos; col(270 + i * 6, 6, a + (b - a) * i / 5); }
  if (L.kolce) for (const y of [18, 44, 70]) { box(302, y, 8, 6, L.col); box(310, y + 1, 5, 3, '#e3e8d6'); }
  box(276, mid - 5, 12, 10, C.teal); box(276, mid - 5, 12, 3, '#ffffff50');     // kabina
}
function shield(cx, own, n) {
  const y = (own ? TOP.me : TOP.foe) + H / 2;
  for (let l = 0; l < n; l++) for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32; rect(cx, 160 + Math.cos(a) * (155 - l * 5) - 1.5, y + Math.sin(a) * (47 - l * 4) - 1.5, 3, 3, BLUE + (l ? '80' : 'c0')); }
}
const spot = (own, k, i, alien) => { const r = room(own, k); return [alien ? r.x + r.w - 13 - i * 12 : r.x + 4 + i * 12, r.y + r.h - 15]; };

export function drawShip(cx, B, own, kind, aim, t, held) {
  const sh = own ? B.me : B.foe; hull(cx, own, LOOK[kind] ?? LOOK.pirat, t);
  sh.wp.forEach((q, i) => {                           // wieżyczki
    rect(cx, ...at(own, 206 + i * 20, 3, 14, 6), q.brk ? '#2a2f45' : q.on === false ? '#4a5270' : WEAPONS[q.id].col); if (!q.brk) rect(cx, ...at(own, 216 + i * 20, 5, 8, 2), '#cfd6e6');
    if (q.brk) smoke(cx, ...turret(own, i), t);
  });
  for (const k of ROOMS) {
    const s = sh.sys[k], b = room(own, k), on = aim === k;
    rect(cx, b.x, b.y, b.w, b.h, s.hole || s.air < 0.3 ? '#05060c' : s.dmg ? '#43202a' : C.panel);
    if (s.fire > 0) for (let i = 0, w = b.w / 9; i < 9; i++) { const h = (0.4 + 0.6 * Math.abs(Math.sin(t * 6 + i * 2))) * s.fire * b.h * 0.7; rect(cx, b.x + i * w, b.y + b.h - h, w - 0.6, h, i % 2 ? '#ff9d3c90' : '#ff6b5790'); }
    cx.strokeStyle = on ? C.gold : s.hole ? BLUE : C.line; cx.lineWidth = on ? 3 : 1; cx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    fit(cx, ROOM[k], b.x + 5, b.y + 9, b.w - 10, on ? C.gold : C.text, 9);
    if (cap(s) > 1 && k !== 'lad') pips(cx, b.x + 5, b.y + 16, cap(s), s.stun ? 0 : s.en, s.dmg, own ? C.teal : C.red, 8);
    if (k === 'lad') text(cx, own ? `${held} szt.` : 'łup', b.x + 5, b.y + 20, C.dim, 8);
    if (k === 'med') text(cx, s.dmg ? 'zepsuty' : 'leczy', b.x + 5, b.y + 20, s.dmg ? C.red : C.dim, 8);
    if (s.open) vent(cx, own, k, t);
    const st = s.air < 0.95 ? [`tlen ${Math.round(s.air * 100)}%`, BLUE] : s.fire > 0 ? ['pożar', C.gold] : s.hole > 0 ? ['wyłom', BLUE] : s.stun > 0 ? ['jon', BLUE] : null;
    if (st) text(cx, st[0], b.x + b.w - 5, b.y + (b.h > 50 ? 32 : 20), st[1], 8, 'right');
    if (s.dmg) bar(cx, b.x + 4, b.y + 26, b.w - 8, 2, s.fix, C.gold);
  }
  for (const d of DOORS) rect(cx, ...at(own, ...d), C.dim);
  shield(cx, own, sh.sh);
}

// Ludzie na wierzchu, bo idą przez drzwi i lecą między statkami.
export function drawPeople(cx, B, t) {
  for (const own of [true, false]) {
    const sh = own ? B.me : B.foe;
    for (const k of ROOMS) {
      const a = inRoom(sh, k), b = guests(B, sh, k), fight = a.length && b.length;
      a.forEach((c, i) => body(cx, B, c, spot(own, k, i, false), fight ? Math.sin(t * 14 + i) * 1.5 : 0));
      b.forEach((c, i) => body(cx, B, c, spot(own, k, i, true), fight ? Math.sin(t * 14 + i + 2) * 1.5 : 0));
    }
    for (const c of sh.crew) if (c.hp > 0 && c.go > 0) {
      const [i, f] = step({ ...c, go: c.cross ? c.go * 0.9 / 2.5 : c.go }), here = c.away ? !own : own;      // na czyim statku jest cel
      const p = spot(c.cross ? !here : here, c.path[i], 0, false), q = spot(here, c.path[i + 1], 0, !!c.away), x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f;
      if (c.cross) { rect(cx, x - 5, y - 4, 18, 20, '#5a6385'); rect(cx, x - 3, y - 2, 14, 16, C.dark); }
      body(cx, B, c, [x, y], 0);
    }
  }
}
function body(cx, B, c, [x, y], dx) {
  man(cx, x + dx, y, 1.8, c.foe ? '#d0607a' : SKILLS[c.sk].col);
  if (c.hp < (c.foe ? 2.2 : 3)) bar(cx, x - 1, y - 4, 10, 2, c.hp / (c.foe ? 2.2 : 3), c.foe ? C.red : C.teal);
  if (!c.foe && B.sel === c.i) rect(cx, x + 2, y - 8, 4, 3, C.gold);
}

/* ---------- strzały i trafienia ---------- */
export const turret = (own, i) => { const [x, y, w] = at(own, 206 + i * 20, 3, 14, 6); return [own ? x + w + 4 : x - 4, y + 3]; };
const fade = (c, k) => c + Math.round(Math.max(0, Math.min(1, k)) * 255).toString(16).padStart(2, '0');
const dot = (cx, [x, y], s, c, h = s) => rect(cx, x - s / 2, y - h / 2, s, h, c);
function smoke(cx, x, y, t) { for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i / 4) % 1; dot(cx, [x + Math.sin(i * 3 + k * 4) * 4, y - k * 13], 3 + k * 4, fade('#8b96b0', 0.6 - k * 0.6)); } }
// Punkt na torze; k powyżej 1 to pocisk, który chybił i leci dalej. Rakieta i zapalnik lecą łukiem.
function track(s) {
  const a = turret(s.mine, s.n ?? 0), b = middle(!s.mine, s.aim), arc = s.id === 'rak' ? 16 : s.id === 'zap' ? 10 : 0, side = (s.n ?? 0) % 2 ? -1 : 1;
  return k => [a[0] + (b[0] - a[0]) * k + Math.sin(Math.min(1, k) * Math.PI) * arc * side, a[1] + (b[1] - a[1]) * k];
}
const SHOT = {
  las(cx, p, k) { for (let j = 9; j >= 0; j--) dot(cx, p(k - j * 0.022), 4, j < 2 ? '#fff0e8' : fade('#ff7a5c', 1 - j / 11)); },
  imp(cx, p, k) { for (let j = 3; j >= 0; j--) dot(cx, p(k - j * 0.03), 6 - j, j ? fade('#f2b84b', 1 - j / 5) : '#fff3cf'); },
  rak(cx, p, k, t) {
    for (let j = 10; j > 1; j--) if (k - j * 0.045 > 0) { const q = p(k - j * 0.045); dot(cx, [q[0] + Math.sin(j * 5) * 2, q[1]], 2 + j * 0.7, fade('#8b96b0', 0.6 - j * 0.05)); }
    for (let j = 3; j > 0; j--) dot(cx, p(k - 0.05 - j * 0.018), 6 - j + (t * 20 + j | 0) % 2, j > 1 ? '#ff6b57' : C.gold);
    dot(cx, p(k - 0.035), 6, '#9aa7bd'); dot(cx, p(k - 0.015), 6, '#e3e8d6'); dot(cx, p(k + 0.01), 4, C.red);
  },
  jon(cx, p, k, t) { const q = p(k); dot(cx, q, 13, '#6fb7ff40'); dot(cx, q, 9, '#6fb7ffa0'); dot(cx, q, 4, '#eaf5ff'); for (let j = 0; j < 4; j++) { const a = t * 14 + j * 1.57; dot(cx, [q[0] + Math.cos(a) * 9, q[1] + Math.sin(a) * 9], 2, '#bfe0ff'); } },
  zap(cx, p, k, t) { for (let j = 8; j > 0; j--) if (k - j * 0.04 > 0) { const q = p(k - j * 0.04); dot(cx, [q[0] + Math.sin(j * 7 + t * 9) * 3, q[1] + j * 0.6], 4 - j * 0.35, fade(j % 2 ? '#ff6b57' : '#ff9d3c', 1 - j / 10)); } dot(cx, p(k), 9, '#ff9d3c'); dot(cx, p(k), 4, '#ffe39a'); },
  // Promień najpierw się ładuje i celuje, a tnie dopiero w chwili trafienia (fx „beam”).
  pro(cx, p, k) { if (k > 1) return; for (let j = 1; j < 14; j++) dot(cx, p(j / 14), 2, '#c58bff60'); dot(cx, p(0), 4 + k * 9, '#c58bff80'); dot(cx, p(0), 2 + k * 5, '#f3e6ff'); },
};
function beam(cx, f) {
  const k = f.t / 0.5; if (k >= 1) return;
  const a = turret(f.mine, f.n ?? 0), m = middle(!f.mine, f.aim), n = middle(!f.mine, f.next), q = Math.min(1, k * 1.3), b = [m[0] + (n[0] - m[0]) * q, m[1] + (n[1] - m[1]) * q], w = 7 * (1 - k * 0.7), N = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
  for (const [s, c] of [[w, '#c58bff90'], [w * 0.4, '#f7eeff']]) for (let i = 0; i <= N; i++) dot(cx, [a[0] + (b[0] - a[0]) * i / N, a[1] + (b[1] - a[1]) * i / N], s, c);
  for (let i = 0; i < 6; i++) dot(cx, [b[0] + Math.cos(i * 2.1 + k * 5) * 12 * k, b[1] + Math.sin(i * 2.1 + k * 5) * 12 * k], 3, C.gold);
}
function debris(cx, [x, y], t, cols, n = 11, size = 1) {
  for (let i = 0; i < 3; i++) dot(cx, [x + (i - 1) * 8, y - t * 16], (6 + t * 14) * size, fade('#8b96b0', 0.4 - t * 0.7));
  for (let i = 0; i < n; i++) { const a = i * 2.4, v = (30 + i % 4 * 16) * size; dot(cx, [x + Math.cos(a) * v * t, y + Math.sin(a) * v * t + 70 * t * t], (i % 3 + 2) * (1 - t), cols[i % cols.length]); }
}
export function drawShots(cx, B, kinds, t) {
  for (const s of B.shots) if (s.t > 0) {
    if (s.rock) { const k = s.t / ROCK, [x, y] = middle(!s.mine, s.aim), q = [s.side + (x - s.side) * k, y - 30 * (1 - k)]; dot(cx, q, 13, '#5a4636'); dot(cx, [q[0] - 1, q[1] - 2], 9, '#7d6049'); dot(cx, [q[0] + 2, q[1] + 2], 3, '#3b2d22'); }
    else SHOT[s.id](cx, track(s), s.t / FLY, t);
  }
  for (const f of B.fx) if (f.aim) {
    const [x, y] = middle(!f.mine, f.aim), own = !f.mine, k = f.t / 0.6, skin = (LOOK[own ? kinds[0] : kinds[1]] ?? LOOK.pirat).col;
    if (f.k === 'beam') beam(cx, f);
    else if (f.k === 'miss') { if (f.id && f.t < 0.3) SHOT[f.id](cx, track(f), 1 + f.t / FLY, t); text(cx, 'unik', x, y - 8 - f.t * 14, C.text, 10, 'center'); }
    else if (f.k === 'shield') { const e = own ? TOP.me : TOP.foe + H, d = own ? 1 : -1; for (let r = 0; r < 2; r++) for (let i = -5; i <= 5; i++) dot(cx, [x + i * (4 + f.t * 26 + r * 3), e + d * (i * i * 0.35 - r * 5)], 4, fade(BLUE, (1 - k) * (r ? 0.5 : 1))); }
    else if (f.k === 'stun') for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) dot(cx, [x + (i - 1.5) * 13 + ((j + (f.t * 20 | 0)) % 2 ? 4 : -4), y - 12 + j * 6], 3, fade(BLUE, 1 - k));
    else debris(cx, [x, y], f.t, f.k === 'rock' ? ['#7d6049', '#5a4636', skin] : [skin, C.red, C.gold]);
  }
}
// Koniec przegranego: seria wybuchów wzdłuż kadłuba.
export function drawWreck(cx, own, t) { for (let i = 0; i < 9; i++) { const s = t - i * 0.12; if (s > 0 && s < 0.9) debris(cx, [30 + (i * 97) % 260, (own ? TOP.me : TOP.foe) + 15 + (i * 41) % 64], s, [C.red, C.gold, '#ff9d3c', '#5a6385'], 12, 1.4); } }
// Otwarta śluza: szczelina w burcie i uciekające powietrze.
function vent(cx, own, k, t) {
  const b = room(own, k), up = k === 'tar', y = up ? b.y - 4 : b.y + b.h, x = b.x + b.w / 2; rect(cx, x - 9, y, 18, 4, C.dark); rect(cx, x - 11, y, 2, 4, C.gold); rect(cx, x + 9, y, 2, 4, C.gold);
  for (let i = 0; i < 9; i++) { const q = (t * 1.6 + i / 9) % 1; dot(cx, [x + Math.sin(i * 4) * (14 - q * 6), (up ? b.y + 16 : b.y + b.h - 16) + (up ? -1 : 1) * q * 30], 2, fade('#cfe6ff', 0.9 - q * 0.8)); }
}

// Tło miejsca. Spokojne: bez błysków ekranu.
export function drawPlace(cx, place, t) {
  if (place === 'ast') for (let i = 0; i < 14; i++) { const s = 4 + i % 4 * 3, x = (i * 83 + t * (8 + i % 3 * 6)) % 350 - 15; rect(cx, x, (i * 59) % 390, s, s, '#5a4636'); rect(cx, x, (i * 59) % 390, s, 2, '#7d6049'); }
  if (place === 'mgl') for (let i = 0; i < 16; i++) rect(cx, (i * 71 + t * 5) % 420 - 90, i * 26, 90, 18, i % 2 ? '#c58bff14' : '#6fb7ff12');
  if (place === 'bur') for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) rect(cx, (i * 47 + t * 14) % 340 - 10 + (j % 2) * 5, (i * 67) % 380 + j * 5, 3, 6, '#6fb7ff30');
}
