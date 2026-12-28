// Ekran Wyraju w jednostkach 320×400: u góry epoka i pora roku, w środku wyspa, na dole panel sektora z przyciskami.
import { C, rect, text, fit, wrap, bar } from '../rubiez/ui.js';
import { man, troop, width, fort, mark, icon } from './rysunki.js';
import * as w from './wyspa.js';
import { ISLES } from './kampania.js';
import { CHARS, pact, bound, blocked } from './sojusze.js';

export const MX = 4, MY = 36, CW = 78, CH = 59;
const SEA = '#1d4a63', GRASS = [['#5d9a4a', '#6dae55'], ['#6f9c42', '#82b04c'], ['#95823c', '#a99347'], ['#b9c6cf', '#d3dde3']];
const JOB = { nauka: 'badania', kuznia: 'kuźnia', modly: 'modły' };
const at = s => [MX + s.x * CW, MY + s.y * CH], mid = s => [MX + s.x * CW + CW / 2, MY + s.y * CH + CH / 2];
const col = (S, g) => w.GODS[S.gods[g].id].col, num = v => Math.floor(v + 1e-6);
export const arms = G => G.arms.reduce((a, b) => a + Math.floor(b), 0);

function land(cx, S, s, i, t) {
  const [x, y] = at(s), pal = GRASS[w.season(S)], has = (dx, dy) => S.sec.some(q => q.x === s.x + dx && q.y === s.y + dy);
  rect(cx, x, y, CW, CH, pal[0]);
  for (let k = 0; k < 9; k++) rect(cx, x + 5 + (k * 29 + i * 17) % (CW - 12), y + 5 + (k * 23 + i * 11) % (CH - 10), 3, 1, pal[1]);
  // Brzeg tylko tam, gdzie obok jest morze.
  const foam = 1 + Math.sin(t * 1.5 + i) * 0.7;
  if (!has(-1, 0)) { rect(cx, x, y, 3, CH, '#d9c58a'); rect(cx, x - foam, y, foam, CH, '#8fc3cf'); } if (!has(1, 0)) { rect(cx, x + CW - 3, y, 3, CH, '#d9c58a'); rect(cx, x + CW, y, foam, CH, '#8fc3cf'); }
  if (!has(0, -1)) { rect(cx, x, y, CW, 3, '#d9c58a'); rect(cx, x, y - foam, CW, foam, '#8fc3cf'); } if (!has(0, 1)) { rect(cx, x, y + CH - 4, CW, 4, '#b39c62'); rect(cx, x, y + CH, CW, foam, '#8fc3cf'); }
  if (has(1, 0)) for (let k = 4; k < CH; k += 8) rect(cx, x + CW - 1, y + k, 1, 4, '#0a0d1855'); if (has(0, 1)) for (let k = 4; k < CW; k += 8) rect(cx, x + k, y + CH - 1, 4, 1, '#0a0d1855');
  if (!s.arm.length) mark(cx, s.spec, x + 5, y + CH - 19);          // wojsko staje na tym miejscu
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
function sector(cx, S, s, t, up) {
  const [x, y] = at(s), [mx, my] = mid(s);
  if (s.own >= 0) {
    const c = col(S, s.own), n = num(w.people(s)), era = S.gods[s.own].tech; fort(cx, mx - 4, my + 8, era, c, s.hp / w.walls(S, s.own), up[s.own]);
    for (let k = 0; k < Math.min(s.arm.length ? 2 : 5, Math.ceil(s.free / 4)); k++) man(cx, s.arm.length ? x + 60 + k * 9 : x + 34 + k * 8, y + CH - 12 + (Math.sin(t * 3 + k * 2) > 0 ? 1 : 0), c, era, w.siege(S, s) ? Math.min(era, 3) : -1);
    rect(cx, x + CW - 23, y + 4, 19, 12, '#0a0d18c0'); text(cx, n, x + CW - 13, y + 10, c, 10, 'center');
    if (pact(S, S.me, s.own)) shield(cx, x + CW - 34, y + 5);
    if (S.offer?.g === s.own && t * 2 % 2 < 1.4) { rect(cx, x + CW - 37, y + 3, 12, 11, '#e3e8d6'); rect(cx, x + CW - 29, y + 14, 3, 2, '#e3e8d6'); rect(cx, x + CW - 32, y + 5, 2, 4, C.dark); rect(cx, x + CW - 32, y + 10, 2, 2, C.dark); }
  }
  s.arm.forEach((a, j) => {
    troop(cx, a, x + 5, y + CH - 14 - j * 13, col(S, a.g), t);
    rect(cx, x + 4, y + 4 + j * 12, 19, 12, '#0a0d18c0'); text(cx, Math.ceil(a.n), x + 13, y + 10 + j * 12, col(S, a.g), 10, 'center');
  });
  if (w.brawl(S, s)) for (let k = 0; k < 4; k++) { const p = (t * 1.7 + k * 0.27) % 1; rect(cx, mx - 20 + k * 11 + p * 6, my + 8 - p * 16, 2, 2, k % 2 ? '#ffcf5a' : '#e3e8d6'); }
}
function marching(cx, S, m, t) {
  const [ax, ay] = mid(S.sec[m.at]), [bx, by] = mid(S.sec[m.path[0]]), x = ax + (bx - ax) * m.k, y = ay + (by - ay) * m.k + 8, c = col(S, m.g);
  troop(cx, m, x - width(m) / 2, y, c, t);
  rect(cx, x - 9, y - 19, 19, 11, '#0a0d18c0'); text(cx, Math.ceil(m.n), x, y - 13, c, 9, 'center');
}

// Uzbrojenie: ikona i liczba dla każdego rodzaju, od najlepszego. rest to ludzie z gołymi rękami.
function kit(cx, arr, x, y, rest = 0) {
  for (let k = arr.length - 1; k >= 0; k--) { const n = Math.round(arr[k]); if (n < 1) continue; icon(cx, k, x, y - 6); text(cx, n, x + 15, y, C.text, 11); x += 24 + String(n).length * 7; }
  if (rest >= 1) { man(cx, x + 3, y - 3, C.dim); text(cx, Math.round(rest), x + 11, y, C.dim, 11); }
}
// Nowa epoka gracza: tabliczka z nową bronią nad mapą.
function banner(cx, S, left) {
  const k = S.gods[S.me].tech, E = w.ERAS[k], y = 36 - Math.max(0, left - 3.7) * 150; cx.save(); cx.beginPath(); cx.rect(0, 32, 320, 184); cx.clip();
  rect(cx, 52, y, 216, 44, '#0a0d18e8'); rect(cx, 52, y, 216, 2, C.gold); rect(cx, 52, y + 42, 216, 2, C.gold); icon(cx, k, 62, y + 4, 3);
  text(cx, 'nowa epoka', 110, y + 13, C.dim, 10); text(cx, `${E.name}: ${E.arm}`, 110, y + 29, C.gold, 14); cx.restore();
}

function top(A, cx) {
  const S = A.S, G = S.gods[S.me], D = w.GODS[G.id], next = w.ERAS[G.tech + 1], s = w.season(S);
  rect(cx, 0, 0, 320, 32, C.panel);
  text(cx, D.name, 8, 10, D.col, 12); text(cx, S.t > w.DUSK ? `noc za ${Math.max(0, Math.ceil(w.NIGHT - S.t))} s` : `${A.C.n + 1}/${ISLES.length} ${w.SEASONS[s][0]}`, 160, 10, S.t > w.DUSK ? C.gold : s === 3 ? '#b9d8ea' : C.text, 10, 'center'); { const n = arms(G), best = G.arms.findLastIndex(v => v >= 1); text(cx, n, 312, 10, C.gold, 12, 'right'); icon(cx, best < 0 ? G.tech : best, 296 - String(n).length * 8, 4); }
  text(cx, w.ERAS[G.tech].name, 8, 24, C.dim, 9); bar(cx, 62, 19, 92, 5, next ? G.res / next.cost : 1, C.teal); w.ERAS.forEach((_, i) => rect(cx, 62 + i * 19, 27, 16, 2, i <= G.tech ? C.gold : C.line));
  text(cx, D.cud, 218, 24, G.faith >= w.FAITH ? C.gold : C.dim, 9, 'right'); bar(cx, 224, 21, 88, 5, G.faith / w.FAITH, D.col);
}
function panel(A, cx) {
  const S = A.S, s = S.sec[A.sel], G = S.gods[S.me], secs = (left, work) => work ? `za ${Math.max(1, Math.ceil(left / work))} s` : 'nikt nie pracuje';
  rect(cx, 0, 216, 320, 184, C.bg); rect(cx, 0, 216, 320, 1, C.line);
  if (A.mode) {
    text(cx, `wyślij ludzi: ${A.n}`, 8, 230, C.gold, 14);
    const out = w.draft(G, A.n); text(cx, `zostanie ${num(s.free) - A.n}`, 312, 230, C.dim, 10, 'right'); kit(cx, out, 8, 247, A.n - out.reduce((a, b) => a + b, 0));
    text(cx, 'dotknij celu na mapie', 160, 347, C.text, 12, 'center'); return;
  }
  if (s.own === S.me) {
    const busy = w.siege(S, s); text(cx, busy ? 'oblężenie!' : 'twój gród', 8, 229, busy ? C.red : C.text, 12);
    text(cx, `wolni ${num(s.free)}  razem ${num(w.people(s))}/${w.cap(S, S.me)}`, 312, 229, C.text, 11, 'right');
    fit(cx, A.note || (s.spec ? `${w.SPEC[s.spec]}: ${JOB[s.spec]} +50%` : 'wolni się mnożą, reszta pracuje'), 8, 244, 304, A.note ? C.gold : C.dim, 10);
    const next = w.ERAS[G.tech + 1], all = j => w.output(S, S.me, j);
    const info = { nauka: next ? `${next.name}: ${secs(next.cost - G.res, all('nauka'))}` : 'wszystko odkryte, badacze wolni', kuznia: `${w.ERAS[G.tech].arm}: ${secs(w.ERAS[G.tech].make - G.made, all('kuznia'))}`, modly: G.faith >= w.FAITH ? 'cud gotowy' : `${w.GODS[G.id].cud}: ${secs(w.FAITH - G.faith, all('modly'))}` };
    w.JOBS.forEach((j, i) => { const y = 254 + i * 36; text(cx, JOB[j], 8, y + 11, C.text, 12); if (s.spec === j && !(j === 'nauka' && !next)) text(cx, '+50%', 66, y + 11, C.teal, 11); if (j === 'kuznia') icon(cx, G.tech, 146, y + 4); fit(cx, info[j], 8, y + 25, 154, C.dim, 9); text(cx, s[j], 238, y + 17, s[j] ? C.gold : C.dim, 15, 'center'); });
    return;
  }
  const foe = s.own >= 0, my = s.arm.find(a => a.g === S.me);
  const ally = foe && pact(S, S.me, s.own);
  if (foe) {
    const g = S.gods[s.own], p = bound(S, s.own), o = p && (p.a === s.own ? p.b : p.a); text(cx, `${ally ? 'sojusznik' : 'gród'}: ${w.GODS[g.id].name}`, 8, 230, w.GODS[g.id].col, 13);
    fit(cx, ally ? `pakt jeszcze ${Math.ceil(ally.t)} s` : p ? `w sojuszu: ${w.GODS[S.gods[o].id].name}` : '', 312, 230, 130, C.teal, 10, 'right'); fit(cx, CHARS[g.id].name, 312, 272, 132, C.dim, 10, 'right');
    text(cx, `ludzi ${num(w.people(s))}, epoka: ${w.ERAS[g.tech].name}`, 8, 252, C.text, 11); text(cx, 'mury', 8, 272, C.dim, 11); bar(cx, 52, 268, 112, 8, s.hp / w.walls(S, s.own), w.GODS[g.id].col);
  } else { text(cx, 'wolna ziemia', 8, 230, C.text, 13); if (s.spec) { mark(cx, s.spec, 8, 244); text(cx, `${w.SPEC[s.spec]}: ${JOB[s.spec]} +50%`, 36, 253, C.teal, 11); } }
  if (foe && s.spec) fit(cx, w.SPEC[s.spec], 312, 252, 100, C.teal, 11, 'right');
  if (my) { text(cx, `twoje wojsko: ${Math.ceil(my.n)}`, 8, 292, w.GODS[G.id].col, 11); kit(cx, my.w, 128, 292, my.n - my.w.reduce((a, b) => a + b, 0)); }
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
    const y = 254 + i * 36; add('m' + i, 166, y, 48, 33, '-', () => A.job(j, -1), { rep: true, size: 18, off: s[j] < 1 }); add('p' + i, 262, y, 50, 33, '+', () => A.job(j, 1), { rep: true, size: 18, off: s.free < 1 || (j === 'nauka' && w.last(G)) });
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
  S.sec.forEach((s, i) => land(cx, S, s, i, t)); S.sec.forEach(s => sector(cx, S, s, t, A.up)); for (const m of S.march) marching(cx, S, m, t);
  if (S.t > w.DUSK) rect(cx, 0, 32, 320, 184, `rgba(40,20,70,${(0.35 * (1 - w.fade(S))).toFixed(3)})`);
  if (w.season(S) === 3) for (let i = 0; i < 40; i++) rect(cx, (i * 53 + Math.sin(t + i) * 6 + 320) % 320, 34 + (i * 37 + t * 22) % 180, 2, 2, '#ffffffb0');
  for (const f of A.fx) {
    const k = f.t / f.max; if (f.i < 0) continue; const [x, y] = mid(S.sec[f.i]);
    for (let i = 0; i < 12; i++) { const a = i * 0.524; rect(cx, x + Math.cos(a) * k * 34, y + Math.sin(a) * k * 24 - (1 - k) * 4, 3 * (1 - k) + 1, 3 * (1 - k) + 1, f.c); }
    if (f.bolt && k < 0.5) [[0, 0], [5, 8], [-2, 16], [4, 24]].forEach(([a, b]) => rect(cx, x + a - 2, y - 28 + b, 4, 9, '#fff2b0'));
  }
  const [x, y] = at(S.sec[A.sel]); cx.strokeStyle = A.mode ? C.gold : C.text; cx.lineWidth = 2; cx.strokeRect(x + 1, y + 1, CW - 2, CH - 2);
  if (A.up.me > 0) banner(cx, S, A.up.me);
  if (A.talk) speech(cx, S, A.talk);
  top(A, cx); panel(A, cx);
}
