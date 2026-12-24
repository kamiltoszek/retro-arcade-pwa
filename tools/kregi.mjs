// Testy zasad Kręgów: node tools/kregi.mjs (Node 22+). Losowanie jest powtarzalne.
import assert from 'node:assert/strict';
let seed = 1;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const p = await import('../js/games/kregi/pole.js'), g = await import('../js/games/kregi/gmina.js'), D = await import('../js/games/kregi/dane.js');
const { default: def } = await import('../js/games/kregi.js');
const { W, H, TILE, KINDS } = D;

let bad = 0, n = 0;
function test(name, fn) { seed = 1; n++; try { fn(); console.log('ok   ' + name); } catch (e) { bad++; console.log(`BŁĄD ${name}\n     ${e.stack.split('\n').slice(0, 10).join('\n     ')}`); } }
const finite = (o, path = 'S') => { for (const [k, v] of Object.entries(o)) if (typeof v === 'number') assert(Number.isFinite(v), `${path}.${k} = ${v}`); else if (v && typeof v === 'object') finite(v, `${path}.${k}`); };
const men = ['str', 'zwi', 'mys', 'san'].map((cls, i) => ({ id: i, n: 'x' + i, cls, rank: 0, tal: [], scars: [] }));
// Puste pole z podanymi przeszkodami i jednostkami.
function arena(list = ['cho']) { const B = p.newBattle('krag', men, list); B.t.fill('.'); B.units.forEach((u, i) => { u.x = u.me ? i : 9; u.y = u.me ? 19 : i - 4; }); return B; }
const put = (B, x, y, c) => { B.t[p.ix(x, y)] = c; };
const drain = B => { for (let i = 0; i < 5000 && p.step(B); i++); };
// Prosty gracz: ta sama głowa, co u obcych, plus zadanie.
function battle(B, cap = 80) {
  for (let i = 0; !B.end && B.round < cap; i++) {
    assert(i < 20000, 'bitwa stoi w miejscu'); if (p.step(B) || !p.idle(B)) continue;
    const u = p.mine(B).find(u => u.acts > 0); if (!u) continue;
    if (p.use(B, u)) p.doUse(B, u); else p.think(B, u);
  }
  return B;
}

// Atrapa canvasa: wykrywa NaN i undefined.
const fake = () => new Proxy({ measureText: t => ({ width: String(t).length * 7 }) }, { get: (o, k) => k in o ? o[k] : (...a) => { if (a.some(v => v === undefined || (typeof v === 'number' && !Number.isFinite(v)))) throw Error(`${String(k)}(${a})`); }, set: (o, k, v) => { assert(v !== undefined && !/NaN|undefined/.test(v), `${String(k)} = ${v}`); o[k] = v; return true; } });

test('teren: każde wolne pole jest dostępne, ludzie i siewnik też', () => {
  for (let i = 0; i < 400; i++) {
    const kind = Object.keys(KINDS)[i % 4], B = p.newBattle(kind, men, ['cho', 'kos', 'sta', 'pur', 'cho', kind === 'mat' ? 'sie' : 'cho']), r = p.reach(B, { x: 4, y: 19 }, 400, true);
    const free = B.t.filter((c, j) => !TILE[c].cover && !B.folk.some(f => p.ix(f.x, f.y) === j)).length; assert.equal(r.size, free, kind);
    for (const f of [...B.folk, ...(kind === 'siew' ? [B.c] : [])]) assert([...r.keys()].some(j => Math.max(Math.abs(j % W - f.x), Math.abs((j / W | 0) - f.y)) === 1), 'cel bez dojścia');
    assert.equal(new Set(B.units.map(u => p.ix(u.x, u.y))).size, B.units.length); for (const u of B.units) assert(r.has(p.ix(u.x, u.y)));
    assert(!p.foes(B).some(f => p.mine(B).some(m => p.sees(B, f, m))), 'obcy widzi oddział już na starcie');
  }
});
test('ludzie w polu: zawsze mieści się czworo, także na ciasnym terenie', () => { for (let i = 0; i < 4000; i++) assert.equal(p.newBattle('lud', men, ['cho']).folk.length, 4); });
test('widoczność: symetryczna linia, ściana zasłania, zboże ukrywa do trzech pól', () => {
  for (let i = 0; i < 60; i++) { const B = p.makeField('krag'); for (let j = 0; j < 60; j++) { const a = { x: p.int(0, 9), y: p.int(0, 19) }, b = { x: p.int(0, 9), y: p.int(0, 19) }; assert.equal(p.line(B, a, b), p.line(B, b, a)); } }
  const B = arena(), u = p.mine(B)[0], f = p.foes(B)[0]; u.x = 5; u.y = 10; f.x = 5; f.y = 5; assert(p.sees(B, u, f));
  for (let x = 0; x < W; x++) put(B, x, 7, 'm'); assert(!p.sees(B, u, f)); B.t.fill('.');
  put(B, 5, 5, 'w'); assert(!p.sees(B, u, f)); f.shown = true; assert(p.sees(B, u, f)); f.shown = false; u.y = 8; assert(p.sees(B, u, f));
});
test('osłona działa tylko od strony strzelca', () => {
  const B = arena(), u = p.mine(B)[0], f = p.foes(B)[0]; f.on = true; f.x = 5; f.y = 5; u.x = 5; u.y = 10; const open = p.chance(B, u, f);
  put(B, 5, 6, 'p'); assert.equal(p.cover(B, f, u), 1); assert(p.chance(B, u, f) < open); put(B, 5, 6, 'b'); assert.equal(p.cover(B, f, u), 2); u.y = 0; assert.equal(p.cover(B, f, u), 0);
});
test('ruch: jedna akcja do zasięgu, dwie dalej, a droga omija przeszkody', () => {
  const B = arena(), u = p.mine(B)[0]; p.foes(B)[0].y = 0; u.x = 5; u.y = 18; assert(p.go(B, u, p.ix(5, 14))); drain(B); assert.deepEqual([u.x, u.y, u.acts], [5, 14, 1]);
  u.acts = 2; assert(p.go(B, u, p.ix(5, 9))); drain(B); assert.deepEqual([u.y, B.side === 'my' ? u.acts : 0], [9, 0]);
  for (let x = 0; x < W; x++) put(B, x, 7, 'k'); assert(!p.reach(B, u, 40).has(p.ix(5, 6)));
});
test('czuwanie strzela raz, gdy obcy się ruszy', () => {
  const B = arena(), u = p.mine(B)[0], f = p.foes(B)[0]; f.on = true; f.hp = f.max = 99; f.x = 5; f.y = 6; u.x = 5; u.y = 12; p.watch(B, u);
  B.q.push({ k: 'go', u: f.id, path: [[5, 7], [5, 8]], free: true }); let shots = 0; for (let i = 0; i < 9; i++) if (p.step(B)?.react) shots++; assert.equal(shots, 1); assert(!u.watch);
});
test('zauważona grupa rozbiega się, ale w tej turze nie strzela', () => {
  for (let i = 0; i < 100; i++) { const B = arena(['cho', 'sta', 'cho']); B.side = 'oni'; for (const f of p.foes(B)) { f.acts = 2; f.pod = 0; } p.foes(B).forEach((f, j) => { f.x = 3 + j; f.y = 12; }); p.alert(B, 0); drainShots(B); }
  function drainShots(B) { while (B.q.length) { const fx = p.step(B); assert(!(fx?.k === 'shot' && !fx.me)); } assert(p.foes(B).every(f => f.on && f.acts === 0)); }
});
test('ogień gaśnie i zostawia ściernisko', () => { const B = arena(); for (let x = 0; x < 6; x++) for (let y = 4; y < 9; y++) put(B, x, y, 'w'); p.foes(B)[0].hp = 99; B.fire[p.ix(3, 6)] = 2; for (let i = 0; i < 40 && !B.end; i++) { p.endTurn(B); drain(B); } assert(!B.fire.some(Boolean)); assert.equal(B.t[p.ix(3, 6)], ','); });
test('bitwy: kończą się na każdym zadaniu i poziomie, stan jest czystym JSON', () => {
  for (let i = 0; i < 120; i++) { const S = g.newGame(i % 3); S.night = 1 + i % 12; const kind = Object.keys(KINDS)[i % 4]; g.start(S, { v: 0, kind, foes: g.horde(S, kind) }); battle(S.b); assert(S.b.end, `${kind}: brak końca po ${S.b.round} turach`); finite(S.b); assert.deepEqual(JSON.parse(JSON.stringify(S.b)), S.b); g.settle(S); finite(S); }
});
test('bierność przegrywa: sama gmina i sam oddział', () => {
  for (let i = 0; i < 40; i++) { const S = g.newGame(i % 3); let k = 0; while (!S.over && k++ < 40) g.settle(S); assert.equal(S.over, 'lost'); assert.equal(S.pts, 0); }
  let won = 0; for (let i = 0; i < 60; i++) { const S = g.newGame(1); g.start(S, S.sig[0]); const B = S.b; for (let j = 0; j < 60 && !B.end; j++) { p.endTurn(B); drain(B); } assert(B.end, 'bierna bitwa trwa bez końca'); won += B.end === 'won'; } assert.equal(won, 0);
});
test('talenty: para na stopień, bez powtórek, każdy zmienia liczby albo zasady', () => {
  const S = g.newGame(1), m = S.men[0]; assert(!g.choice(m)); assert(!g.learn(m, 'zam')); m.xp = 9; assert.equal(g.waiting(S), m);
  assert(!g.learn(m, 'twa'), 'pary po kolei'); assert(g.learn(m, 'zam')); assert(!g.learn(m, 'ste')); assert(g.learn(m, 'prz')); assert(g.learn(m, 'twa')); assert(!g.choice(m));
  const all = Object.values(D.TALENTS).flat(2).concat(D.COMMON).map(t => t[0]); assert.equal(new Set(all).size, all.length);
  const st = (cls, ...tal) => p.stats({ cls, rank: 3, tal, scars: [] }), b = st('san'); assert.equal(st('san', 'twa').max, b.max + 3); assert.equal(st('san', 'gra').gren, 2); assert.equal(st('san', 'tor').med, 5); assert.equal(st('san', 'rek').aim, b.aim + 10); assert.equal(st('mys', 'dal').sight, 10);
  const B = arena(), [str, zwi, mys, san] = p.mine(B), f = p.foes(B)[0], is = (u, k, get) => { u.tal = []; const a = get(); u.tal = [k]; const c = get(); u.tal = []; return c - a; }; f.on = true; f.x = 5; f.y = 5; str.x = zwi.x = mys.x = 5; str.y = 9;
  put(B, 5, 6, 'b'); assert.equal(is(str, 'prz', () => p.chance(B, str, f)), 18); put(B, 5, 6, '.'); assert.equal(is(str, 'ste', () => p.aimBonus(str, '')), 8); zwi.y = 7; assert.equal(is(zwi, 'uni', () => p.chance(B, f, zwi)), -10); assert.equal(is(zwi, 'doj', () => p.extra(zwi, f)), 2);
  assert.equal(is(mys, 'sla', () => p.crit(B, mys, f)), 30); f.on = false; assert.equal(is(mys, 'zas', () => p.extra(mys, f)), 2); mys.acts = 1; assert.equal(is(mys, 'spo', () => p.aimBonus(mys, '')), 15);
  put(B, 5, 7, 'w'); zwi.y = 7; f.y = 4; f.on = true; assert(p.sees(B, f, zwi)); zwi.tal = ['lek']; assert(!p.sees(B, f, zwi));
  str.x = 0; str.y = san.y = 19; san.x = 1; str.hp = 1; str.acts = 0; san.tal = ['ada', 'lec']; san.med = 3; assert(p.heal(B, san)); assert.deepEqual([str.hp, str.acts, san.acts], [6, 1, 1]);
});
test('sanitariusz podnosi powalonego przez trzy tury, za opatrunek', () => {
  const fall = () => { const B = arena(), [str, , , san] = p.mine(B), f = p.foes(B)[0]; f.y = 0; f.hp = f.max = 999; for (let x = 0; x < W; x++) put(B, x, 2, 'm'); str.x = 5; str.y = 12; san.x = 6; san.y = 12; str.hp = 1; B.fire[p.ix(5, 12)] = 1; p.endTurn(B); drain(B); assert(str.dead); return [B, str, san]; };
  let [B, str, san] = fall(); assert.equal(p.lies(B, str), 3); assert.equal(p.patient(B, san), str); assert(p.heal(B, san)); drain(B); assert.deepEqual([str.dead, str.hp, str.acts, san.med, san.acts, san.care, str.x, str.y], [false, D.UPHP, 0, 2, 1, 1, 5, 12]); assert(!('till' in str)); finite(B);
  [B, str, san] = fall(); for (const n of [2, 1, 0]) { p.endTurn(B); drain(B); assert.equal(p.lies(B, str), n); } assert(!p.patient(B, san)); assert(!p.heal(B, san));
  [B, str, san] = fall(); san.x = 5; assert(p.heal(B, san)); assert.notEqual(p.ix(str.x, str.y), p.ix(san.x, san.y)); [B, str, san] = fall(); san.x = 8; assert(!p.patient(B, san)); san.x = 6; san.med = 0; assert(!p.heal(B, san)); assert(!p.medic(B));
  [B, str, san] = fall(); const S = g.newGame(1); g.start(S, S.sig[0]); const m = S.men.find(m => m.cls === 'san'); p.mine(S.b).find(u => u.kind === 'san').care = 2; S.b.end = 'lost'; g.settle(S); assert.equal(m.xp, 1); assert.equal(S.rep.men.find(q => q.cls === 'san').care, 2);
  const T = g.newGame(1); g.start(T, T.sig[0]); T.b.units[0].dead = true; T.b.end = 'won'; g.settle(T); assert(T.rep.msg.some(q => /70%, był sanitariusz/.test(q)), T.rep.msg.join());
});
test('za ciosem oddaje akcję raz na turę', () => {
  let hits = 0; for (let i = 0; i < 60; i++) { const B = arena(['cho', 'cho', 'cho']), z = p.mine(B)[1], [a, b, c] = p.foes(B); z.tal = ['cio']; z.x = 5; z.y = 10; for (const [f, x] of [[a, 4], [b, 6]]) { f.on = true; f.hp = 1; f.x = x; f.y = 9; } c.on = true; c.hp = 99; c.y = 0;
    p.shoot(B, z, a); drain(B); if (!a.dead) continue; assert.equal(z.acts, 1); p.shoot(B, z, b); drain(B); if (b.dead) { hits++; assert.equal(z.acts, 0); } } assert(hits > 5);
});
test('blizny: najwyżej dwie, różne, zależne od przyczyny, a polegli trafiają na tablicę', () => {
  for (let i = 0; i < 200; i++) { const m = { cls: 'str', xp: 0, tal: [], scars: [] }; assert.equal(g.wound(m, i % 2 ? 'ogien' : 'kos').k === 'ogn', i % 2 === 1); assert(g.wound(m, 'kos')); assert.equal(g.wound(m, 'kos'), null); assert.notEqual(m.scars[0].k, m.scars[1].k); for (const s of m.scars) assert(!/undefined/.test(g.scarText(s))); }
  const B = arena(), u = p.mine(B)[0], f = p.foes(B)[0]; f.on = true; f.x = 5; f.y = 5; u.x = 5; u.y = 9; const a = p.chance(B, u, f); u.scars = [{ k: 'zaw', foe: 'cho' }]; assert.equal(p.chance(B, u, f), a + 12); u.scars = [{ k: 'ogn' }]; assert.equal(p.chance(B, u, f), a); B.fire[p.ix(4, 9)] = 2; assert.equal(p.chance(B, u, f), a - 15);
  u.hp = 1; p.mine(B)[1].x = 9; B.fire[p.ix(5, 9)] = 2; foesAway(B); p.endTurn(B); drain(B); assert(u.dead); assert.equal(u.fell, 'ogien');
  function foesAway(B) { p.foes(B)[0].x = 0; p.foes(B)[0].y = 0; for (let x = 0; x < W; x++) put(B, x, 2, 'm'); }
  const S = g.newGame(1); g.start(S, S.sig[0]); S.b.end = 'lost'; for (const q of p.mine(S.b)) { q.dead = true; q.fell = 'cho'; } g.settle(S); assert.equal(S.dead.length, 4); assert.equal(S.dead[0].by, 'cho');
});
test('stary zapis v1 przechodzi migrację, także w środku bitwy', () => {
  const S = g.newGame(1); S.men[0].xp = 6; g.start(S, S.sig[0]); for (const m of S.men) { delete m.tal; delete m.scars; } for (const u of S.b.units) { delete u.tal; delete u.scars; } S.dead = ['Edek'];
  const d = def.migrate(JSON.parse(JSON.stringify(S)), 1), api = { options: { lvl: 1 }, beep() {}, buzz() {}, score() {}, over() {}, save() {}, load: () => d }, game = def.create(api); game.reset(); assert(game.resume());
  assert.deepEqual(d.men[0].tal, ['czu']); assert.deepEqual(d.b.units.find(u => u.man === d.men[0].id).tal, ['czu']); assert.equal(d.dead[0].n, 'Edek'); battle(d.b); g.settle(d); finite(d); game.peek().go('pamiec'); game.draw(fake(), 320);
});
test('pogoda: mgła, deszcz, susza i pełnia zmieniają zasady dla obu stron', () => {
  const B = arena(), u = p.mine(B)[0], f = p.foes(B)[0]; f.on = true; u.x = f.x = 5; u.y = 12; f.y = 5; assert(p.sees(B, u, f)); const c = p.chance(B, u, f);
  B.w = 'mgla'; assert(!p.sees(B, u, f)); assert(!p.sees(B, f, u)); B.fire[p.ix(4, 5)] = 2; assert(p.sees(B, u, f), 'ogień widać we mgle'); B.fire.fill(0); u.y = 10; assert(p.sees(B, u, f));
  u.y = 12; B.w = 'deszcz'; assert.equal(p.chance(B, u, f), c - 5); put(B, 5, 5, 'w'); u.y = 10; B.w = ''; assert(!p.sees(B, u, f)); B.w = 'pelnia'; assert(p.sees(B, u, f)); assert.equal(p.range(B, u), u.sight);
  const burn = w => { let n = 0; for (let i = 0; i < 40; i++) { const B = arena(); B.w = w; B.t.fill('w'); p.foes(B)[0].hp = 999; const u = p.mine(B)[0]; u.x = 5; u.y = 15; p.grenade(B, u, 5, 10); p.endTurn(B); drain(B); n += B.fire.filter(Boolean).length + B.t.filter(c => c === ',').length; } return n; };
  const rain = burn('deszcz'), dry = burn('susza'), norm = burn(''); assert.equal(rain, 0); assert(dry > norm * 1.2, `${dry} ${norm}`);
});
test('wsie: korzyść gaśnie przy dwóch kręgach, a uratowana wieś dziękuje', () => {
  const S = g.newGame(1), at = k => D.VILLAGES.findIndex(v => v[3] === k), lone = (k, v) => { S.vil.fill(0); S.vil[at(k)] = v; };
  assert.equal(new Set(D.VILLAGES.map(v => v[3])).size, Object.keys(D.PERKS).length); for (const q of Object.values(D.PERKS)) assert(q.art.length === 7 && q.art.every(r => r.length === 7));
  lone('rem', 1); assert.equal(g.hireCost(S), 20); lone('rem', 2); assert.equal(g.hireCost(S), 40); lone('kuz', 2); assert.equal(g.upCost(S, D.UPS[0]), 70); lone('kuz', 0); assert.equal(g.upCost(S, D.UPS[0]), 50);
  const aim = () => p.stats({ ...S.men[0], rank: 0 }, g.gear(S)); lone('str', 0); const a = aim(); lone('str', 2); assert.equal(aim().aim, a.aim - 4); lone('les', 2); assert.equal(aim().sight, a.sight - 1);
  const win = k => { const S = g.newGame(1); S.men[4].rest = 5; const job = { v: at(k), kind: 'krag', foes: ['cho'], w: '' }; S.sig = [job]; g.start(S, job); S.b.end = 'won'; const old = structuredClone(S); g.settle(S); assert(S.rep.msg.some(m => /podzięce/.test(m))); return [old, S]; };
  let [o, s] = win('rem'); assert.equal(s.men.length, o.men.length + 1); [o, s] = win('prz'); assert.equal(s.men[4].rest, 2); [o, s] = win('mly'); const money = s.money; [o, s] = win('kuz'); assert.equal(money - s.money, 50); assert.equal(s.kl, o.kl + 3); [o, s] = win('str'); assert.equal(s.men[0].xp, 2); assert.equal(s.men[4].xp, 0); [o, s] = win('les'); assert.equal(s.trop, 2);
});
test('zapis z fazy 1, bez pogody, dalej działa', () => {
  const S = g.newGame(1); for (const s of S.sig) delete s.w; g.start(S, S.sig[0]); delete S.b.w; const d = JSON.parse(JSON.stringify(S)), game = def.create({ options: { lvl: 1 }, beep() {}, buzz() {}, score() {}, over() {}, save() {}, load: () => d }); game.reset(); assert(game.resume()); game.draw(fake(), 320); battle(d.b); g.settle(d); finite(d);
  const A = game.peek(); for (const w of Object.keys(D.WEATHER)) { A.job = { v: 1, kind: 'krag', foes: ['cho'], w }; A.go('odprawa'); game.draw(fake(), 320); A.begin(A.job); game.draw(fake(), 320); d.b = null; A.go('wsie'); game.draw(fake(), 320); }
});
test('kampania: raport, odwrót, werbunek i warsztat pilnują zasad', () => {
  const S = g.newGame(1); g.start(S, S.sig[0]); g.retreat(S); const m = S.men.length; g.settle(S); assert.equal(S.men.length, m); assert.equal(S.rep.won, false);
  S.money = 0; assert(!g.hire(S, 'str')); assert(!g.buy(S, 'kam')); S.money = 999; S.kl = 9; assert(g.buy(S, 'kam')); assert(!g.buy(S, 'kam')); while (g.hire(S, 'san')); assert.equal(S.men.length, D.ROSTER); assert(g.squad(S).length <= D.SQUAD);
});

/* ---------- całe partie przez prawdziwe sterowanie ---------- */
function session(lvl, how) {
  let over = 0, score = 0, save = null, res; const cx = fake(), game = def.create({ options: { lvl }, beep() {}, buzz() {}, score: v => { score = v; }, over: w => { over++; res = !!w; }, save: v => { save = JSON.stringify(v); }, load: () => JSON.parse(save) });
  const inp = { x: 0, y: 0, up: false, down: false, left: false, right: false, action: false, b: false, c: false, point: null }, tick = () => game.update(0.05, inp);
  const tap = (x, y) => { inp.point = { x: x / 320, y: y / 400 }; tick(); inp.point = null; tick(); }, A = game.peek();
  const hit = k => { const b = game.buttons().find(b => b.k === k && !b.off); if (!b) return false; tap(b.x + b.w / 2, b.y + b.h / 2); return true; };
  const field = i => { const y = i / W | 0; A.look(y); while (A.goal !== null) tick(); tap((i % W) * 32 + 16, y * 32 - A.cam + 24 + 16); };
  game.reset(); tick(); let steps = 0, fights = 0;
  while (!over && steps++ < 40000) {
    if (steps % 7 === 0) game.draw(cx, 320); if (steps % 900 === 0) { save = JSON.stringify(A.S); assert(game.resume()); }
    const S = A.S, B = S.b;
    if (A.scr === 'bitwa') {
      if (!p.idle(B) || A.fx || A.stale) { tick(); continue; }
      const u = A.me(); if (!u) { tick(); continue; }
      if (hit('uzyj')) continue;
      if (hit('strzal')) { assert.equal(A.mode, 'cel'); if (how === 'pad') { game.press(1, 0); inp.action = true; tick(); inp.action = false; tick(); } else hit('ogien'); assert(A.fx || !p.idle(A.S.b) || A.scr !== 'bitwa' || u.acts < 2, 'strzał nie wyszedł'); continue; }
      const q = { ...B, q: [] }; let to = null; if (u.acts) { const old = structuredClone(u); p.think(q, u); const o = q.q.find(o => o.k === 'go'); if (o) to = p.ix(...o.path.at(-1)); Object.assign(u, old); }
      if (to !== null && A.reach.get(to)?.c) { const x = u.x, y = u.y, a = u.acts; field(to); assert.equal(A.dest, to, 'pierwsze dotknięcie ma tylko pokazać drogę'); assert.deepEqual([u.x, u.y, u.acts], [x, y, a]); field(to); continue; }
      if (hit('czuwaj')) continue; hit('tura'); hit('tura');
    } else if (A.scr === 'baza') { if (S.sig.length && g.squad(S).length) { fights++; hit(g.ready(S) ? 'mat' : 's0'); assert.equal(A.scr, 'odprawa'); hit('start'); assert.equal(A.scr, 'bitwa'); } else { hit('czekaj'); hit('czekaj'); } } else if (A.scr === 'raport') hit('dalej'); else if (A.scr === 'awans') { game.draw(cx, 320); const l = game.buttons(), m = S.men.find(m => m.id === A.who), n = m.tal.length; assert.equal(l.length, 3); hit(l[steps % 2].k); assert.equal(m.tal.length, n + 1); A.who = m.id; A.go('osoba'); game.draw(cx, 320); A.go('pamiec'); game.draw(cx, 320); A.go('ludzie'); game.draw(cx, 320); A.go('baza'); } else tick();
  }
  assert.equal(over, 1, `partia bez końca: ${A.scr}, noc ${A.S.night}`); game.draw(cx, 320); assert(Number.isFinite(score)); return { res, fights, score };
}
test('sterowanie: całe kampanie dotykiem i krzyżakiem, z zapisem w trakcie', () => { for (let i = 0; i < 6; i++) { const r = session(i % 3, i % 2 ? 'pad' : 'dotyk'); console.log(`     poziom ${i % 3}: ${r.res ? 'wygrana' : 'przegrana'}, bitew ${r.fights}, wynik ${r.score}`); } });

console.log(bad ? `\nBłędów: ${bad} z ${n}` : `\nWszystkie testy (${n}) przeszły.`); process.exit(bad ? 1 : 0);
