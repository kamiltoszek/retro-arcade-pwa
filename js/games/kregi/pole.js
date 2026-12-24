// Bitwa Kręgów: teren, widoczność, ruch, strzały, obcy. Bez rysowania; stan B to czysty JSON.
// Wszystko dzieje się przez kolejkę B.q: step() wykonuje jedną drobną czynność i oddaje zdarzenie do pokazania.
import { W, H, TILE, CLS, FOES, ROUNDS, FOG, LIE, UPHP } from './dane.js';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const int = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.random() * a.length | 0];
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]], ALL = [...DIRS, [1, -1], [1, 1], [-1, 1], [-1, -1]];
export const ix = (x, y) => y * W + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
export const coverAt = (B, x, y) => inside(x, y) ? TILE[B.t[ix(x, y)]].cover ?? 0 : 0;
const wheat = (B, x, y) => B.t[ix(x, y)] === 'w';
export const get = (B, id) => B.units.find(u => u.id === id);
export const mine = B => B.units.filter(u => u.me && !u.dead);
export const foes = B => B.units.filter(u => !u.me && !u.dead);
export const unitAt = (B, x, y) => B.units.find(u => !u.dead && u.x === x && u.y === y);
export const has = (u, k) => !!u.tal?.includes(k);
export const scar = (u, k) => u.scars?.find(s => s.k === k);
export const spec = u => u.me ? CLS[u.kind] : FOES[u.kind];
const solid = (B, x, y) => !inside(x, y) || coverAt(B, x, y) > 0 || B.fire[ix(x, y)] > 0 || B.folk.some(f => !f.st && f.x === x && f.y === y);

/* ---------- widoczność ---------- */
function clear(B, ax, ay, bx, by) {
  if (ix(ax, ay) > ix(bx, by)) [ax, ay, bx, by] = [bx, by, ax, ay];              // stała kolejność: widzę cię = widzisz mnie
  const n = 2 * Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  for (let i = 1; i < n; i++) {
    const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n);
    if ((x !== ax || y !== ay) && (x !== bx || y !== by) && coverAt(B, x, y) > 1) return false;
  }
  return true;
}
// Zza pełnej osłony można się wychylić na wolne pole obok.
function peeks(B, x, y) {
  const r = [[x, y]];
  for (const [dx, dy] of DIRS) if (coverAt(B, x + dx, y + dy) > 1) for (const s of [1, -1]) {
    const px = x + dy * s, py = y + dx * s;
    if (inside(px, py) && !coverAt(B, px, py) && !r.some(p => p[0] === px && p[1] === py)) r.push([px, py]);
  }
  return r;
}
export function line(B, a, b) {
  if (clear(B, a.x, a.y, b.x, b.y)) return true;
  const pb = peeks(B, b.x, b.y);
  return peeks(B, a.x, a.y).some(p => pb.some(q => clear(B, p[0], p[1], q[0], q[1])));
}
export const lit = (B, u) => ALL.some(([dx, dy]) => inside(u.x + dx, u.y + dy) && B.fire[ix(u.x + dx, u.y + dy)] > 0);
export const hidden = (B, u) => wheat(B, u.x, u.y) && !u.shown && !lit(B, u);     // w zbożu widać dopiero z 3 pól
export const range = (B, a) => B.w === 'mgla' ? Math.min(FOG, a.sight) : a.sight;
// Ogień widać z daleka nawet we mgle.
export const sees = (B, a, b) => far(a, b) <= (lit(B, b) ? 14 : hidden(B, b) ? (has(b, 'lek') ? 2 : 3) + (B.w === 'pelnia' ? 2 : 0) : range(B, a)) && line(B, a, b);
export const enemies = (B, u) => u.me ? foes(B) : mine(B);
export const targets = (B, u) => enemies(B, u).filter(e => sees(B, u, e));
export const visible = (B, f) => mine(B).some(s => sees(B, s, f));

/* ---------- osłony i celność ---------- */
export function cover(B, t, from) {
  const d = far(t, from) || 1; let c = 0;
  for (const [dx, dy] of DIRS) if ((dx * (from.x - t.x) + dy * (from.y - t.y)) / d >= 0.5) c = Math.max(c, coverAt(B, t.x + dx, t.y + dy));
  return c;
}
export function chance(B, a, b, bonus = 0) {
  const s = spec(a), d = far(a, b);
  let p = a.aim + s.range(d) + bonus - (has(b, 'uni') ? 10 : 0) + (scar(a, 'zaw')?.foe === b.kind ? 12 : 0) - (scar(a, 'ogn') && lit(B, a) ? 15 : 0);
  if (!s.melee) p -= [0, 20, 36][cover(B, b, a)] * (has(a, 'prz') ? 0.5 : 1) + (wheat(B, b.x, b.y) ? 8 : 0) + (B.w === 'deszcz' ? 5 : 0);
  if (!b.me && !b.on) p += 20;
  return Math.round(Math.max(5, Math.min(95, p)));
}
// Zaskoczony albo odsłonięty cel obrywa mocniej.
export const crit = (B, a, b) => !b.me && !b.on ? 80 : spec(a).melee ? 0 : cover(B, b, a) ? 5 : has(a, 'sla') ? 65 : 35;
// Dodatkowe obrażenia z talentów, zależne od celu.
export const extra = (a, b) => (has(a, 'doj') && far(a, b) <= 2 ? 2 : 0) + (has(a, 'zas') && !b.on ? 2 : 0);

/* ---------- ruch ---------- */
// Zasięg w pół-polach: prosto 2, na ukos 3. Wynik: mapa pole → { c, p: skąd }.
export function reach(B, u, max, ghost = false) {
  const out = new Map([[ix(u.x, u.y), { c: 0, p: -1 }]]), q = Array.from({ length: max + 4 }, () => []); q[0].push(ix(u.x, u.y));
  const stop = (x, y) => { if (solid(B, x, y)) return true; if (ghost) return false; const o = unitAt(B, x, y); return !!o && o !== u && (o.me === u.me || !u.me || visible(B, o)); };
  for (let c = 0; c <= max; c++) for (const i of q[c]) {
    if (out.get(i).c < c) continue;
    const x = i % W, y = i / W | 0;
    for (const [dx, dy] of ALL) {
      const nx = x + dx, ny = y + dy, n = c + (dx && dy ? 3 : 2);
      if (n > max || !inside(nx, ny) || stop(nx, ny) || (dx && dy && (solid(B, nx, y) || solid(B, x, ny)))) continue;
      const j = ix(nx, ny); if (out.has(j) && out.get(j).c <= n) continue;
      out.set(j, { c: n, p: i }); q[n].push(j);
    }
  }
  return out;
}
export function route(r, to) { const p = []; for (let i = to; r.get(i)?.p >= 0; i = r.get(i).p) p.unshift([i % W, i / W | 0]); return p; }

/* ---------- nowa bitwa ---------- */
function flood(B, x, y) { return reach(B, { x, y }, 400, true); }
export function makeField(kind) {
  const t = Array(W * H).fill('.'), B = { t, fire: Array(W * H).fill(0), folk: [], units: [] };
  const put = (x, y, c, over = '.w,') => { if (inside(x, y) && over.includes(t[ix(x, y)])) t[ix(x, y)] = c; };
  for (const [y0, x0] of [[int(1, 3), int(0, 4)], [int(6, 8), int(0, 4)], [int(11, 13), int(0, 5)]]) {
    const w = int(5, 7), h = int(3, 5); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x0 + x, y0 + y, 'w');
  }
  // Krąg wycięty w zbożu: środek zadania.
  const c = { x: int(3, 6), y: int(3, 4) };
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d < 3.3) put(c.x + x, c.y + y, d < 1.2 || d > 2.4 ? ',' : 'w'); }
  if (kind === 'siew') t[ix(c.x, c.y)] = 's';
  // Stodoła z dwoma wejściami.
  const bx = int(0, 1) * 5 + int(0, 1), by = int(8, 11);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (x % 3 === 0 || y % 3 === 0) put(bx + x, by + y, 'm'); else t[ix(bx + x, by + y)] = '.';
  for (const [x, y] of [[int(1, 2), 3], pick([[0, 1], [3, 2], [int(1, 2), 0]])]) t[ix(bx + x, by + y)] = '.';
  for (let i = 0; i < 4; i++) { const x = int(0, 7), y = int(2, 16), n = int(2, 3), v = Math.random() < 0.3, k = pick('ppk'); for (let j = 0; j < n; j++) put(x + (v ? 0 : j), y + (v ? j : 0), k, '.w'); }
  for (let i = 0; i < 17; i++) put(int(0, 9), int(1, 17), pick('bbddkkpt'), '.w');
  for (const x of [1, 4, 7]) put(x + int(0, 1), 16, pick('kpb'));                  // osłony przy starcie
  for (let y = 18; y < H; y++) for (let x = 0; x < W; x++) t[ix(x, y)] = '.';
  // Każde pole musi być dostępne: burzymy przeszkody między odciętymi częściami.
  for (;;) {
    const r = flood(B, 4, 19), cut = []; let any = false;
    for (let i = 0; i < W * H; i++) {
      if (TILE[t[i]].cover) { if (t[i] !== 's') { const x = i % W, y = i / W | 0, n = DIRS.filter(([dx, dy]) => inside(x + dx, y + dy)).map(([dx, dy]) => ix(x + dx, y + dy)); if (n.some(j => r.has(j)) && n.some(j => !r.has(j))) cut.push([i, n.some(j => !r.has(j) && !TILE[t[j]].cover)]); } }
      else if (!r.has(i)) any = true;
    }
    if (!any) break;
    const best = cut.filter(k => k[1]); t[pick(best.length ? best : cut)[0]] = ',';
  }
  B.c = c; return B;
}
function makeFoe(B, kind, x, y, pod, aim) {
  const f = FOES[kind];
  return { id: B.next++, me: false, kind, name: f.name, x, y, hp: f.hp, max: f.hp, aim: f.aim + aim, mob: f.mob * 2, dmg: f.dmg, sight: 8, acts: 0, on: false, pod, cd: 0, watch: false, shown: false, dead: false, stun: 0 };
}
// Liczby żołnierza z klasy, stopnia, talentów, blizn i warsztatu. Z nich korzysta też karta w ekranach.
export function stats(m, up = {}) {
  const c = CLS[m.cls];
  return {
    max: c.hp + (m.rank > 0) + (m.rank > 2) + (up.kam ? 2 : 0) + (has(m, 'twa') ? 3 : 0), aim: c.aim + m.rank * 3 + (up.cel ? 7 : 0) + (up.str ? 4 : 0) + (has(m, 'rek') ? 10 : 0) - (scar(m, 'rec') ? 6 : 0),
    mob: c.mob * 2 - (scar(m, 'kul') ? 2 : 0), dmg: c.dmg.map(d => d + (up.amu ? 1 : 0)), sight: 8 + (up.lat ? 2 : 0) + (up.les ? 1 : 0) + (has(m, 'dal') ? 2 : 0) + (scar(m, 'nie') ? 1 : 0),
    gren: (up.gra ? 2 : 1) + (has(m, 'gra') ? 1 : 0), med: has(m, 'tor') ? 5 : 3,
  };
}
// men: ludzie z kampanii, list: rodzaje obcych, o: { aim, up, w: pogoda }.
export function newBattle(kind, men, list, o = {}) {
  const B = Object.assign(makeField(kind), { kind, next: 1, round: 1, side: 'my', q: [], spores: [], rust: [], end: '', left: kind === 'siew' ? ROUNDS : 0, aim: o.aim ?? 0, w: o.w ?? '', saved: 0, pts: 0 }), up = o.up ?? {};
  men.forEach((m, i) => {
    const s = stats(m, up);
    B.units.push({ id: B.next++, me: true, man: m.id, kind: m.cls, name: m.n, rank: m.rank, x: 2 + i * 2, y: 18 + i % 2, hp: s.max, ...s,
      tal: m.tal ?? [], scars: m.scars ?? [], acts: 2, cd: 0, kills: 0, watch: false, shown: false, dead: false, stun: 0 });
  });
  // Odstęp między ludźmi maleje z każdą próbą, bo na ciasnym polu czwarta osoba mogłaby się nie zmieścić.
  if (kind === 'lud') for (let gap = 3; B.folk.length < 4; gap -= 0.01) {
    const x = int(1, 8), y = int(5, 12), i = ix(x, y);
    if (!TILE[B.t[i]].cover && !B.folk.some(f => far(f, { x, y }) < Math.max(1, gap))) { B.folk.push({ x, y, st: 0 }); if (flood(B, 4, 19).size + B.folk.length < B.t.filter(c => !TILE[c].cover).length) B.folk.pop(); }
  }
  // Obcy stoją w grupkach po 1-3, z dala od startu. Siewca czeka w kręgu.
  const spots = [{ ...B.c }, { x: int(1, 3), y: int(7, 9) }, { x: int(6, 8), y: int(7, 9) }, { x: int(1, 8), y: int(0, 1) }], pods = Math.min(4, Math.max(2, Math.ceil(list.length / 2.2)));
  [...list].sort((a, b) => FOES[b].cost - FOES[a].cost).forEach((k, i) => {
    const pod = k === 'sie' ? 0 : i % pods, s = spots[pod]; let bst = null;
    for (let y = 0; y < 10; y++) for (let x = 0; x < W; x++) if (!solid(B, x, y) && !unitAt(B, x, y)) { const v = far(s, { x, y }) + Math.random() * 1.5 - (k === 'cho' && wheat(B, x, y) ? 1 : 0); if (!bst || v < bst[0]) bst = [v, x, y]; }
    B.units.push(makeFoe(B, k, bst[1], bst[2], pod, B.aim));
  });
  return B;
}

/* ---------- rozkazy gracza ---------- */
const cool = u => CLS[u.kind].cd - (has(u, 'zam') ? 1 : 0);
export const idle = B => B.side === 'my' && !B.q.length && !B.end;
export function go(B, u, to, free = false) {
  const r = reach(B, u, free ? u.mob : u.mob * u.acts), path = route(r, to);
  if (!path.length) return false;
  if (free) u.cd = cool(u); B.q.push({ k: 'go', u: u.id, path, free }); return true;
}
export const aimBonus = (u, how) => (how === 'mierz' ? 25 : how === 'seria' ? -12 : u.kind === 'mys' && u.acts < 2 && !has(u, 'spo') ? -15 : 0) + (has(u, 'ste') && u.acts > 1 ? 8 : 0);
export function shoot(B, u, e, how = '') {
  if (u.acts < 1 || !sees(B, u, e)) return false;
  const bonus = aimBonus(u, how), o = { k: 'shoot', a: u.id, b: e.id, bonus, more: how === 'mierz' ? 2 : 0 };
  if (how) u.cd = cool(u);
  u.acts = u.kind === 'sie' && !u.me ? u.acts - 1 : 0; B.q.push(o); if (how === 'seria') B.q.push({ ...o }); return true;
}
export const THROW = 6;
export function grenade(B, u, x, y) {
  if (u.acts < 1 || !u.gren || far(u, { x, y }) > THROW) return false;
  u.gren--; u.acts = 0; B.q.push({ k: 'boom', u: u.id, x, y }); return true;
}
export function watch(B, u) { if (u.acts < 1) return false; u.watch = true; u.acts = 0; return true; }
// Powalony leży na polu (u.till: ostatnia tura na ratunek). Wstaje tam, gdzie padł, albo tuż obok, gdy pole jest zajęte.
export const lies = (B, u) => u.me && u.dead && u.till >= B.round ? u.till - B.round + 1 : 0;
const spot = (B, m) => [[0, 0], ...ALL].map(([dx, dy]) => [m.x + dx, m.y + dy]).find(([x, y]) => !solid(B, x, y) && !unitAt(B, x, y));
export const medic = B => mine(B).some(u => u.kind === 'san' && u.med > 0);
// Kogo opatrzy sanitariusz: najpierw powalony, potem najciężej ranny obok.
export const patient = (B, u) => B.units.filter(m => near(u, m) && lies(B, m) && spot(B, m)).sort((a, b) => a.till - b.till)[0] ?? mine(B).filter(m => near(u, m) && m.hp < m.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
export function heal(B, u) {
  const m = patient(B, u); if (!m || !u.med || u.acts < 1) return false;
  const up = m.dead, n = up ? UPHP : Math.min(m.max - m.hp, has(u, 'lec') ? 6 : 4);
  if (up) { [m.x, m.y] = spot(B, m); m.dead = false; m.acts = m.stun = 0; delete m.till; delete m.fell; }
  if (m !== u) u.care = (u.care ?? 0) + 1;
  u.med--; u.acts--; m.hp += n; if (has(u, 'ada') && m !== u) m.acts = Math.min(2, m.acts + 1); B.q.push({ k: 'fx', fx: { k: 'heal', x: m.x, y: m.y, n, up, t: 0.5 } }); return true;
}
// Czynność przy celu zadania: człowiek w polu albo siewnik obok żołnierza.
export function use(B, u) {
  const f = B.folk.find(f => !f.st && near(u, f)); if (f) return { t: 'ratuj', f };
  return B.kind === 'siew' && near(u, B.c) ? { t: 'wyłącz' } : null;
}
export function doUse(B, u) {
  const o = use(B, u); if (!o || u.acts < 1) return false;
  u.acts--;
  if (o.f) { o.f.st = 1; B.saved++; B.pts += 25; B.q.push({ k: 'fx', fx: { k: 'saved', x: o.f.x, y: o.f.y, t: 0.6 } }); } else { B.off = true; B.q.push({ k: 'fx', fx: { k: 'off', x: B.c.x, y: B.c.y, t: 0.8 } }); }
  return true;
}
export function endTurn(B) {
  if (B.side !== 'my') return;
  B.side = 'oni'; B.rust = [];
  for (const u of foes(B)) { u.acts = u.stun ? 1 : 2; u.stun = 0; u.watch = u.shown = false; if (u.cd) u.cd--; }
  for (const s of B.spores) B.q.push({ k: 'burst', ...s });
  B.spores = []; B.q.push({ k: 'fx', fx: { k: 'turn', t: 0.7 } });
}
function newRound(B) {
  B.round++; B.side = 'my';
  for (const u of mine(B)) { u.acts = u.stun ? 1 : 2; u.stun = 0; u.again = false; u.watch = u.shown = false; if (u.cd) u.cd--; }
  // Ogień: pali stojących, przeskakuje na sąsiednie zboże, po dwóch turach gaśnie (w suszy po trzech).
  const old = [...B.fire];
  old.forEach((f, i) => {
    if (!f) return;
    const x = i % W, y = i / W | 0, u = unitAt(B, x, y); if (u) hurt(B, u, 2, null, 'ogien');
    for (const [dx, dy] of DIRS) if (inside(x + dx, y + dy) && !old[ix(x + dx, y + dy)]) ignite(B, x + dx, y + dy, 0.55);
    if (--B.fire[i] <= 0) { B.fire[i] = 0; B.t[i] = ','; }
  });
  if (B.kind === 'siew' && !B.off && --B.left <= 0) B.end = 'late';
  B.q.push({ k: 'fx', fx: { k: 'turn', me: true, t: 0.6 } });
}

/* ---------- skutki ---------- */
function ignite(B, x, y, p) { if (B.w === 'deszcz') return; if (B.w === 'susza') p *= 1.5; const i = ix(x, y), f = TILE[B.t[i]].fire; if (f && !B.fire[i] && !B.folk.some(q => !q.st && q.x === x && q.y === y) && Math.random() < f * p * 1.4) B.fire[i] = B.w === 'susza' ? 3 : 2; }
function wreck(B, x, y) { const i = ix(x, y), s = TILE[B.t[i]]; if (s.cover && !s.hard) { B.t[i] = ','; return true; } return false; }
// why: od czego padł, dla blizn i tablicy poległych.
function hurt(B, u, n, by, why = by && !by.me ? by.kind : '') {
  u.hp -= n; if (!u.me && !u.on) alert(B, u.pod);
  if (u.hp > 0) return;
  u.hp = 0; u.dead = true; u.watch = false; u.fell = why; if (u.me) u.till = B.round + LIE - (B.side === 'my' ? 1 : 0); if (by?.me && !u.me) { by.kills++; if (has(by, 'cio') && !by.again && B.side === 'my') { by.again = true; by.acts = Math.max(1, by.acts); } } if (!u.me) B.pts += FOES[u.kind].pts;
  B.q.push({ k: 'fx', fx: { k: 'dead', u: u.id, x: u.x, y: u.y, me: u.me, name: u.name, t: 0.5 } });
}
const threatSpots = (B, u) => enemies(B, u).filter(e => far(u, e) < 13);
// Jak dobrze stoi się na polu wobec wrogów, którzy mogą tu strzelić.
function safety(B, u, x, y) {
  const me = { x, y }; let s = 0;
  for (const e of threatSpots(B, u)) if (far(e, me) < 10 && line(B, e, me)) s += [-14, 6, 14][cover(B, me, e)];
  return s + (wheat(B, x, y) ? 6 : 0);
}
// Zauważona grupa rozbiega się do osłon, ale nie strzela od razu.
export function alert(B, pod) {
  const g = foes(B).filter(f => f.pod === pod && !f.on); if (!g.length) return;
  const moves = [];
  for (const f of g) {
    f.on = true; if (B.side === 'oni') f.acts = 0;
    let bst = null; const r = reach(B, f, f.mob);
    for (const [i] of r) { const x = i % W, y = i / W | 0; if (moves.some(m => m.to === i)) continue; const v = safety(B, f, x, y) + Math.random() * 4; if (!bst || v > bst[0]) bst = [v, i]; }
    if (bst) { const path = route(r, bst[1]); if (path.length) moves.push({ k: 'go', u: f.id, path, free: true, to: bst[1] }); }
  }
  B.q = B.q.filter(o => !(o.k === 'go' && get(B, o.u).me));                       // odkrycie obcych zatrzymuje marsz
  B.q.unshift({ k: 'fx', fx: { k: 'alarm', x: g[0].x, y: g[0].y, names: [...new Set(g.map(f => f.kind))], t: 0.8 } }, ...moves);
}
const spotted = (B, s) => { for (const f of foes(B)) if (!f.on && sees(B, f, s)) alert(B, f.pod); };

/* ---------- kolejka ---------- */
const RUN = {
  fx: (B, o) => o.fx,
  go(B, o) {
    const u = get(B, o.u); if (!u || u.dead || !o.path.length) return null;
    const [x, y] = o.path[0], px = u.x, py = u.y;
    if (solid(B, x, y) || unitAt(B, x, y)) return null;
    const known = u.me ? foes(B).filter(f => visible(B, f)).map(f => f.id) : null, was = !u.me && visible(B, u);
    u.x = x; u.y = y; o.path.shift(); o.cost = (o.cost ?? 0) + (x !== px && y !== py ? 3 : 2); u.moved = true;
    if (!o.free) { const need = Math.ceil(o.cost / u.mob); if (need > (o.paid ?? 0)) { u.acts = Math.max(0, u.acts - 1); o.paid = need; } }
    if (u.kind === 'kos' && wheat(B, x, y)) B.t[ix(x, y)] = ',';                  // kosiarz ścina zboże
    if (o.path.length) B.q.unshift(o);
    if (u.me) {
      spotted(B, u);
      // Niczego nieświadomy obcy w zasięgu wzroku: stajemy, żeby gracz mógł urządzić zasadzkę.
      if (foes(B).some(f => !f.on && !known.includes(f.id) && visible(B, f))) B.q = B.q.filter(q => q !== o);
    } else if (!u.on && mine(B).some(s => sees(B, u, s))) { B.q = B.q.filter(q => q !== o); alert(B, u.pod); }
    for (const e of enemies(B, u)) if (e.watch && sees(B, e, u)) { e.watch = false; B.q.unshift({ k: 'shoot', a: e.id, b: u.id, react: true, bonus: has(e, 'czu') ? 0 : -15 }); }
    if (!u.me && !was && !visible(B, u)) {
      if (wheat(B, x, y) && mine(B).some(s => far(s, u) < 10)) { B.rust.push({ x, y }); if (B.rust.length > 12) B.rust.shift(); return { k: 'rust', x, y, t: 0.12 }; }
      return { k: 'go', u: u.id, fx: px, fy: py, t: 0 };
    }
    return { k: 'go', u: u.id, fx: px, fy: py, t: u.me ? 0.1 : 0.13 };
  },
  shoot(B, o) {
    const a = get(B, o.a), b = get(B, o.b); if (!a || !b || a.dead || b.dead) return null;
    const p = chance(B, a, b, o.bonus), hit = Math.random() * 100 < p, crt = hit && Math.random() * 100 < crit(B, a, b);
    const n = hit ? int(...a.dmg) + (o.more ?? 0) + (crt ? 2 : 0) + extra(a, b) : 0, c = cover(B, b, a), fx = { k: spec(a).melee ? 'cut' : 'shot', a: a.id, ax: a.x, ay: a.y, x: b.x, y: b.y, hit, n, crit: crt, react: !!o.react, me: a.me, t: 0.55 };
    a.shown = true;
    if (hit) { hurt(B, b, n, a); if (a.kind === 'sta' && !b.dead) b.stun = 1; }
    else {
      if (!b.me && !b.on) alert(B, b.pod);
      // Pudło potrafi rozwalić osłonę.
      if (c && !spec(a).melee && Math.random() < 0.3) for (const [dx, dy] of DIRS) if ((dx * (a.x - b.x) + dy * (a.y - b.y)) / (far(a, b) || 1) >= 0.5 && wreck(B, b.x + dx, b.y + dy)) { fx.wreck = [b.x + dx, b.y + dy]; break; }
    }
    return fx;
  },
  boom(B, o) {
    const by = get(B, o.u);
    B.q.unshift({ k: 'blast', x: o.x, y: o.y, u: o.u, n: 3, fire: 1 });
    return { k: 'throw', ax: by.x, ay: by.y, x: o.x, y: o.y, t: 0.45 };
  },
  burst: (B, o) => { B.q.unshift({ k: 'blast', x: o.x, y: o.y, n: 3, fire: 0, foe: true }); return null; },
  blast(B, o) {
    const by = get(B, o.u), hits = [];
    for (let y = o.y - 1; y <= o.y + 1; y++) for (let x = o.x - 1; x <= o.x + 1; x++) {
      if (!inside(x, y)) continue;
      const u = unitAt(B, x, y); if (u && !(o.foe && !u.me)) { hits.push([x, y, o.n]); hurt(B, u, o.n, by, o.foe ? 'pur' : ''); }
      if (!o.foe) for (const f of B.folk) if (!f.st && f.x === x && f.y === y) f.st = 2;
      if (!TILE[B.t[ix(x, y)]].fire || !o.fire) wreck(B, x, y); else { ignite(B, x, y, 1); if (!B.fire[ix(x, y)]) wreck(B, x, y); }
    }
    return { k: 'blast', x: o.x, y: o.y, foe: !!o.foe, hits, t: 0.5 };
  },
  take(B, o) { const f = B.folk[o.i]; if (f.st) return null; f.st = 2; return { k: 'taken', x: f.x, y: f.y, t: 0.7 }; },
  sow(B, o) {
    const u = get(B, o.u), at = [...reach(B, u, 8)].filter(([i, r]) => r.c > 2).map(([i]) => i), i = at.filter(i => B.t[i] === 'w')[0] ?? pick(at); if (i === undefined || u.dead) return null;
    const n = makeFoe(B, 'cho', i % W, i / W | 0, u.pod, B.aim); n.on = true; B.units.push(n); return { k: 'sow', x: n.x, y: n.y, t: 0.7 };
  },
};
function check(B) {
  if (B.end) return;
  if (!mine(B).length) { B.end = 'lost'; return; }
  const f = foes(B);
  if (B.kind === 'mat') { if (!f.some(u => u.kind === 'sie')) B.end = 'won'; return; }
  if (B.kind === 'siew' && B.off) { B.end = 'won'; return; }
  if (!f.length) { for (const q of B.folk) if (!q.st) { q.st = 1; B.saved++; B.pts += 25; } B.end = B.kind === 'lud' && !B.saved ? 'lost' : 'won'; return; }
  if (B.kind === 'lud' && B.folk.every(q => q.st)) B.end = B.saved ? 'won' : 'lost';
}
export function step(B) {
  for (let i = 0; i < 400; i++) {
    if (B.q.length) { const o = B.q.shift(), fx = RUN[o.k](B, o); check(B); if (B.end) B.q = B.q.filter(q => q.k === 'fx' && q.fx.k === 'dead'); if (fx?.t) return fx; continue; }
    if (B.end) return null;
    if (B.side === 'my') { if (mine(B).every(u => u.acts < 1)) { endTurn(B); continue; } return null; }
    const f = foes(B).filter(u => u.acts > 0).sort((a, b) => b.on - a.on)[0];
    if (f) think(B, f); else { newRound(B); check(B); }
  }
  return null;
}

/* ---------- myślenie ---------- */
const PATIENCE = 15;                                 // potem nikt nie czeka za osłoną, żeby bitwa nie utknęła
// Pole dojścia do najbliższego celu, bez zwracania uwagi na stojące po drodze jednostki.
function toward(B, u, goals, max) {
  const r = reach(B, u, max); let bst = null, dist = Infinity;
  for (const g of goals) {
    const f = reach(B, g, 90, true), d = f.get(ix(u.x, u.y))?.c ?? 999; if (d >= dist && bst) continue;
    dist = d; bst = null;
    for (const [i] of r) { const x = i % W, y = i / W | 0, v = -(f.get(i)?.c ?? 200) * 3 + (u.on !== false && B.round <= PATIENCE ? safety(B, u, x, y) * 0.5 : 0); if (!bst || v > bst[0]) bst = [v, i]; }
  }
  return bst ? route(r, bst[1]) : [];
}
const push = (B, u, path) => { if (path.length) B.q.push({ k: 'go', u: u.id, path }); else u.acts--; };
const value = (B, u, e, bonus = 0) => chance(B, u, e, bonus) + (e.hp <= u.dmg[0] ? 25 : 0) + (e.hp <= u.dmg[1] ? 10 : 0);
export const bestTarget = (B, u) => targets(B, u).sort((a, b) => value(B, u, b) - value(B, u, a))[0];
export function think(B, u) {
  const near2 = B.folk.findIndex(f => !f.st && near(u, f));
  if (!u.me && near2 >= 0 && !targets(B, u).length) { u.acts = 0; B.q.push({ k: 'take', i: near2 }); return; }
  if (!u.on && !u.me) {
    u.acts = 1;
    const folk = B.folk.filter(f => !f.st);
    if (folk.length && B.round > 1) { const r = toward(B, u, folk, 5); u.acts = 1; push(B, u, r); if (!r.length) u.acts = 0; return; }
    if (B.round > 7 && B.kind !== 'mat') { const r = toward(B, u, mine(B), 6); push(B, u, r); if (!r.length) u.acts = 0; return; }
    const r = [...reach(B, u, 5)].map(([i]) => i); if (Math.random() < 0.45) push(B, u, route(reach(B, u, 5), pick(r))); u.acts = B.q.length ? 1 : 0; return;
  }
  const s = spec(u), T = targets(B, u);
  if (u.kind === 'sie' && !u.me && u.cd < 1 && foes(B).length < 7) { u.cd = 3; u.acts--; B.q.push({ k: 'sow', u: u.id }); return; }
  if (s.melee) {
    const e = mine(B).filter(m => near(u, m)).sort((a, b) => a.hp - b.hp)[0];
    if (e) { u.acts = 0; B.q.push({ k: 'shoot', a: u.id, b: e.id, bonus: 0 }); return; }
    return push(B, u, toward(B, u, mine(B), u.mob));
  }
  if (u.kind === 'pur' && u.cd < 1) {
    const e = mine(B).filter(m => far(m, u) <= 8 && (T.includes(m) || foes(B).some(f => f.on && sees(B, f, m)))).sort((a, b) => mine(B).filter(m => near(m, b)).length - mine(B).filter(m => near(m, a)).length)[0];
    if (e) { u.cd = 2; u.acts = 0; u.shown = true; B.spores.push({ x: e.x, y: e.y }); B.q.push({ k: 'fx', fx: { k: 'throw', foe: true, ax: u.x, ay: u.y, x: e.x, y: e.y, t: 0.6 } }); return; }
  }
  const e = bestTarget(B, u);
  if (u.acts > 1 || !e) {
    // Szukamy pola, z którego dobrze się strzela i na którym jest osłona.
    const r = reach(B, u, u.mob), x0 = u.x, y0 = u.y, w0 = u.shown; let bst = null, now = 0; u.shown = false;
    const foesNear = u.me ? enemies(B, u).filter(q => visible(B, q)) : threatSpots(B, u);
    for (const [i] of r) {
      u.x = i % W; u.y = i / W | 0; let v = safety(B, u, u.x, u.y) + Math.random() * 3, top = 0;
      for (const q of foesNear) if (sees(B, u, q)) top = Math.max(top, value(B, u, q));
      v += top * 0.7; if (u.kind === 'cho' && wheat(B, u.x, u.y)) v += 5; if (B.spores.some(p => near(p, u)) && u.me) v -= 60;
      if (i === ix(x0, y0)) now = v; if (!bst || v > bst[0]) bst = [v, i, top];
    }
    u.x = x0; u.y = y0; u.shown = w0;
    if (bst[2] > 0 && bst[0] > now + 6 && bst[1] !== ix(x0, y0)) return push(B, u, route(r, bst[1]));
    if (!e) {
      if (u.acts < 2) { watch(B, u); return; }
      const goal = !u.me ? mine(B) : B.kind === 'siew' ? [B.c] : B.folk.some(f => !f.st) ? B.folk.filter(f => !f.st) : foes(B);
      return push(B, u, toward(B, u, goal, u.mob));
    }
  }
  shoot(B, u, e, u.me && !u.cd && u.acts > 1 && u.kind === 'mys' ? 'mierz' : u.me && !u.cd && u.kind === 'str' ? 'seria' : '');
}
