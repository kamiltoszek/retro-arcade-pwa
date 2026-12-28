// Kampania Wyraju: pięć wysp i pula ludzi, którzy czekają w zaświatach na następne lądowanie. Stan C to czysty JSON.
import { GODS, ERAS, newIsle, total, valid as isle } from './wyspa.js';

export const MIN = 6, START = 40, BACK = 0.12, WAIT = 45;
// foes: ilu rywali, tech: epoka startu wszystkich, men: ludzie rywala, str: o ile szybciej rywal pracuje i się mnoży.
export const ISLES = [
  { name: 'Łęg', tech: 0, land: 7, men: 8, str: 0.92, foes: 1 }, { name: 'Brzezina', tech: 1, land: 8, men: 9, str: 0.95, foes: 2 }, { name: 'Bursztyn', tech: 1, land: 9, men: 10, str: 0.98, foes: 2 },
  { name: 'Żeleźnica', tech: 2, land: 10, men: 12, str: 1.02, foes: 3 }, { name: 'Kruczy Ostrów', tech: 3, land: 11, men: 14, str: 1.04, foes: 3 },
];
export const room = C => Math.min(C.pool, 16 + ISLES[C.n].tech * 4);
// Rywale na wyspie n, zaczynając od głównego.
export const rivals = (C, n = C.n) => [0, 1, 2].slice(0, ISLES[n].foes).map(i => C.foes[(n + i) % 3]);
const plan = C => { C.land = Math.max(MIN, Math.min(room(C), 10 + C.n)); };

export function newCamp({ lvl = 1, god = 0 } = {}) {
  const f = GODS.map((_, i) => i).filter(i => i !== god).sort(() => Math.random() - 0.5);
  const C = { lvl, god, n: 0, pool: START, land: 0, pts: 0, best: 0, foes: ISLES.map((_, i) => f[i % f.length]), last: null, S: null, end: '' };
  plan(C); return C;
}
// Z kilku prób na jednej wyspie liczy się najlepsza, więc przegrywaniem nie nabije się punktów.
export const score = C => C.pts + Math.max(C.best, C.S?.pts ?? 0);
export const count = (C, d) => { C.land = Math.max(MIN, Math.min(room(C), C.land + d)); };
export function landing(C) {
  const I = ISLES[C.n]; C.pool -= C.land;
  C.S = newIsle({ lvl: C.lvl, god: C.god, foes: rivals(C), rivals: I.foes, tech: I.tech, land: I.land, men: C.land, foeMen: I.men, str: I.str });
}
// Po wyspie (po wygranej zawsze jest kim płynąć dalej): ocaleni częściowo wracają do Wyraju, a przegrana wyspa czeka na drugą próbę, póki jest kogo wysłać.
export function settle(C) {
  const S = C.S, won = S.end === 'won', back = won ? Math.max(Math.floor(total(S, S.me) * BACK), 10 - C.pool) : 0, name = ISLES[C.n].name;
  C.best = Math.max(C.best, S.pts); C.pool += back; C.S = null; C.last = { won, back, name };
  if (won) { C.pts += C.best; C.best = 0; C.n++; }
  if (C.n === ISLES.length) { C.end = 'won'; C.pts += Math.round(C.pool * 2 * (1 + C.lvl * 0.5)); }
  else if (C.pool < MIN) C.end = 'lost'; else plan(C);
}
// Zapis v1 to sama wyspa, v2 nie zna sojuszy, a v3 miał rudę zamiast specjalizacji.
export function migrate(d, v) {
  const C = v === 1 ? d && { ...newCamp({ lvl: d.lvl, god: d.gods?.[0]?.id }), pool: START - 10, S: { ...d, str: 1 } } : d;
  if (!Array.isArray(C?.S?.gods) || !Array.isArray(C.S.sec)) return C;
  const S = { ...C.S, sec: C.S.sec.map(({ ore, ...s }) => ({ ...s, spec: ore === 3 ? 'kuznia' : '' })) };
  return { ...C, S: v > 2 ? S : { ...S, pacts: [], offer: null, hush: 0, gods: S.gods.map(G => ({ ...G, ask: 0, grudge: false, out: false })) } };
}
export function valid(C) {
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  return !!C && !C.end && int(C.lvl, 0, 2) && int(C.god, 0, 3) && int(C.n, 0, ISLES.length - 1) && int(C.pool, 0, 9999) && int(C.pts, 0, 1e9) && int(C.best, 0, 1e9)
    && Array.isArray(C.foes) && C.foes.length === ISLES.length && C.foes.every((f, i) => int(f, 0, 3) && f !== C.god && f === C.foes[i % 3]) && new Set(C.foes).size === 3
    && (C.last === null || (typeof C.last?.name === 'string' && int(C.last.back, 0, 9999)))
    && (C.S ? isle(C.S) : C.pool >= MIN && int(C.land, MIN, room(C)));
}
