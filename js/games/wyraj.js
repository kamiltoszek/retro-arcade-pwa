// WYRAJ: słowiańscy bogowie walczą o wyspy rękami swoich ludzi. Tu są sterowanie, dźwięki i zapis; zasady i ekran leżą w wyraj/.
import * as w from './wyraj/wyspa.js';
import * as k from './wyraj/kampania.js';
import { TALK, ask, betray, pact } from './wyraj/sojusze.js';
import * as widok from './wyraj/widok.js';
import { BUILD } from './wyraj/rysunki.js';
import * as odlot from './wyraj/odlot.js';
import { button, C } from './rubiez/ui.js';

export default {
  id: 'wyraj', title: 'WYRAJ', tagline: 'strategia: bogowie i grody',
  help: 'rozdziel ludziom pracę, wyślij wojsko i zdobądź pięć wysp',
  touch: 'aim', action: 'wybierz', more: ['armia', 'cud'], saves: 4, migrate: k.migrate,
  options: [
    { key: 'god', label: 'Bóg', def: 0, values: w.GODS.map((g, i) => [i, g.name]) },
    { key: 'lvl', label: 'Rywale', def: 1, values: [[0, 'łagodni'], [1, 'zawzięci'], [2, 'srodzy']] },
  ],
  bestKey: o => `r${o.lvl}g${o.god}`,
  icon: ['.....##.....', '....####....', '.....##.....', '#.#.####.#.#', '###.####.###', '.##########.', '.##.####.##.', '.##########.', '.####..####.', '.####..####.', '############', '############'],
  legend: [
    ['#5d9a4a', '3 6 10 7 #8a5f38,7 9 3 4 #5e3f25,8 1 1 5 #e3e8d6,9 1 4 3 #ff6b57', 'twój gród. liczba obok to jego ludzie'],
    ['#5d9a4a', '3 4 3 3 #f0c9a4,2 7 5 4 #ff6b57,10 4 3 3 #f0c9a4,9 7 5 4 #ff6b57', 'wolni ludzie się mnożą, zimą prawie wcale'],
    ['#1b2238', '2 6 4 4 #3d4a70,10 6 4 4 #f2b84b,3 7 2 1 #e3e8d6,11 7 2 1 #0a0d18', 'minus i plus dzielą pracę. przytrzymaj'],
    ['#5d9a4a', '3 4 3 3 #f0c9a4,2 7 5 4 #ff6b57,7 2 1 9 #e3e8d6,10 7 4 2 #ffcf5a', 'wojsko: ustaw liczbę, potem dotknij celu'],
    ['#5d9a4a', '3 7 10 6 #8a5f38,8 0 3 4 #fff2b0,6 3 3 4 #fff2b0', 'modły dają cud, inny dla każdego boga'],
    ['#5d9a4a', '4 3 8 6 #5fc7b5,5 9 6 2 #5fc7b5,7 11 2 2 #5fc7b5,7 4 2 7 #0a0d18,5 6 6 1 #0a0d18', 'tarcza: sojusznik. pakt trwa minutę'],
    ['#5d9a4a', '1 6 2 7 #aab2ba,5 6 2 7 #8c949d,1 4 6 2 #c9d3dd,11 9 1 4 #6b4a2b,9 4 5 5 #2c6b3a,10 3 3 2 #3f8a4c', 'krąg, gaj i ruda: praca o połowę szybsza'],
  ],

  create(api) {
    let wasA, wasB, wasC, point, down, hold, heldB, saveT, stick, focus, noteT, lock, outro, meet;
    const A = {
      C: null, S: null, left: 0, sel: 0, mode: false, n: 1, t: 0, note: '', fx: [], talk: null, up: {},
      click() { api.beep(400, 430, 20, 'square', 0.03); },
      land() { k.landing(A.C); api.beep(220, 660, 400, 'triangle', 0.07); api.buzz('place'); enter(); store(); },
      tap(i) {
        if (!A.mode) { A.sel = i; A.note = ''; A.sure = null; api.beep(400, 440, 25, 'square', 0.03); return; }
        if (i === A.sel) return A.cancel();
        if (w.send(A.S, A.sel, i, A.n)) { A.mode = false; api.beep(220, 440, 180, 'triangle', 0.06); api.buzz('place'); const o = A.S.sec[i].own; say(o > 0 && pact(A.S, 0, o) ? 'posiłki dla sojusznika w drodze' : 'ludzie w drodze'); store(); }
      },
      job(j, d) { if (w.assign(A.S.sec[A.sel], j, d)) api.beep(d > 0 ? 440 : 330, d > 0 ? 500 : 290, 25, 'square', 0.03); },
      army() { const s = A.S.sec[A.sel]; if (s.own !== A.S.me || s.free < 1) return say('najpierw wybierz gród z wolnymi ludźmi'); A.mode = true; A.n = Math.max(1, Math.floor(s.free) - w.KEEP); A.note = ''; focus = 's' + A.sel; api.beep(300, 420, 60, 'square', 0.03); },
      count(d) { A.n = Math.max(1, Math.min(Math.floor(A.S.sec[A.sel].free), A.n + d)); api.beep(400, 430, 20, 'square', 0.03); },
      cancel() { A.mode = false; focus = 's' + A.sel; },
      back() { if (w.retreat(A.S, A.sel, A.S.me)) { api.buzz('tap'); say('wojsko wraca'); } },
      cud() {
        const G = A.S.gods[A.S.me], D = w.GODS[G.id], ev = [];
        if (G.faith < w.FAITH) return say('cud wymaga modłów');
        if (w.miracle(A.S, A.S.me, A.sel, ev)) { ev.forEach(on); store(); } else say(`${D.cud}: najpierw wybierz sektor wroga`);
      },
      pact(g) { ask(A.S, g).forEach(on); store(); },
      // Zerwanie jest nieodwracalne, więc wymaga drugiego naciśnięcia.
      breakUp(g) { if (A.sure !== g) { say('naciśnij jeszcze raz: nie wybaczy ci zdrady', 4); A.sure = g; return; } A.sure = null; betray(A.S, A.S.me, g).forEach(on); store(); },
    };
    const say = (t, s = 3) => { A.note = t; noteT = s; A.sure = null; };
    const store = () => { saveT = 4; api.save(A.C); };
    const name = g => w.GODS[A.S.gods[g].id].name;
    function talk(g, k) { const l = TALK[A.S.gods[g].id][k]; if (g !== A.S.me && l) A.talk = { g, s: l[Math.random() * l.length | 0], t: 3.6 }; }
    const at = i => i < 0 ? '' : A.S.sec[i];
    function burst(i, c, bolt) { A.fx.push({ i, c, bolt, t: 0, max: 0.9 }); }
    function on(e) {
      const S = A.S, my = e.g === S.me, c = e.g !== undefined ? w.GODS[S.gods[e.g].id].col : C.text;
      if (e.k === 'fall') { burst(e.i, c); if (my) { say('gród zdobyty', 4); api.beep(330, 880, 400, 'triangle', 0.08); api.buzz('level'); talk(e.old, 'traci'); } else if (e.old === S.me) { talk(e.g, 'bierze'); say('straciliśmy gród', 4); api.beep(300, 70, 500, 'sawtooth', 0.07); api.buzz('hurt'); } }
      else if (e.k === 'found') { if (my) { burst(e.i, c); say('założono gród'); api.beep(330, 520, 200, 'triangle', 0.06); api.buzz('pick'); } }
      else if (e.k === 'epoka') { A.up[e.g] = BUILD; if (my) { A.up.me = 4; say(w.last(S.gods[e.g]) ? 'wszystko odkryte: badacze są znowu wolni' : `nowa epoka: ${w.ERAS[S.gods[e.g].tech].name}`, 5); api.beep(440, 990, 350, 'triangle', 0.08); api.buzz('level'); } else { say(`${name(e.g)} ma epokę: ${w.ERAS[S.gods[e.g].tech].name}`); if (!A.talk) talk(e.g, 'epoka'); } }
      else if (e.k === 'bron') api.beep(1200, 900, 40, 'triangle', 0.02);
      else if (e.k === 'wiara') { say('cud gotowy'); api.beep(600, 1200, 300, 'sine', 0.06); api.buzz('pick'); }
      else if (e.k === 'alarm') { say(`${name(e.g)} idzie na twój gród`, 4); burst(e.i, C.red); api.beep(700, 500, 260, 'square', 0.05); api.buzz('warn'); }
      else if (e.k === 'bitwa') { if (my || at(e.i).own === S.me) { api.beep(180, 90, 200, 'sawtooth', 0.05); api.buzz('hit'); } }
      else if (e.k === 'cud') { const D = w.GODS[S.gods[e.g].id]; if (e.i >= 0) burst(e.i, D.col, D.cud === 'piorun'); else S.sec.forEach((s, i) => { if (s.own === e.g) burst(i, D.col); }); say(my ? `${D.cud}!` : `${D.name} zsyła cud: ${D.cud}`, 4); api.beep(160, 900, 500, 'triangle', 0.07); api.buzz(my ? 'level' : 'warn'); talk(e.g, 'cud'); }
      else if (e.k === 'pakt') {
        if (e.a === S.me || e.b === S.me) { const g = e.a === S.me ? e.b : e.a; say(`sojusz: ${name(g)} przez minutę`, 4); talk(g, 'tak'); S.sec.forEach((s, i) => { if (s.own === g) burst(i, C.teal); }); api.beep(440, 660, 300, 'triangle', 0.07); api.buzz('pick'); }
        else { say(`${name(e.a)} i ${name(e.b)} zawierają sojusz`, 4); api.beep(330, 260, 250, 'triangle', 0.05); }
      }
      else if (e.k === 'odmowa') { say(`${name(e.g)} odmawia`); talk(e.g, 'nie'); api.beep(260, 200, 160, 'square', 0.04); }
      else if (e.k === 'oferta') { say(`${name(e.g)} proponuje sojusz: dotknij jego grodu`.replace('Mokosz proponuje sojusz: dotknij jego', 'Mokosz proponuje sojusz: dotknij jej'), 6); talk(e.g, 'oferta'); api.beep(520, 780, 250, 'sine', 0.06); api.buzz('pick'); }
      else if (e.k === 'minal') { if (e.a === S.me || e.b === S.me) { const g = e.a === S.me ? e.b : e.a; say(`koniec paktu: ${name(g)}`, 4); api.beep(500, 300, 250, 'triangle', 0.05); api.buzz('tap'); } }
      else if (e.k === 'zdrada') {
        if (e.by === S.me) { say('pakt zerwany', 4); talk(e.o, 'zdrada'); api.buzz('tap'); }
        else if (e.o === S.me) { say(`zdrada! ${name(e.by)} zrywa pakt`, 5); talk(e.by, 'sam'); api.beep(500, 90, 500, 'sawtooth', 0.07); api.buzz('warn'); }
        else say(`${name(e.by)} zdradza: ${name(e.o)}`, 4);
      }
      else if (e.k === 'odpada') { say(`${name(e.g)} opuszcza wyspę`, 4); talk(e.g, 'koniec'); }
      else if (e.k === 'zmierzch') { say('zmierzch: mury słabną. w nocy wygra najwięcej grodów', 8); api.beep(300, 150, 700, 'triangle', 0.06); api.buzz('warn'); }
      else if (e.k === 'pora' && e.n === 3) say('zima: ludzi prawie nie przybywa');
    }
    // Wyspa albo zaświaty, zależnie od stanu kampanii. Palec trzymany przy zmianie ekranu niczego na nowym nie naciska.
    function enter() {
      const S = A.S = A.C.S;
      Object.assign(A, { sel: S ? Math.max(0, S.sec.findIndex(s => s.own === S.me)) : 0, mode: false, n: 1, note: '', fx: [], talk: null, up: {}, sure: null, left: k.WAIT });
      wasA = wasB = wasC = true; down = heldB = null; hold = 0; saveT = 4; focus = S ? 's' + A.sel : 'start'; noteT = 0; outro = 0; meet = S && S.t < 1 ? 0.8 : 0; lock = S ? 0 : 0.6; api.score(k.score(A.C));
    }
    function begin(camp) { A.C = camp; A.t = 0; point = null; stick = false; enter(); }
    function finish() {
      k.settle(A.C); enter();
      if (A.C.end) api.over(A.C.end === 'won'); else store();
    }
    const list = () => A.S ? widok.buttons(A) : odlot.buttons(A), find = k => list().find(b => b.k === k && !b.off);
    const under = q => list().find(b => q.x * 320 >= b.x && q.x * 320 < b.x + b.w && q.y * 400 >= b.y && q.y * 400 < b.y + b.h);
    // Przyciski „rep” działają od razu po dotknięciu i powtarzają się, gdy je trzymasz.
    function grip(b) { b.fn(); heldB = b.k; hold = -0.35; }
    function touch(q) {
      if (q) { if (!point) { stick = false; const b = under(q); down = b && !b.off ? b.k : null; if (b?.rep && !b.off) { grip(b); down = null; } } point = { ...q }; }
      else if (point) { const b = under(point); point = null; heldB = null; if (b && !b.off && b.k === down) { focus = b.k; b.fn(); } }
    }
    function press(x, y) {
      stick = true; const bs = list().filter(b => !b.off), f = list().find(b => b.k === focus) ?? list()[A.sel], fx = f.x + f.w / 2, fy = f.y + f.h / 2; let top = null, m = 1e9;
      for (const b of bs) { const dx = b.x + b.w / 2 - fx, dy = b.y + b.h / 2 - fy, along = dx * x + dy * y, off = Math.abs(dx * y) + Math.abs(dy * x); if (along > 4 && along + off * 2 < m) { m = along + off * 2; top = b; } }
      if (top) { focus = top.k; api.beep(300, 340, 20, 'square', 0.03); }
    }
    function update(dt, input) {
      if (A.C.end) return;
      const S = A.S; A.t += dt;
      if (A.note && (noteT -= dt) <= 0) { A.note = ''; A.sure = null; }
      if (A.talk && (A.talk.t -= dt) <= 0) A.talk = null;
      if (S && meet > 0 && (meet -= dt) <= 0) talk(1, 'start');
      for (const f of A.fx) f.t += dt; A.fx = A.fx.filter(f => f.t < f.max); for (const g in A.up) A.up[g] -= dt;
      if (outro > 0) { if ((outro -= dt) <= 0) finish(); return; }
      if ((lock -= dt) > 0) { point = input.point && { ...input.point }; wasA = input.action; return; }
      touch(input.point);
      if (input.action && !wasA && !input.point) { stick = true; const b = find(focus); if (b?.rep) grip(b); else b?.fn(); }
      if (!input.action && !input.point) heldB = null;
      if (heldB && (hold += dt) > 0.11) { hold = 0; const b = find(heldB); if (b) b.fn(); else heldB = null; }
      if (A.S !== S) return;                                        // właśnie wylądowaliśmy
      if (!S) { wasA = input.action; if ((A.left -= dt) <= 0) A.land(); return; }
      if (input.b && !wasB) { if (A.mode) A.cancel(); else A.army(); }
      if (input.c && !wasC) A.cud();
      wasA = input.action; wasB = input.b; wasC = input.c;
      const ev = w.step(S, dt); ev.forEach(on); api.score(k.score(A.C));
      if (S.end) { A.mode = false; outro = 1.8; say(`${S.t >= w.NIGHT ? 'noc. ' : ''}${S.end === 'won' ? 'wyspa jest twoja' : S.t >= w.NIGHT ? `najwięcej grodów: ${name(w.leader(S))}` : 'wyspa stracona'}`, 9); return; }
      // Oblężony gród mógł stracić ludzi albo paść, kiedy ustawiałeś wojsko.
      if (A.mode) { const s = S.sec[A.sel]; if (s.own !== S.me || s.free < 1) A.cancel(); else A.n = Math.min(A.n, Math.floor(s.free)); }
      if (!list().some(b => b.k === focus)) focus = 's' + A.sel;
      if ((saveT -= dt) <= 0) store();
    }
    function draw(cx, width) {
      cx.save(); cx.scale(width / 320, width / 320); (A.S ? widok : odlot).draw(A, cx);
      for (const b of list()) if (!b.bare || (stick && b.k === focus)) button(cx, b, stick && b.k === focus);
      cx.restore();
    }
    const reset = () => begin(k.newCamp({ lvl: api.options.lvl, god: api.options.god }));
    return { reset, update, draw, press, optionChanged: reset, resume() { const C = api.load(); if (!k.valid(C)) return false; begin(C); return true; } };
  },
};
