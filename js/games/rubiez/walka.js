// Starcie dwóch statków w czasie rzeczywistym z pauzą. Bez rysowania.
import { WEAPONS, SYS, FOES, HULLS, HP } from './dane.js';
import { rnd, int, pick, threat, cargoValue, takeCargo, addCargo, level, fameUp, note } from './swiat.js';

export const KEYS = Object.keys(SYS);                // systemy z energią
export const ROOMS = [...KEYS, 'lad', 'med'];        // i pokoje bez energii
export const NEAR = { sil: ['tar', 'lad'], tar: ['sil', 'lad', 'med', 'dzi'], lad: ['sil', 'tar', 'med'], med: ['lad', 'tar', 'dzi'], dzi: ['tar', 'med'] };   // drzwi
export const cap = s => s.lv + 1;
export const eff = s => s.stun > 0 ? 0 : Math.max(0, Math.min(s.en, cap(s) - s.dmg));
export const ROCK = 1, FLY = 0.55, STEP = 0.9, CROSS = 2.5;      // sekundy: pocisk, przejście do sąsiedniego pokoju, kapsuła
const SHIELD = 5, JUMP = 15;

function makeShip(o) {
  const sys = Object.fromEntries(ROOMS.map(k => [k, { lv: o.up[k] ?? 0, en: 0, dmg: 0, fix: 0, fire: 0, hole: 0, stun: 0, burn: 0, air: 1, open: false }]));
  return { name: o.name, kind: o.kind, hull: o.hull, max: o.max, react: o.react, sys, wp: o.wp.map(id => ({ id, ch: 0, brk: 0 })), crew: o.crew ?? [], sh: 0, shT: 0, jump: 0, run: false, aim: 'dzi', fog: 0, sab: {} };
}
export const used = sh => KEYS.reduce((a, k) => a + sh.sys[k].en, 0);
export const spare = sh => sh.react - used(sh);
export const layers = sh => Math.floor(eff(sh.sys.tar) / 2);
export const inRoom = (sh, k) => sh.crew.filter(c => c.hp > 0 && !c.away && c.at === k && !(c.go > 0));
export const other = (B, sh) => sh === B.me ? B.foe : B.me;
export const guests = (B, sh, k) => other(B, sh).crew.filter(c => c.hp > 0 && c.away && c.at === k && !(c.go > 0));   // obcy w pokoju k na statku sh
const bonus = (sh, k, sk) => inRoom(sh, k).reduce((a, c) => a + (c.sk === sk ? 0.15 + 0.1 * level(c) : 0), 0);
export const evade = sh => { const e = eff(sh.sys.sil); return (e ? Math.min(0.55, e * 0.06 + bonus(sh, 'sil', 'pil') * 0.4) : 0) + sh.fog; };
function power(sh, order) { for (const k of order) if (spare(sh) > 0 && sh.sys[k].en < cap(sh.sys[k])) sh.sys[k].en++; }
export function cycle(sh, k) { const s = sh.sys[k]; if (s.en < cap(s) && spare(sh) > 0) s.en++; else s.en = 0; }
export const HOME = { str: 'dzi', osl: 'tar', pil: 'sil', mec: 'lad' };
// Najkrótsza droga przez drzwi. Ogień, wyłom i próżnia kosztują, więc załoga woli je obejść.
export function way(sh, a, b) {
  const cost = { [a]: 0 }, from = {}, left = new Set(ROOMS);
  while (left.size) {
    const k = [...left].reduce((x, y) => (cost[y] ?? 99) < (cost[x] ?? 99) ? y : x); left.delete(k); if (k === b) break;
    for (const n of NEAR[k]) { const r = sh.sys[n], c = cost[k] + 1 + (n === b ? 0 : 3 * (r.fire + r.hole + 1 - r.air)); if (c < (cost[n] ?? 99)) { cost[n] = c; from[n] = k; } }
  }
  const p = [b]; while (p[0] !== a) p.unshift(from[p[0]]); return p;
}
// Gdzie na drodze jest idący: [numer odcinka, ułamek odcinka].
export function step(c) { const d = Math.max(0, c.path.length - 1 - c.go / STEP), i = Math.min(c.path.length - 2, Math.floor(d + 1e-9)); return [i, Math.min(1, Math.max(0, d - i))]; }
export function send(sh, c, k) {
  if (c.go > 0 && c.cross) return false;              // z kapsuły się nie zawraca
  if (c.go > 0) {
    const [i, f] = step(c), a = c.path[i], b = c.path[i + 1];
    if (k === a) { c.path = [b, a]; c.go = f * STEP; } else { c.path = [a, ...way(sh, b, k)]; c.go = (c.path.length - 1 - f) * STEP; }
  } else { if (c.at === k) return true; c.path = way(sh, c.at, k); c.go = (c.path.length - 1) * STEP; }
  c.cross = false; c.at = k; return true;
}
// Rozkaz dla człowieka z załogi own: pokój k na statku sh, w razie potrzeby kapsułą. Tarcze celu ją odbijają.
export function order(B, own, c, sh, k) {
  const away = sh !== own; if (!!c.away === away) return send(sh, c, k);
  if (c.go > 0 || (away && sh.sh > 0)) return false;
  Object.assign(c, { path: [c.at, k], at: k, away, cross: true, go: CROSS }); return true;
}

export function newBattle(S, foe = makeFoe(S), place = null) {
  const up = S.ship.up;
  const me = makeShip({
    name: 'ty', kind: 'me', hull: S.ship.hull, max: S.ship.max, up: { ...up, lad: 0 }, wp: S.ship.wp, react: 4 + HULLS[S.ship.kind].react + Math.floor((up.dzi + up.tar + up.sil - 3) * 0.75),
    crew: S.crew.map((c, i) => ({ ...c, i, at: HOME[c.sk], go: 0 })),
  });
  // Najpierw energia dla posiadanej broni, reszta w tarcze i silnik.
  const need = S.ship.wp.reduce((a, id) => a + WEAPONS[id].en, 0);
  power(me, [...Array(need).fill('dzi'), 'tar', 'tar', 'sil', 'dzi', 'tar', 'tar', 'dzi', 'sil', 'dzi', 'sil', 'tar', 'dzi']);
  me.sh = layers(me); foe.sh = layers(foe); if (place === 'mgl') me.fog = foe.fog = 0.15;
  return { me, foe, place, rock: 5, think: 0, cargo: S.cargo, sel: null, paused: true, t: 0, shots: [], fx: [], log: '', end: null, loot: 1, demand: Math.max(60, Math.round(cargoValue(S) * 0.4)) };
}
export function makeFoe(S, id, p = threat(S) * rnd(0.85, 1.15)) {
  id ??= pick(Object.keys(FOES).filter(k => p >= FOES[k].from && !FOES[k].only));
  const F = FOES[id], lv = k => Math.max(1, Math.min(4, Math.round(p * k)));
  const up = { dzi: lv(1.1 * F.dzi), tar: p < 0.8 ? 0 : F.tar && lv(0.95 * F.tar), sil: lv(0.8 * F.sil) }, hull = Math.round((6 + p * 4.6) * F.hull);
  const foe = makeShip({ name: pick(F.names), kind: id, hull, max: hull, up, wp: F.wp.slice(0, Math.max(F.guns ?? 1, Math.min(3, Math.round(p * 0.95)))), react: 0 });
  // Broń musi mieć zasilanie, inaczej wróg byłby bezbronny.
  while (up.dzi < 4 && foe.wp.reduce((a, q) => a + WEAPONS[q.id].en, 0) > up.dzi + 1) foe.sys.dzi.lv = ++up.dzi;
  for (const k of KEYS) foe.sys[k].en = cap(foe.sys[k]);
  foe.boss = !!F.boss; foe.react = used(foe); foe.aim = pick(KEYS);
  foe.slow = (F.boss ? 0.8 : 1.25 / Math.min(1.25, 0.9 + p * 0.1));    // wróg ładuje wolniej, bo gracz ma jeszcze ładunek do stracenia
  foe.hands = 0.7 + p * 0.12;                         // sprawność jego ludzi przy naprawach
  foe.crew = Array.from({ length: F.hands ?? (F.boss ? 4 : p < 0.8 ? 2 : 3) }, (_, i) => ({ foe: true, i, hp: 2.2, at: ROOMS[i], go: 0 }));
  return foe;
}

function volley(B, from, w) {
  const W = WEAPONS[w.id], mine = from === B.me;
  for (let i = 0; i < W.shots; i++) B.shots.push({ mine, id: w.id, n: from.wp.indexOf(w), t: -i * 0.22, aim: from.aim, next: W.wide && pick(NEAR[from.aim]) });
  B.fx.push({ k: 'fire', mine, id: w.id, t: 0 });
  if (!mine && Math.random() < 0.5) from.aim = pick(ROOMS);
}
function wound(B, c, n) { c.hp -= n; if (c.foe) { if (c.hp <= 0 && !c.dead) { c.dead = true; B.log = 'wróg traci człowieka'; B.fx.push({ k: 'kill', t: 0 }); } return; } if (c.hp <= 0 && !c.dead) { c.dead = true; B.log = `${c.n} nie żyje`; B.fx.push({ k: 'dead', t: 0 }); if (B.sel === c.i) B.sel = null; } }
function damage(B, to, k, n) {
  const r = to.sys[k], mine = to === B.foe; to.hull -= n;
  if (k === 'dzi' && Math.random() < 0.3) { const w = pick(to.wp.filter(w => !w.brk)); if (w) { w.brk = 1; w.ch = 0; if (!mine) B.log = `zepsuta broń: ${WEAPONS[w.id].name}`; } }
  if (k !== 'lad') r.dmg = Math.min(cap(r), r.dmg + 1);
  else if (mine) { if (Math.random() < 0.6) to.hull--; B.loot *= 0.6; }
  else {
    steal(B);
    if (B.cargo.pal && Math.random() < 0.35) { if (!--B.cargo.pal) delete B.cargo.pal; to.hull--; r.fire = Math.max(r.fire, 0.6); B.log = 'paliwo wybuchło!'; }
  }
  for (const c of [...inRoom(to, k), ...guests(B, to, k)]) wound(B, c, c.foe ? 0.25 : 0.4);
}
function hit(B, s) {
  const to = s.mine ? B.foe : B.me, W = WEAPONS[s.id], r = to.sys[s.aim];
  const fx = k => B.fx.push({ ...s, k, t: 0 });
  if (W.wide) fx('beam');
  if (Math.random() < evade(to) - (!s.mine && B.foe.boss ? 0.2 : 0)) return fx('miss');
  if (to.sh > 0 && W.wide) {                          // promień słabnie na tarczach, ale przechodzi
    const n = W.dmg - to.sh; to.sh--; to.shT = 0;
    if (n <= 0) return fx('shield');
    damage(B, to, s.aim, n); return fx('hit');
  }
  if (to.sh > 0 && !W.pierce) {
    const over = (W.strip ?? 1) - to.sh; to.sh = Math.max(0, -over); to.shT = 0;
    if (!W.strip || over <= 0) return fx('shield');      // nadmiar jonów przebija się do systemu
  }
  if (W.stun) r.stun = Math.max(r.stun, W.stun);
  if (W.dmg) damage(B, to, s.aim, W.dmg);
  if (W.wide) damage(B, to, s.next, 1);
  if (Math.random() < (W.fire ?? 0) && !r.hole) r.fire = Math.max(r.fire, 0.4);
  if (Math.random() < (W.hole ?? 0)) r.hole = 1;
  fx(W.stun ? 'stun' : 'hit');
}
const broken = (sh, k) => sh.sys[k].fire || sh.sys[k].hole || sh.sys[k].dmg || (k === 'dzi' && sh.wp.some(w => w.brk));
const punch = c => c.foe ? 0.2 : c.sk === 'str' ? 0.38 : 0.27;     // obrażenia na sekundę w walce wręcz
function brawl(B, a, b, dt) { const x = a.reduce((s, c) => s + punch(c), 0), y = b.reduce((s, c) => s + punch(c), 0); wound(B, b[0], x * dt); wound(B, a[0], y * dt); }
function steal(B) { const g = pick(Object.keys(B.cargo)); if (g) { if (!--B.cargo[g]) delete B.cargo[g]; B.lost = (B.lost || 0) + 1; } }
function sabotage(B, sh, k, n) {
  if ((sh.sab[k] = (sh.sab[k] ?? 0) + n) < 1) return;
  sh.sab[k] = 0; const r = sh.sys[k], mine = sh === B.me;
  if (k === 'lad') { if (mine) steal(B); else B.loot = Math.max(B.loot, Math.min(1.5, B.loot + 0.15)); }
  else if (r.dmg < cap(r)) r.dmg++; else sh.hull--;
  B.fx.push({ k: mine ? 'hit' : 'stun', mine: !mine, aim: k, t: 0 });
  B.log = mine ? 'intruzi niszczą statek!' : k === 'lad' ? 'twoi pakują łup' : 'twoi psują system wroga';
}
// Załoga wroga: broni się przed intruzami, naprawia najgorszy pokój, a korsarze ruszają na abordaż.
function think(B) {
  const f = B.foe, live = f.crew.filter(c => c.hp > 0), home = live.filter(c => !c.away), away = live.filter(c => c.away && !(c.go > 0)), raid = FOES[f.kind]?.raid;
  if (raid && !B.raid && B.t > 4 && B.me.sh <= 0 && home.length) {
    const k = pick(ROOMS); let n = 0; for (const c of [...home].reverse()) if (n < raid && order(B, f, c, B.me, k)) n++;
    if (n) { B.raid = true; B.log = 'abordaż! obcy lecą na twój pokład'; B.fx.push({ k: 'raid', t: 0 }); }
    return;
  }
  for (const c of away) if (B.me.sys[c.at].air < 0.6) { const k = ROOMS.filter(k => B.me.sys[k].air > 0.8); if (k.length) send(B.me, c, pick(k)); }   // ucieka z próżni
  else if (!inRoom(B.me, c.at).length && c.at !== 'lad' && B.me.sys[c.at].dmg >= cap(B.me.sys[c.at])) { const k = KEYS.find(k => B.me.sys[k].dmg < cap(B.me.sys[k])); if (k) send(B.me, c, k); }
  const alarm = ROOMS.find(k => guests(B, f, k).length), worst = ROOMS.filter(k => broken(f, k)).sort((a, b) => f.sys[b].fire - f.sys[a].fire)[0];
  home.forEach((c, i) => send(f, c, alarm ?? (c.hp < 1 || (c.at === 'med' && c.hp < 2) ? 'med' : i === 0 && worst ? worst : ROOMS[c.i])));
}
function bump(B, s) { const to = s.mine ? B.foe : B.me, up = to.sh > 0; if (up) { to.sh--; to.shT = 0; } else damage(B, to, s.aim, 1); B.fx.push({ ...s, k: up ? 'shield' : 'rock', t: 0 }); }
function rooms(B, sh, dt) {
  const mine = sh === B.me, worst = mine ? null : ROOMS.filter(k => broken(sh, k)).sort((a, b) => sh.sys[b].fire - sh.sys[a].fire)[0];
  for (const c of sh.crew) if (c.go > 0) c.go -= dt;
  for (const k of ROOMS) {
    const r = sh.sys[k], crew = inRoom(sh, k), alien = guests(B, sh, k), all = [...crew, ...alien]; r.stun = Math.max(0, r.stun - dt);
    let hands = mine ? crew.reduce((a, c) => a + (c.sk === 'mec' ? 1.7 + 0.2 * level(c) : 1), 0) * (B.cargo.cze ? 1.3 : 1) : k === worst && crew.length ? sh.hands : 0;
    if (alien.length) { hands = 0; if (crew.length) brawl(B, crew, alien, dt); else sabotage(B, sh, k, alien.length * dt / 7); }
    r.air = Math.max(0, Math.min(1, r.air + (r.open ? -dt / 3 : dt / 6)));
    if (r.air < 0.3) { r.fire = Math.max(0, r.fire - dt / 2); for (const c of all) wound(B, c, dt * 0.25); }
    if (k === 'med' && !r.dmg && !r.fire && !alien.length) for (const c of crew) c.hp = Math.min(c.foe ? 2.2 : HP, c.hp + dt * (c.foe ? 0.04 : 0.1));
    if (r.hole) r.fire = Math.max(0, r.fire - dt / 2);
    if (r.fire > 0) {
      r.fire = Math.min(1, r.fire + dt / 16 - hands * dt / 5); r.burn += dt;
      for (const c of all) wound(B, c, dt * 0.05);
      if (r.burn > 6) {
        r.burn = 0;
        if (k !== 'lad') r.dmg = Math.min(cap(r), r.dmg + 1); else if (mine) { const g = Object.keys(B.cargo)[0]; if (g) { if (!--B.cargo[g]) delete B.cargo[g]; B.lost = (B.lost || 0) + 1; } }
        if (Math.random() < 0.5) sh.hull--;
        if (r.fire > 0.8) { const n = sh.sys[pick(NEAR[k])]; if (!n.fire && !n.hole && n.air > 0.5) n.fire = 0.3; }
      }
      if (r.fire <= 0) { r.fire = 0; r.burn = 0; }
    } else if (r.hole > 0) { for (const c of all) wound(B, c, dt * 0.06); r.hole = Math.max(0, r.hole - hands * dt / 6); }
    else if (k === 'dzi' && hands && sh.wp.some(w => w.brk)) { const w = sh.wp.find(w => w.brk); w.brk = Math.max(0, w.brk - hands * dt / 6); }
    else if (r.dmg > 0) { r.fix += hands * dt / 7; if (r.fix >= 1) { r.fix = 0; r.dmg--; } }
  }
}
function run(B, sh, dt) {
  rooms(B, sh, dt);
  // Broń po kolei dostaje energię, reszta przyspiesza ładowanie.
  let en = eff(sh.sys.dzi); const on = new Set();
  for (const w of sh.wp) { const n = WEAPONS[w.id].en; if (!w.brk && en >= n) { en -= n; on.add(w); } }
  const fast = 1 + 0.2 * en + bonus(sh, 'dzi', 'str');
  for (const w of sh.wp) {
    const T = WEAPONS[w.id].t * (sh.slow ?? 1); w.on = on.has(w);
    if (!w.on) { w.ch = Math.max(0, w.ch - dt / T); continue; }
    w.ch += dt / T * fast;
    if (w.ch >= 1) { w.ch = 0; volley(B, sh, w); }
  }
  const max = layers(sh);
  if (sh.sh > max) sh.sh = max;
  if (sh.sh < max) { sh.shT += dt * (B.place === 'bur' ? 0.5 : 1) * (1 + (eff(sh.sys.tar) % 2) * 0.35 + bonus(sh, 'tar', 'osl')); if (sh.shT >= SHIELD) { sh.shT = 0; sh.sh++; } } else sh.shT = 0;
  if (sh.run) sh.jump += dt * (eff(sh.sys.sil) ? 0.6 + 0.4 * eff(sh.sys.sil) + bonus(sh, 'sil', 'pil') : 0) / JUMP; else sh.jump = Math.max(0, sh.jump - dt / JUMP);
}
export function update(B, dt) {
  for (const f of B.fx) f.t += dt;
  B.fx = B.fx.filter(f => f.t < 0.6);
  if (B.end) B.after = (B.after ?? 0) + dt;
  if (B.paused || B.end) return;
  B.t += dt; B.think -= dt; if (B.think <= 0) { B.think = 0.5; think(B); }
  run(B, B.me, dt); run(B, B.foe, dt);
  if (B.place === 'ast' && (B.rock -= dt) <= 0) {     // głaz: tarcza go zatrzyma, inaczej uszkodzi pokój
    B.rock = rnd(2.5, 5); const to = Math.random() < 0.5 ? B.me : B.foe, k = pick(ROOMS);
    B.shots.push({ rock: true, mine: to === B.foe, aim: k, side: Math.random() < 0.5 ? -20 : 340, t: 0 });
  }
  for (const s of B.shots) { s.t += dt; if (s.t >= (s.rock ? ROCK : FLY)) { s.done = true; if (B.me.hull > 0 && B.foe.hull > 0) (s.rock ? bump : hit)(B, s); } }
  B.shots = B.shots.filter(s => !s.done);
  if (B.me.hull <= 0) B.end = 'lost'; else if (B.foe.hull <= 0) B.end = 'won';
  else if (!B.foe.boss && B.foe.crew.length && B.foe.crew.every(c => c.hp <= 0)) { B.end = 'won'; B.taken = true; B.loot = Math.max(1, B.loot) * 1.8; }
  if (B.end) return;
  const F = FOES[B.foe.kind];
  if (B.foe.hull <= B.foe.max * (F?.flee ?? 0.25) && B.foe.hull < B.foe.max) B.foe.run = true;
  if (B.foe.boss) {                                   // z bossem nikt nie ucieka, więc po długiej walce przegrzewają się reaktory
    if (!B.rage && B.foe.hull <= B.foe.max / 2) {     // druga faza: świeże tarcze i szybsze działa
      B.rage = true; B.foe.slow *= 0.65; B.foe.sh = 4; B.log = 'król wraków wpada w szał!';
      for (const k of ROOMS) Object.assign(B.foe.sys[k], { dmg: 0, fire: 0, hole: 0, stun: 0 });
    }
    B.heat = (B.heat ?? 0) + (B.t > 180 ? dt : 0);
    if (B.heat > 4) { B.heat = 0; B.me.hull--; B.foe.hull--; B.log = 'reaktory się przegrzewają!'; }
  } else if (B.t > 150) { B.foe.run = true; if (!eff(B.foe.sys.sil)) B.foe.jump += dt / 40; }   // żadna walka nie trwa wiecznie
  const out = B.me.crew.filter(c => c.hp > 0 && c.away);
  if (out.length && B.foe.run && !B.warned) { B.warned = true; B.log = 'wróg szykuje skok! zabierz ludzi'; B.fx.push({ k: 'raid', t: 0 }); }
  if (B.me.jump >= 1 && out.length) { B.me.jump = 1; B.log = 'skok czeka, aż ludzie wrócą'; }
  else if (B.me.jump >= 1) B.end = 'fled';
  else if (B.foe.jump >= 1) { B.end = 'gone'; for (const c of out) { c.hp = 0; c.gone = true; } }
}

// Okup: towar, a gdy go brak, gotówka.
export function surrender(S, B) {
  const v = cargoValue(S); B.end = 'paid';
  if (v > 0) return `oddajesz: ${takeCargo(S, B.demand)}`;
  const c = Math.min(S.money, 80 + Math.round(S.money * 0.25)); S.money -= c;
  return `oddajesz ${c} cr`;
}
// Przenosi wynik starcia do stanu gry i zwraca opis.
export function settle(S, B, paid = '') {
  S.ship.hull = Math.max(0, B.me.hull);
  const dead = B.me.crew.filter(c => c.hp <= 0), won = B.end === 'won';
  S.crew = B.me.crew.filter(c => c.hp > 0).map(({ n, sk, xp, hp }) => ({ n, sk, hp: Math.max(0.5, Math.round(hp * 2) / 2), xp: xp + (won ? 2 : 1) }));
  for (const c of dead) note(S, c.gone ? `${c.n} znika razem ze statkiem ${B.foe.name}` : `${c.n} ginie w walce (${B.foe.name})`);
  const sad = (dead.length ? ` żegnaj: ${dead.map(c => c.n).join(', ')}.` : '') + (B.lost ? ` stracony ładunek: ${B.lost}.` : '');
  if (B.end === 'lost') { S.dead = 'statek zniszczony'; return 'twój statek rozpada się na kawałki'; }
  if (B.end === 'fled') return 'skok udany. zgubiłeś ich.' + sad;
  if (B.end === 'gone') return 'wróg ucieka. nic po nim nie zostało.' + sad;
  if (B.end === 'paid') return paid + '.' + sad;
  S.stat.wins++; if (B.foe.kind === 'patrol') fameUp(S, B.fac, -10);
  const c = Math.round((42 + B.foe.max * 6.6) * rnd(0.8, 1.25) * Math.max(0.35, B.loot)); S.money += c;
  const g = pick(['zyw', 'rud', 'pal', 'cze', 'cze', 'lek']), n = B.loot > 0.5 ? addCargo(S, g, int(1, 4)) : 0;
  return `${B.taken ? 'statek przejęty! łup' : 'wróg rozbity! z wraku'}: ${c} cr` + (n ? ` i ładunek (${n}).` : '.') + sad;
}
