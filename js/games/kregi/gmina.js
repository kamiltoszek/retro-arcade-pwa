// Kampania Kręgów: noce, wsie, ludzie, warsztat. Bez rysowania; stan S to czysty JSON.
import { CLS, RANKS, PEOPLE, FOES, KINDS, TROP, CIRCLES, LOST, VILLAGES, UPS, HIRE, LEVELS, SQUAD, ROSTER, TALENTS, COMMON, SCARS, MAXSCARS, PERKS, QUIET, WEATHER, SAVE } from './dane.js';
import { int, pick, newBattle } from './pole.js';

export const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; };
export const rank = m => RANKS.reduce((a, r, i) => m.xp >= r[1] ? i : a, 0);
function person(S, cls) {
  const free = PEOPLE.filter(n => !S.men.some(m => m.n === n) && !S.dead.some(d => d.n === n));
  return { id: S.next++, n: pick(free.length ? free : PEOPLE), cls, xp: 0, k: 0, rest: 0, in: false, tal: [], scars: [] };
}
/* ---------- talenty i blizny ---------- */
export const tiers = cls => [...TALENTS[cls], COMMON];
export const talent = (m, k) => tiers(m.cls).flat().find(t => t[0] === k);
// Para, z której trzeba jeszcze wybrać, albo undefined. Pary odblokowują kolejne stopnie.
export const choice = m => tiers(m.cls).find((t, i) => rank(m) > i && !t.some(([k]) => m.tal.includes(k)));
export const waiting = S => S.men.find(choice);
export function learn(m, k) { if (!choice(m)?.some(t => t[0] === k)) return false; m.tal.push(k); return true; }
export const scarText = s => s.k === 'zaw' ? SCARS.zaw.info + FOES[s.foe].name : SCARS[s.k].info;
export function wound(m, fell) {
  if (m.scars.length >= MAXSCARS) return null;
  const no = k => !m.scars.some(s => s.k === k); let s;
  if (fell === 'ogien' && no('ogn')) s = { k: 'ogn' }; else if (FOES[fell] && no('zaw') && Math.random() < 0.5) s = { k: 'zaw', foe: fell }; else s = { k: pick(['kul', 'rec', 'nie'].filter(no)) };
  m.scars.push(s); return s;
}
// Zapis v1 nie miał talentów: przodownik dostawał stały, a polegli byli samymi imionami.
export function migrate(S) {
  const old = { str: 'czu', zwi: 'uni', mys: 'dal', san: 'lec' };
  for (const m of S.men) { m.tal = rank(m) >= 2 ? [old[m.cls]] : []; m.scars = []; }
  for (const u of S.b?.units ?? []) if (u.me) { u.tal = u.rank >= 2 ? [old[u.kind]] : []; u.scars = []; }
  S.dead = S.dead.map(n => ({ n })); return S;
}
export function newGame(lvl = 1) {
  const S = { lvl, night: 0, money: LEVELS[lvl].money, kl: 0, trop: 0, vil: VILLAGES.map(() => 0), sig: [], men: [], dead: [], up: {}, pts: 0, next: 1, b: null, job: null, rep: null, over: '' };
  for (const c of ['str', 'zwi', 'mys', 'san', 'str', 'zwi']) S.men.push(person(S, c));
  dawn(S); return S;
}
export const lost = S => S.vil.filter(c => c >= CIRCLES).length;
export const works = (S, k) => S.vil[VILLAGES.findIndex(v => v[3] === k)] < QUIET;
export const hireCost = S => works(S, 'rem') ? HIRE / 2 : HIRE;
export const upCost = (S, u) => u.cost - (works(S, 'kuz') ? 20 : 0);
export const gear = S => ({ ...S.up, str: works(S, 'str'), les: works(S, 'les') });
// Podzięka uratowanej wsi. rode: id tych, którzy jechali.
function thank(S, i, rode, msg) {
  const k = VILLAGES[i][3]; let t = PERKS[k].thx;
  if (k === 'rem') { if (S.men.length < ROSTER) { const m = person(S, pick(Object.keys(CLS))); S.men.push(m); t += `: ${m.n}`; } else { S.money += HIRE; t = `+${HIRE} zł, bo brak miejsc`; } }
  else if (k === 'prz') for (const m of S.men) m.rest = Math.max(0, m.rest - 2);
  else if (k === 'mly') S.money += 50; else if (k === 'kuz') S.kl += 2; else if (k === 'str') { for (const m of S.men) if (rode.includes(m.id)) m.xp++; } else S.trop = Math.min(TROP, S.trop + 1);
  msg.push(`w podzięce: ${t}`);
}
export const fit = S => S.men.filter(m => !m.rest);
export const squad = S => S.men.filter(m => m.in && !m.rest).slice(0, SQUAD);
export function toggle(S, m) { if (m.rest) return false; if (!m.in && squad(S).length >= SQUAD) return false; m.in = !m.in; return true; }
function fill(S) { for (const m of S.men) if (m.rest) m.in = false; for (const m of fit(S)) if (squad(S).length < SQUAD) m.in = true; }

// Skład obcych: budżet rośnie z nocą i poziomem trudności.
export function horde(S, kind) {
  const L = LEVELS[S.lvl]; let left = (kind === 'mat' ? 22 : 8 + Math.min(S.night, 12) * 1.7) * L.foe * (kind === 'krag' ? 1.1 : 0.95); const r = kind === 'mat' ? ['sie'] : [];
  while (left >= 2 && r.length < 11) { const k = pick(Object.keys(FOES).filter(k => FOES[k].from <= S.night && FOES[k].cost <= left && FOES[k].cost && !(k === 'pur' && r.filter(q => q === k).length > 1))); r.push(k); left -= FOES[k].cost; }
  return r;
}
// Nowa noc: ranni zdrowieją, wsie płacą składkę, pojawiają się dwa nowe sygnały.
export function dawn(S) {
  S.night++;
  for (const m of S.men) if (m.rest) m.rest = Math.max(0, m.rest - (S.up.szp ? 2 : 1));
  if (S.night > 1) S.money += (VILLAGES.length - lost(S)) * 5 + (works(S, 'mly') ? 15 : 0);
  if (S.men.length < SQUAD) S.men.push(person(S, pick(Object.keys(CLS))));          // ktoś zawsze się zgłosi
  const at = shuffle(VILLAGES.map((_, i) => i).filter(i => S.vil[i] < CIRCLES)).slice(0, 2), kinds = S.night === 1 ? ['krag', 'krag'] : shuffle(['krag', 'lud', 'siew']);
  S.sig = at.map((v, i) => ({ v, kind: kinds[i], foes: horde(S, kinds[i]), w: S.night === 1 ? '' : pick(['', ...Object.keys(WEATHER)]) })); fill(S);
}
export const ready = S => S.trop >= TROP;
export const final = S => ({ v: -1, kind: 'mat', foes: horde(S, 'mat') });
export function start(S, job) { S.job = job; S.b = newBattle(job.kind, squad(S).map(m => ({ ...m, tal: [...m.tal], scars: m.scars.map(s => ({ ...s })), rank: rank(m) })), job.foes, { aim: LEVELS[S.lvl].aim, up: gear(S), w: job.w }); S.sent = S.b.units.filter(u => u.me).map(u => u.man); }
const ring = (S, i, msg) => { if (S.vil[i] >= CIRCLES) return; S.vil[i]++; msg.push(S.vil[i] >= CIRCLES ? `${VILLAGES[i][0]}: wieś pusta` : `${VILLAGES[i][0]}: przybył krąg` + (S.vil[i] === QUIET ? `, ${PERKS[VILLAGES[i][3]].name} nie działa` : '')); };
// Zamyka noc: rozlicza bitwę (albo jej brak) i zaniedbane sygnały. Raport trafia do S.rep.
export function settle(S) {
  const B = S.b, J = S.job, won = B?.end === 'won', K = J && KINDS[J.kind], msg = [], men = [];
  if (B) {
    const medic = B.units.some(u => u.me && !u.dead && u.kind === 'san');
    for (const u of B.units.filter(u => u.me)) {
      const m = S.men.find(m => m.id === u.man), was = rank(m); let t = 'cało';
      m.xp += u.kills + (won ? 1 : 0) + (u.care ? 1 : 0); m.k += u.kills;
      // Powalony ma szansę tylko wtedy, gdy koledzy utrzymali pole.
      if (u.dead) { if (won && Math.random() < SAVE[+medic]) { m.rest = works(S, 'prz') ? 3 : 4; const s = wound(m, u.fell); t = 'ciężko ranny' + (s ? `, blizna: ${SCARS[s.k].name}` : ''); } else { S.men = S.men.filter(q => q !== m); S.dead.push({ n: m.n, cls: m.cls, r: rank(m), k: m.k, night: S.night, v: J.v, by: B.end === 'away' ? '' : u.fell ?? '' }); t = B.end === 'away' ? 'został w polu' : 'poległ'; } }
      else if (u.hp < u.max) { m.rest = Math.max(1, Math.ceil((u.max - u.hp) / u.max * 3) - (works(S, 'prz') ? 1 : 0)); t = `rany, przerwa: ${m.rest}`; }
      men.push({ n: m.n, cls: m.cls, t, k: u.kills, care: u.care ?? 0, up: t !== 'poległ' && t !== 'został w polu' && rank(m) > was, bad: u.dead });
    }
    if (won && men.some(m => m.bad)) msg.push(`szansa powalonych: ${SAVE[+medic] * 100}%, ${medic ? 'był sanitariusz' : 'bez sanitariusza'}`);
    S.pts += B.pts + (won ? 100 + S.night * 5 : 0);
    if (won) { S.money += K.money + B.saved * 10; S.kl += K.kl + B.units.filter(u => !u.me && u.dead).length / 3 | 0; S.trop = Math.min(TROP, S.trop + K.trop); if (J.v >= 0 && S.vil[J.v] > 0) { S.vil[J.v]--; msg.push(`${VILLAGES[J.v][0]}: krąg zniknął`); } if (won && J.v >= 0) thank(S, J.v, B.units.filter(u => u.me).map(u => u.man), msg); }
  }
  for (const s of S.sig) if (!(won && s.v === J.v)) ring(S, s.v, msg);
  if (won && J.kind === 'mat') { S.over = 'won'; S.pts += 1000 + 500 * S.lvl; } else if (lost(S) >= LOST) S.over = 'lost';
  S.rep = { won, kind: J?.kind ?? '', end: B?.end ?? '', msg, men }; S.b = S.job = null; delete S.sent;
  if (!S.over) dawn(S);
}
// Odwrót: z pola wracają tylko ci, którzy stoją przy starcie (trzy dolne rzędy).
export function retreat(S) { for (const u of S.b.units) if (u.me && !u.dead && u.y < 17) u.dead = true; S.b.end = 'away'; S.b.q = []; }
export function hire(S, cls) { const c = hireCost(S); if (S.money < c || S.men.length >= ROSTER) return false; S.money -= c; S.men.push(person(S, cls)); fill(S); return true; }
export function buy(S, k) { const u = UPS.find(u => u.k === k), c = upCost(S, u); if (S.up[k] || S.money < c || S.kl < u.kl) return false; S.money -= c; S.kl -= u.kl; S.up[k] = 1; return true; }
