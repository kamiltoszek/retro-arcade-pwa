// TACTICAL STRIKE: drużynowa strzelanka z góry, 4 na 4. Tu są mecz, sklep, sterowanie i zapis; runda leży w strike/walka.js.
import { GUNS, VEST, NADE, MAX_NADES, MONEY, WINS, HALF, kit, botBuys } from './strike/dane.js';
import { MW, MH, T, siteAt } from './strike/mapa.js';
import { newRound, far } from './strike/walka.js';
import * as bryly from './strike/rysunki.js';
import * as retro from './strike/retro.js';

const { ROWS, rowAt, PLANS, W, H } = bryly, RETRO = 2;
const SHOP = 25, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WHY = { eliminacja: 'cała ekipa wyeliminowana', czas: 'minął czas', wybuch: 'ładunek wybuchł', rozbrojony: 'ładunek rozbrojony' };

const RELOAD = 'prze-\nładuj', USE = { plant: 'podłóż', defuse: 'rozbrój' };

export default {
  id: 'strike', title: 'TACTICAL STRIKE', tagline: 'ładunek, 4 na 4',
  help: 'trzymaj A: celujesz w rywala i strzelasz, a gałką robisz uniki. stojąc, trafiasz celniej. mecz do 5 rund',
  touch: 'aim', action: 'strzał', more: ['granat', RELOAD], saves: 1,
  options: [
    { key: 'foe', label: 'Rywale', def: 1, values: [[0, 'rekruci'], [1, 'zawodowcy'], [2, 'elita']] },
    { key: 'pora', label: 'Grafika', def: RETRO, live: true, look: true, values: [[RETRO, 'retro'], [0, 'dzień'], [1, 'noc']] }],
  bestKey: o => String(o.foe),
  icon: ['.....##.....', '.....##.....', '...######...', '..#..##..#..', '.#........#.', '###..##..###', '###..##..###', '.#........#.', '..#..##..#..', '...######...', '.....##.....', '.....##.....'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w grze.
  legend: [
    ['#bdb49e', '7 0 2 5 #15171c,2 5 12 6 #2f7fb0,4 8 8 5 #24384a,5 5 6 6 #4fa3cf,6 9 3 1 #8fd0ee', 'ty. trzymaj A: celuje i strzela, gałka robi uniki'],
    ['#bdb49e', '7 11 2 5 #15171c,2 5 12 6 #b5492f,4 3 8 5 #3b2a25,5 5 6 6 #8a3323,6 9 4 2 #1a1416', 'rywal patrzy tam, gdzie broń. zajdź go od tyłu'],
    ['#2c2f3a', '6 1 4 1 #ffc94d,3 3 1 3 #ffc94d,12 3 1 3 #ffc94d,2 7 1 3 #ffc94d,13 7 1 3 #ffc94d,6 13 4 1 #ffc94d,6 6 4 3 #ffc94d', 'hałas za ścianą. lekko wychylona gałka: cichy krok'],
    ['#bdb49e', '1 1 14 1 #e3a92c,1 14 14 1 #e3a92c,1 1 1 14 #e3a92c,14 1 1 14 #e3a92c,3 5 10 6 #26221f,4 6 2 4 #c8432f,7 6 2 4 #c8432f,10 6 2 3 #ffe38a', 'atak: w polu A lub B przytrzymaj „podłóż”'],
    ['#bdb49e', '3 8 10 6 #26221f,4 9 2 4 #c8432f,7 9 2 4 #c8432f,10 9 2 3 #ffe38a,1 2 14 4 #12151c,2 3 8 2 #7fc4d8', 'obrona: przy ładunku przytrzymaj „rozbrój”'],
    ['#bdb49e', '1 2 8 8 #cfccc0,6 5 9 9 #f3f0e6,3 8 7 7 #e6e3d8', 'granat: dym zasłania widok, huk ogłusza rywali'],
    ['#bdb49e', '0 1 7 11 #b9502f,1 2 5 1 #d06a45,1 4 5 1 #d06a45,1 6 5 1 #d06a45,1 8 5 1 #d06a45,0 12 7 3 #7d3019,8 5 8 7 #c99f60,8 5 2 7 #dcb67a,14 5 2 7 #dcb67a,8 12 8 2 #805c2e', 'kontener zasłania widok, skrzynia tylko część kul'],
  ],

  create(api) {
    const paints = new Map(), look = () => api.options.pora === RETRO ? retro : bryly;
    const paint = () => { const k = look(); if (!paints.has(k)) paints.set(k, k.painter()); return paints.get(k); };   // każdy wygląd powstaje dopiero, gdy jest potrzebny
    let S, R, scr, sel, left, was, lock, note, noteT, cam, endT, base, wasPoint, label = RELOAD;

    const cash = (t, i, n) => { S.cash[t][i] = clamp(S.cash[t][i] + n, 0, MONEY.max); };
    const add = n => { S.pts += n; api.score(S.pts); };
    const say = (a, b, c, t = 2) => { note = [a, b, c]; noteT = t; };
    function reset() {
      S = { us: 0, them: 0, n: 0, att: 0, pts: 0, plan: 'A', lost: [0, 0], kits: [0, 1].map(() => [0, 1, 2, 3].map(kit)), cash: [0, 1].map(() => Array(4).fill(MONEY.start)) };
      open(); api.score(0);
    }
    function open() {                                                  // sklep przed rundą; base: stan, do którego wraca oddanie zakupu
      scr = 'shop'; R = null; sel = ROWS.length - 1; left = SHOP; lock = true; note = null; noteT = 0; was = {}; wasPoint = true;
      base = { w: S.kits[0][0].w, ar: S.kits[0][0].ar, g: S.kits[0][0].g.length };
    }
    function resume() {
      const d = api.load();
      if (!d || !Array.isArray(d.kits) || !Array.isArray(d.cash) || d.kits.flat().length !== 8 || d.kits.flat().some(k => !GUNS[k.w]) || !(d.us < WINS && d.them < WINS) || !PLANS.att[d.plan]) return false;
      S = d; open(); api.score(S.pts); return true;
    }

    /* ---------- sklep ---------- */
    // Ponowne naciśnięcie kupionej rzeczy oddaje ją za pełną cenę, dopóki trwa sklep.
    function buy(k) {
      const K = S.kits[0][0], m = S.cash[0][0], ok = () => { api.beep(520, 780, 70); api.buzz('pick'); }, no = () => api.beep(180, 120, 90, 'square', 0.04);
      if (k === 'start') return begin();
      if (k === 'plan') { S.plan = { A: 'B', B: 'AB', AB: 'A' }[S.plan]; api.beep(420, 460, 40); return; }
      if (GUNS[k]) {
        const back = K.w === base.w ? 0 : GUNS[K.w].cost, want = K.w === k ? base.w : k, cost = want === base.w ? 0 : GUNS[want].cost;
        if (want === K.w || m + back < cost) return no();
        S.cash[0][0] += back - cost; K.w = want; return ok();
      }
      if (k === 'vest') {
        if (K.ar >= 100 && base.ar < 100) { K.ar = base.ar; S.cash[0][0] += VEST; return ok(); }
        if (K.ar >= 100 || m < VEST) return no();
        K.ar = 100; S.cash[0][0] -= VEST; return ok();
      }
      const i = K.g.lastIndexOf(k), n = K.g.filter(g => g === k).length;
      if (K.g.length < MAX_NADES && m >= NADE && n < 2) { K.g.push(k); S.cash[0][0] -= NADE; return ok(); }
      if (i >= base.g) { K.g.splice(i, 1); S.cash[0][0] += NADE; return ok(); }
      no();
    }
    function press(x, y) {
      if (scr !== 'shop') return;
      const last = ROWS.length - 1;
      if (sel >= 8 && x) sel = x > 0 ? 9 : 8; else if (y) sel = sel >= 8 ? (y < 0 ? 7 : 0) : sel + y < 0 ? last : sel + y > 7 ? last : sel + y;
      api.beep(300, 340, 25, 'square', 0.03);
    }
    function begin() {
      for (const t of [0, 1]) S.kits[t].forEach((k, i) => { if (t || i) S.cash[t][i] = botBuys(k, S.cash[t][i]); });
      R = newRound({ foe: api.options.foe, att: S.att, plan: S.plan, kits: S.kits, on });
      scr = 'run'; lock = true; endT = 0; cam = aimCam();
      say(`runda ${S.n + 1}`, S.att === 0 ? 'masz ładunek: podłóż go w A albo B' : 'nie daj podłożyć ładunku w A ani B', S.att === 0 ? '#ffc94d' : '#7fc4d8', 2.4);
      api.beep(700, 1100, 180, 'square', 0.04); api.buzz('level');
    }

    /* ---------- zdarzenia rundy ---------- */
    const vol = p => Math.max(0, 1 - far(p, R.me) / 260);
    function sfx(p, a, b, ms, type, v) { const k = vol(p) * v; if (k > 0.004) api.beep(a, b, ms, type, k); }
    function on(what, d) {
      if (what === 'shot') { const g = GUNS[d.w]; sfx(d, g.tone, 70, d.w === 'dluga' || d.w === 'dwururka' ? 170 : 70, 'sawtooth', d === R.me ? 0.06 : 0.045); if (d === R.me) api.buzz('hit'); }
      else if (what === 'hurt') { if (d.m === R.me) api.buzz('hurt'); else if (d.by === R.me) api.beep(1300, 900, 30, 'square', 0.035); }
      else if (what === 'kill') {
        const { m, by } = d;
        if (by) cash(by.t, by === R.me ? 0 : by.t === 0 && by.i === 0 ? R.me.i : by.i, MONEY.kill);
        if (by === R.me) { add(50); api.beep(880, 1320, 120, 'triangle', 0.08); }
        if (m === R.me) { api.beep(300, 60, 500, 'sawtooth', 0.06); say('poległeś', R.alive(0).length ? 'przejmujesz kolegę' : R.bomb.st === 'set' && S.att === 0 ? 'ładunek jeszcze tyka' : '', '#ff7a5e', 1.1); }
      }
      else if (what === 'swap') { say('grasz dalej', GUNS[d.w].name, '#7fc4d8', 1); lock = true; api.buzz('place'); }
      else if (what === 'plant') { say('ładunek tyka', S.att === 0 ? 'nie daj go rozbroić' : `rozbrój go w ${R.bomb.site}`, '#ffc94d'); api.beep(500, 1500, 350, 'square', 0.05); api.buzz('warn'); if (d === R.me) { add(100); cash(0, 0, MONEY.plant); } }
      else if (what === 'defuse') { api.beep(1500, 500, 350, 'square', 0.05); if (d === R.me) { add(150); cash(0, 0, MONEY.plant); } }
      else if (what === 'tick') sfx(d, 1500, 1500, 45, 'square', 0.05);
      else if (what === 'boom') { api.beep(160, 30, 900, 'sawtooth', 0.12); api.buzz('hurt'); }
      else if (what === 'bang') sfx(d, 900, 60, 300, 'sawtooth', 0.09);
      else if (what === 'smoke') sfx(d, 240, 120, 400, 'triangle', 0.05);
      else if (what === 'toss') sfx(d, 500, 700, 60, 'triangle', 0.05);
      else if (what === 'use') sfx(d.m, 600, 640, 120, 'triangle', 0.06);
      else if (what === 'reload') sfx(d, 260, 330, 60, 'square', 0.03);
      else if (what === 'drop' && S.att === 0) say('ładunek leży', 'podnieś go', '#ffc94d', 1.6);
      else if (what === 'take' && d === R.me) api.buzz('pick');
      else if (what === 'end') {
        const won = d.t === 0; S[won ? 'us' : 'them']++; endT = 2.8; if (won) add(50);
        say(won ? 'runda wygrana' : 'runda przegrana', WHY[d.why], won ? '#7fbf6a' : '#ff7a5e', 9);
        if (won) { api.beep(440, 1320, 450, 'triangle', 0.08); api.buzz('level'); } else { api.beep(260, 90, 450, 'sawtooth', 0.05); api.buzz('warn'); }
      }
    }
    function settle() {                                                // po rundzie: wypłata, sprzęt ocalałych, zamiana stron, zapis
      const w = R.end.t;
      if (S.us >= WINS || S.them >= WINS) { const won = S.us >= WINS; if (won) add(300 + 60 * (S.us - S.them) + 200 * api.options.foe); api.over(won); return true; }
      for (const t of [0, 1]) {
        S.lost[t] = t === w ? 0 : S.lost[t] + 1;
        const pay = t === w ? MONEY.win : MONEY.lose + MONEY.streak * Math.min(3, S.lost[t] - 1);
        const mine = R.men.filter(m => m.t === t);
        S.kits[t] = mine.map(m => m.hp > 0 ? { w: m.w, ar: Math.round(m.ar), g: [...m.g] } : kit());
        if (!t && R.me.i) { const k = S.kits[0], j = R.me.i; [k[0], k[j]] = [k[j], k[0]]; }     // gracz zabiera sprzęt postaci, którą kończył
        for (let i = 0; i < 4; i++) cash(t, i, pay);
      }
      S.n++; if (S.n === HALF) S.att = 1 - S.att;
      open(); api.save(S); return false;
    }

    /* ---------- krok i obraz ---------- */
    function aimCam() {
      const m = R.me, x = m.x + Math.cos(m.a) * 14, y = m.y + Math.sin(m.a) * 18, top = look().BAR, vh = H - 2 * top;
      return { x: clamp(x - W / 2, 0, MW * T - W), y: clamp(y - top - vh / 2, -top, MH * T - H + top) };
    }
    function update(dt, input) {
      const A = !!input.action, B = !!input.b, C = !!input.c, p = input.point;                      // palec wybiera tylko w sklepie, w rundzie nic nie robi
      if (lock && !A) lock = false;
      if ((noteT -= dt) <= 0) note = null;
      if (scr === 'shop') {
        if (p && !wasPoint) { const x = p.x * 320, y = p.y * 400, i = ROWS.findIndex((_, k) => { const r = rowAt(k); return x >= r.x && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h + 1; }); if (i >= 0) { sel = i; buy(ROWS[i]); } }
        else if (A && !was.a && !lock) buy(ROWS[sel]);
        was = { a: A, b: B, c: C }; wasPoint = !!p;
        if (scr === 'shop' && (left -= dt) <= 0) begin();
        relabel();
        return;
      }
      R.update(dt, { x: input.x, y: input.y, fire: A && !lock, nade: B, wasNade: was.b, use: C, wasUse: was.c });
      was = { a: A, b: B, c: C }; wasPoint = !!p;
      const to = aimCam(), k = Math.min(1, dt * 7); cam.x += (to.x - cam.x) * k; cam.y += (to.y - cam.y) * k;
      if (R.end && (endT -= dt) <= 0 && settle()) return;
      relabel();
    }
    // Drugi przycisk przeładowuje, a przy celu lub ładunku zmienia się w „podłóż” albo „rozbrój”.
    function relabel() { const k = scr === 'run' && USE[R.canUse(R.me)] || RELOAD; if (k !== label) api.label(1, label = k); }
    function tip() {
      const m = R.me, b = R.bomb; if (R.end || m.hp <= 0 || b.user === m) return '';
      const k = R.canUse(m); if (k) return k === 'plant' ? 'przytrzymaj „podłóż”' : 'przytrzymaj „rozbrój”';
      if (m.mag <= 0 && m.res <= 0) return 'brak nabojów';
      return b.st === 'carry' && b.by === m && R.left < 25 && !siteAt(m.x, m.y) ? 'nieś ładunek do A albo B' : '';
    }
    function draw(cx, w) {
      cx.save(); cx.scale(w / 320, w / 320);
      cx.fillStyle = '#14161c'; cx.fillRect(0, 0, 320, 404);              // wysokość ekranu bywa o ułamek piksela większa
      if (scr === 'shop') look().shop(cx, S, S.kits[0][0], S.cash[0][0], sel, left, S.plan);
      else paint().round(cx, R, S, cam, tip(), note, api.options.pora);
      cx.restore();
    }
    return { reset, update, draw, press, resume };
  },
};
