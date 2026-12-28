// Zasady Wyraju: jedna wyspa, sektory, grody, praca, marsze, oblężenia, cuda i rywale. Bez rysowania; stan S to czysty JSON.
import { CHARS, alive, hostile, pact, betray, tick, court, valid as talks } from './sojusze.js';

export const COLS = 4, ROWS = 3, LAND = 8, YEAR = 48, FAITH = 110, KEEP = 2;
export const GODS = [
  { name: 'Perun', col: '#ff6b57', cud: 'piorun', info: 'kruszy mury i wojsko wroga', aim: true },
  { name: 'Mokosz', col: '#7fd069', cud: 'urodzaj', info: 'czworo nowych ludzi w każdym grodzie' },
  { name: 'Weles', col: '#c58bf2', cud: 'zew', info: 'zwabia ludzi z grodu wroga', aim: true },
  { name: 'Swaróg', col: '#f2b84b', cud: 'żar', info: '24 sztuki najlepszej broni' },
];
// cost: osobosekundy badań do tej epoki, make: osobosekundy na sztukę broni, pow: siła człowieka z tą bronią.
export const ERAS = [
  { name: 'kamień', arm: 'maczugi', cost: 0, make: 7, pow: 2 }, { name: 'brąz', arm: 'włócznie', cost: 110, make: 9, pow: 3 },
  { name: 'żelazo', arm: 'miecze', cost: 260, make: 12, pow: 4.4 }, { name: 'stal', arm: 'kusze', cost: 480, make: 16, pow: 6.2 },
  { name: 'proch', arm: 'armaty', cost: 800, make: 22, pow: 9 },
];
export const SEASONS = [['wiosna', 1.6], ['lato', 1], ['jesień', 0.8], ['zima', 0.2]];
export const JOBS = ['nauka', 'kuznia', 'modly'];
// Specjalizacja to cecha ziemi: praca, do której miejsce się nadaje, idzie w nim o połowę szybciej. Ziemia startowa jej nie ma.
export const BONUS = 1.5, SPEC = { nauka: 'kamienny krąg', kuznia: 'bogata ruda', modly: 'święty gaj' };
const TOUGH = 2.2, HIT = 0.1, STEP = 3.5;
const AI = [{ every: 4, grow: 0.8, work: 0.7, nerve: 1.7 }, { every: 2.4, grow: 1, work: 1, nerve: 1.3 }, { every: 1.8, grow: 1.1, work: 1.12, nerve: 1.2 }];

const rnd = n => Math.random() * n | 0, sum = a => a.reduce((x, y) => x + y, 0);
export const season = S => (S.t % YEAR) / (YEAR / 4) | 0;
export const cap = (S, g) => 16 + S.gods[g].tech * 4;
// Po ośmiu minutach zapada zmierzch: obrona wszystkich słabnie, a o nocy wygrywa bóg z największą liczbą grodów (przy remisie z większą liczbą ludzi).
export const DUSK = 480, NIGHT = 840;
export const leader = S => S.gods.map((_, g) => g).sort((a, b) => mine(S, b).length - mine(S, a).length || total(S, b) - total(S, a))[0];
export const fade = S => Math.max(0.2, 1 - Math.max(0, S.t - DUSK) / 240);
export const walls = (S, g) => (40 + S.gods[g].tech * 25) * fade(S);
export const people = s => s.free + s.nauka + s.kuznia + s.modly;
export const power = a => a.n + sum(a.w.map((k, i) => k * (ERAS[i].pow - 1)));
export const guard = (S, s) => (1.5 + people(s) * 0.35 * ERAS[S.gods[s.own].tech].pow) * fade(S);
export const last = G => G.tech === ERAS.length - 1;
export const rate = (s, j) => s.spec === j ? BONUS : 1;
export const output = (S, g, j) => sum(mine(S, g).map(s => s[j] * rate(s, j)));
export const mine = (S, g) => S.sec.filter(s => s.own === g);
export const siege = (S, s) => s.own >= 0 && s.arm.some(a => hostile(S, a.g, s.own));
export const brawl = (S, s) => siege(S, s) || s.arm.some(a => s.arm.some(b => hostile(S, a.g, b.g)));
export const total = (S, g) => sum(mine(S, g).map(people)) + sum(S.sec.flatMap(s => s.arm).concat(S.march).filter(a => a.g === g).map(a => a.n));
export const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

// Najkrótsza droga lądem, bez sektora startowego.
export function path(S, a, b) {
  const from = { [a]: -1 }, q = [a];
  for (let i = 0; i < q.length && !(b in from); i++) S.sec.forEach((s, j) => { if (!(j in from) && near(S.sec[q[i]], s)) { from[j] = q[i]; q.push(j); } });
  const out = []; for (let j = b; j !== a && j !== undefined; j = from[j]) out.unshift(j);
  return out;
}

export function newIsle({ lvl = 1, god = 0, rivals = 1, foes = [], tech = 0, land = LAND, men = 10, foeMen = 10, str = 1 } = {}) {
  const cells = [[rnd(COLS), rnd(ROWS)]];
  while (cells.length < land) {                                     // dokładamy sąsiadów, więc ląd jest zawsze spójny
    const [x, y] = cells[rnd(cells.length)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][rnd(4)], a = x + dx, b = y + dy;
    if (a >= 0 && b >= 0 && a < COLS && b < ROWS && !cells.some(c => c[0] === a && c[1] === b)) cells.push([a, b]);
  }
  cells.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const sec = cells.map(([x, y]) => ({ x, y, own: -1, hp: 0, free: 0, nauka: 0, kuznia: 0, modly: 0, spec: '', arm: [] }));
  const S = { lvl, str, me: 0, t: 0, pts: 0, end: '', sec, march: [], gods: [], pacts: [], offer: null, hush: 0 };
  const others = GODS.map((_, i) => i).filter(i => i !== god).sort(() => Math.random() - 0.5).sort((a, b) => (foes.indexOf(a) + 9) % 9 - (foes.indexOf(b) + 9) % 9);
  for (let g = 0; g <= rivals; g++) S.gods.push({ id: g ? others[g - 1] : god, tech, res: 0, faith: 0, made: 0, arms: ERAS.map(() => 0), next: 2 + g, ask: 0, grudge: false, out: false });
  // Bogowie zaczynają możliwie daleko od siebie, na takiej samej ziemi.
  let used = [], best = -1;
  sec.forEach((_, a) => sec.forEach((_, b) => { const d = path(S, a, b).length + Math.random() * 0.5; if (a !== b && d > best) { best = d; used = [a, b]; } }));
  while (used.length <= rivals) used.push(sec.map((_, i) => i).filter(i => !used.includes(i)).sort((a, b) => Math.min(...used.map(u => path(S, b, u).length)) - Math.min(...used.map(u => path(S, a, u).length)))[0]);
  used.slice(0, rivals + 1).forEach((i, g) => Object.assign(sec[i], { own: g, free: g ? foeMen : men, hp: walls(S, g) }));
  // Reszta ziemi dostaje specjalizacje po równo, więc każda jest na każdej wyspie.
  sec.filter(s => s.own < 0).map(s => [Math.random(), s]).sort((a, b) => a[0] - b[0]).forEach(([, s], i) => { s.spec = JOBS[i % 3]; });
  return S;
}

export function assign(s, job, d) {
  d = d > 0 ? Math.min(d, Math.floor(s.free)) : Math.max(d, -s[job]);
  if (!d) return false; s[job] += d; s.free -= d; return true;
}
// Wojsko bierze najlepszą broń ze zbrojowni, reszta idzie z gołymi rękami.
export function draft(G, n) { const w = ERAS.map(() => 0); for (let k = ERAS.length - 1; k >= 0; k--) { w[k] = Math.min(n, Math.floor(G.arms[k])); n -= w[k]; } return w; }
export function send(S, i, j, n) {
  const s = S.sec[i], G = S.gods[s.own]; n = Math.min(n, Math.floor(s.free));
  if (i === j || n < 1) return false;
  const w = draft(G, n); w.forEach((m, k) => { G.arms[k] -= m; });
  s.free -= n; S.march.push({ g: s.own, n, w, at: i, path: path(S, i, j), k: 0 }); return true;
}
export function retreat(S, i, g) {
  const s = S.sec[i], a = s.arm.find(q => q.g === g), home = S.sec.map((_, j) => j).filter(j => j !== i && S.sec[j].own === g).sort((x, y) => path(S, i, x).length - path(S, i, y).length)[0];
  if (!a || home === undefined) return false;
  s.arm = s.arm.filter(q => q !== a); S.march.push({ ...a, at: i, path: path(S, i, home), k: 0 }); return true;
}
export const target = (S, g, i) => { const s = S.sec[i]; return !!s && ((s.own >= 0 && hostile(S, s.own, g)) || (S.gods[g].id !== 2 && s.arm.some(a => hostile(S, a.g, g)))); };
export function miracle(S, g, i, ev = []) {
  const G = S.gods[g], D = GODS[G.id], s = S.sec[i];
  if (G.faith < FAITH || (D.aim && !target(S, g, i))) return false;
  if (G.id === 0) { if (s.own >= 0 && hostile(S, s.own, g)) { s.hp = Math.max(1, s.hp - walls(S, s.own) * 0.5); bleed(s, people(s) * 0.15); } for (const a of s.arm) if (hostile(S, a.g, g)) lose(a, a.n * 0.5); }
  else if (G.id === 1) for (const q of mine(S, g)) q.free += 4;
  else if (G.id === 2) { const n = Math.floor(people(s) * 0.4), home = mine(S, g).sort((a, b) => people(a) - people(b))[0]; if (!home) return false; bleed(s, n); home.free += n; }
  else G.arms[G.tech] += 24;
  G.faith = 0; ev.push({ k: 'cud', g, i: D.aim ? i : -1 }); return true;
}

function lose(a, n) { const k = Math.max(0, 1 - n / a.n); a.n *= k; a.w = a.w.map(v => v * k); }
// Najpierw giną wolni, potem ludzie przy pracy.
function bleed(s, n) { const f = Math.min(s.free, n); s.free -= f; n -= f; for (const j of JOBS) { const d = Math.min(s[j], Math.ceil(n - 1e-9)); if (n > 0 && d) { s[j] -= d; s.free += Math.max(0, d - n); n -= d; } } }
function settle(S, s, a, extra = 0) {
  Object.assign(s, { own: a.g, free: a.n + extra, nauka: 0, kuznia: 0, modly: 0 }); s.hp = walls(S, a.g) * 0.3; s.arm = s.arm.filter(q => q !== a); a.w.forEach((v, i) => { S.gods[a.g].arms[i] += v; });
}
const gain = (S, g, n) => { if (g === S.me) S.pts += n; };

function fight(S, i, dt, ev) {
  const s = S.sec[i], P = s.arm.map(a => ({ g: a.g, a, pow: power(a) })); if (s.own >= 0) P.push({ g: s.own, pow: guard(S, s) });
  if (P.some(p => P.some(q => hostile(S, p.g, q.g)))) {
    for (const p of P) { const foes = P.filter(q => hostile(S, q.g, p.g)), d = p.pow * HIT * dt / foes.length; for (const f of foes) { if (f.a) lose(f.a, d / TOUGH); else { s.hp -= d; bleed(s, d * 0.08); } } }
    s.arm = s.arm.filter(a => a.n >= 0.5);
    const top = s.arm.filter(a => s.own < 0 || hostile(S, a.g, s.own)).sort((a, b) => power(b) - power(a))[0];
    if (s.own >= 0 && top && (s.hp <= 0 || people(s) < 0.5)) { const old = s.own, keep = people(s) * 0.3; settle(S, s, top, keep); gain(S, s.own, 20); ev.push({ k: 'fall', i, g: s.own, old }); }
  } else if (s.own < 0 && s.arm.length) { settle(S, s, s.arm.slice().sort((a, b) => b.n - a.n)[0]); gain(S, s.own, 5); ev.push({ k: 'found', i, g: s.own }); }
}

function think(S, g, ev) {
  const L = AI[S.lvl], G = S.gods[g], X = CHARS[G.id], ids = S.sec.map((_, i) => i), own = ids.filter(i => S.sec[i].own === g), full = cap(S, g);
  for (const i of own) {
    const s = S.sec[i], all = Math.floor(people(s)), w = all < full * 0.55 ? Math.min(3, all - 4) : Math.floor(all * 0.6), n = Math.max(0, w), end = last(G), lab = end ? 0 : X.lab, forge = end ? 0.7 : X.forge;
    // Gród z premią robi głównie to, do czego się nadaje, a resztę dzieli po staremu.
    const part = (j, v) => !s.spec || (end && s.spec === 'nauka') ? v : v * 0.5 + (s.spec === j ? 0.5 : 0);
    for (const j of JOBS) assign(s, j, -99);
    assign(s, 'nauka', Math.ceil(n * part('nauka', lab))); assign(s, 'kuznia', Math.min(n - s.nauka, Math.ceil(n * part('kuznia', forge)))); assign(s, 'modly', n - s.nauka - s.kuznia);
  }
  court(S, g, ev);
  for (const i of ids) if (S.sec[i].own >= 0 && pact(S, g, S.sec[i].own) && !siege(S, S.sec[i])) retreat(S, i, g);   // u sojusznika nie zostaje dłużej, niż trzeba
  if (G.faith >= FAITH) miracle(S, g, ids.filter(i => target(S, g, i)).sort((a, b) => people(S.sec[b]) - people(S.sec[a]))[0] ?? -1, ev);
  const calm = own.filter(i => !siege(S, S.sec[i])), call = (i, n) => { const s = S.sec[i]; for (const j of JOBS) if (s.free < n) assign(s, j, -99); return n; };
  // Osadnicy do najbliższej wolnej ziemi.
  for (const i of calm) {
    if (people(S.sec[i]) < 10) continue;
    const j = ids.filter(j => S.sec[j].own < 0 && !S.sec[j].arm.length && !S.march.some(m => m.g === g && m.path.at(-1) === j)).sort((a, b) => path(S, i, a).length - path(S, i, b).length)[0];
    if (j !== undefined) { send(S, i, j, call(i, 4)); return; }
  }
  // Atak wspólny, gdy rachunek się zgadza. Z czasem rywal robi się coraz śmielszy.
  if (S.march.some(m => m.g === g && S.sec[m.path.at(-1)].own !== g)) return;
  const from = calm.filter(i => people(S.sec[i]) > full * 0.6), n = sum(from.map(i => Math.floor(people(S.sec[i]) - 4)));
  if (!from.length) return;
  const pow = power({ n, w: draft(G, n) });
  const need = s => (s.own >= 0 ? guard(S, s) * s.hp : 0) + sum(s.arm.filter(a => hostile(S, a.g, g)).map(a => power(a) * a.n * TOUGH));
  // Zdradliwy bóg liczy też grody sojusznika, gdy pakt trochę już potrwał.
  const prey = o => { const p = o >= 0 && o !== g && pact(S, g, o); return o >= 0 && o !== g && (!p || (X.betray && p.t < 40)); };
  const j = ids.filter(i => prey(S.sec[i].own)).sort((a, b) => need(S.sec[a]) - need(S.sec[b]))[0]; if (j === undefined) return;
  const ally = pact(S, g, S.sec[j].own);
  if (pow * n * TOUGH / 2 > need(S.sec[j]) * Math.max(0.6, L.nerve * X.nerve - S.t / 500) * (ally ? 1.3 : 1)) { if (ally) betray(S, g, S.sec[j].own, ev); for (const i of from) send(S, i, j, call(i, Math.floor(people(S.sec[i]) - 4))); }
}

export function step(S, dt) {
  const ev = []; if (S.end) return ev;
  // Grody żywią też wojsko w polu: bez wspólnej granicy marsze mnożyłyby ludzi bez końca.
  const full = S.gods.map((_, g) => total(S, g) >= mine(S, g).length * cap(S, g));
  const was = season(S); S.t += dt; const now = season(S); if (now !== was) ev.push({ k: 'pora', n: now });
  if (S.t >= DUSK && S.t - dt < DUSK) ev.push({ k: 'zmierzch' });
  S.sec.forEach((s, i) => {
    if (s.own >= 0) {
      const G = S.gods[s.own], L = s.own === S.me ? { grow: 1, work: 1 } : { grow: AI[S.lvl].grow * S.str, work: AI[S.lvl].work * S.str }, all = people(s), max = walls(S, s.own), busy = siege(S, s);
      if (!busy && !full[s.own] && s.free >= 1 && all < cap(S, s.own)) s.free += Math.min(0.055 * s.free * SEASONS[now][1] * L.grow * (1.1 - all / cap(S, s.own)) * dt, cap(S, s.own) - all);
      if (!busy) s.hp = Math.min(max, s.hp + (0.4 + s.free * 0.12) * dt);
      if (last(G)) { s.free += s.nauka; s.nauka = 0; }                // nie ma już czego badać
      else { G.res += s.nauka * rate(s, 'nauka') * L.work * dt; if (G.res >= ERAS[G.tech + 1].cost) { G.res = 0; G.tech++; G.made = 0; gain(S, s.own, 10); ev.push({ k: 'epoka', g: s.own }); } }
      G.made += s.kuznia * rate(s, 'kuznia') * L.work * dt; if (G.made >= ERAS[G.tech].make) { G.made -= ERAS[G.tech].make; G.arms[G.tech]++; if (s.own === S.me) ev.push({ k: 'bron', i }); }
      const f = G.faith; G.faith = Math.min(FAITH, f + s.modly * rate(s, 'modly') * L.work * dt); if (f < FAITH && G.faith >= FAITH && s.own === S.me) ev.push({ k: 'wiara' });
    }
    if (s.arm.length) fight(S, i, dt, ev);
  });
  for (const m of S.march) {
    m.k += dt / STEP / (now === 3 ? 1.4 : 1); if (m.k < 1) continue;
    m.k -= 1; m.at = m.path.shift(); if (m.path.length) continue;
    m.done = true; const s = S.sec[m.at];
    if (s.own === m.g) { s.free += m.n; m.w.forEach((v, i) => { S.gods[m.g].arms[i] += v; }); }
    else { const a = s.arm.find(q => q.g === m.g); if (a) { a.n += m.n; a.w = a.w.map((v, i) => v + m.w[i]); } else s.arm.push({ g: m.g, n: m.n, w: m.w }); if (s.own >= 0 && hostile(S, s.own, m.g)) ev.push({ k: 'bitwa', i: m.at, g: m.g }); }
  }
  S.march = S.march.filter(m => !m.done);
  S.gods.forEach((G, g) => { if (g !== S.me && (G.next -= dt) <= 0) { G.next = AI[S.lvl].every; const k = S.march.length; think(S, g, ev); if (S.march.slice(k).some(m => S.sec[m.path.at(-1)].own === S.me && hostile(S, g, S.me))) ev.push({ k: 'alarm', g, i: S.march.at(-1).path.at(-1) }); } });
  tick(S, dt, ev);
  const night = S.t >= NIGHT, best = night && leader(S) === S.me;
  if (!alive(S, S.me) || (night && !best)) S.end = 'lost';
  else if (best || !S.gods.some((_, g) => g !== S.me && alive(S, g))) { S.end = 'won'; S.pts = Math.round((S.pts + 100 + Math.max(0, 900 - S.t) / 5 + total(S, S.me) / 2) * (1 + S.lvl * 0.5) * (1 + (S.gods.length - 2) * 0.25)); }
  return ev;
}

// Wczytany zapis: odrzucamy wszystko, czego zasady by nie zniosły.
export function valid(S) {
  const num = (...a) => a.every(v => Number.isFinite(v) && v >= 0), arr = a => Array.isArray(a) && a.length === ERAS.length && num(...a);
  if (!S || S.end || S.me !== 0 || !AI[S.lvl] || !num(S.t, S.pts, S.str) || ![S.sec, S.march, S.gods].every(Array.isArray) || S.sec.length < 2 || S.gods.length < 2) return false;
  const g = v => Number.isInteger(v) && v >= 0 && v < S.gods.length, army = a => g(a?.g) && num(a.n) && a.n > 0 && arr(a.w);
  return S.gods.every(G => GODS[G?.id] && ERAS[G.tech] && num(G.res, G.faith, G.made) && Number.isFinite(G.next) && arr(G.arms)) && talks(S)
    && S.sec.every(s => s && num(s.x, s.y, s.hp, s.free, s.nauka, s.kuznia, s.modly) && (s.spec === '' || JOBS.includes(s.spec)) && s.x < COLS && s.y < ROWS && (s.own === -1 || g(s.own)) && Array.isArray(s.arm) && s.arm.every(army))
    && S.march.every(m => army(m) && S.sec[m.at] && num(m.k) && Array.isArray(m.path) && m.path.length && m.path.every(i => S.sec[i]));
}
