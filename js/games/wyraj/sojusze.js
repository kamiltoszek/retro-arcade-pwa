// Charaktery bogów, ich docinki i sojusze na wyspie. Czyste funkcje na stanie S z wyspa.js; indeksy jak w GODS.
export const PACT = 60, GRUDGE = 60, SULK = 20;
// nerve: ostrożność przed atakiem, ally: ile razy silniejszy musi być wspólny wróg, betray: potrafi zdradzić.
export const CHARS = [
  { name: 'porywczy, nie lubi sojuszy', nerve: 0.85, ally: 1.2, lab: 0.4, forge: 0.45 },
  { name: 'cierpliwa i wierna', nerve: 1.2, ally: 0.7, lab: 0.45, forge: 0.3 },
  { name: 'chytry, lubi zdradzać', nerve: 1, ally: 0.6, lab: 0.4, forge: 0.35, betray: true },
  { name: 'pracowity, liczy siły', nerve: 1.05, ally: 0.95, lab: 0.5, forge: 0.4 },
];
export const TALK = [
  { start: ['usłysz mój grom', 'ta wyspa jest moja'], bierze: ['twój gród już płonie', 'i po krzyku'], traci: ['zapłacisz za to', 'to tylko jedna bitwa'], epoka: ['kuję nowe gromy'], tak: ['niech będzie, ale ja prowadzę'], nie: ['sam dam sobie radę', 'sojusz? z tobą?'], oferta: ['wspólny wróg czeka. idziemy?'], zdrada: ['tchórz! zapamiętam to'], cud: ['patrz w niebo'], koniec: ['jeszcze zagrzmi...'] },
  { start: ['ziemia mnie zna', 'spokojnie, mam czas'], bierze: ['ziemia wraca do mnie'], traci: ['odrośniemy', 'ziemia pamięta'], epoka: ['dobre żniwa, nowa epoka'], tak: ['zgoda, siejmy razem'], nie: ['jeszcze nie pora'], oferta: ['razem przetrwamy. zgoda?'], zdrada: ['tak odpłacasz za chleb?'], cud: ['patrz, jak rosną'], koniec: ['wracam do ziemi'] },
  { start: ['widzę cię we mgle', 'policzyłem twoje owce'], bierze: ['drzwi były otwarte', 'twoi ludzie sami przyszli'], traci: ['tego chciałem... prawie', 'ciesz się, póki możesz'], epoka: ['wiem coś, czego nie wiesz'], tak: ['zaufaj mi', 'jesteśmy jak bracia'], nie: ['wolę popatrzeć'], oferta: ['mam dla ciebie propozycję...'], zdrada: ['uczysz się ode mnie'], cud: ['chodźcie do mnie, chodźcie'], koniec: ['spotkamy się pod ziemią'], sam: ['przyjaźń się skończyła', 'nic osobistego'] },
  { start: ['żar już gotowy', 'moja kuźnia nie śpi'], bierze: ['solidna robota'], traci: ['przekuję to na zemstę', 'słaby hart, poprawię'], epoka: ['nowy stop, nowa epoka'], tak: ['umowa stoi, jak ze stali'], nie: ['to się nie kalkuluje'], oferta: ['policzyłem: razem wygramy'], zdrada: ['pękło jak zły miecz'], cud: ['zbrojownia pełna'], koniec: ['ogień wygasł'] },
];

export const pact = (S, a, b) => S.pacts.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a));
export const hostile = (S, a, b) => a !== b && !pact(S, a, b);
export const bound = (S, g) => S.pacts.find(p => p.a === g || p.b === g);
export const alive = (S, g) => S.sec.some(s => s.own === g || s.arm.some(a => a.g === g)) || S.march.some(m => m.g === g);
export const living = S => S.gods.map((_, g) => g).filter(g => alive(S, g));
export function force(S, g) {
  let n = 0; for (const s of S.sec) { if (s.own === g) n += s.free + s.nauka + s.kuznia + s.modly; for (const a of s.arm) if (a.g === g) n += a.n; } for (const m of S.march) if (m.g === g) n += m.n;
  return n * (1 + S.gods[g].tech * 0.4);
}
// Bóg chce sojuszu, gdy ktoś trzeci jest dla niego dość groźny.
export function wants(S, g, o) {
  const rest = living(S).filter(i => i !== g && i !== o); if (!rest.length || bound(S, g) || bound(S, o) || (o === S.me && S.gods[g].grudge)) return false;
  return Math.max(...rest.map(i => force(S, i))) >= force(S, g) * CHARS[S.gods[g].id].ally;
}
// Dlaczego gracz nie może teraz prosić o sojusz: '' znaczy, że może.
export function blocked(S, g) {
  if (living(S).length < 3) return 'sami'; if (pact(S, S.me, g)) return 'jest'; if (bound(S, S.me)) return 'mam'; if (bound(S, g)) return 'ma';
  return S.gods[g].grudge ? 'uraz' : S.gods[g].ask > S.t && S.offer?.g !== g ? 'czeka' : '';
}
export function join(S, a, b, ev) { S.pacts.push({ a, b, t: PACT }); if (S.offer && (a === S.me || b === S.me || S.offer.g === a || S.offer.g === b)) S.offer = null; ev.push({ k: 'pakt', a, b }); }
export function ask(S, g, ev = []) {
  if (blocked(S, g)) return ev;
  if (S.offer?.g === g || wants(S, g, S.me)) join(S, S.me, g, ev); else { S.gods[g].ask = S.t + SULK; ev.push({ k: 'odmowa', g }); }
  return ev;
}
// Zdradzony gracza już nie zaufa, a reszta przez minutę nie chce z nim rozmawiać.
export function betray(S, by, o, ev = []) {
  const p = pact(S, by, o); if (!p) return ev; S.pacts = S.pacts.filter(q => q !== p);
  if (by === S.me) { S.gods[o].grudge = true; S.offer = null; for (const G of S.gods) G.ask = S.t + GRUDGE; }
  ev.push({ k: 'zdrada', by, o }); return ev;
}
export function tick(S, dt, ev) {
  if (S.gods.length < 3) return;
  const live = living(S);
  S.gods.forEach((G, g) => { if (!G.out && !live.includes(g)) { G.out = true; ev.push({ k: 'odpada', g }); } });
  for (const p of S.pacts) { p.t -= dt; if (live.length < 3 || p.t <= 0 || !live.includes(p.a) || !live.includes(p.b)) { p.t = 0; if (live.includes(p.a) && live.includes(p.b)) ev.push({ k: 'minal', a: p.a, b: p.b }); } }
  S.pacts = S.pacts.filter(p => p.t > 0);
  if (S.offer && ((S.offer.t -= dt) <= 0 || live.length < 3 || !live.includes(S.offer.g))) S.offer = null;
}
// Rywal sam szuka sprzymierzeńca. Na łagodnym poziomie rywale nie zmawiają się między sobą.
export function court(S, g, ev) {
  if (S.gods.length < 3 || S.t < 15 || bound(S, g)) return;
  if (!S.offer && S.hush <= S.t && wants(S, g, S.me) && Math.random() < 0.25) { S.offer = { g, t: 15 }; S.hush = S.t + 40; ev.push({ k: 'oferta', g }); return; }
  if (!S.lvl) return;
  const o = living(S).find(o => o !== g && o !== S.me && wants(S, g, o) && wants(S, o, g));
  if (o !== undefined && Math.random() < 0.05 * S.lvl) join(S, g, o, ev);
}
export function valid(S) {
  const g = v => Number.isInteger(v) && v >= 0 && v < S.gods.length, num = v => Number.isFinite(v) && v >= 0;
  return Array.isArray(S.pacts) && S.pacts.every(p => g(p?.a) && g(p.b) && p.a !== p.b && num(p.t)) && num(S.hush) && (S.offer === null || (g(S.offer?.g) && S.offer.g !== S.me && num(S.offer.t)))
    && S.gods.every(G => num(G.ask) && typeof G.grudge === 'boolean' && typeof G.out === 'boolean');
}
