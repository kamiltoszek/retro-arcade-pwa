// Kręgi: taktyczna obrona gminy przed obcymi, którzy sieją się w zbożu. Tu są sterowanie, widok i zapis; zasady i ekrany leżą w kregi/.
import * as p from './kregi/pole.js';
import * as g from './kregi/gmina.js';
import { W, H, CLS, WEATHER } from './kregi/dane.js';
import { SCREENS, TOP, BOT } from './kregi/ekrany.js';
import { T } from './kregi/rysunki.js';
import { button, rect, C } from './rubiez/ui.js';

const DEEP = H * T - (BOT - TOP), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default {
  id: 'kregi', title: 'KRĘGI', tagline: 'taktyka: ochotnicy kontra obcy',
  help: 'broń wsi turami: osłony, zasadzki w zbożu, ogień. dotknij pola raz, by sprawdzić, drugi raz, by iść',
  touch: 'aim', action: 'wybierz', more: ['dalej', 'wróć'], saves: 2, migrate: d => g.migrate(d),
  options: [{ key: 'lvl', label: 'Poziom', def: 1, values: [[0, 'łatwo'], [1, 'normalnie'], [2, 'trudno']] }],
  bestKey: o => 'p' + o.lvl,
  icon: ['....####....', '..##....##..', '.#...##...#.', '.#.##..##.#.', '#..#....#..#', '#.#..##..#.#', '#.#..##..#.#', '#..#....#..#', '.#.##..##.#.', '.#...##...#.', '..##....##..', '....####....'],
  legend: [
    ['#2b4a38', '2 2 12 12 #47806e,6 6 4 4 #e3e8d6', 'dotknij pola: podgląd. drugi raz: ruch'],
    ['#2b4a38', '2 2 12 12 #7d6a35,3 5 5 5 #f2b84b,9 5 5 5 #3d4a70', 'żółte pola zabierają obie akcje'],
    ['#2b4a38', '2 3 5 6 #f2b84b,3 9 3 2 #f2b84b,9 3 5 6 #6fb7ff,10 9 3 2 #6fb7ff', 'osłona: żółta niska, niebieska pełna. działa z boku'],
    ['#6f5520', '6 2 4 5 #5f8fd0,1 7 2 8 #b8933a,4 6 2 9 #9d7b2c,7 7 2 8 #b8933a,10 6 2 9 #9d7b2c,13 7 2 8 #b8933a', 'w zbożu widać cię dopiero z trzech pól'],
    ['#6f5520', '2 6 4 9 #e0632c,3 9 2 6 #ffcf5a,7 3 4 12 #e0632c,8 8 2 7 #ffcf5a,12 7 3 8 #e0632c', 'granat podpala zboże, a ogień idzie dalej'],
    ['#1b2238', '3 5 10 6 #f2b84b,7 6 3 4 #0a0d18', 'czuwaj: strzeli, gdy obcy się ruszy'],
    ['#2b4a38', '1 1 14 14 #6c5a7c,6 6 4 4 #d9a8ee', 'fioletowe pole wybuchnie po twojej turze'],
  ],

  create(api) {
    let wasA, wasB, wasC, point, from, down, drag, held;
    const A = {
      api, S: null, scr: 'baza', focus: '', t: 0, note: '', sure: null, job: null, who: 0, from: 'baza',
      cam: DEEP, goal: null, fx: null, fxT: 0, floats: [], sel: 0, mode: '', how: '', tgt: 0, cur: { x: 4, y: 18 }, dest: null, reach: new Map(), vis: new Set(), seen: new Set(), say: '', stick: false, stale: true,
      go(scr) { A.scr = scr; A.sure = null; A.note = ''; A.focus = scr === 'bitwa' ? '' : { odprawa: 'start', raport: 'dalej' }[scr] ?? SCREENS[scr].btns(A).find(b => !b.off)?.k ?? ''; },
      save() { api.save(A.S); api.score(A.S.pts + (A.S.b?.pts ?? 0)); },
      me() { const u = A.S.b && p.get(A.S.b, A.sel); return u && !u.dead ? u : null; },
      dirty() { A.stale = true; A.dest = null; A.mode = ''; A.how = ''; A.sure = null; A.say = ''; A.focus = ''; },
      look(y) { A.goal = clamp(y * T + 16 - (BOT - TOP) / 2, 0, DEEP); },
      begin(job) { g.start(A.S, job); enter(); if (job.w) A.say = `${WEATHER[job.w].name}: ${WEATHER[job.w].info}`; A.save(); api.beep(180, 420, 400, 'triangle'); },
      next() { if (A.S.over) { A.done = true; api.score(A.S.pts); return api.over(A.S.over === 'won'); } A.from = 'baza'; A.promoted(); },
      // Po raporcie pokazuje kolejne awanse, z karty wraca na kartę.
      promoted() { const m = A.from === 'baza' && g.waiting(A.S); if (m) A.who = m.id; A.go(m ? 'awans' : A.from); },
      order(ok) { if (ok) { A.dirty(); api.buzz('tap'); } },
      pick(u) { A.dirty(); A.sel = u.id; A.cur = { x: u.x, y: u.y }; const y = u.y * T - A.cam; if (y < 40 || y > BOT - TOP - 72) A.look(u.y); },
      cycle(d) {
        const l = p.targets(A.S.b, A.me()).sort((a, b) => a.x - b.x || a.y - b.y), i = l.findIndex(e => e.id === A.tgt), e = l[(i + d + l.length) % l.length];
        A.tgt = e.id; A.look((e.y + A.me().y) / 2); api.beep(420, 460, 30);
      },
      aim(how, e = p.bestTarget(A.S.b, A.me())) { if (!e) return; A.mode = 'cel'; A.how = how; A.tgt = e.id; A.dest = null; A.focus = ''; A.sure = null; A.look((e.y + A.me().y) / 2); },
      fireAt() { A.order(p.shoot(A.S.b, A.me(), p.get(A.S.b, A.tgt), A.how)); },
      leap() { A.mode = 'sus'; A.focus = ''; A.reach = p.reach(A.S.b, A.me(), A.me().mob); A.dest = null; },
      cancel() { const u = A.me(); A.dirty(); if (u) A.cur = { x: u.x, y: u.y }; },
      // Dotknięcie pola albo A na kursorze. Pierwszy raz pokazuje, drugi wykonuje.
      tile(x, y, sure = false) {
        const B = A.S.b, u = A.me(), i = p.ix(x, y), o = p.unitAt(B, x, y), foe = o && !o.me && A.seen.has(o.id) ? o : null, same = sure || (A.cur.x === x && A.cur.y === y);
        A.cur = { x, y }; A.sure = null; A.say = '';
        if (A.mode === 'granat') { if (same) A.order(p.grenade(B, u, x, y)); return; }
        if (A.mode === 'cel') { if (foe && foe.id === A.tgt) return A.fireAt(); if (foe && p.sees(B, u, foe)) { A.tgt = foe.id; return; } return A.cancel(); }
        if (A.mode === 'sus') { if (!A.reach.get(i)?.c) return A.cancel(); if (A.dest === i) A.order(p.go(B, u, i, true)); else A.dest = i; return; }
        if (o?.me) { if (o.id === A.sel && A.stick) { A.focus = list().find(b => !b.off)?.k ?? ''; return; } A.pick(o); api.beep(500, 560, 30); return; }
        if (foe) { if (u?.acts && p.sees(B, u, foe)) A.aim('', foe); else A.say = `${foe.name} ${foe.hp}/${foe.max}. ${u?.acts ? u.name + ' go nie widzi' : 'brak akcji'}`; return; }
        const low = B.units.find(q => q.x === x && q.y === y && p.lies(B, q)); if (low) A.say = p.medic(B) ? `${low.name} leży. sanitariusz może pomóc jeszcze przez tury: ${p.lies(B, low)}` : `${low.name} leży, a nie ma kto pomóc`;
        if (!u || !A.reach.get(i)?.c) { A.dest = null; return; }
        if (A.dest === i) A.order(p.go(B, u, i)); else { A.dest = i; api.beep(300, 340, 20, 'square', 0.03); }
      },
    };
    const list = () => SCREENS[A.scr].btns(A);
    function enter() { Object.assign(A, { fx: null, fxT: 0, floats: [], cam: DEEP, goal: null, sel: 0 }); A.dirty(); A.go('bitwa'); refresh(); }
    function begin(S) { Object.assign(A, { S, job: S.job, done: false, t: 0, stick: false }); wasA = wasB = wasC = true; point = down = from = null; drag = false; held = 0; if (S.b) enter(); else A.go(S.rep && S.over ? 'raport' : 'baza'); }
    // Widoczność i zasięg liczymy tylko po zmianie, nie w każdej klatce.
    function refresh() {
      const B = A.S.b, my = p.mine(B); A.stale = false; A.vis = new Set();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (my.some(s => p.far(s, { x, y }) <= p.range(B, s) && p.line(B, s, { x, y }))) A.vis.add(p.ix(x, y));
      A.seen = new Set(p.foes(B).filter(f => p.visible(B, f)).map(f => f.id));
      if (p.idle(B)) {
        if (!A.me() || A.me().acts < 1) { const n = my.find(u => u.acts > 0) ?? my[0]; if (n) { A.sel = n.id; A.cur = { x: n.x, y: n.y }; A.look(n.y); } }
        const u = A.me(); A.reach = u ? p.reach(B, u, u.mob * u.acts) : new Map(); if (u) A.cur = { x: u.x, y: u.y };
      }
    }
    const seenAt = (x, y) => A.vis.has(p.ix(x, y));
    function show(fx) {
      A.fx = fx; A.fxT = 0; A.hitDone = false; const B = A.S.b;
      if (fx.k === 'go') { const u = p.get(B, fx.u); if (u.me || A.seen.has(u.id)) { const y = u.y * T - A.cam; if (y < 60 || y > BOT - TOP - 90) A.look(u.y); if (u.me) api.beep(120, 90, 25, 'triangle', 0.03); } }
      else if (fx.ay !== undefined) A.look((fx.ay + fx.y) / 2);
      else if (fx.y !== undefined && fx.k !== 'rust') A.look(fx.y);
      if (fx.k === 'shot') api.beep(fx.me ? 700 : 480, 120, 130, 'sawtooth', 0.05);
      else if (fx.k === 'cut') api.beep(900, 200, 110, 'triangle', 0.06);
      else if (fx.k === 'blast') { api.beep(140, 40, 450, 'sawtooth', 0.07); api.buzz('hit'); for (const [x, y, n] of fx.hits) float('-' + n, x, y, C.red, true); }
      else if (fx.k === 'throw') api.beep(300, 700, 300, 'triangle', 0.04);
      else if (fx.k === 'dead') { api.beep(300, 60, 380, 'triangle'); if (fx.me) api.buzz('hurt'); if (fx.me) float('powalony', fx.x, fx.y, C.red); }
      else if (fx.k === 'alarm') { api.beep(300, 800, 250); api.buzz('warn'); }
      else if (fx.k === 'heal') { float(fx.up ? 'wstaje' : '+' + fx.n, fx.x, fx.y, C.teal, true); api.beep(500, 900, 200, 'triangle'); }
      else if (fx.k === 'rust') api.beep(90, 70, 40, 'triangle', 0.03);
      else if (fx.k === 'turn') api.beep(fx.me ? 440 : 220, fx.me ? 660 : 160, 180);
      else if (fx.k === 'saved' || fx.k === 'off') { float(fx.k === 'off' ? 'wyłączony' : 'bezpieczny', fx.x, fx.y, C.teal); api.beep(500, 1000, 250); api.buzz('pick'); }
      else if (fx.k === 'taken') { float('porwany', fx.x, fx.y, C.red); api.beep(400, 100, 400); api.buzz('warn'); }
      else if (fx.k === 'sow') { if (seenAt(fx.x, fx.y)) float('wyrósł chochoł', fx.x, fx.y, C.red); api.beep(80, 240, 350, 'sawtooth', 0.04); }
    }
    function float(s, x, y, c, big = false) { A.floats.push({ s, x: clamp(x, 1, W - 2), y, c, big, t: 0 }); }
    function landed(fx) {
      A.hitDone = true; if (fx.k !== 'shot' && fx.k !== 'cut') return;
      float(fx.hit ? (fx.crit ? 'mocno -' : '-') + fx.n : 'pudło', fx.x, fx.y, fx.hit ? fx.me ? C.gold : C.red : C.dim, fx.hit); if (fx.hit) { api.beep(160, 60, 120); api.buzz(fx.me ? 'hit' : 'hurt'); }
    }
    function run(dt) {
      const B = A.S.b;
      for (const f of A.floats) f.t += dt; A.floats = A.floats.filter(f => f.t < 1);
      if (A.goal !== null && !drag) { A.cam += (A.goal - A.cam) * Math.min(1, dt * 9); if (Math.abs(A.goal - A.cam) < 1) { A.cam = A.goal; A.goal = null; } }
      if (A.fx) { A.fxT += dt; if (!A.hitDone && A.fxT > 0.22) landed(A.fx); if (A.fxT < A.fx.t) return; if (!A.hitDone) landed(A.fx); A.fx = null; A.stale = true; }
      const busy = !p.idle(B), fx = p.step(B);
      if (fx) { if (fx.k !== 'go' && fx.k !== 'rust' && fx.k !== 'turn') A.save(); refresh(); show(fx); return; }
      if (B.end) { api.beep(B.end === 'won' ? 400 : 300, B.end === 'won' ? 900 : 100, 500); api.buzz(B.end === 'won' ? 'level' : 'hurt'); g.settle(A.S); A.go('raport'); A.save(); return; }
      if (A.stale || busy) { refresh(); A.save(); }
    }

    function fire(b) { if (!b || b.off) return; A.focus = A.scr === 'bitwa' ? '' : b.k; if (b.k !== 'odwrot' && b.k !== 'tura' && b.k !== 'czekaj') A.sure = null; b.fn(); }
    function press(x, y) {
      const bs = list(); A.stick = true;
      if (A.scr === 'bitwa' && !A.focus) {
        if (!bs.length) return;
        if (A.mode === 'cel') return A.cycle(x + y);
        A.cur = { x: clamp(A.cur.x + x, 0, W - 1), y: clamp(A.cur.y + y, 0, H - 1) }; A.look(A.cur.y); A.say = '';
        const i = p.ix(A.cur.x, A.cur.y); A.dest = A.mode !== 'granat' && A.reach.get(i)?.c ? i : null; return;
      }
      const f = bs.find(b => b.k === A.focus); if (!f) { A.focus = bs[0]?.k ?? ''; return; }
      const fx = f.x + f.w / 2, fy = f.y + f.h / 2; let top = null, m = 1e9;
      for (const b of bs) { const dx = b.x + b.w / 2 - fx, dy = b.y + b.h / 2 - fy, along = dx * x + dy * y, off = Math.abs(dx * y) + Math.abs(dy * x); if (along > 4 && along + off * 2 < m) { m = along + off * 2; top = b; } }
      if (top) { A.focus = top.k; api.beep(300, 340, 20, 'square', 0.03); }
    }
    const under = q => list().find(b => q.x * 320 >= b.x && q.x * 320 < b.x + b.w && q.y * 400 >= b.y && q.y * 400 < b.y + b.h);
    const onMap = q => A.scr === 'bitwa' && q.y * 400 > TOP && q.y * 400 < BOT;
    function touch(q) {
      if (q) {
        if (!point) { from = { ...q, cam: A.cam }; down = under(q)?.k ?? null; drag = false; }
        point = { ...q }; const dy = (q.y - from.y) * 400;
        // Przeciągnięcie przewija pole bitwy, krótkie dotknięcie wybiera.
        if (onMap(from) && (drag || Math.hypot(dy, (q.x - from.x) * 320) > 12)) { drag = true; A.goal = null; A.cam = clamp(from.cam - dy, 0, DEEP); }
      } else if (point) {
        const q2 = point, b = under(q2); point = null; if (drag) { drag = false; return; }
        A.stick = false;
        if (b || down) { if (b && b.k === down) fire(b); return; }
        if (onMap(q2) && p.idle(A.S.b) && !A.fx) { const x = clamp(q2.x * W | 0, 0, W - 1), y = clamp((q2.y * 400 - TOP + A.cam) / T | 0, 0, H - 1); A.focus = ''; A.tile(x, y); }
      }
    }
    function next() { const l = p.mine(A.S.b).filter(u => u.acts > 0), i = l.findIndex(u => u.id === A.sel); if (l.length) { A.pick(l[(i + 1) % l.length]); api.beep(500, 560, 30); } }

    function update(dt, input) {
      A.t += dt; if (A.done) return;
      touch(input.point);
      const idle = A.scr !== 'bitwa' || (p.idle(A.S.b) && !A.fx);
      if (!input.point && input.action && !wasA && idle) { if (A.scr === 'bitwa' && !A.focus) { A.stick = true; if (A.mode === 'cel') A.fireAt(); else A.tile(A.cur.x, A.cur.y); } else fire(list().find(b => b.k === A.focus)); }
      if (A.done) { wasA = wasB = wasC = true; return; }
      if (A.scr === 'bitwa' && p.idle(A.S.b) && !A.fx) {
        if (input.b && !wasB) next();
        if (input.c && !wasC) A.cancel();
        // Przytrzymany kierunek przesuwa kursor dalej.
        const x = input.right - input.left, y = input.down - input.up; held = x || y ? held + dt : 0;
        if (held > 0.35 && A.mode !== 'cel' && !A.focus) { held -= 0.09; press(x && !y ? x : 0, y); }
      } else if (input.c && !wasC && A.scr !== 'raport' && A.scr !== 'bitwa') A.go('baza');
      wasA = input.action; wasB = input.b; wasC = input.c;
      if (A.scr === 'bitwa') { if (A.stale && p.idle(A.S.b) && !A.fx && !A.S.b.end) { refresh(); A.save(); } run(dt); }
    }
    function draw(cx, width) {
      const s = width / 320, scr = SCREENS[A.scr]; cx.save(); cx.scale(s, s); rect(cx, 0, 0, 320, 400, C.bg);
      scr.draw(A, cx); if (A.scr === 'bitwa') scr.over(A, cx);
      for (const b of list()) button(cx, b, b.k === A.focus);
      if (A.scr !== 'bitwa') scr.over?.(A, cx); cx.restore();
    }
    return {
      reset() { begin(g.newGame(api.options.lvl)); },
      resume() {
        const S = api.load(); if (!Array.isArray(S?.men) || !Array.isArray(S.vil) || !Array.isArray(S.sig) || !S.up || !Array.isArray(S.dead) || S.men.some(m => !CLS[m.cls] || !Array.isArray(m.tal) || !Array.isArray(m.scars)) || (S.b && (!Array.isArray(S.b.units) || S.b.t?.length !== W * H || !S.job))) return false;
        begin(S); api.score(S.pts + (S.b?.pts ?? 0)); return true;
      },
      update, draw, press, peek: () => A, buttons: list,
    };
  },
};
