// Test zasad Wyraju: node tools/wyraj.mjs. Wyspa, praca, marsze, oblężenia, cuda, sojusze, kampania, sterowanie i zapis.
let seed = 5;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const w = await import('../js/games/wyraj/wyspa.js'), d = await import('../js/games/wyraj/sojusze.js'), k = await import('../js/games/wyraj/kampania.js'), { default: game } = await import('../js/games/wyraj.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('BŁĄD: ' + m); } }, DT = 1 / 30, near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const calm = o => { const S = w.newIsle(o); S.gods.forEach(G => { G.next = 1e9; }); return S; }, run = (S, s) => { const ev = []; for (let t = 0; t < s && !S.end; t += DT) ev.push(...w.step(S, DT)); return ev; };
const home = (S, g) => S.sec.findIndex(s => s.own === g), wild = S => S.sec.findIndex(s => s.own < 0);

/* wyspa */
for (let i = 0; i < 300; i++) { const S = w.newIsle({ rivals: 1 + i % 3, god: i % 4 }); ok(S.sec.length === w.LAND && S.sec.every((_, j) => j === 0 || w.path(S, 0, j).length), 'ląd spójny'); ok(S.gods.every((_, g) => w.mine(S, g).length === 1), 'każdy bóg ma gród'); ok(new Set(S.gods.map(g => g.id)).size === S.gods.length, 'bogowie bez powtórzeń'); ok(w.valid(JSON.parse(JSON.stringify(S))), 'nowa wyspa to poprawny zapis'); }

/* ludzie i praca */
{ const S = calm(), s = S.sec[home(S, 0)]; ok(w.assign(s, 'nauka', 4) && s.free === 6 && w.people(s) === 10, 'przydział'); ok(w.assign(s, 'nauka', 99) && s.free === 0 && !w.assign(s, 'nauka', 1), 'nie więcej niż wolnych'); ok(w.assign(s, 'nauka', -99) && s.free === 10 && s.nauka === 0, 'zwolnienie z pracy'); }
{ const a = calm(), b = calm(); w.assign(b.sec[home(b, 0)], 'nauka', 10); run(a, 8); run(b, 8); ok(w.total(a, 0) > 11 && near(w.total(b, 0), 10), 'mnożą się tylko wolni'); b.t = a.t = w.YEAR * 0.75; const n = w.total(a, 0); run(a, 8); ok(w.total(a, 0) - n < 1.2, 'zimą prawie nie przybywa'); run(a, 200); ok(w.total(a, 0) <= w.cap(a, 0) + 1e-6, 'gród ma granicę'); }
{ const S = calm(), s = S.sec[home(S, 0)]; w.assign(s, 'nauka', 5); w.assign(s, 'kuznia', 5); const ev = run(S, 23); ok(S.gods[0].tech === 1 && ev.some(e => e.k === 'epoka'), 'badania dają epokę'); ok(S.gods[0].arms[0] >= 10, 'kuźnia daje broń'); }

{ const S = calm(), h = home(S, 0), limit = () => w.mine(S, 0).length * w.cap(S, 0); let top = 0; for (let i = 0; i < 60; i++) { if (S.sec[h].free > 6) w.send(S, h, wild(S) < 0 ? S.sec.findIndex((s, j) => s.own === 0 && j !== h) : wild(S), 5); run(S, 6); top = Math.max(top, w.total(S, 0) / limit()); } ok(top <= 1.05, `marsze nie omijają granicy ludności (${top.toFixed(2)})`); }
{ const S = calm(), g0 = w.guard(S, S.sec[home(S, 0)]), w0 = w.walls(S, 0); S.t = w.DUSK - 1; const ev = run(S, 3); ok(ev.filter(e => e.k === 'zmierzch').length === 1, 'zmierzch raz'); S.t = w.NIGHT - 1; S.sec[home(S, 0)].free = 10; ok(near(w.walls(S, 0), w0 * 0.2) && near(w.guard(S, S.sec[home(S, 0)]), g0 * 0.2), 'po zmierzchu obrona słabnie'); }
for (const mine of [true, false]) { const S = calm(); S.t = w.NIGHT - 1; Object.assign(S.sec[wild(S)], { own: mine ? 0 : 1, free: 3, hp: 20 }); run(S, 2); ok(S.end === (mine ? 'won' : 'lost'), 'o nocy wygrywa ten, kto ma więcej grodów'); }

/* specjalizacje i koniec badań */
{ const S = calm(), s = S.sec[home(S, 0)]; ok(s.spec === '' && S.sec.filter(q => q.own < 0).every(q => w.SPEC[q.spec]) && w.JOBS.every(j => S.sec.some(q => q.spec === j)), 'każda specjalizacja jest na wyspie, a ziemia startowa jest zwykła'); }
for (const [j, get] of [['nauka', G => G.res], ['kuznia', G => G.made], ['modly', G => G.faith]]) { const val = spec => { const S = calm(), s = S.sec[home(S, 0)]; s.spec = spec; w.assign(s, j, 1); run(S, 4); return get(S.gods[0]); }; ok(near(val(j), val('') * w.BONUS) && near(val(w.JOBS.find(x => x !== j)), val('')), `premia tylko do swojej pracy: ${j}`); }
{ const S = calm(), h = home(S, 0), a = S.sec[h], b = S.sec[wild(S)]; Object.assign(b, { own: 0, free: 5, hp: 20 }); S.gods[0].tech = w.ERAS.length - 2; S.gods[0].res = w.ERAS.at(-1).cost - 1; w.assign(a, 'nauka', 6); w.assign(a, 'kuznia', 2); w.assign(b, 'nauka', 4); const ev = run(S, 1); ok(ev.some(e => e.k === 'epoka') && w.last(S.gods[0]) && a.nauka === 0 && b.nauka === 0 && a.free >= 8 && b.free >= 5 && a.kuznia === 2, 'po ostatniej epoce badacze wszystkich grodów są wolni'); }

/* marsz, osada, bitwa, odwrót */
{ const S = calm(), h = home(S, 0), j = wild(S); S.gods[0].arms[0] = 2; S.gods[0].arms[1] = 1; w.send(S, h, j, 4); ok(near(S.march[0].w[1], 1) && near(S.march[0].w[0], 2) && near(w.power(S.march[0]), 4 + 2 + 2), 'najlepsza broń idzie pierwsza'); ok(!w.send(S, h, h, 1), 'marsz do siebie'); run(S, 30); ok(S.sec[j].own === 0 && S.gods[0].arms[0] === 2, 'osada stoi, broń wraca do zbrojowni'); }
{ const S = calm(), h = home(S, 0), e = home(S, 1); S.sec[h].free = 60; S.gods[0].arms[2] = 50; w.send(S, h, e, 50); const ev = run(S, 60); ok(S.end === 'won' && ev.some(v => v.k === 'fall' && v.g === 0), 'przewaga zdobywa gród i wyspę'); ok(S.pts > 100, 'wygrana daje punkty'); }
{ const S = calm(), h = home(S, 0), e = home(S, 1); w.send(S, h, e, 3); run(S, 60); ok(S.sec[e].own === 1 && !S.sec[e].arm.length, 'trzech bez broni nie zdobędzie grodu'); }
{ const S = calm(), h = home(S, 0), e = home(S, 1); S.sec[h].free = 30; w.send(S, h, e, 20); while (!S.sec[e].arm.length) w.step(S, DT); ok(w.retreat(S, e, 0) && S.march.length === 1 && !S.sec[e].arm.length, 'odwrót'); run(S, 30); ok(!S.march.length && w.people(S.sec[h]) > 25, 'wojsko wróciło'); }

/* cuda */
for (let god = 0; god < 4; god++) {
  const S = calm({ god }), h = S.sec[home(S, 0)], e = home(S, 1), f = S.sec[e], n = w.people(h), m = w.people(f), hp = f.hp; ok(!w.miracle(S, 0, e), 'cud bez modłów'); S.gods[0].faith = w.FAITH;
  if (w.GODS[god].aim) ok(!w.miracle(S, 0, home(S, 0)) && S.gods[0].faith === w.FAITH, 'cud w złe miejsce nic nie kosztuje');
  ok(w.miracle(S, 0, e) && S.gods[0].faith === 0, w.GODS[god].cud); ok([f.hp < hp && w.people(f) < m, w.people(h) === n + 4, near(w.people(h) + w.people(f), n + m) && w.people(h) > n, S.gods[0].arms[0] === 24][god], `skutek: ${w.GODS[god].cud}`);
}

/* sojusze */
{
  const trio = (o = {}) => { const S = calm({ rivals: 2, foes: [1, 2, 3], ...o }); S.sec.forEach(s => { if (s.own === 2) s.free = 40; }); return S; }, act = (S, i, g, n) => { S.sec[i].arm.push({ g, n, w: [0, 0, 0, 0, 0] }); };
  const S = trio(), a = home(S, 1), c = home(S, 2); ok(S.gods[1].id === 1 && d.blocked(S, 1) === '', 'można prosić'); let ev = d.ask(S, 1); ok(ev[0].k === 'pakt' && d.pact(S, 0, 1), 'słabszy przyjmuje sojusz przeciw silnemu'); ok(d.blocked(S, 2) === 'mam' && d.blocked(S, 1) === 'jest', 'jeden sojusz naraz');
  act(S, a, 0, 20); const hp = S.sec[a].hp; run(S, 5); ok(S.sec[a].hp === hp && near(S.sec[a].arm[0].n, 20) && !w.siege(S, S.sec[a]), 'sojusznicy nie walczą'); ok(!w.target(S, 0, a), 'cud nie trafia sojusznika');
  act(S, a, 2, 30); run(S, 3); ok(S.sec[a].arm.find(q => q.g === 0).n < 20 && S.sec[a].arm.find(q => q.g === 2).n < 30, 'posiłki bronią grodu sojusznika'); S.sec[a].arm = S.sec[a].arm.filter(q => q.g === 0);
  ok(k.valid({ ...k.newCamp(), S: JSON.parse(JSON.stringify(S)) }), 'pakt w zapisie'); ev = d.betray(S, 0, 1); ok(ev[0].k === 'zdrada' && S.gods[1].grudge && d.blocked(S, 1) === 'uraz' && d.blocked(S, 2) === 'czeka', 'zdrada psuje opinię'); run(S, 2); ok(S.sec[a].hp < hp, 'po zerwaniu wojsko oblega gród'); ok(c >= 0, 'trzeci stoi');
  const P = trio({ foes: [0, 2], god: 3 }); P.sec[home(P, 2)].free = 5; ev = d.ask(P, 1); ok(ev[0].k === 'odmowa' && d.blocked(P, 1) === 'czeka', 'porywczy nie chce, gdy nikt mu nie zagraża'); run(P, d.SULK + 1); ok(d.blocked(P, 1) === '', 'po namyśle można pytać znowu');
  const Q = trio(); d.ask(Q, 1); ev = run(Q, d.PACT + 1); ok(!Q.pacts.length && ev.filter(e => e.k === 'minal').length === 1, 'pakt mija raz');
  const D = trio(); d.ask(D, 1); D.sec[home(D, 2)].own = -1; ev = run(D, 0.2); ok(!D.pacts.length && ev.some(e => e.k === 'odpada' && e.g === 2) && d.blocked(D, 1) === 'sami', 'bez trzeciego nie ma sojuszu'); ok(!D.end, 'i wyspa trwa dalej');
  const O = trio(); O.offer = { g: 1, t: 15 }; O.sec[home(O, 2)].free = 1; ok(d.ask(O, 1)[0].k === 'pakt' && !O.offer, 'propozycja jest wiążąca'); ok(d.TALK.every(T => Object.values(T).flat().every(s => s.length <= 36)), 'docinki mieszczą się na pasku');
  // Goście z rozwiązanego paktu na wolnej ziemi: osiada najliczniejszy, nikt się nie bije.
  const F = trio(), j = wild(F); d.ask(F, 1); act(F, j, 0, 5); act(F, j, 1, 8); run(F, 1); ok(F.sec[j].own === 1 && F.sec[j].arm.length === 1, 'wspólna ziemia');
}
for (let i = 0; i < 40; i++) { const S = w.newIsle({ lvl: i % 3, god: i % 4, rivals: 2 + i % 2, land: 10 }); const ev = run(S, 1200); ok(S.end === 'lost' && S.pts === 0, `bez ruchu, kilku rywali: ${S.end || 'bez końca'}`); ok(S.lvl || !ev.some(e => e.k === 'pakt'), 'łagodni się nie zmawiają'); }

/* każda partia się kończy, a bez ruchu to porażka bez punktów */
for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 40; i++) { const S = w.newIsle({ lvl, god: i % 4 }); run(S, 1200); ok(S.end === 'lost' && S.pts === 0, `bez ruchu [${lvl}]: ${S.end || 'bez końca'}, ${S.pts}`); ok(S.sec.every(s => [s.hp, s.free, s.nauka, s.kuznia, s.modly].every(v => v >= -1e-6)), 'ludzie poniżej zera'); }

/* kampania: pula, powrót, druga próba, punkty, koniec, zapis */
{
  const C = k.newCamp({ lvl: 1, god: 2 }), json = c => JSON.parse(JSON.stringify(c)); ok(k.valid(json(C)) && new Set(C.foes.slice(0, 3)).size === 3 && !C.foes.includes(2), 'nowa kampania'); k.count(C, 99); ok(C.land === k.room(C), 'najwyżej tylu, ilu zmieści gród'); k.count(C, -99); ok(C.land === k.MIN, 'najmniej sześcioro');
  k.landing(C); ok(C.pool === k.START - k.MIN && w.total(C.S, 0) === k.MIN && C.S.gods[1].id === C.foes[0] && k.valid(json(C)), 'lądowanie zabiera ludzi z puli');
  C.S.pts = 300; C.S.end = 'lost'; k.settle(C); ok(C.n === 0 && !C.end && C.pool === k.START - k.MIN && k.score(C) === 300, 'po porażce druga próba'); k.landing(C); C.S.pts = 200; C.S.end = 'lost'; k.settle(C); ok(k.score(C) === 300, 'liczy się najlepsza próba, nie suma');
  const pool = C.pool - C.land; k.landing(C); C.S.pts = 1500; C.S.sec[home(C.S, 0)].free = 100; C.S.end = 'won'; k.settle(C); ok(C.n === 1 && C.pool === pool + Math.floor(100 * k.BACK) && C.pts === 1500 && C.best === 0, 'wygrana: dalej, z ocalonymi'); k.landing(C); ok(C.S.gods.every(g => g.tech === k.ISLES[1].tech), 'obaj zaczynają w tej samej epoce');
  while (!C.end) { if (!C.S) k.landing(C); C.S.end = 'won'; k.settle(C); } ok(C.end === 'won' && C.n === k.ISLES.length && !k.valid(C), 'pięć wysp to koniec');
  const L = k.newCamp(); let n = 0; while (!L.end && n < 50) { k.landing(L); L.S.end = 'lost'; k.settle(L); n++; } ok(L.end === 'lost' && n >= 2 && n < 7, `pula się kończy po próbach: ${n}`);
  const ore = S => { S.sec.forEach((s, i) => { delete s.spec; s.ore = 1 + i % 3; }); return S; }, v3 = k.newCamp(); k.landing(v3); ore(v3.S); v3.S.pacts = [{ a: 0, b: 1, t: 9 }]; const M3 = k.migrate(json(v3), 3); ok(!k.valid(json(v3)) && k.valid(M3) && M3.S.sec[2].spec === 'kuznia' && M3.S.pacts.length === 1, 'zapis v3: ruda staje się specjalizacją, pakt zostaje');
  const old = w.newIsle({ god: 3 }), strip = S => { for (const x of ['pacts', 'offer', 'hush']) delete S[x]; for (const G of S.gods) for (const x of ['ask', 'grudge', 'out']) delete G[x]; return ore(S); }; strip(old); const v2 = k.newCamp({ god: 1 }); k.landing(v2); strip(v2.S);
  delete old.str; const M = k.migrate(json(old), 1); ok(k.valid(json(M)) && M.god === 3, 'zapis v1 to pierwsza wyspa'); ok(!k.valid(json(v2)) && k.valid(k.migrate(json(v2), 2)), 'zapis v2 dostaje sojusze'); const v2b = k.newCamp(); ok(k.valid(k.migrate(json(v2b), 2)), 'zapis v2 między wyspami');
  k.ISLES.forEach((I, n) => { const c = { ...k.newCamp({ god: n % 4 }), n }; k.landing(c); ok(c.S.gods.length === I.foes + 1 && c.S.gods.slice(1).every((G, i) => G.id === k.rivals(c, n)[i]), `rywale na wyspie ${n + 1} jak w zapowiedzi`); });
}

/* sterowanie: lądowanie, dotyk, przytrzymanie, wysłanie wojska, zapis, cała kampania */
{
  let saved = null, over = 0, won, pts = 0; const api = { options: { lvl: 0, god: 0 }, beep() {}, buzz() {}, over(v) { over++; won = v; }, score(v) { pts = v; }, save(d) { saved = JSON.stringify(d); }, load: () => saved && JSON.parse(saved), label() {} };
  const g = game.create(api), I = { action: false, b: false, c: false, point: null }, wait = s => { for (let t = 0; t < s; t += DT) g.update(DT, I); }, hold = (x, y, s) => { for (let t = 0; t < s; t += DT) g.update(DT, { ...I, point: { x: x / 320, y: y / 400 } }); g.update(DT, I); };
  g.reset(); ok(!g.resume(), 'bez zapisu nie ma wznowienia'); hold(160, 377, 0.2); ok(!saved, 'przycisk chwilę po zmianie ekranu nie działa'); wait(1); hold(100, 309, 0.05); hold(160, 377, 0.05); ok(saved && JSON.parse(saved).S && JSON.parse(saved).pool === k.START - 11, 'plus i lądowanie');
  hold(287, 270, 0.05); wait(5); let C = JSON.parse(saved), S = C.S; const h = home(S, 0), j = wild(S), c = i => [4 + S.sec[i].x * 78 + 39, 36 + S.sec[i].y * 59 + 30]; ok(S.sec[h].nauka === 1, 'plus dodaje jednego badacza');
  hold(287, 306, 0.8); wait(5); ok(JSON.parse(saved).S.sec[h].kuznia > 3, 'przytrzymany plus dodaje dalej');
  hold(82, 380, 0.05); hold(...c(j), 0.05); S = JSON.parse(saved).S; ok(S.march.some(m => m.g === 0 && m.path.at(-1) === j), 'wojsko, potem cel na mapie');
  ok(g.resume(), 'wznowienie'); const good = saved, inS = o => ({ S: { ...JSON.parse(good).S, ...o } });
  for (const o of [{ n: 9 }, { pool: -1 }, { foes: [] }, { last: {} }, { S: null, land: 99 }, inS({ sec: [] }), inS({ lvl: 9 }), inS({ gods: [{}] }), inS({ march: [{ g: 7 }] }), inS({ str: 'x' }), inS({ pacts: [{ a: 0, b: 9, t: 1 }] }), inS({ offer: { g: 0, t: 1 } })]) { saved = JSON.stringify({ ...JSON.parse(good), ...o }); ok(!g.resume(), `zepsuty zapis odrzucony: ${Object.keys(o)}`); }
  // Wygrywamy podmienionym zapisem: rywal ma jeden słaby gród, a nasze wojsko stoi pod murami.
  g.reset(); wait(1); g.update(DT, { ...I, action: true }); wait(0.1); ok(JSON.parse(saved).S, 'A ląduje bez dotyku');
  for (let n = 0; n < k.ISLES.length; n++) {
    C = JSON.parse(saved); ok(C.n === n && C.S, `wyspa ${n + 1}`); C.S.pacts = []; for (const q of C.S.sec) if (q.own > 1) q.own = -1; C.S.march = C.S.march.filter(q => q.g === 0); const e = C.S.sec[home(C.S, 1)]; e.hp = 0.1; e.arm = [{ g: 0, n: 40, w: [0, 0, 0, 0, 0] }]; saved = JSON.stringify(C); ok(g.resume(), 'wczytanie podmienionego'); wait(3);
    if (n < k.ISLES.length - 1) { ok(!JSON.parse(saved).S && g.resume(), 'zapis między wyspami'); wait(k.WAIT + 1); }
  }
  ok(over === 1 && won === true && pts > 500, `kampania wygrana raz (${pts})`); wait(3); ok(over === 1, 'po końcu cisza');
  over = 0; g.reset(); for (let t = 0; t < 4000 && !over; t += DT) g.update(DT, I); wait(1); ok(over === 1 && won === false && pts === 0, 'bez ruchu: porażka bez punktów');
}
if (bad) process.exit(1);
console.log('Wyraj: zasady w porządku.');
