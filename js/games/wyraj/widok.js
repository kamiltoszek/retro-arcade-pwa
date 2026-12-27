// Ekran Wyraju w jednostkach 320×400: u góry epoka i pora roku, w środku wyspa, na dole panel sektora z przyciskami.
import { C, rect, text, fit, wrap, bar } from '../rubiez/ui.js';
import * as w from './wyspa.js';
import { ISLES } from './kampania.js';
import { CHARS, pact, bound, blocked } from './sojusze.js';

export const MX = 4, MY = 36, CW = 78, CH = 59;
const SEA = '#1d4a63', GRASS = [['#5d9a4a', '#6dae55'], ['#6f9c42', '#82b04c'], ['#95823c', '#a99347'], ['#b9c6cf', '#d3dde3']];
const JOB = { nauka: 'badania', kuznia: 'kuźnia', modly: 'modły' };
const at = s => [MX + s.x * CW, MY + s.y * CH], mid = s => [MX + s.x * CW + CW / 2, MY + s.y * CH + CH / 2];
const col = (S, g) => w.GODS[S.gods[g].id].col, num = v => Math.floor(v + 1e-6);
export const arms = G => G.arms.reduce((a, b) => a + Math.floor(b), 0);

function man(cx, x, y, c, armed) { rect(cx, x, y, 2, 2, '#f0c9a4'); rect(cx, x - 1, y + 2, 4, 3, c); rect(cx, x - 1, y + 5, 1, 2, '#2a2320'); rect(cx, x + 2, y + 5, 1, 2, '#2a2320'); if (armed) rect(cx, x + 4, y - 1, 1, 7, '#e3e8d6'); }
// Gród rośnie z epoką: szałasy, palisada, wieże, mur, działa.
function fort(cx, x, y, tech, c, k) {
  const wall = tech < 3 ? '#8a5f38' : '#9aa1a8', dark = tech < 3 ? '#5e3f25' : '#6b727a', h = 10 + tech * 2;
  rect(cx, x - 15, y + 9, 32, 3, '#0a0d1840');
  if (!tech) for (const i of [-11, 3]) { rect(cx, x + i, y, 9, 9, wall); rect(cx, x + i + 1, y - 3, 7, 3, '#c7a052'); rect(cx, x + i + 3, y - 5, 3, 2, '#c7a052'); rect(cx, x + i + 3, y + 4, 3, 5, dark); }
  else {
    rect(cx, x - 14, y + 10 - h, 28, h, wall); for (let i = -14; i < 14; i += 4) { rect(cx, x + i, y + 8 - h, 2, 2, wall); rect(cx, x + i + 3, y + 10 - h, 1, h, dark); }
    rect(cx, x - 3, y + 3, 6, 7, dark);
    if (tech > 1) for (const i of [-16, 11]) { rect(cx, x + i, y + 5 - h, 6, h + 5, wall); rect(cx, x + i, y + 3 - h, 6, 2, tech < 3 ? '#c7a052' : '#a8433f'); rect(cx, x + i + 2, y + 9 - h, 2, 3, dark); }
    if (tech > 3) { rect(cx, x - 9, y + 6 - h, 7, 2, '#2a2f38'); rect(cx, x + 4, y + 6 - h, 7, 2, '#2a2f38'); }
  }
  const top = y - (tech ? h + 5 : 14); rect(cx, x, top, 1, y - top + (tech ? 10 - h : -4), '#e3e8d6'); rect(cx, x + 1, top, 8, 5, c);
  if (k < 0.99) bar(cx, x - 14, y + 13, 28, 3, k, k < 0.35 ? C.red : c);
}

function land(cx, S, s, i, t) {
  const [x, y] = at(s), pal = GRASS[w.season(S)], has = (dx, dy) => S.sec.some(q => q.x === s.x + dx && q.y === s.y + dy);
  rect(cx, x, y, CW, CH, pal[0]);
  for (let k = 0; k < 9; k++) rect(cx, x + 5 + (k * 29 + i * 17) % (CW - 12), y + 5 + (k * 23 + i * 11) % (CH - 10), 3, 1, pal[1]);
  // Brzeg tylko tam, gdzie obok jest morze.
  const foam = 1 + Math.sin(t * 1.5 + i) * 0.7;
  if (!has(-1, 0)) { rect(cx, x, y, 3, CH, '#d9c58a'); rect(cx, x - foam, y, foam, CH, '#8fc3cf'); } if (!has(1, 0)) { rect(cx, x + CW - 3, y, 3, CH, '#d9c58a'); rect(cx, x + CW, y, foam, CH, '#8fc3cf'); }
  if (!has(0, -1)) { rect(cx, x, y, CW, 3, '#d9c58a'); rect(cx, x, y - foam, CW, foam, '#8fc3cf'); } if (!has(0, 1)) { rect(cx, x, y + CH - 4, CW, 4, '#b39c62'); rect(cx, x, y + CH, CW, foam, '#8fc3cf'); }
  if (has(1, 0)) for (let k = 4; k < CH; k += 8) rect(cx, x + CW - 1, y + k, 1, 4, '#0a0d1855'); if (has(0, 1)) for (let k = 4; k < CW; k += 8) rect(cx, x + k, y + CH - 1, 4, 1, '#0a0d1855');
  for (let k = 0; k < s.ore; k++) { rect(cx, x + 6 + k * 7, y + CH - 11, 5, 4, '#4b4f5c'); rect(cx, x + 7 + k * 7, y + CH - 11, 2, 2, '#c9d3dd'); }
}
// Tarcza: sojusznik gracza.
function shield(cx, x, y) { rect(cx, x, y, 9, 6, C.teal); rect(cx, x + 1, y + 6, 7, 2, C.teal); rect(cx, x + 3, y + 8, 3, 2, C.teal); rect(cx, x + 4, y + 1, 1, 7, C.dark); rect(cx, x + 2, y + 3, 5, 1, C.dark); }
// Docinek boga: twarz i jedno zdanie na dole mapy.
const FACE = [['#c9502f', '#f0c9a4', '#e3e8d6'], ['#6b4a2b', '#f0c9a4', '#7fd069'], ['#3a3048', '#d9b8a0', '#c58bf2'], ['#2f2a28', '#d99a6c', '#f2b84b']];
function speech(cx, S, { g, s }) {
  const id = S.gods[g].id, [hair, skin, eye] = FACE[id]; rect(cx, 0, 195, 320, 21, '#0a0d18e0'); rect(cx, 0, 195, 320, 1, w.GODS[id].col);
  rect(cx, 7, 197, 16, 18, hair); rect(cx, 9, 201, 12, 9, skin); rect(cx, 11, 203, 2, 2, C.dark); rect(cx, 17, 203, 2, 2, C.dark); rect(cx, 7, 197, 16, 3, hair);
  if (id !== 1) rect(cx, 9, 208, 12, 7, hair); rect(cx, 13, 207, 4, 1, '#8a3d32'); if (id === 2) { rect(cx, 5, 195, 3, 5, eye); rect(cx, 22, 195, 3, 5, eye); } else rect(cx, 13, 197, 4, 2, eye);
  fit(cx, `${w.GODS[id].name}: ${s}`, 30, 206, 284, w.GODS[id].col, 11);
}
function sector(cx, S, s, t) {
  const [x, y] = at(s), [mx, my] = mid(s);
  if (s.own >= 0) {
    const c = col(S, s.own), n = num(w.people(s)); fort(cx, mx, my - 1, S.gods[s.own].tech, c, s.hp / w.walls(S, s.own));
    for (let k = 0; k < Math.min(5, Math.ceil(s.free / 4)); k++) man(cx, x + 34 + k * 8, y + CH - 12 + (Math.sin(t * 3 + k * 2) > 0 ? 1 : 0), c);
    rect(cx, x + CW - 23, y + 4, 19, 12, '#0a0d18c0'); text(cx, n, x + CW - 13, y + 10, c, 10, 'center');
    if (pact(S, S.me, s.own)) shield(cx, x + CW - 34, y + 5);
    if (S.offer?.g === s.own && t * 2 % 2 < 1.4) { rect(cx, x + CW - 37, y + 3, 12, 11, '#e3e8d6'); rect(cx, x + CW - 29, y + 14, 3, 2, '#e3e8d6'); rect(cx, x + CW - 32, y + 5, 2, 4, C.dark); rect(cx, x + CW - 32, y + 10, 2, 2, C.dark); }
  }
  s.arm.forEach((a, j) => {
    for (let k = 0; k < Math.min(4, Math.ceil(a.n / 4)); k++) man(cx, x + 7 + k * 7, y + 21 + j * 9 + (Math.sin(t * 9 + k) > 0 ? 1 : 0), col(S, a.g), true);
    rect(cx, x + 4, y + 4 + j * 12, 19, 12, '#0a0d18c0'); text(cx, Math.ceil(a.n), x + 13, y + 10 + j * 12, col(S, a.g), 10, 'center');
  });
  if (w.brawl(S, s)) for (let k = 0; k < 4; k++) { const p = (t * 1.7 + k * 0.27) % 1; rect(cx, mx - 20 + k * 11 + p * 6, my + 8 - p * 16, 2, 2, k % 2 ? '#ffcf5a' : '#e3e8d6'); }
}
function marching(cx, S, m, t) {
  const [ax, ay] = mid(S.sec[m.at]), [bx, by] = mid(S.sec[m.path[0]]), x = ax + (bx - ax) * m.k, y = ay + (by - ay) * m.k + 8, c = col(S, m.g), n = Math.min(4, Math.ceil(m.n / 4));
  for (let k = 0; k < n; k++) man(cx, x - n * 3 + k * 7, y + (Math.sin(t * 10 + k * 2) > 0 ? 1 : 0), c, m.w.some(v => v >= 1));
  rect(cx, x - 9, y - 14, 19, 11, '#0a0d18c0'); text(cx, Math.ceil(m.n), x, y - 8, c, 9, 'center');
}

function top(A, cx) {
  const S = A.S, G = S.gods[S.me], D = w.GODS[G.id], next = w.ERAS[G.tech + 1], s = w.season(S);
  rect(cx, 0, 0, 320, 32, C.panel);
  text(cx, D.name, 8, 10, D.col, 12); text(cx, S.t > w.DUSK ? `noc za ${Math.max(0, Math.ceil(w.NIGHT - S.t))} s` : `${A.C.n + 1}/${ISLES.length} ${w.SEASONS[s][0]}`, 160, 10, S.t > w.DUSK ? C.gold : s === 3 ? '#b9d8ea' : C.text, 10, 'center'); text(cx, `broń ${arms(G)}`, 312, 10, C.gold, 12, 'right');
  text(cx, w.ERAS[G.tech].name, 8, 24, C.dim, 9); bar(cx, 62, 21, 92, 5, next ? G.res / next.cost : 1, C.teal);
  text(cx, D.cud, 218, 24, G.faith >= w.FAITH ? C.gold : C.dim, 9, 'right'); bar(cx, 224, 21, 88, 5, G.faith / w.FAITH, D.col);
}
function panel(A, cx) {
  const S = A.S, s = S.sec[A.sel], G = S.gods[S.me], secs = (left, work) => work ? `za ${Math.max(1, Math.ceil(left / work))} s` : 'nikt nie pracuje';
  rect(cx, 0, 216, 320, 184, C.bg); rect(cx, 0, 216, 320, 1, C.line);
  if (A.mode) {
    text(cx, `wyślij ludzi: ${A.n}`, 8, 230, C.gold, 14);
    fit(cx, `z bronią pójdzie ${Math.min(A.n, arms(G))}. zostanie ${num(s.free) - A.n} wolnych`, 8, 247, 304, C.dim, 10);
    text(cx, 'dotknij celu na mapie', 160, 347, C.text, 12, 'center'); return;
  }
  if (s.own === S.me) {
    const busy = w.siege(S, s); text(cx, busy ? 'oblężenie!' : 'twój gród', 8, 229, busy ? C.red : C.text, 12);
    text(cx, `wolni ${num(s.free)}  razem ${num(w.people(s))}/${w.cap(S, S.me)}`, 312, 229, C.text, 11, 'right');
    fit(cx, A.note || 'wolni się mnożą, reszta pracuje', 8, 244, 304, A.note ? C.gold : C.dim, 10);
    const own = w.mine(S, S.me), next = w.ERAS[G.tech + 1], all = j => own.reduce((a, q) => a + q[j], 0), forge = own.reduce((a, q) => a + q.kuznia * (0.6 + q.ore * 0.2), 0);
    const info = { nauka: next ? `${next.name}: ${secs(next.cost - G.res, all('nauka'))}` : 'wszystko odkryte', kuznia: `${w.ERAS[G.tech].arm}: ${secs(w.ERAS[G.tech].make - G.made, forge)}`, modly: G.faith >= w.FAITH ? 'cud gotowy' : `${w.GODS[G.id].cud}: ${secs(w.FAITH - G.faith, all('modly'))}` };
    w.JOBS.forEach((j, i) => { const y = 254 + i * 36; text(cx, JOB[j], 8, y + 11, C.text, 12); fit(cx, info[j], 8, y + 25, 154, C.dim, 9); text(cx, s[j], 238, y + 17, s[j] ? C.gold : C.dim, 15, 'center'); });
    return;
  }
  const foe = s.own >= 0, my = s.arm.find(a => a.g === S.me);
  const ally = foe && pact(S, S.me, s.own);
  if (foe) {
    const g = S.gods[s.own], p = bound(S, s.own), o = p && (p.a === s.own ? p.b : p.a); text(cx, `${ally ? 'sojusznik' : 'gród'}: ${w.GODS[g.id].name}`, 8, 230, w.GODS[g.id].col, 13);
    fit(cx, ally ? `pakt jeszcze ${Math.ceil(ally.t)} s` : p ? `w sojuszu: ${w.GODS[S.gods[o].id].name}` : '', 312, 230, 130, C.teal, 10, 'right'); fit(cx, CHARS[g.id].name, 312, 272, 132, C.dim, 10, 'right');
    text(cx, `ludzi ${num(w.people(s))}, epoka: ${w.ERAS[g.tech].name}`, 8, 252, C.text, 11); text(cx, 'mury', 8, 272, C.dim, 11); bar(cx, 52, 268, 112, 8, s.hp / w.walls(S, s.own), w.GODS[g.id].col);
  } else { text(cx, 'wolna ziemia', 8, 230, C.text, 13); text(cx, `ruda: ${['', 'mało', 'średnio', 'dużo'][s.ore]}`, 8, 252, C.dim, 11); }
  if (my) text(cx, `twoje wojsko: ${Math.ceil(my.n)}`, 8, 292, w.GODS[G.id].col, 11);
  if (S.gods.length > 2 && foe) { fit(cx, A.note || (ally ? 'wojsko wysłane tutaj pomoże w obronie' : 'atak: twój gród, wojsko, ten sektor'), 8, 311, 304, A.note ? C.gold : C.dim, 11); return; }
  wrap(cx, A.note || (foe ? 'wybierz swój gród, naciśnij wojsko i wskaż ten sektor' : 'wyślij tu kilka osób, a założą gród'), 8, 316, 300, A.note ? C.gold : C.dim, 11);
}

// Przyciski: sektory mapy też nimi są, więc krzyżak chodzi po wszystkim.
export function buttons(A) {
  const S = A.S, s = S.sec[A.sel], G = S.gods[S.me], D = w.GODS[G.id], out = S.sec.map((q, i) => { const [x, y] = at(q); return { k: 's' + i, x, y, w: CW, h: CH, bare: true, fn: () => A.tap(i) }; });
  const add = (k, x, y, bw, h, t, fn, o = {}) => out.push({ k, x, y, w: bw, h, t, fn, ...o });
  if (A.mode) {
    const f = num(s.free);
    add('mniej', 8, 258, 56, 38, '-', () => A.count(-1), { rep: true, size: 18, off: A.n <= 1 }); add('wiecej', 72, 258, 56, 38, '+', () => A.count(1), { rep: true, size: 18, off: A.n >= f });
    add('pol', 136, 258, 84, 38, 'połowa', () => A.count(Math.max(1, f >> 1) - A.n), { off: f < 1 }); add('all', 228, 258, 84, 38, 'wszyscy', () => A.count(f - A.n), { off: f < 1 });
    add('anuluj', 8, 361, 304, 36, 'anuluj', () => A.cancel()); return out;
  }
  if (s.own === S.me) w.JOBS.forEach((j, i) => {
    const y = 254 + i * 36; add('m' + i, 166, y, 48, 33, '-', () => A.job(j, -1), { rep: true, size: 18, off: s[j] < 1 }); add('p' + i, 262, y, 50, 33, '+', () => A.job(j, 1), { rep: true, size: 18, off: s.free < 1 });
  });
  if (s.own === S.me) add('wojsko', 8, 363, 148, 34, 'wojsko', () => A.army(), { off: s.free < 1 });
  else if (s.arm.some(a => a.g === S.me)) add('odwrot', 8, 363, 148, 34, 'odwrót', () => A.back(), { off: !w.mine(S, S.me).length });
  if (s.own > 0 && S.gods.length > 2) {
    const why = blocked(S, s.own), offer = !why && S.offer?.g === s.own, G2 = S.gods[s.own];
    const label = { sami: 'zostało was dwóch, bez sojuszy', jest: 'zerwij sojusz', mam: 'masz już sojusznika', ma: 'ma już sojusznika', uraz: 'nie wybaczy ci zdrady', czeka: `namyśla się jeszcze ${Math.ceil(G2.ask - S.t)} s` }[why] ?? (offer ? 'przyjmij sojusz' : 'zaproponuj sojusz');
    add('pakt', 8, 324, 304, 34, label, () => why ? A.breakUp(s.own) : A.pact(s.own), { off: !!why && why !== 'jest', hot: offer, col: why === 'jest' ? C.red : C.teal });
  }
  add('cud', 164, 363, 148, 34, D.cud, () => A.cud(), { off: G.faith < w.FAITH, hot: G.faith >= w.FAITH }); return out;
}

export function draw(A, cx) {
  const S = A.S, t = A.t; rect(cx, 0, 0, 320, 400, SEA);
  for (let i = 0; i < 26; i++) rect(cx, (i * 71 + t * 3) % 330 - 10, 38 + (i * 43) % 174, 7, 1, '#2f6680');
  S.sec.forEach((s, i) => land(cx, S, s, i, t)); S.sec.forEach(s => sector(cx, S, s, t)); for (const m of S.march) marching(cx, S, m, t);
  if (S.t > w.DUSK) rect(cx, 0, 32, 320, 184, `rgba(40,20,70,${(0.35 * (1 - w.fade(S))).toFixed(3)})`);
  if (w.season(S) === 3) for (let i = 0; i < 40; i++) rect(cx, (i * 53 + Math.sin(t + i) * 6 + 320) % 320, 34 + (i * 37 + t * 22) % 180, 2, 2, '#ffffffb0');
  for (const f of A.fx) {
    const k = f.t / f.max; if (f.i < 0) continue; const [x, y] = mid(S.sec[f.i]);
    for (let i = 0; i < 12; i++) { const a = i * 0.524; rect(cx, x + Math.cos(a) * k * 34, y + Math.sin(a) * k * 24 - (1 - k) * 4, 3 * (1 - k) + 1, 3 * (1 - k) + 1, f.c); }
    if (f.bolt && k < 0.5) [[0, 0], [5, 8], [-2, 16], [4, 24]].forEach(([a, b]) => rect(cx, x + a - 2, y - 28 + b, 4, 9, '#fff2b0'));
  }
  const [x, y] = at(S.sec[A.sel]); cx.strokeStyle = A.mode ? C.gold : C.text; cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, CW - 2, CH - 2);
  if (A.talk) speech(cx, S, A.talk);
  top(A, cx); panel(A, cx);
}
