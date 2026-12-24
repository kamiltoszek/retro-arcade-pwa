// Zasady świata Rubieży: mapa, ceny, czas, kredyt, podróż. Bez rysowania; stan S to czysty JSON.
import { GOODS, G, TYPES, NAMES, NEWS, UPS, MAXUP, LEVELS, EVERY, GRACE, UPKEEP, WEAPONS, SLOTS, SKILLS, PEOPLE, CREW, HP, NEED, DEV, GROW, FACTIONS, HULLS } from './dane.js';

export const rnd = (a, b) => a + Math.random() * (b - a);
export const int = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.random() * a.length | 0];
export const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------- mapa ---------- */
const side = (a, b, c) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
const crosses = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
export function makeSystems(n = 8) {
  // Osobne pola siatki dają odstępy wystarczające dla palca.
  const cells = shuffle([...Array(12).keys()]).slice(0, n), kinds = Object.keys(TYPES), names = shuffle(NAMES);
  const types = shuffle([...kinds, ...Array.from({ length: n - kinds.length }, () => pick(kinds))]);
  const sys = cells.map((c, i) => ({
    name: names[i], type: types[i], links: [], ev: null, dev: i > 5 ? 2 : 1, sup: int(55, 85), grow: 0, own: false, pir: false, last: 0,
    x: Math.round(44 + (c % 4) * 77 + rnd(-14, 14)), y: Math.round(36 + (c / 4 | 0) * 77 + rnd(-15, 13)),
    m: Object.fromEntries(GOODS.map(g => [g.id, 1])), w: Object.fromEntries(GOODS.map(g => [g.id, rnd(0.93, 1.07)])),
  }));
  const link = (a, b) => { sys[a].links.push(b); sys[b].links.push(a); };
  const inn = new Set([0]);                        // drzewo rozpinające: każdy układ jest osiągalny
  while (inn.size < n) {
    let bst = null;
    for (const a of inn) for (let b = 0; b < n; b++) if (!inn.has(b)) { const d = dist(sys[a], sys[b]); if (!bst || d < bst[0]) bst = [d, a, b]; }
    link(bst[1], bst[2]); inn.add(bst[2]);
  }
  const extra = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (!sys[a].links.includes(b)) extra.push([dist(sys[a], sys[b]), a, b]);
  for (const [d, a, b] of extra.sort((p, q) => p[0] - q[0])) {
    if (d > 135 || sys[a].links.length > 3 || sys[b].links.length > 3) continue;
    const cut = sys.some((s, i) => s.links.some(j => i < j && ![i, j].includes(a) && ![i, j].includes(b) && crosses(sys[a], sys[b], s, sys[j])));
    if (!cut) link(a, b);
  }
  // Frakcje zajmują zwarte obszary: każdy układ należy do najbliższej stolicy.
  const F = Object.keys(FACTIONS), caps = shuffle([...sys.keys()]).slice(0, 3);
  sys.forEach((s, i) => { s.fac = F[caps.indexOf(caps.reduce((a, b) => dist(sys[a], s) <= dist(sys[b], s) ? a : b))]; });
  return sys;
}

const newShip = () => ({ hull: HULLS[0].hull, max: HULLS[0].hull, kind: 0, up: { lad: 1, sil: 1, tar: 1, dzi: 1 }, wp: ['las'] });
export function newWorld(lvl = 1, one = 0) {
  const L = LEVELS[lvl], sys = makeSystems();
  const S = {
    lvl, day: 0, money: L.money, at: Math.max(0, sys.findIndex(s => s.type === 'rol')), sys, cargo: {}, seen: [], crew: [],
    debt: { left: L.debt, rate: L.rate, due: EVERY, late: 0 },
    ship: newShip(), one, cap: 1, jobs: [], rep: { osa: 0, kar: 0, aka: 0 }, log: [], trip: null, calm: 1, quiet: false,
    stat: { trips: 0, wins: 0, jobs: 0 },
  };
  crewUp(S);
  for (let i = 0; i < 12; i++) drift(S);
  sys.forEach((_, i) => stock(S, i));
  note(S, `kapitan nr 1 rusza z układu ${port(S).name}`);
  return S;
}
function crewUp(S) { S.crew = []; for (const sk of ['mec', 'str']) { const { cost, ...c } = person(S, sk); S.crew.push(c); } }
export function note(S, t) { S.log.push({ d: S.day, t }); if (S.log.length > 60) S.log.splice(1, 1); }

/* ---------- załoga ---------- */
export const level = c => Math.min(3, 1 + Math.floor(c.xp / 6));
export function person(S, sk = pick(Object.keys(SKILLS))) {
  const taken = new Set([...S.crew, ...S.sys.flatMap(s => s.hire ?? [])].map(c => c.n)), xp = Math.random() < 0.3 ? int(6, 9) : int(0, 3);
  return { n: pick(PEOPLE.filter(n => !taken.has(n))) ?? pick(PEOPLE), sk, xp, hp: HP, cost: 110 + xp * 16 };
}
// Kandydaci do pracy i broń w sklepie zmieniają się między wizytami.
export function stock(S, i) {
  const s = S.sys[i]; s.hire = [];
  for (let k = int(1, 2); k > 0; k--) s.hire.push(person(S));
  s.arms = shuffle(Object.keys(WEAPONS)).slice(0, s.dev);
  s.jobs = makeJobs(S, i);
}
export function hire(S, c) {
  const h = port(S).hire; if (S.crew.length >= CREW || S.money < c.cost || !h.includes(c)) return false;
  S.money -= c.cost; h.splice(h.indexOf(c), 1); const { cost, ...p } = c; S.crew.push(p); return true;
}
export const fire = (S, c) => { S.crew = S.crew.filter(q => q !== c); };
export const has = (S, sk) => S.crew.find(c => c.sk === sk);
export const upkeep = S => UPKEEP + S.crew.length;

/* ---------- handel ---------- */
export const port = S => S.sys[S.at];
export const capacity = S => 12 + HULLS[S.ship.kind].hold + (S.ship.up.lad - 1) * 8;
export const load = S => Object.values(S.cargo).reduce((a, b) => a + b, 0) + S.jobs.reduce((a, j) => a + (j.k === 'przemyt' ? j.n : 0), 0);
export const room = S => capacity(S) - load(S);
export const mid = (S, i, g) => { const s = S.sys[i]; return G[g].base * TYPES[s.type].f[g] * s.m[g] * s.w[g] * (TYPES[s.type].f[g] < 0.8 ? 1.04 - 0.04 * s.dev : 1) * (s.ev?.g === g ? s.ev.k : 1); };
const fame = (S, i) => 1 - S.rep[S.sys[i].fac] / 100 * 0.03;
export const buyPrice = (S, g, i = S.at) => Math.max(1, Math.ceil(mid(S, i, g) * 1.04 * fame(S, i)));
export const sellPrice = (S, g, i = S.at) => Math.max(1, Math.floor(mid(S, i, g) * 0.96 * (2 - fame(S, i))));
export const made = (S, g, i = S.at) => !G[g].from || (S.sys[i].type === G[g].from && S.sys[i].dev >= G[g].dev);
const push = S => 0.024 / (1 + 0.3 * (port(S).dev - 1));                                  // każda sztuka przesuwa cenę, więc jedna trasa szybko się wyczerpuje
export function buy(S, g, n = 1) {
  let k = 0; if (!made(S, g)) return 0;
  const PUSH = push(S);
  for (; k < n && room(S) > 0 && S.money >= buyPrice(S, g); k++) { S.money -= buyPrice(S, g); S.cargo[g] = (S.cargo[g] || 0) + 1; port(S).m[g] *= 1 + PUSH; }
  return k;
}
export function sell(S, g, n = 1) {
  let k = 0; const PUSH = push(S);
  for (; k < n && S.cargo[g] > 0; k++) { port(S).m[g] *= 1 - PUSH; S.money += sellPrice(S, g); S.cargo[g]--; }
  if (!S.cargo[g]) delete S.cargo[g];
  if (k) supply(S, S.at, g, k);
  return k;
}

/* ---------- kolonie ---------- */
export function supply(S, i, g, n) {
  const s = S.sys[i]; if (!NEED[s.type].includes(g)) return;
  const v = G[g].base * n; s.sup = Math.min(100, s.sup + v / 14); s.grow += v; fameUp(S, s.fac, v / 500);
  while (s.dev < 3 && s.grow >= GROW[s.dev]) { s.grow -= GROW[s.dev]; s.dev++; s.own = true; s.sup = Math.max(s.sup, 70); S.up = `${s.name} to już ${DEV[s.dev]}!`; note(S, `${s.name} rozrasta się: ${DEV[s.dev]}`); }
}
export const fameUp = (S, f, n) => { S.rep[f] = Math.max(-100, Math.min(100, S.rep[f] + n)); };
function live(S, msg) {
  S.sys.forEach((s, i) => {
    if (s.pir) return;
    s.sup = Math.max(0, s.sup - 0.55 - 0.1 * s.dev);
    if (s.sup > 0) return;
    if (s.dev > 1) { s.dev--; s.sup = 45; s.grow = 0; msg.push(`${s.name} podupada`); note(S, `${s.name} podupada bez dostaw`); }
    else if (Math.random() < 0.02 && i !== S.at && i !== S.trip?.to && S.sys.filter(q => q.pir).length < 2) { s.pir = true; s.own = false; s.grow = 0; msg.push(`piraci zajęli układ ${s.name}`); note(S, `piraci zajmują układ ${s.name}`); }
  });
}
export function liberate(S, i) { const s = S.sys[i]; s.pir = false; s.sup = 60; s.dev = 1; s.own = true; fameUp(S, s.fac, 20); note(S, `układ ${s.name} odbity z rąk piratów`); }
export const dividend = (S, s) => s.own && !s.pir ? Math.round(Math.min(30, S.day - s.last) * (s.dev * 2 - 1)) : 0;

/* ---------- zlecenia ---------- */
export function route(S, a) {                        // najkrótsze czasy lotu z układu a
  const d = S.sys.map((_, i) => i === a ? 0 : Infinity), left = new Set(d.keys());
  while (left.size) { const i = [...left].reduce((x, y) => d[x] <= d[y] ? x : y); left.delete(i); for (const j of S.sys[i].links) d[j] = Math.min(d[j], d[i] + days(S, i, j)); }
  return d;
}
export function makeJobs(S, i) {
  const d = route(S, i), out = [], kinds = shuffle(['dostawa', 'dostawa', 'eskorta', 'przemyt', 'list']).slice(0, S.sys[i].dev);
  for (const k of kinds) {
    const to = pick(S.sys.map((_, j) => j).filter(j => j !== i && !S.sys[j].pir)); if (to === undefined) continue;
    const j = { k, to, from: i, due: Math.ceil(d[to] * 1.8) + 8 };
    if (k === 'dostawa') { j.g = pick(NEED[S.sys[to].type].filter(g => !G[g].from)); j.n = int(4, 8); j.pay = Math.round(G[j.g].base * j.n * 1.6 / 10) * 10 + 40; }
    if (k === 'eskorta') j.pay = 80 + d[to] * 20;
    if (k === 'przemyt') { j.n = int(3, 5); j.pay = 120 + d[to] * 30; }
    if (k === 'list') { j.name = pick(['Czarna Berta', 'Kulawy Joe', 'Baron Rdza', 'Siostra Noc', 'Zgrzyt']); j.pay = 260 + Math.round(threat(S) * 12) * 10; }
    out.push(j);
  }
  return out;
}
export const jobText = (S, j) => ({ dostawa: () => `dostawa: ${G[j.g].name} x${j.n}`, eskorta: () => 'eskorta konwoju', przemyt: () => `przemyt, zajmie ${j.n} miejsc`, list: () => `list gończy: ${j.name}` })[j.k]() + ` - ${S.sys[j.to].name}`;
export function takeJob(S, j) {
  if (S.jobs.length >= 3 || (j.k === 'przemyt' && room(S) < j.n)) return false;
  const a = port(S).jobs; a.splice(a.indexOf(j), 1); S.jobs.push({ ...j, due: S.day + j.due }); return true;
}
export function finishJob(S, j, ok, msg) {
  S.jobs = S.jobs.filter(q => q !== j); const f = S.sys[j.from].fac;
  if (!ok) { fameUp(S, f, -8); msg?.push('zlecenie przepadło'); return; }
  S.money += j.pay; S.stat.jobs++; fameUp(S, f, 6); if (j.k === 'przemyt') fameUp(S, S.sys[j.to].fac, -5);
  msg?.push(`zlecenie wykonane: +${j.pay} cr`); if (j.k === 'list') note(S, `${j.name} już nie straszy na szlakach`);
}

/* ---------- ładunek ---------- */
export const cargoValue = S => Object.entries(S.cargo).reduce((a, [g, n]) => a + G[g].base * n, 0);
// Zabiera najcenniejszy towar o wartości co najmniej v; zwraca opis.
export function takeCargo(S, v) {
  const got = {};
  for (const g of [...GOODS].sort((a, b) => b.base - a.base)) while (v > 0 && S.cargo[g.id] > 0) { S.cargo[g.id]--; v -= g.base; got[g.id] = (got[g.id] || 0) + 1; }
  for (const g in S.cargo) if (!S.cargo[g]) delete S.cargo[g];
  return listCargo(got);
}
export const listCargo = c => Object.entries(c).map(([g, n]) => `${G[g].name} ${n}`).join(', ') || 'nic';
export function addCargo(S, g, n) { const k = Math.max(0, Math.min(n, room(S))); if (k) S.cargo[g] = (S.cargo[g] || 0) + k; return k; }

/* ---------- statek ---------- */
export const maxUp = S => port(S).dev > 1 ? MAXUP : 2;             // osada ma tylko mały warsztat
export function buyHull(S, k) {
  const H = HULLS[k]; if (S.money < H.cost || k <= S.ship.kind || port(S).dev < H.dev) return false;
  S.money -= H.cost; Object.assign(S.ship, { kind: k, hull: H.hull, max: H.hull }); note(S, `nowy statek: ${H.name}`); return true;
}
export const upCost = (S, id) => { const lv = S.ship.up[id]; return lv >= MAXUP ? null : UPS.find(u => u.id === id).cost[lv - 1]; };
export function upgrade(S, id) {
  const c = upCost(S, id); if (c === null || S.money < c || S.ship.up[id] >= maxUp(S)) return false;
  S.money -= c; S.ship.up[id]++;
  return true;
}
export const resale = id => Math.round(WEAPONS[id].cost * 0.5);
export function buyWeapon(S, id) { if (S.ship.wp.length >= SLOTS || S.money < WEAPONS[id].cost) return false; S.money -= WEAPONS[id].cost; S.ship.wp.push(id); return true; }
export function sellWeapon(S, i) { if (S.ship.wp.length < 2) return false; S.money += resale(S.ship.wp.splice(i, 1)[0]); return true; }
export const REPAIR = 14;
export function repair(S) { const n = Math.min(S.ship.max - S.ship.hull, Math.floor(S.money / REPAIR)); S.ship.hull += n; S.money -= n * REPAIR; return n; }
const shipValue = S => UPS.reduce((a, u) => a + u.cost.slice(0, S.ship.up[u.id] - 1).reduce((x, y) => x + y, 0), 0) * 0.6 + S.ship.wp.reduce((a, id) => a + resale(id), 0) - resale('las') + HULLS[S.ship.kind].cost * 0.6;
export const worth = S => Math.max(0, Math.round(S.money + cargoValue(S) + shipValue(S) + S.sys.reduce((a, s) => a + (s.own ? s.dev * 350 : 0), 0) - S.debt.left));

/* ---------- czas i kredyt ---------- */
function drift(S) {
  for (const s of S.sys) {
    for (const g of GOODS) { s.m[g.id] += (1 - s.m[g.id]) * 0.05; s.w[g.id] = Math.min(1.18, Math.max(0.84, s.w[g.id] + rnd(-0.025, 0.025) + (1 - s.w[g.id]) * 0.04)); }
    if (s.ev && S.day >= s.ev.until) s.ev = null;
    if (!s.ev && Math.random() < 0.012) { const n = pick(NEWS); s.ev = { ...n, until: S.day + int(9, 16) }; }
  }
}
export const instalment = S => Math.min(S.debt.left, S.debt.rate);
export const owed = S => instalment(S) + (S.debt.late ? Math.round(S.debt.rate * 0.15) : 0);
export function pay(S) {
  const c = owed(S); if (!S.debt.left || S.money < c) return false;
  S.money -= c; S.debt.left -= instalment(S); S.debt.late = 0; S.debt.due += EVERY;
  if (!S.debt.left) note(S, 'kredyt spłacony, statek jest twój');
  return true;
}
// Jeden dzień podróży. Zwraca listę wiadomości; S.dead ustawia bankructwo.
export function tick(S) {
  const msg = []; S.day++; S.money = Math.max(0, S.money - upkeep(S)); drift(S);
  for (const c of S.crew) c.hp = Math.min(HP, c.hp + 0.25);
  if (S.debt.left > 0 && S.day >= S.debt.due) {
    if (pay(S)) msg.push(S.debt.left ? 'rata spłacona' : 'kredyt spłacony!');
    else if (!S.debt.late) { S.debt.late = 1; msg.push(`brak na ratę! masz ${GRACE} dni`); }
    else if (S.day >= S.debt.due + GRACE) S.dead = 'bank zajął statek';
  }
  live(S, msg);
  for (const j of S.jobs) if (S.day > j.due) finishJob(S, j, false, msg);
  return msg;
}

// Po stracie statku: nowy kapitan, stare kolonie. Zwraca false, gdy to koniec gry.
export function nextCaptain(S) {
  if (S.one || S.debt.left + 1000 > LEVELS[S.lvl].debt * 2) return false;
  const good = S.sys.map((s, i) => i).filter(i => !S.sys[i].pir).sort((a, b) => S.sys[b].dev - S.sys[a].dev || S.sys[b].own - S.sys[a].own);
  for (const j of S.jobs) finishJob(S, j, false);
  S.cap++; S.dead = undefined; S.at = good[0]; S.cargo = {}; S.ship = newShip(); S.trip = null; S.calm = 1; S.quiet = false;
  S.money = Math.round(LEVELS[S.lvl].money * 0.8); S.debt.left += 1000; S.debt.late = 0; S.debt.due = Math.max(S.debt.due, S.day) + EVERY;
  crewUp(S); stock(S, S.at); note(S, `kapitan nr ${S.cap} przejmuje dług i marzenia`);
  return true;
}

/* ---------- cel kampanii ---------- */
export const centres = S => S.sys.filter(s => s.own && s.dev === 3 && !s.pir).length;
export const goals = S => { const n = S.lvl ? 4 : 3; return [
  { t: 'spłać kredyt', ok: !S.debt.left }, { t: `twoje ośrodki: ${centres(S)}/${n}`, ok: centres(S) >= n }, { t: 'przepędź piratów z układów', ok: !S.sys.some(s => s.pir) },
]; };
export const ready = S => goals(S).every(g => g.ok);
export const prize = S => 3000 + S.lvl * 2000 + (S.one ? 3000 : 0) + Math.max(0, 700 - S.day) * 10;
export function ending(S) {
  const F = Object.entries(S.rep).sort((a, b) => b[1] - a[1]), [top, rep] = F[0], low = F[2][1], out = [];
  out.push('Król Wraków milknie na wszystkich pasmach.');
  out.push(centres(S) >= 6 ? 'Rubież świeci jaśniej niż stare światy, a dzieci uczą się twojej trasy na pamięć.' : 'Szlaki znów są pełne świateł.');
  if (low < -50) out.push('Nie wszyscy świętują: część portów nadal gasi światła, gdy przylatujesz.');
  else if (rep > 60) out.push({ osa: 'Osadnicy nazywają twoim imieniem pierwszą szkołę.', kar: 'Kartel daje ci fotel w zarządzie. Wolisz fotel pilota.', aka: 'Akademia wpisuje twoje mapy do podręczników.' }[top]);
  else out.push('Żadna frakcja nie może powiedzieć, że należysz do niej.');
  out.push(S.cap === 1 ? 'Jeden kapitan, jeden statek, cała Rubież.' : `Na mostku wisi ${S.cap - 1 === 1 ? 'portret poprzednika' : 'galeria poprzedników'}. To też ich zwycięstwo.`);
  return out.join(' ');
}

/* ---------- podróż ---------- */
// Miejsce zależy tylko od szlaku, więc gracz może je poznać i omijać. Nie wymaga zapisu.
export function place(S, a, b) { const p = S.sys[a], q = S.sys[b], n = (p.x * q.x * 7 + p.y * q.y * 13 + (p.x + q.x) * 31 + p.y + q.y) % 11; return ['ast', 'bur', 'mgl', 'ast', 'bur', 'mgl'][n] ?? null; }
export const days = (S, a, b) => Math.max(1, Math.round(dist(S.sys[a], S.sys[b]) / 27 / (1 + 0.22 * (S.ship.up.sil - 1))));
// Ryzyko rośnie z każdym lotem bez walki (S.calm), więc starcia nie giną w długich seriach spokoju.
export function danger(S) { return Math.min(0.7, 0.08 + 0.14 * (S.calm ?? 1) + cargoValue(S) / 9000 + S.day / 3000) + (S.jobs.some(j => j.k === 'eskorta') ? 0.2 : 0); }
export function depart(S, to) {
  if (!port(S).links.includes(to)) return null;
  const d = days(S, S.at, to), r = Math.random(), p = danger(S);
  const T = { from: S.at, to, days: d, left: d, at: Math.ceil(d / 2), place: place(S, S.at, to), what: r < p ? 'walka' : r < p + (1 - p) * (S.quiet ? 1 : 0.7) ? 'zdarzenie' : null, foe: null };   // po pustym locie zawsze coś się dzieje
  const hunt = S.jobs.find(j => j.k === 'list' && j.to === to);
  if (hunt) { T.what = 'walka'; T.foe = 'list'; }
  else if (S.rep[S.sys[to].fac] < -50 && Math.random() < 0.5) { T.what = 'walka'; T.foe = 'patrol'; }
  else if (S.jobs.some(j => j.k === 'przemyt') && Math.random() < 0.22) T.what = 'kontrola';
  T.empty = !T.what; return T;
}
// Przylot: dywidenda, cło i zlecenia. Zwraca wiadomości.
export function arrive(S, trip) {
  const msg = []; S.at = trip.to; S.trip = null; S.stat.trips++; S.calm = trip.fought ? 0 : (S.calm ?? 1) + 1; S.quiet = !!trip.empty && !trip.fought; for (const c of S.crew) c.hp = HP;
  const s = port(S), dv = dividend(S, s); s.last = S.day;
  if (dv) { S.money += dv; msg.push(`udział w kolonii: +${dv} cr`); }
  if (S.rep[s.fac] < -20) { const c = Math.min(S.money, Math.round(cargoValue(S) * 0.05)); if (c) { S.money -= c; msg.push(`cło karne: ${c} cr`); } }
  for (const j of S.jobs.filter(j => j.to === S.at)) {
    if (j.k === 'dostawa') { if ((S.cargo[j.g] || 0) < j.n) continue; S.cargo[j.g] -= j.n; if (!S.cargo[j.g]) delete S.cargo[j.g]; supply(S, S.at, j.g, j.n); }
    if (j.k !== 'list') finishJob(S, j, true, msg);
  }
  stock(S, S.at); return msg;
}
// Siła wroga rośnie z czasem i z tym, co gracz zainwestował w statek.
export const threat = S => (0.42 + S.day / 125 + Object.values(S.ship.up).reduce((a, b) => a + b - 1, 0) * 0.15 + (S.ship.wp.length - 1) * 0.12 + S.ship.kind * 0.25) * LEVELS[S.lvl].foe;
