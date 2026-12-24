// Test zasad Tactical Strike: node tools/strike.mjs. Mapa, sklep, ładunek, strzały i całe mecze samych botów.
let seed = 11;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fake = () => new Proxy({ measureText: t => ({ width: String(t).length * 7 }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: fake }) };
const M = await import('../js/games/strike/mapa.js'), D = await import('../js/games/strike/dane.js'), { newRound, far } = await import('../js/games/strike/walka.js'), { default: game } = await import('../js/games/strike.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('BŁĄD: ' + m); } };
const IDLE = { x: 0, y: 0 }, kits = () => [0, 1].map(() => [0, 1, 2, 3].map(D.kit));
const round = (o = {}) => newRound({ foe: 1, att: 0, plan: 'A', kits: kits(), on() {}, ...o });
const only = R => { for (const m of R.men) if (m !== R.me && m.t === 0) { m.x = 15; m.y = 325; } };   // koledzy z dala od próby

/* mapa: każde stanowisko wolne i osiągalne, symetrycznie widać */
const f = M.field(M.SPAWN.att[0].x, M.SPAWN.att[0].y);
const pts = [...M.SPAWN.att, ...M.SPAWN.def, ...Object.values(M.SPOTS).flat(), ...Object.values(M.PLANT_AT).flat(), ...Object.values(M.ROUTES).flat(2)];
for (const p of pts) ok(M.fits(p.x, p.y) && Number.isFinite(f[Math.floor(p.y / 10) * M.MW + Math.floor(p.x / 10)]), `punkt mapy ${p.x},${p.y} zajęty albo odcięty`);
for (const k in M.PLANT_AT) for (const p of M.PLANT_AT[k]) ok(M.siteAt(p.x, p.y) === k, `miejsce podłożenia poza celem ${k}`);
ok(!M.SPAWN.att.some(a => M.SPAWN.def.some(d => M.sees(a, d, [], 999))), 'ekipy widzą się na starcie');
{ const a = { x: 50, y: 85 }, b = { x: 50, y: 115 }; ok(M.sees(a, b, []), 'widać po prostej'); ok(!M.sees(a, b, [{ x: 50, y: 100, age: 1 }]), 'dym zasłania'); }

/* ładunek: podłożenie, wybuch, rozbrojenie */
{
  const R = round(); for (const m of R.men) if (m.t) m.stun = 999; only(R); Object.assign(R.me, M.PLANT_AT.A[0]);
  ok(R.canUse(R.me) === 'plant', 'niosący w celu może podłożyć');
  for (let t = 0; t < 2.6; t += 1 / 60) R.update(1 / 60, { ...IDLE, use: true, wasUse: t > 0 });
  ok(R.bomb.st === 'set', 'ładunek podłożony'); R.me.x = 145; R.me.y = 315; for (const m of R.men) if (m.t) { m.x = 150; m.y = 25; }
  for (let t = 0; t < 26 && !R.end; t += 1 / 60) R.update(1 / 60, IDLE);
  ok(R.end?.t === 0, 'po podłożeniu wygrywają atakujący');
}
{
  const R = round({ att: 1 }); only(R); for (const m of R.men) if (m.t) { m.stun = 999; m.x = 145; m.y = 315; }
  Object.assign(R.bomb, { st: 'set', by: null, x: 45, y: 88, site: 'A', left: 10 }); Object.assign(R.me, { x: 45, y: 85 });
  ok(R.canUse(R.me) === 'defuse', 'obrońca przy ładunku może rozbroić');
  for (let t = 0; t < 5 && !R.end; t += 1 / 60) R.update(1 / 60, { ...IDLE, use: true });
  ok(R.end?.why === 'rozbrojony' && R.end.t === 0, 'rozbrojenie wygrywa rundę');
}
/* strzał: trafia przed siebie, mur zatrzymuje */
{
  const R = round(), e = R.men[4]; only(R); for (const m of R.men) if (m.t && m !== e) { m.x = 285; m.y = 325; m.stun = 999; }
  Object.assign(R.me, { x: 60, y: 195, a: 0 }); Object.assign(e, { x: 30, y: 195, stun: 999 }); R.me.a = Math.PI;
  for (let t = 0; t < 3 && e.hp > 0; t += 1 / 60) R.update(1 / 60, { ...IDLE, fire: true });
  ok(e.hp <= 0, 'seria z bliska zabija');
}
/* namierzanie: ucieczka z trzymanym A nie obraca tyłem do rywala, puszczone A oddaje kierunek gałce */
{
  const R = round(), e = R.men[4], me = R.me; only(R); for (const m of R.men) if (m.t && m !== e) { m.x = 285; m.y = 325; m.stun = 999; }
  Object.assign(me, { x: 145, y: 235, a: Math.PI / 2 }); Object.assign(e, { x: 145, y: 195, stun: 999, hp: 9999 });
  const off = () => Math.abs(Math.atan2(Math.sin(me.a - Math.atan2(e.y - me.y, e.x - me.x)), Math.cos(me.a - Math.atan2(e.y - me.y, e.x - me.x)))), y = me.y;
  let worst = 0; for (let t = 0; t < 1.2; t += 1 / 60) { R.update(1 / 60, { x: 0.3, y: 1, fire: true }); if (t > 0.5) worst = Math.max(worst, off()); }
  ok(me.y > y + 15 && worst < 0.2 && e.hp < 9999, 'uniki z trzymanym A: idzie w dół, celuje i trafia w górę');
  for (let t = 0; t < 0.8; t += 1 / 60) R.update(1 / 60, { x: 0, y: 1 }); ok(off() > 2, 'po puszczeniu A postać patrzy tam, gdzie idzie');
}
/* przycisk C: przeładowuje, a w polu celu podkłada ładunek */
{
  const R = round(), me = R.me; Object.assign(me, { mag: 3 }); R.update(1 / 60, { ...IDLE, use: true });
  ok(me.rel > 0, 'C poza celem przeładowuje'); for (let t = 0; t < 3; t += 1 / 60) R.update(1 / 60, IDLE); ok(me.mag === D.GUNS[me.w].mag, 'magazynek pełny po przeładowaniu');
}
/* lampy stoją na wolnych polach */
{ const { LAMPS } = await import('../js/games/strike/bryly.js'); for (const [x, y] of LAMPS) ok(M.at(x, y) === '.', `lampa ${x},${y} w przeszkodzie`); }
/* boty same kończą rundy, oba cele i obie strony wygrywają */
const wins = [0, 0], why = {}; let stuck = 0, planted = 0;
for (let n = 0; n < 200; n++) {
  const K = kits(); for (const t of [0, 1]) for (const k of K[t]) D.botBuys(k, [800, 2500, 5000][n % 3]);
  const R = round({ att: n % 2, foe: n % 3, plan: ['A', 'B', 'AB'][n % 3], kits: K });
  R.me.hp = 0; if (R.bomb.by === R.me) Object.assign(R.bomb, { st: 'carry', by: R.men[1] });
  const none = R.me; let t = 0;
  while (!R.end && t < 100) { R.swap = 9; R.update(1 / 60, IDLE); t += 1 / 60; for (const m of R.men) if (m.hp > 0 && !M.fits(m.x, m.y)) stuck++; }
  ok(R.end, `runda ${n} się nie kończy`); ok(R.me === none, 'bez przejęcia');
  if (R.end) { wins[R.end.t === R.att ? 0 : 1]++; why[R.end.why] = (why[R.end.why] ?? 0) + 1; } if (R.bomb.site) planted++;
}
ok(!stuck, `postać w ścianie: ${stuck}`); ok(wins[0] > 30 && wins[1] > 30, 'jedna strona prawie zawsze wygrywa');
console.log(`rundy botów: atak ${wins[0]}, obrona ${wins[1]}, podłożenia ${planted}, powody ${JSON.stringify(why)}`);

/* sklep przez przyciski i zapis */
{
  let saved = null, over = 0; const api = { options: { foe: 1 }, beep() {}, buzz() {}, score() {}, over() { over++; }, label() {}, save(v) { saved = JSON.stringify(v); }, load: () => saved && JSON.parse(saved) };
  const g = game.create(api), I = { x: 0, y: 0, action: false, b: false, c: false, point: null }; g.reset(); ok(!saved, 'reset nie zapisuje');
  for (let t = 0; t < 900 && !over; t += 1 / 60) { g.update(1 / 60, I); if (saved && Math.random() < 0.0005) ok(g.resume(), 'resume przyjmuje zapis'); }
  ok(saved, 'mecz zapisuje się między rundami');
  saved = '{"kits":[]}'; ok(!g.resume(), 'uszkodzony zapis odrzucony');
}
if (bad) { console.error(`błędów: ${bad}`); process.exit(1); }
console.log('Zasady w porządku.');
