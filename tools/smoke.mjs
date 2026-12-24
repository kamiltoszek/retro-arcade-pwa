// Szybki test wszystkich gier bez przeglądarki: node tools/smoke.mjs [id gry] (Node 22+)
// Sprawdza deklaracje, listę plików w sw.js i rozgrywa partie na każdym zestawie opcji. Nie ocenia trudności.
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, ROOT), 'utf8');
const errors = [], fail = (id, msg) => { const e = `${id}: ${msg}`; if (!errors.includes(e)) errors.push(e); };
const SECONDS = 260, SEED = 7;

// Powtarzalna losowość: ten sam błąd wraca przy każdym uruchomieniu.
let seed = SEED;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Atrapa canvasu: każda metoda sprawdza, czy dostała poprawne liczby.
let drawn = 0;
const gradient = (...a) => { if (!a.every(Number.isFinite)) throw Error(`gradient(${a}) dostał złą wartość`); return { addColorStop(k, c) { if (!(k >= 0 && k <= 1) || /NaN|undefined/.test(c)) throw Error(`addColorStop(${k}, ${c})`); } }; };
const fakeCanvas = () => new Proxy({ measureText: t => ({ width: String(t).length * 7 }), createRadialGradient: gradient, createLinearGradient: gradient }, {
  get: (o, k) => k in o ? o[k] : (...a) => { drawn++; if (a.some(v => v === undefined || (typeof v === 'number' && !Number.isFinite(v)))) throw Error(`${String(k)}(${a.map(String)}) dostało złą wartość`); },
  set: (o, k, v) => { if (typeof v === 'string' && /NaN|undefined/.test(v) || v === undefined) throw Error(`${String(k)} = ${v}`); o[k] = v; return true; },
});
globalThis.document = { createElement: () => ({ getContext: fakeCanvas }) };

const { default: games } = await import(new URL('js/games/index.js', ROOT));
const buzzes = new Set([...read('js/haptics.js').matchAll(/(\w+): \[+\d/g)].map(m => m[1]));

/* ---------- pliki ---------- */
const assets = [...read('sw.js').match(/ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
for (const a of assets) if (!existsSync(new URL(a, ROOT))) fail('sw.js', `ASSETS wskazuje nieistniejący plik ${a}`);
for (const f of readdirSync(new URL('js/', ROOT), { recursive: true })) {
  if (f.endsWith('.js') && !assets.includes('js/' + f)) fail('sw.js', `brak js/${f} w ASSETS, gra nie zadziała offline`);
}
for (const f of readdirSync(new URL('js/games/', ROOT))) if (f !== 'index.js' && f.endsWith('.js') && !games.some(g => g.id + '.js' === f)) fail('index.js', `${f} nie jest na liście gier albo ma inne id`);
if (new Set(games.map(g => g.id)).size !== games.length) fail('index.js', 'powtórzone id gry');

/* ---------- deklaracje ---------- */
function declaration(g) {
  const bad = m => fail(g.id, m);
  for (const k of ['id', 'title', 'tagline', 'help']) if (typeof g[k] !== 'string' || !g[k]) bad(`brak pola ${k}`);
  if (g.pixel && String(g.pixel) !== '160,200') bad('pixel musi być [160, 200]');
  if (!['swipe', 'drag', 'stick', 'analog', 'aim'].includes(g.touch)) bad(`nieznane touch: ${g.touch}`);
  if (g.dirs !== undefined && g.dirs !== 'x') bad(`nieznane dirs: ${g.dirs}`);
  if (g.action !== null && typeof g.action !== 'string') bad('action to podpis albo null');
  if (g.more && (g.more.length > 2 || g.action === null)) bad('more: najwyżej 2 przyciski i tylko razem z action');
  if (g.icon?.length !== 12 || g.icon.some(r => !/^[.#]{12}$/.test(r))) bad('icon musi mieć 12 wierszy po 12 znaków . lub #');
  for (const o of g.options ?? []) if (!o.values?.some(([v]) => v === o.def)) bad(`opcja ${o.key}: def nie ma na liście values`);
  if (g.saves !== undefined && !(Number.isInteger(g.saves) && g.saves > 0)) bad('saves to numer wersji zapisu od 1');
  if (!g.options) bad('brak options');
  if (!g.legend?.length || g.legend.length > 7) bad('legend musi mieć od 1 do 7 pozycji');
  for (const [bg, rects, text] of g.legend ?? []) {
    if (!/^#[\da-f]{6}$/i.test(bg)) bad(`legend: złe tło ${bg}`);
    if (!text || text.length > 55) bad(`legend: opis pusty lub za długi: ${text}`);
    for (const r of rects.split(',')) {
      const m = r.match(/^(\d+) (\d+) (\d+) (\d+) #([\da-f]{3}|[\da-f]{6})$/i);
      if (!m || +m[1] + +m[3] > 16 || +m[2] + +m[4] > 16) bad(`legend „${text}”: zły prostokąt „${r}”`);
    }
  }
}

/* ---------- rozgrywka ---------- */
const combos = opts => opts.reduce((all, o) => all.flatMap(c => o.values.map(([v]) => ({ ...c, [o.key]: v }))), [{}]);
function play(g, options, mode) {
  let saved = null, score = 0, over = 0, games = 0, best = 0, t = 0, next = 0, moved = 0;
  const api = {
    options, beep(...a) { if (a.slice(0, 3).some(v => v !== undefined && !(v > 0))) throw Error(`beep(${a}): częstotliwości i czas muszą być dodatnie`); },
    buzz(k) { if (!buzzes.has(k)) throw Error(`nieznana wibracja: ${k}`); }, over() { over++; },
    score(n) { if (!Number.isFinite(n) || n < 0) throw Error(`zły wynik: ${n}`); score = n; },
    save(v) { saved = v && JSON.stringify(v); }, load: () => saved && JSON.parse(saved),
    label(i, t) { if (!(i < g.more?.length) || typeof t !== 'string') throw Error(`label(${i}, ${t})`); },   // zapis przez JSON, jak w localStorage
  };
  const input = { x: 0, y: 0, up: false, down: false, left: false, right: false, action: false, b: false, c: false, point: null, takeDrag() { const d = moved; moved = 0; return d; } };
  const cx = fakeCanvas(), game = g.create(api);
  if (g.saves && typeof game.resume !== 'function') fail(g.id, 'gra z saves musi mieć resume()');
  const where = () => `[${Object.values(options)}] ${mode}, ${t.toFixed(1)} s`;
  try {
    game.reset(); game.draw(cx, 320); game.reset();             // powłoka rysuje przed startem i resetuje drugi raz
    while (t < SECONDS) {
      if (mode === 'losowo' && t >= next) {
        next = t + 0.05 + Math.random() * 0.4;
        const d = Math.random() * 5 | 0, dir = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]][d], k = g.touch === 'analog' ? Math.random() : 1;
        input.x = dir[0] * k; input.y = g.dirs === 'x' ? 0 : dir[1] * k;
        input.up = dir[1] < 0; input.down = dir[1] > 0; input.left = dir[0] < 0; input.right = dir[0] > 0;
        input.action = g.action !== null && Math.random() < 0.6; input.b = g.more?.length > 0 && Math.random() < 0.2; input.c = g.more?.length > 1 && Math.random() < 0.1;
        if (g.touch === 'drag') moved = Math.random() * 0.4 - 0.2;
        if (g.touch === 'aim') input.point = Math.random() < 0.5 ? { x: Math.random(), y: Math.random() } : null;
        if (d) game.press?.(...dir);
      }
      const dt = Math.random() < 0.02 ? 0.05 : 1 / 60;           // czasem zacięcie, jak na telefonie
      game.update(dt, input); t += dt;
      if (Math.random() < 0.1) { drawn = 0; game.draw(cx, 320); if (!drawn) throw Error('draw niczego nie narysowało'); }
      if (over > 1) throw Error('over() wywołane więcej niż raz w jednej partii');
      if (over) { game.draw(cx, 320); best = Math.max(best, score); games++; over = 0; score = 0; saved = null; game.reset(); }
      if (g.saves && saved && Math.random() < 0.002 && !game.resume()) throw Error('resume() odrzuciło własny zapis');
    }
    for (const o of g.options) if (o.live) for (const [v] of o.values) { const old = options[o.key]; options[o.key] = v; game.optionChanged?.(o.key, old); game.update(1 / 60, input); }
  } catch (e) { fail(g.id, `${where()}: ${e.message}${e.stack?.match(/games\/[\w.]+:\d+/) ? ' (' + e.stack.match(/games\/[\w.]+:\d+/)[0] + ')' : ''}`); }
  return { games, best: Math.max(best, score) };
}

const only = process.argv[2], picked = games.filter(g => !only || g.id === only);
if (!picked.length) { console.error(`nie ma gry „${only}”, są: ${games.map(g => g.id).join(', ')}`); process.exit(2); }
for (const g of picked) {
  const before = errors.length, start = performance.now(); seed = SEED;
  declaration(g);
  let ended = 0, best = 0; const keys = new Set(), sets = combos(g.options ?? []);
  for (const options of sets) {
    const key = g.bestKey?.(options); if (typeof key !== 'string') fail(g.id, 'bestKey musi zwracać napis'); keys.add(key);
    for (const mode of ['losowo', 'bez ruchu']) { const r = play(g, { ...options }, mode); ended += r.games; best = Math.max(best, r.best); }
  }
  const rules = combos((g.options ?? []).filter(o => !o.look)).length;   // opcje samego wyglądu nie mają osobnych rekordów
  if (keys.size !== rules) fail(g.id, 'różne opcje mają ten sam klucz rekordu');
  // Długie gry z zapisem nie muszą się skończyć w tym czasie; koniec partii sprawdza ich własny test.
  if (!ended && !g.saves) fail(g.id, 'żadna partia się nie skończyła');
  console.log(`${errors.length > before ? 'BŁĄD' : 'ok  '} ${g.id.padEnd(9)} zestawów opcji: ${sets.length}, skończonych partii: ${ended}, najlepszy wynik: ${best}, ${((performance.now() - start) / 1000).toFixed(1)} s`);
}
if (errors.length) { console.error('\n' + errors.map(e => '- ' + e).join('\n')); process.exit(1); }
console.log('Wszystko w porządku.');
