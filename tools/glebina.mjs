// Test zasad Głębiny: node tools/glebina.mjs. Wyprzedzenie, torpedy, bomby, prąd, głębokość, koniec patrolu, port i zapis.
let seed = 5;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { newSea, solve, far, PERI } = await import('../js/games/glebina/morze.js'), { default: game } = await import('../js/games/glebina.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('BŁĄD: ' + m); } }, DT = 1 / 60;
const run = (R, s, inp = {}) => { for (let t = 0; t < s && !R.end; t += DT) R.update(DT, inp); };
const calm = (o = {}) => { const R = newSea({ foe: 1, ...o }); R.ships = R.ships.filter(s => !s.mode); return R; };   // konwój bez eskorty

/* torpeda: na znacznik trafia, prosto w statek płynący w poprzek mija */
for (let i = 0; i < 20; i++) for (const lead of [true, false]) {
  const R = calm(), s = R.ships[0]; R.ships = [s]; R.conv.zig = 99; Object.assign(s, { x: R.me.x, y: R.me.y - 380, a: 0, v: 15 }); s.post = [0, 0]; Object.assign(R.conv, { x: s.x, y: s.y, a: 0, base: 0, v: 15 });
  const hp = s.hp; ok(R.fire(lead ? solve(R.me, s).a : Math.atan2(s.y - R.me.y, s.x - R.me.x)) === '', 'wyrzutnia gotowa'); run(R, 8);
  ok(lead === s.hp < hp, lead ? 'strzał na znacznik trafia' : 'strzał bez wyprzedzenia mija');
}
{ const R = calm({ torps: 5 }); for (let i = 0; i < 4; i++) ok(R.fire(0) === '', 'cztery wyrzutnie'); ok(R.fire(0) === 'load', 'piąta torpeda czeka na ładowanie'); run(R, 9.2); ok(R.fire(0) === '' && R.stock === 0, 'po ładowaniu strzela'); ok(R.fire(0) === 'empty', 'koniec zapasu'); R.me.z = 60; ok(R.fire(0) === 'deep', 'z głębokości nie strzela'); }

/* bomby, głębokość, prąd */
for (const [dx, dz, hurts] of [[0, 0, true], [60, 0, false], [0, 45, false]]) {
  const R = calm(); R.me.z = R.me.want = 60; R.me.v = 0; R.charges.push({ x: R.me.x + dx, y: R.me.y, z: 59 + dz, set: 60 + dz }); R.update(DT, {}); R.update(DT, {}); run(R, 0.2);
  ok(hurts === R.me.hull < 100, `bomba w odległości ${dx}, ${dz} m głębiej`);
}
{ const R = calm(); R.me.z = R.me.want = R.safe() - 5; run(R, 2); ok(R.me.hull === 100, 'nad czerwoną linią kadłub cały'); R.me.z = R.me.want = 145; run(R, 2); ok(R.me.hull < 95, 'pod czerwoną linią gniecie'); }
{ const R = calm(); R.me.z = R.me.want = 60; R.me.fast = true; run(R, 20); const b = R.me.bat; ok(b < 75, 'pełna moc zjada prąd'); R.me.fast = false; R.me.z = R.me.want = PERI; run(R, 5); ok(R.me.bat > b, 'na peryskopowej ładuje'); R.me.z = R.me.want = 60; R.me.bat = 0; R.ships = [R.ships[0]]; run(R, 3); ok(R.me.z < 60, 'bez prądu idzie w górę'); }

/* eskorta: hałas ją ściąga, cisza pod warstwą nie; wabik odciąga */
{
  const found = (fast, z) => { let n = 0; for (let i = 0; i < 30; i++) { const R = newSea({ foe: 1 }), e = R.ships.find(s => s.mode); R.ships = [e]; Object.assign(R.me, { fast, z, want: z }); Object.assign(R.conv, { x: R.me.x + 170, y: R.me.y, v: 0 }); Object.assign(e, { x: R.me.x + 190, y: R.me.y, post: [0, 0] }); R.gone = false; for (let t = 0; t < 4; t += DT) { R.calm = 0; R.update(DT, {}); } n += e.mode === 'hunt'; } return n; };
  const loud = found(true, 40), quiet = found(false, 90); ok(loud > 24 && quiet < 4, `słychać: głośno ${loud}/30, cicho ${quiet}/30`);
}

/* każdy patrol się kończy, a zatopione statki nie wracają */
for (let foe = 0; foe < 3; foe++) for (let n = 0; n < 12; n++) { const R = newSea({ foe, n }); run(R, 400); ok(R.end && !R.end.ok, `patrol ${n + 1} [${foe}] bez strzału kończy się porażką`); ok(R.ships.every(s => Number.isFinite(s.x + s.y + s.a)), 'pozycje statków'); }

/* cała partia przez przyciski: port, zapis, wznowienie, trzy porażki */
{
  let saved = null, over = 0, score = 0, label = '';
  const api = { options: { foe: 0 }, beep() {}, buzz() {}, over() { over++; }, score(v) { score = v; }, save(d) { saved = JSON.stringify(d); }, load: () => saved && JSON.parse(saved), label(i, t) { label = t; } };
  const g = game.create(api), I = { x: 0, y: 0, action: false, b: false, c: false }; g.reset(); ok(!g.resume(), 'bez zapisu nie ma wznowienia');
  g.update(DT, I); g.update(DT, { ...I, c: true }); ok(label === 'cicho', 'podpis obrotów po włączeniu całej naprzód'); g.update(DT, I); g.update(DT, { ...I, c: true }); ok(label === 'cała', 'i z powrotem');
  for (let t = 0; t < 1500 && !over; t += DT) g.update(DT, I);
  ok(over === 1, 'bezczynny gracz przegrywa'); ok(score === 0, 'i nie dostaje punktów'); ok(saved, 'port zapisuje partię');
  const d = JSON.parse(saved); ok(g.resume(), 'wznowienie z portu'); saved = JSON.stringify({ ...d, hull: 'x' }); ok(!g.resume(), 'zepsuty zapis odrzucony'); saved = JSON.stringify({ ...d, offer: 'nic' }); ok(!g.resume(), 'nieznane ulepszenie odrzucone');
}
/* peryskop otwiera się na dziób: po skręcie na mapie i po obróceniu samego peryskopu */
{
  let texts = []; const ctx = () => new Proxy({ measureText: t => ({ width: t.length * 7 }), fillText: t => texts.push(t) }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ getContext: ctx }) };
  const g = game.create({ options: { foe: 0 }, beep() {}, buzz() {}, over() {}, score() {}, save() {}, load: () => null, label() {} }), cx = ctx(), I = { x: 0, y: 0, action: false, b: false, c: false };
  const hold = (s, o) => { for (let t = 0; t < s; t += DT) g.update(DT, { ...I, ...o }); }, tap = () => { hold(DT, {}); hold(DT, { b: true }); hold(DT, {}); };
  const at = () => { texts = []; g.draw(cx, 320); return parseInt(texts.find(t => /^\d+°$/.test(t))); }, gap = (a, b) => ((b - a + 540) % 360) - 180;
  g.reset(); tap(); const a = at(); tap(); hold(3, { x: 1 }); tap(); const b = at(), d = gap(a, b);
  ok(d > 50 && d < 75, `po skręcie w prawo peryskop patrzy tam, gdzie dziób (${d}°)`);
  hold(1.5, { x: 1 }); ok(gap(b, at()) > 40, 'gałka obraca peryskop'); tap(); tap(); ok(Math.abs(gap(b, at())) < 2, 'ponowne otwarcie wraca na dziób');
}
if (bad) process.exit(1);
console.log('Głębina: zasady w porządku.');
