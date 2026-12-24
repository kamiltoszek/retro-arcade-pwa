// Testy zasad Rubieży: node tools/rubiez.mjs (Node 22+). Losowanie jest powtarzalne.
import assert from 'node:assert/strict';
let seed = 1;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const w = await import('../js/games/rubiez/swiat.js'), D = await import('../js/games/rubiez/dane.js');
const walka = await import('../js/games/rubiez/walka.js'), zd = await import('../js/games/rubiez/zdarzenia.js');
const { default: def } = await import('../js/games/rubiez.js');

let bad = 0, n = 0;
function test(name, fn) { seed = 1; n++; try { fn(); console.log('ok   ' + name); } catch (e) { bad++; console.log(`BŁĄD ${name}\n     ${e.stack.split('\n').slice(0, 12).join('\n     ')}`); } }
const finite = (o, path = 'S') => { for (const [k, v] of Object.entries(o)) if (typeof v === 'number') assert(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); };
const rich = (S = w.newWorld(1)) => { S.money = 5000; S.ship.up.lad = 4; return S; };

test('mapa: spójna, z odstępami i wszystkimi typami portów', () => {
  for (let i = 0; i < 400; i++) {
    const sys = w.makeSystems(), seen = new Set([0]), q = [0];
    while (q.length) for (const j of sys[q.pop()].links) if (!seen.has(j)) { seen.add(j); q.push(j); }
    assert.equal(seen.size, 8); assert.equal(new Set(sys.map(s => s.type)).size, 5); assert.equal(new Set(sys.map(s => s.name)).size, 8);
    sys.forEach((a, j) => {
      assert(a.x >= 22 && a.x <= 298 && a.y >= 18 && a.y <= 232, `${a.x},${a.y}`);
      sys.forEach((b, k) => { if (j < k) assert(Math.hypot(a.x - b.x, a.y - b.y) >= 44); });
      a.links.forEach(l => assert(sys[l].links.includes(j)));
    });
  }
});
test('handel: kupno i sprzedaż w tym samym porcie nigdy nie daje zysku', () => {
  for (let i = 0; i < 100; i++) for (const g of D.GOODS) { const S = rich(), m = S.money; const p = w.port(S); p.dev = 1 + i % 3; p.type = D.G[g.id].from ?? p.type; S.rep[p.fac] = i * 2 - 100; w.buy(S, g.id, 1 + i % 30); w.sell(S, g.id, 999); assert(S.money <= m, `${g.id}: ${S.money}`); }
});
test('handel: nie przekracza ładowni ani gotówki', () => {
  for (const g of D.GOODS) { const S = w.newWorld(1); w.buy(S, g.id, 999); assert(S.money >= 0 && w.room(S) >= 0); }
});
test('rata: schodzi sama, a zwłoka kończy się bankructwem po terminie', () => {
  let S = rich(); const left = S.debt.left; for (let i = 0; i < D.EVERY; i++) w.tick(S);
  assert.equal(S.debt.left, left - S.debt.rate);
  S = w.newWorld(1); S.money = 0; let d = 0; while (!S.dead && d < 99) { w.tick(S); d++; }
  assert.equal(d, D.EVERY + D.GRACE);
  S = w.newWorld(1); S.money = 0; for (let i = 0; i < D.EVERY + 2; i++) w.tick(S);
  S.money = 1000; assert(w.pay(S)); assert.equal(S.debt.late, 0); assert(!S.dead);
});
test('rata: cały kredyt da się spłacić do zera', () => {
  const S = rich(); S.money = 99999; while (S.debt.left) assert(w.pay(S));
  assert.equal(w.pay(S), false); for (let i = 0; i < 60; i++) w.tick(S); assert(!S.dead);
});
test('zdarzenia: każdy wybór daje tekst i poprawny stan', () => {
  for (const e of zd.EVENTS) {
    assert(e.t.length <= 200, e.id); assert(e.c.some(c => !c.ok), `${e.id}: brak wyboru dostępnego zawsze`);
    for (const c of e.c) for (let i = 0; i < 60; i++) {
      const S = w.newWorld(1), trip = { left: 3, days: 4 };
      if (i % 2) { S.money = 0; S.ship.hull = 1; if (i % 3) S.crew = []; } else { w.addCargo(S, 'zyw', 4); w.addCargo(S, 'cze', 3); w.addCargo(S, 'lek', 1); S.crew.push({ n: 'x', sk: i % 4 ? 'pil' : 'osl', xp: 0, hp: 3 }); if (i % 6) S.ship.hull = 9; }
      if (!zd.allowed(S, c)) continue;
      const r = c.do(S, trip), t = r.t ?? r;
      assert(t && !/undefined|NaN/.test(t), `${e.id}: ${t}`); finite(S);
      assert(S.money >= 0 && S.ship.hull >= 1 && w.room(S) >= 0, e.id); assert(Object.values(S.cargo).every(v => v > 0), e.id);
    }
  }
});
test('walka: zawsze się kończy, także bez udziału gracza i bez energii', () => {
  for (let i = 0; i < 300; i++) {
    const S = w.newWorld(i % 3); S.day = i; for (const k in S.ship.up) S.ship.up[k] = 1 + i % 4;
    const B = walka.newBattle(S); B.paused = false;
    if (i % 5 === 0) for (const k of walka.KEYS) B.me.sys[k].en = 0;
    if (i % 7 === 0) B.me.run = true;
    let t = 0;
    while (!B.end && t < 400) { walka.update(B, 1 / 30); t += 1 / 30; for (const s of [B.me, B.foe]) assert(walka.used(s) <= s.react && s.sh >= 0); }
    assert(B.end, `bez końca: ${i}`); assert(walka.settle(S, B)); finite(S);
  }
});
test('walka: każda broń trafia i działa zgodnie z opisem', () => {
  for (const id in D.WEAPONS) {
    let hull = 0, fire = 0, hole = 0, stun = 0;
    for (let i = 0; i < 40; i++) {
      const S = w.newWorld(1); S.ship.wp = [id]; S.ship.up.dzi = 3; S.crew = [];
      const B = walka.newBattle(S, walka.makeFoe(S, 'pirat', 1.5)); B.paused = false; B.foe.wp = []; B.foe.hull = B.foe.max = 99; B.foe.sys.sil.en = 0; B.me.aim = 'tar';
      for (let t = 0; t < 30; t += 1 / 30) { walka.update(B, 1 / 30); fire += B.foe.sys.tar.fire > 0; hole += B.foe.sys.tar.hole > 0; stun += B.foe.sys.tar.stun > 0; }
      hull += 99 - B.foe.hull;
    }
    const W = D.WEAPONS[id]; assert(W.dmg ? hull > 40 : hull === 0, `${id}: ${hull}`); assert(!W.stun || stun); assert(!W.fire || fire, id); assert(!W.hole || hole, id);
  }
});
test('załoga: gasi pożar, bez niej ogień niszczy system', () => {
  const fight = crew => { const S = w.newWorld(1); if (!crew) S.crew = []; const B = walka.newBattle(S); B.paused = false; B.foe.wp = []; B.me.wp = []; B.me.sys.dzi.fire = 0.5; for (let t = 0; t < 12; t += 1 / 30) walka.update(B, 1 / 30); return B.me.sys.dzi; };
  assert.equal(fight(true).fire, 0); const r = fight(false); assert(r.fire > 0.9 && r.dmg > 0);
});
const duel = (kind = 'pirat', p = 1.4, place = null) => { const S = w.newWorld(1), B = walka.newBattle(S, walka.makeFoe(S, kind, p), place); B.paused = false; B.foe.wp = []; B.me.wp = []; B.foe.hull = B.foe.max = B.me.hull = B.me.max = 99; return { S, B }; };
const go = (B, s) => { for (let t = 0; t < s && !B.end; t += 1 / 30) walka.update(B, 1 / 30); };
test('przekrój: załoga idzie przez pokoje, omija ogień i może zawrócić', () => {
  const { B } = duel(), c = B.me.crew[0]; c.at = 'dzi'; c.go = 0; B.me.sys.tar.fire = 0.5;
  assert.deepEqual(walka.way(B.me, 'dzi', 'sil'), ['dzi', 'med', 'lad', 'sil']); assert.deepEqual(walka.way(B.me, 'tar', 'lad'), ['tar', 'lad']); B.me.sys.tar.fire = 0;
  walka.send(B.me, c, 'sil'); assert.equal(walka.inRoom(B.me, 'sil').includes(c), false); go(B, walka.STEP); assert(c.go > 0); go(B, walka.STEP + 0.1); assert(walka.inRoom(B.me, 'sil').includes(c));
  walka.send(B.me, c, 'tar'); go(B, walka.STEP / 3); const [, f] = walka.step(c); walka.send(B.me, c, 'sil'); assert(Math.abs(c.go - f * walka.STEP) < 0.01); go(B, 0.5); assert(walka.inRoom(B.me, 'sil').includes(c));
  for (let i = 0; i < 300; i++) { walka.send(B.me, c, w.pick(walka.ROOMS)); go(B, w.rnd(0, 1.5)); const [n, q] = c.go > 0 ? walka.step(c) : [0, 0]; assert(n >= 0 && q >= 0 && q <= 1 && (!(c.go > 0) || c.path[n + 1])); }
});
test('abordaż: tarcze odbijają kapsułę, intruz psuje system, a powrót jest wolny', () => {
  const { B } = duel(), c = B.me.crew[0]; B.foe.sh = 1; assert.equal(walka.order(B, B.me, c, B.foe, 'dzi'), false); assert(!c.away);
  B.foe.sh = 0; B.foe.crew = []; assert(walka.order(B, B.me, c, B.foe, 'dzi')); assert.equal(walka.order(B, B.me, c, B.me, 'dzi'), false, 'kapsuła nie zawraca');
  go(B, 12); assert(walka.guests(B, B.foe, 'dzi').includes(c)); assert(B.foe.sys.dzi.dmg > 0); assert(!B.end);
  B.foe.sh = 2; assert(walka.order(B, B.me, c, B.me, 'lad')); go(B, 3); assert(walka.inRoom(B.me, 'lad').includes(c));
});
test('abordaż: zabita załoga to przejęty statek, ale nie u króla wraków', () => {
  for (const [kind, end] of [['pirat', 'won'], ['krol', null]]) { const { S, B } = duel(kind); for (const c of B.foe.crew) c.hp = 0; go(B, 0.1); assert.equal(B.end, end); if (end) assert(walka.settle(S, B).includes('przejęty')); }
});
test('abordaż: wróg skacze z ludźmi na pokładzie, a własny skok na nich czeka', () => {
  let { S, B } = duel(); const c = B.me.crew[0], n = c.n; Object.assign(c, { away: true, at: 'lad', hp: 99 }); B.foe.run = true; B.foe.jump = 0.999; go(B, 1); assert.equal(B.end, 'gone'); walka.settle(S, B); assert(!S.crew.some(q => q.n === n));
  ({ B } = duel()); const d = B.me.crew[0]; Object.assign(d, { away: true, at: 'lad', hp: 99 }); B.me.run = true; B.me.jump = 1; go(B, 1); assert.equal(B.end, null); d.away = false; go(B, 0.1); assert.equal(B.end, 'fled');
});
test('korsarz: wchodzi dopiero przy zgaszonych tarczach, kradnie i psuje', () => {
  const { B } = duel('korsa'); B.me.sh = 9; B.me.sys.tar.lv = 20; B.me.sys.tar.en = 20; go(B, 8); assert(!B.raid);
  B.me.sys.tar.en = 0; B.me.sh = 0; B.me.crew = []; go(B, 25); assert(B.raid); assert.equal(B.foe.crew.filter(c => c.away).length, 2); assert(walka.KEYS.some(k => B.me.sys[k].dmg) || B.lost || !Object.keys(B.cargo).length);
});
test('zepsuta broń: nie strzela i nie bierze energii, a załoga ją naprawia', () => {
  const { B } = duel(); B.me.wp = [{ id: 'las', ch: 0.5, brk: 1 }]; B.me.crew.forEach(c => walka.send(B.me, c, 'dzi')); go(B, 1.5); assert(!B.me.wp[0].on && B.me.wp[0].ch < 0.5); go(B, 12); assert.equal(B.me.wp[0].brk, 0); assert(B.me.wp[0].on);
  let n = 0; for (let i = 0; i < 40; i++) { const { B } = duel(); B.me.sh = 0; B.me.sys.tar.en = 0; B.me.sys.sil.en = 0; B.foe.wp = [{ id: 'rak', ch: 0.99, brk: 0 }]; B.foe.aim = 'dzi'; B.me.wp = [{ id: 'las', ch: 0, brk: 0 }]; for (let t = 0; t < 3; t += 1 / 30) { walka.update(B, 1 / 30); if (B.me.wp[0].brk) { n++; break; } } } assert(n > 3 && n < 25, `zepsuta ${n}/40`);
});
test('śluza: próżnia gasi ogień, rani ludzi, wypędza intruzów i wraca po zamknięciu', () => {
  const { B } = duel(), r = B.me.sys.sil; r.fire = 0.9; r.open = true; go(B, 6); assert.equal(r.fire, 0); assert.equal(r.air, 0);
  const c = B.me.crew[0]; walka.send(B.me, c, 'sil'); go(B, 5); assert(c.hp < 2.7); walka.send(B.me, c, 'lad'); r.open = false; go(B, 8); assert.equal(r.air, 1);
  const f = B.foe.crew[0]; Object.assign(f, { away: true, at: 'sil', go: 0 }); r.open = true; go(B, 5); assert(f.at !== 'sil' || f.hp <= 0);
});
test('lazaret: leczy, a po trafieniu przestaje', () => {
  const { B } = duel(), c = B.me.crew[0]; Object.assign(c, { at: 'med', hp: 1 }); go(B, 5); assert(c.hp > 1.4); B.me.sys.med.dmg = 1; B.me.sys.med.fix = -99; const h = c.hp; go(B, 3); assert(c.hp <= h);
});
test('miejsca: stałe dla szlaku w obie strony i każde działa', () => {
  const seen = new Set(); for (let i = 0; i < 60; i++) { const S = w.newWorld(1); S.sys.forEach((s, a) => s.links.forEach(b => { assert.equal(w.place(S, a, b), w.place(S, b, a)); seen.add(w.place(S, a, b)); })); } assert.deepEqual([...seen].sort(), ['ast', 'bur', 'mgl', null]);
  const calm = duel().B, fog = duel('pirat', 1.4, 'mgl').B; assert(walka.evade(fog.me) >= 0.15 && walka.evade(fog.me) > walka.evade({ ...fog.me, fog: 0 })); assert.equal(calm.me.fog, 0);
  const rocks = duel('pirat', 1.4, 'ast').B; go(rocks, 60); assert(rocks.me.hull + rocks.foe.hull < 198, 'głazy nic nie robią');
  const up = place => { const { B } = duel('pirat', 1.4, place); B.me.sh = 0; B.foe.crew = []; B.me.crew = []; let t = 0; while (!B.me.sh && t < 60) { walka.update(B, 1 / 30); t += 1 / 30; } return t; }; const a = up(null), b = up('bur'); assert(b > a * 1.8 && b < 60, `${a} ${b}`);
});
test('załoga: śmierć jest trwała, przeżyli zdobywają doświadczenie, a chwilowe pola nie trafiają do zapisu', () => {
  const S = w.newWorld(1), B = walka.newBattle(S); B.me.crew[0].hp = 0; B.end = 'won'; const t = walka.settle(S, B);
  assert.equal(S.crew.length, 1); assert(t.includes('żegnaj')); assert.deepEqual(Object.keys(S.crew[0]).sort(), ['hp', 'n', 'sk', 'xp']);
});
test('załoga i broń: limity, ceny i ostatnia broń', () => {
  const S = rich(); while (S.crew.length < D.CREW) { w.stock(S, S.at); assert(w.hire(S, w.port(S).hire[0])); }
  w.stock(S, S.at); assert.equal(w.hire(S, w.port(S).hire[0]), false); assert.equal(w.sellWeapon(S, 0), false);
  assert(w.buyWeapon(S, 'rak') && w.buyWeapon(S, 'jon')); assert.equal(w.buyWeapon(S, 'jon'), false);
  for (const s of S.sys) for (const c of s.hire) assert(!S.crew.some(q => q.n === c.n));
});
test('kolonie: dostawy podnoszą poziom, brak zapasów go obniża, a piraci zajmują najwyżej dwie', () => {
  let S = rich(); const p = w.port(S), g = D.NEED[p.type][0]; p.dev = 1; p.grow = 0; S.cargo = { [g]: 200 };
  w.sell(S, g, 200); assert.equal(p.dev, 3); assert(p.own); assert(S.up);
  for (let k = 0; k < 40; k++) { S = w.newWorld(1); S.debt.left = 0; for (let i = 0; i < 500; i++) { w.tick(S); assert(S.sys.filter(s => s.pir).length <= 2); assert(!w.port(S).pir); } assert(S.sys.every(s => s.dev === 1)); }
  assert(S.sys.some(s => s.pir)); const i = S.sys.findIndex(s => s.pir); w.liberate(S, i); assert(!S.sys[i].pir);
});
test('kolonie: nowe towary powstają dopiero na odpowiednim poziomie', () => { for (const g of D.GOODS.filter(g => g.from)) { const S = rich(), p = w.port(S); p.type = g.from; p.dev = g.dev - 1; assert.equal(w.buy(S, g.id, 1), 0); p.dev = g.dev; assert.equal(w.buy(S, g.id, 1), 1); } });
test('podróż: nigdy dwa puste loty z rzędu, a pierwsza walka przychodzi szybko', () => {
  let late = 0;
  for (let i = 0; i < 300; i++) {
    const S = w.newWorld(1); if (i % 2) { delete S.calm; delete S.quiet; }    // stary zapis nie ma tych pól
    let empty = 0, first = 0;
    for (let k = 1; k <= 20; k++) {
      const T = w.depart(S, w.pick(w.port(S).links)); assert(w.danger(S) > 0 && w.danger(S) <= 0.9);
      empty = T.what ? 0 : empty + 1; assert(empty < 2, 'dwa puste loty z rzędu');
      if (T.what === 'walka') { T.fought = true; first ||= k; }
      w.arrive(S, T); if (T.fought) assert.equal(S.calm, 0);
    }
    if (!first || first > 6) late++;
  }
  assert(late <= 15, `za późna pierwsza walka: ${late}/300`);
});
test('zlecenia: każdy rodzaj da się wykonać w terminie i każdy może przepaść', () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const S = rich(); w.port(S).dev = 3; w.stock(S, S.at); const j = w.port(S).jobs[0]; if (!j) continue;
    assert(j.to !== S.at && j.pay > 0 && w.jobText(S, j)); assert(w.route(S, S.at)[j.to] < j.due, 'termin krótszy niż lot');
    assert(w.takeJob(S, j)); const q = S.jobs[0], m = S.money; seen.add(q.k);
    if (i % 2) { for (let d = 0; d <= j.due; d++) { S.debt.left = 0; w.tick(S); } assert.equal(S.jobs.length, 0); assert(S.rep[S.sys[j.from].fac] < 0); continue; }
    if (q.k === 'dostawa') S.cargo[q.g] = q.n;
    if (q.k === 'list') w.finishJob(S, q, true); else w.arrive(S, { to: q.to });
    assert.equal(S.jobs.length, 0, q.k); assert(S.money > m, q.k); finite(S);
  }
  assert.equal(seen.size, 4);
});
test('przemyt: zajmuje ładownię, a kontrola nie zostawia śmieci', () => {
  for (const c of zd.CUSTOMS.c) for (let i = 0; i < 30; i++) { const S = rich(); S.jobs = [{ k: 'przemyt', to: 1, from: 0, n: 5, due: 50, pay: 100 }]; assert.equal(w.load(S), 5); const r2 = c.do(S, {}); assert(r2.t ?? r2); finite(S); assert(S.money >= 0); }
});
test('nowy kapitan: kolonie zostają, a bank w końcu odmawia', () => {
  const S = rich(); S.sys[2].dev = 3; S.sys[2].own = true; S.cargo = { zyw: 5 }; S.dead = 'x'; assert(w.nextCaptain(S));
  assert.equal(S.at, 2); assert(!S.dead); assert.equal(w.load(S), 0); assert.equal(S.sys[2].dev, 3); assert.equal(S.crew.length, 2); assert(S.debt.due > S.day);
  let k = 0; while (w.nextCaptain(S)) assert(++k < 20); const one = w.newWorld(1, 1); assert.equal(w.nextCaptain(one), false);
});
test('okup: kończy walkę i zabiera część ładunku', () => {
  const S = rich(); w.buy(S, 'ele', 10); const v = w.cargoValue(S), B = walka.newBattle(S);
  walka.surrender(S, B); assert.equal(B.end, 'paid'); assert(w.cargoValue(S) < v * 0.65 && w.cargoValue(S) > 0);
});

const input = { point: null, action: false, b: false, c: false };
function run(over = {}) {
  const R = { saved: null, score: 0, over: 0 };
  const g = def.create({ options: { lvl: 1, one: 0 }, beep() {}, buzz() {}, score: v => { R.score = v; }, over() { R.over++; }, save: v => { R.saved = JSON.stringify(v); }, load: () => R.saved && JSON.parse(R.saved), ...over });
  g.reset(); return Object.assign(R, { g, A: g.peek() });
}
test('zapis: wznowienie po odlocie wraca do portu startu z tym samym stanem', () => {
  const R = run(), { A, g } = R, from = A.S.at; assert.equal(R.saved, null, 'reset nie może zapisywać');
  A.fly(A.S.sys[from].links[0]); for (let i = 0; i < 60; i++) g.update(1 / 60, input);
  const was = R.saved; assert(g.resume()); assert.equal(A.S.at, from); assert.equal(JSON.stringify(A.S), was); assert.equal(A.scr, 'port');
});
test('zapis: przy jednym życiu przerwany lot trwa dalej', () => {
  const R = run({ options: { lvl: 1, one: 1 } }), { A, g } = R, to = A.S.sys[A.S.at].links[0]; A.fly(to); for (let i = 0; i < 45; i++) g.update(1 / 60, input);
  const left = A.S.trip.left; assert(g.resume()); assert.equal(A.scr, 'lot'); assert.equal(A.trip.to, to); assert.equal(A.trip.left, left);
});
test('zapis: śmieci są odrzucane', () => { for (const v of [null, {}, { sys: [] }, { sys: 5, at: 1 }]) assert.equal(run({ load: () => v }).g.resume(), false); });
test('kolonia piratów: przegrany szturm zawraca, wygrany ją uwalnia', () => {
  for (const end of ['won', 'fled', 'paid']) {
    const { A, g } = run(), S = A.S, from = S.at, to = S.sys[from].links[0]; S.sys[to].pir = true; A.fly(to); A.trip.what = null;
    for (let i = 0; i < 900 && !A.b; i++) g.update(1 / 30, input);
    assert.equal(A.b.why, 'siege'); A.b.end = end; A.paid = 'x'; g.update(1 / 30, input); A.after(); for (let i = 0; i < 100 && A.scr === 'lot'; i++) g.update(1 / 30, input);
    assert.equal(A.scr, 'port'); assert.equal(S.at, end === 'won' ? to : from); assert.equal(S.sys[to].pir, end !== 'won');
  }
});
test('finał: dostępny dopiero po spełnieniu celów, wygrana kończy partię z premią', () => {
  for (const end of ['won', 'fled', 'lost']) {
    const R = run(), { A, g } = R, S = A.S; assert(!w.ready(S)); S.debt.left = 0; S.sys.slice(0, 4).forEach(s => { s.dev = 3; s.own = true; }); assert(w.ready(S)); S.sys[5].pir = true; assert(!w.ready(S)); S.sys[5].pir = false;
    A.go('swiat'); g.buttons().find(b => b.k === 'krol').fn(); assert(A.b.foe.boss && g.buttons().find(b => b.k === 'okup').off);
    if (end === 'lost') A.b.me.hull = 0; A.b.end = end; g.update(1 / 30, input); A.after();
    assert.equal(A.scr, { won: 'final', fled: 'port', lost: 'kapitan' }[end]);
    if (end === 'won') { assert(g.resume()); assert.equal(A.scr, 'final'); const was = R.score; A.win(); assert.equal(R.over, 1); assert(R.score > was); }
  }
});
test('finał: walka z bossem zawsze się kończy, a zakończenia mają pełny tekst', () => {
  for (let i = 0; i < 80; i++) { const S = w.newWorld(1), B = walka.newBattle(S, walka.makeFoe(S, 'krol', 2.6)); B.paused = false; if (i % 2) { B.me.wp = []; B.foe.wp = []; } let t = 0; while (!B.end && t < 500) { walka.update(B, 1 / 30); t += 1 / 30; } assert(B.end && B.end !== 'gone'); }
  for (const rep of [-90, 0, 90]) for (const n of [3, 7]) for (const cap of [1, 2, 4]) { const S = w.newWorld(1); S.rep.osa = rep; S.cap = cap; S.sys.slice(0, n).forEach(s => { s.dev = 3; s.own = true; }); const t = w.ending(S); assert(!/undefined/.test(t) && t.length < 330, String(t.length)); }
});
test('koniec: bankructwo kończy partię dokładnie raz', () => {
  const R = run(), { A, g } = R; A.S.money = 0; let guard = 0;
  while (!R.over && guard++ < 200000) {
    A.S.money = 0;
    if (A.scr === 'port') A.fly(A.S.sys[A.S.at].links[0]);
    else if (A.scr === 'zdarzenie') { const b = g.buttons().filter(b => !b.off).at(-1); b.fn(); }
    else if (A.scr === 'kapitan') A.go('port');
    else if (A.scr === 'walka') { if (A.b.end) A.after(); else A.b.me.run = !(A.b.paused = false); }
    if (!R.over) g.update(1 / 30, input);
  }
  assert.equal(R.over, 1);
});
test('sterowanie: krzyżakiem dojdziesz do każdego przycisku na każdym ekranie portu', () => {
  for (let s = 0; s < 40; s++) {
    const { g, A } = run();
    for (const scr of def.portScreens) {
      A.go(scr); const seen = new Set([A.focus]), q = [A.focus];
      while (q.length) { const k = q.pop(); for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { A.focus = k; g.press(x, y); if (!seen.has(A.focus)) { seen.add(A.focus); q.push(A.focus); } } }
      assert.deepEqual(g.buttons().map(b => b.k).filter(k => !seen.has(k)), [], `${scr}, próba ${s}`);
    }
  }
});
test('całość: losowe klikanie po wszystkich ekranach nie psuje stanu', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const R = run({ options: { lvl: i % 3, one: i % 2 } }), { A, g } = R; if (i % 4 === 0) { A.S.money = 60000; A.S.sys.forEach(s => { s.dev = 3; s.own = true; }); }
    if (i % 8 === 0) { A.S.debt.left = 0; Object.assign(A.S.ship, { hull: 400, max: 400, wp: ['imp', 'rak', 'las'] }); A.S.ship.up.dzi = 4; }   // ci mają szansę dojść do finału
    for (let k = 0; k < 2500 && !R.over; k++) {
      if (i % 8 === 0) { if (A.b?.foe.boss) A.b.foe.hull = Math.min(A.b.foe.hull, 1); else if (A.scr === 'port' && w.ready(A.S)) A.go('swiat'); }
      seen.add(A.scr); const bs = g.buttons().filter(b => !b.off);
      if (bs.length && Math.random() < 0.7) { const b = Math.random() < 0.3 ? bs.find(b => b.hot) ?? bs[0] : bs[Math.random() * bs.length | 0]; A.focus = b.k; b.fn(); }
      if (R.over) break;
      for (let q = 0; q < 6 && !R.over; q++) g.update(0.05, input);
      const S = A.S; assert(S.money >= 0 && Number.isInteger(S.money), `gotówka ${S.money}`); assert(S.debt.left >= 0); assert(w.load(S) <= w.capacity(S), 'przepełniona ładownia'); assert(S.crew.length <= D.CREW && S.jobs.length <= 3);
      if (k % 50 === 0) { finite(S); if (R.saved && k % 500 === 0) assert(g.resume()); }
    }
  }
  assert.deepEqual(['port', 'targ', 'zlecenia', 'zaloga', 'stocznia', 'bron', 'swiat', 'mapa', 'lot', 'zdarzenie', 'walka', 'kapitan', 'final'].filter(k => !seen.has(k)), []);
});
console.log(bad ? `\nBłędy: ${bad} z ${n}` : `\nWszystko w porządku (${n}).`); process.exitCode = bad ? 1 : 0;
