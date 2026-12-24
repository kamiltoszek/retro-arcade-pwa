// Rubież: kosmiczny handlarz. Tu są stan chwilowy, sterowanie i zapis; zasady i ekrany leżą w rubiez/.
import * as w from './rubiez/swiat.js';
import * as walka from './rubiez/walka.js';
import * as zd from './rubiez/zdarzenia.js';
import { SCREENS } from './rubiez/ekrany.js';
import { button, rect, C } from './rubiez/ui.js';

const PORT = ['port', 'targ', 'zlecenia', 'zaloga', 'stocznia', 'bron', 'swiat', 'mapa'];     // ekrany, na których gra się zapisuje

export default {
  portScreens: PORT,
  id: 'rubiez', title: 'RUBIEŻ', tagline: 'handluj, walcz, buduj kolonie',
  help: 'handluj, spłać kredyt, rozwiń kolonie i pokonaj króla wraków. zapis w każdym porcie',
  touch: 'aim', action: 'wybierz', more: ['stop', 'wróć'], saves: 1,
  options: [
    { key: 'lvl', label: 'Poziom', def: 1, values: [[0, 'łatwo'], [1, 'normalnie'], [2, 'trudno']] },
    { key: 'one', label: 'Życia', def: 0, values: [[0, 'nowy kapitan'], [1, 'jedno życie']] },
  ],
  bestKey: o => 'p' + o.lvl + (o.one ? 'j' : ''),
  icon: ['............', '..#.....#...', '............', '.##.....#...', '#######.....', '.########...', '..###..####.', '.########...', '#######.....', '.##.........', '......#.....', '..#.......#.'],
  legend: [
    ['#1b2238', '1 2 2 12 #f2b84b,5 4 8 8 #8fbf5a,5 4 8 2 #c5dfa8', 'żółty pasek: kolonia tego chce i od tego rośnie'],
    ['#0e1220', '5 6 7 7 #6fa552,1 11 2 2 #f2b84b,1 8 2 2 #f2b84b,1 5 2 2 #f2b84b', 'kropki to poziom kolonii. czerwone: brak zapasów'],
    ['#1b2238', '2 4 12 8 #f2b84b,4 6 8 1 #0a0d18,4 9 5 1 #0a0d18', 'rata schodzi sama. bez niej bank zabierze statek'],
    ['#1b2238', '2 6 3 4 #5fc7b5,6 6 3 4 #5fc7b5,10 6 3 4 #3d4a70', 'walka: dotknij swój system, by dodać energii'],
    ['#43202a', '1 1 14 2 #f2b84b,1 13 14 2 #f2b84b,1 1 2 14 #f2b84b,13 1 2 14 #f2b84b,6 6 4 4 #ff6b57', 'pokój wroga: tu biją działa i tu wyślesz ludzi'],
    ['#1b2238', '6 2 4 4 #f0c9a4,4 6 8 5 #5fc7b5,5 11 2 3 #5fc7b5,9 11 2 3 #5fc7b5', 'wskaż człowieka i pokój: naprawi, zgasi, wejdzie'],
    ['#0e1220', '3 3 3 10 #f2b84b,10 3 3 10 #f2b84b', 'stop zatrzymuje walkę. śluza gasi, ale i dusi'],
  ],

  create(api) {
    let wasA, wasB, wasC, point, down;
    const A = {
      win() { api.score(w.worth(A.S) + w.prize(A.S)); A.over = true; api.over(true); },
      api, S: null, scr: 'port', focus: '', good: 'zyw', sel: 0, t: 0, note: '',
      go(scr) { A.scr = scr; A.focus = { targ: 'g' + A.good, mapa: 's' + A.S.at, port: 'targ', walka: 'stop' }[scr] ?? SCREENS[scr].btns(A).find(b => !b.off)?.k ?? ''; if (scr === 'mapa') A.sel = A.S.at; A.sure = null; A.result = scr === 'lot' ? '' : A.result; },
      save() { if (A.S.up) { A.note = A.S.up; delete A.S.up; api.beep(400, 1200, 500); api.buzz('level'); } api.save(A.S); api.score(w.worth(A.S)); },
      // Przy jednym życiu lot też się zapisuje, więc zamknięcie gry nie cofa decyzji.
      keep() { if (A.S.one) { A.S.trip = A.trip; A.save(); } },
      cash() { api.beep(700, 1100, 60); api.buzz('pick'); },
      fly(to) { A.trip = w.depart(A.S, to); if (!A.trip) return; A.save(); A.keep(); A.day = 0; A.note = ''; A.go('lot'); api.beep(120, 420, 500, 'sawtooth'); },
      battle(why = A.foe) {
        const S = A.S, p = w.threat(S), job = why === 'list' && S.jobs.find(j => j.k === 'list' && j.to === A.trip.to);
        A.fight = false; A.foe = null; A.result = ''; if (A.trip) A.trip.fought = true; A.b = walka.newBattle(S, walka.makeFoe(S, why === 'patrol' || why === 'krol' ? why : undefined, why === 'krol' ? Math.max(3.4, p * 1.2) : p * (why === 'siege' ? 1.15 : job ? 1.2 : w.rnd(0.85, 1.15))), why === 'siege' ? null : A.trip?.place);
        Object.assign(A.b, { why, fac: S.sys[A.trip?.to ?? S.at].fac }); if (job) A.b.foe.name = job.name; A.go('walka'); api.buzz('warn'); api.beep(400, 200, 300); },
      choose(c) { const r = c.do(A.S, A.trip); A.result = r.t ?? r; A.fight = !!r.fight; A.foe = r.foe; A.focus = 'dalej'; api.buzz('place'); api.score(w.worth(A.S)); },
      finish() { A.focus = 'dalej'; A.result = walka.settle(A.S, A.b, A.paid); aftermath(); const won = A.b.end === 'won'; api.beep(won ? 400 : 300, won ? 900 : 120, 400); api.buzz(won ? 'level' : 'hurt'); },
      after() {
        if (A.S.dead) return dead();
        if (A.b.why === 'krol') { const won = A.b.end === 'won'; A.b = null; A.note = won ? '' : 'król wraków wciąż czeka'; A.go(won ? 'final' : 'port'); return A.save(); }
        const back = A.b.why === 'siege' && A.S.sys[A.trip.to].pir; A.b = null;
        if (back) { A.S.at = A.trip.from; A.S.trip = A.trip = null; w.stock(A.S, A.S.at); A.note = 'odwrót. kolonia dalej w rękach piratów'; A.go('port'); return A.save(); }
        A.go('lot'); A.keep(); api.score(w.worth(A.S)); },
    };
    function aftermath() {
      const S = A.S, won = A.b.end === 'won', msg = [];
      if (A.b.why === 'krol' && won) { S.won = true; w.note(S, 'Król Wraków pokonany'); }
      if (A.b.why === 'siege' && won) { w.liberate(S, A.trip.to); msg.push(`układ ${S.sys[A.trip.to].name} jest wolny!`); }
      if (A.b.why === 'list') { const j = S.jobs.find(j => j.k === 'list' && j.to === A.trip.to); if (j) w.finishJob(S, j, won, msg); }
      if (msg.length) A.result += ' ' + msg.join('. ') + '.';
    }
    function dead() {
      if (A.S.dead === 'statek zniszczony' && w.nextCaptain(A.S)) { A.b = A.trip = null; A.note = ''; A.go('kapitan'); A.save(); return; }
      api.score(w.worth(A.S)); A.over = true; api.over();
    }
    function begin(S) { Object.assign(A, { S, trip: S.trip, b: null, ev: null, result: '', fight: false, foe: null, note: '', day: 0, over: false }); wasA = wasB = wasC = true; point = down = null; A.go(S.won ? 'final' : A.trip ? 'lot' : 'port'); }

    function travel(dt) {
      A.day += dt / 0.55; if (A.day < 1) return;
      A.day = 0; const T = A.trip, msg = w.tick(A.S); if (msg.length) { A.note = msg.join('. '); api.buzz('place'); }
      T.left--; api.score(w.worth(A.S));
      if (A.S.dead) return dead();
      if (T.what && T.days - T.left >= T.at) {
        const what = T.what; T.what = null;
        if (what === 'walka') return A.battle(T.foe);
        A.ev = what === 'kontrola' ? zd.CUSTOMS : zd.draw(A.S); A.result = ''; A.go('zdarzenie'); api.beep(500, 700, 150); return;
      }
      if (T.left <= 0) {
        if (A.S.sys[T.to].pir) return A.battle('siege');
        const got = w.arrive(A.S, T); if (got.length) A.note = got.join('. '); A.trip = null; A.go('port'); A.save(); api.beep(500, 250, 250); api.buzz('level');
      } else A.keep();
    }
    const list = () => SCREENS[A.scr].btns(A);
    function fire(b) { if (!b || b.off) return; A.focus = b.k; b.fn(); }
    function press(x, y) {
      const bs = list(), f = bs.find(b => b.k === A.focus);
      if (!f) { A.focus = bs[0]?.k ?? ''; return; }
      const fx = f.x + f.w / 2, fy = f.y + f.h / 2; let top = null, m = 1e9;
      for (const b of bs) {
        const dx = b.x + b.w / 2 - fx, dy = b.y + b.h / 2 - fy, along = dx * x + dy * y, off = Math.abs(dx * y) + Math.abs(dy * x);
        if (along > 4 && along + off * 2 < m) { m = along + off * 2; top = b; }
      }
      if (top) { A.focus = top.k; api.beep(300, 340, 20, 'square', 0.03); }
    }
    const under = p => p && list().find(b => p.x * 320 >= b.x && p.x * 320 < b.x + b.w && p.y * 400 >= b.y && p.y * 400 < b.y + b.h);

    function update(dt, input) {
      A.t += dt;
      // Dotyk działa po puszczeniu palca, więc zjechanie z przycisku anuluje wybór.
      if (input.point) { if (!point) down = under(input.point)?.k ?? null; point = { ...input.point }; }
      else if (point) { const b = under(point); point = null; if (b && b.k === down) fire(b); }
      else if (input.action && !wasA) fire(list().find(b => b.k === A.focus));
      if (A.over) return;
      if (input.b && !wasB && A.b && !A.b.end) A.b.paused = !A.b.paused;
      if (input.c && !wasC && A.b) { A.b.sel = null; A.b.vent = false; }
      if (input.c && !wasC && PORT.includes(A.scr)) A.go('port');
      wasA = input.action; wasB = input.b; wasC = input.c;
      if (A.scr === 'lot') travel(dt);
      else if (A.scr === 'walka') {
        const n = A.b.fx.length; walka.update(A.b, dt);
        for (const f of A.b.fx) if (!f.snd) { f.snd = true; f.k === 'fire' ? api.beep(...{ rak: [180, 420, 260, 'sawtooth', 0.03], jon: [400, 1000, 160, 'sine', 0.05], zap: [300, 160, 200, 'sawtooth', 0.03], pro: [240, 900, 480, 'triangle', 0.05], imp: [1200, 500, 60, 'square', 0.02] }[f.id] ?? [900, 300, 90, 'sawtooth', 0.03]) : f.k === 'hit' ? (api.beep(160, 60, 160), api.buzz(f.mine ? 'hit' : 'hurt')) : f.k === 'dead' ? (api.beep(300, 80, 600, 'triangle'), api.buzz('hurt')) : f.k === 'raid' ? (api.beep(700, 350, 350, 'square'), api.buzz('warn')) : f.k === 'rock' ? api.beep(120, 50, 200, 'triangle') : api.beep(600, 500, 50, 'triangle'); }
        if (A.b.end && !A.result) A.finish();
      }
    }
    function draw(cx, W) {
      const s = W / 320, scr = SCREENS[A.scr]; cx.save(); cx.scale(s, s); rect(cx, 0, 0, 320, 400, C.bg);
      scr.draw(A, cx); for (const b of list()) button(cx, b, b.k === A.focus); scr.over?.(A, cx); cx.restore();
    }
    return {
      reset() { begin(w.newWorld(api.options.lvl, api.options.one)); },
      resume() { const S = api.load(); if (!S?.sys?.[S.at] || !S.ship || !S.debt || !Array.isArray(S.crew) || !Array.isArray(S.jobs)) return false; begin(S); api.score(w.worth(S)); return true; },
      update, draw, press, peek: () => A, buttons: list,
    };
  },
};
