// Ekrany Rubieży. Każdy to { btns(A), draw(A, cx) }; A trzyma stan S i to, co chwilowe (lot, starcie, zdarzenie).
import { GOODS, G, TYPES, UPS, MAXUP, WEAPONS, SLOTS, FOES, SKILLS, CREW, HP, NEED, DEV, GROW, FACTIONS, HULLS, PLACES } from './dane.js';
import * as w from './swiat.js';
import * as walka from './walka.js';
import * as zd from './zdarzenia.js';
import { room, drawShip, drawShots, drawWreck, drawPeople, drawPlace } from './przekroj.js';
import { C, rect, text, fit, wrap, bar, pips, ship, stars, planet, man } from './ui.js';

const BACK = A => ({ k: 'wroc', x: 8, y: 352, w: 96, h: 42, t: 'wróć', fn: () => A.go('port') });
const cr = n => `${n} cr`;
function head(A, cx, title) {
  const S = A.S;
  rect(cx, 0, 0, 320, 34, C.panel); fit(cx, title, 10, 17, 150, C.gold, 14);
  text(cx, cr(S.money), 312, 11, C.text, 12, 'right'); text(cx, `dzień ${S.day} · ład. ${w.load(S)}/${w.capacity(S)}`, 312, 25, C.dim, 9, 'right');
}
const debtLine = S => {
  const d = S.debt;
  if (!d.left) return ['kredyt spłacony', C.teal];
  if (d.late) return [`zaległa rata ${w.owed(S)} cr! zostało dni: ${Math.max(0, d.due + 7 - S.day)}`, C.red];
  return [`rata ${w.instalment(S)} cr za ${d.due - S.day} dni · dług ${d.left}`, d.due - S.day < 5 ? C.gold : C.dim];
};
// Najlepsze kupno i sprzedaż w porcie danego typu, żeby mapa podpowiadała trasy.
const cheap = (S, i) => GOODS.filter(g => w.made(S, g.id, i) && TYPES[S.sys[i].type].f[g.id] < 0.8).map(g => g.name).join(', ');
const need = s => NEED[s.type].map(g => G[g].name).join(', ');
// Pasek życia kolonii: zapasy po lewej, droga do następnego poziomu po prawej.
function colony(cx, s, x, y) {
  text(cx, 'zapasy', x, y, C.dim, 9); bar(cx, x + 46, y - 3, 84, 6, s.sup / 100, s.sup < 25 ? C.red : C.teal, C.dark);
  text(cx, 'rozwój', x + 150, y, C.dim, 9); bar(cx, x + 198, y - 3, 102, 6, s.dev > 2 ? 1 : s.grow / GROW[s.dev], C.gold, C.dark);
}
const stars3 = (cx, n, x, y) => { for (let i = 0; i < 3; i++) rect(cx, x + i * 9, y - 3, 7, 7, i < n ? C.gold : C.line); };

export const SCREENS = {
  port: {
    btns(A) {
      const S = A.S, miss = S.ship.max - S.ship.hull, p = w.port(S), B = (k, i, t, sub, fn, o = {}) => ({ k, x: 8 + (i % 2) * 154, y: 158 + (i / 2 | 0) * 45, w: 150, h: 41, t, sub, fn, ...o });
      return [
        B('targ', 0, 'targ', 'kup i sprzedaj', () => A.go('targ')),
        B('zlecenia', 1, 'zlecenia', `do wzięcia: ${p.jobs.length} · masz ${S.jobs.length}`, () => A.go('zlecenia')),
        B('stocznia', 2, 'stocznia', 'ulepszenia i statki', () => A.go('stocznia')),
        B('bron', 3, 'zbrojownia', `broń ${S.ship.wp.length}/${SLOTS}`, () => A.go('bron')),
        B('zaloga', 4, 'załoga', `${S.crew.length}/${CREW} · do pracy: ${p.hire.length}`, () => A.go('zaloga')),
        B('swiat', 5, 'rubież', 'frakcje i kronika', () => A.go('swiat')),
        B('napraw', 6, 'napraw', miss ? `${cr(miss * w.REPAIR)} · kadłub ${S.ship.hull}/${S.ship.max}` : 'kadłub cały', () => { w.repair(S); A.api.beep(300, 500, 120); A.save(); }, { off: !miss || S.money < w.REPAIR }),
        B('rata', 7, S.debt.late ? 'zapłać zaległą' : 'spłać ratę', S.debt.left ? cr(w.owed(S)) : 'nic nie wisisz', () => { if (w.pay(S)) A.cash(); A.save(); }, { off: !S.debt.left || S.money < w.owed(S) }),
        { k: 'mapa', x: 8, y: 341, w: 304, h: 51, t: 'mapa i odlot', fn: () => A.go('mapa'), hot: true, size: 15 },
      ];
    },
    draw(A, cx) {
      const S = A.S, p = w.port(S), T = TYPES[p.type];
      stars(cx, 0, 34, 320, 58, A.t * 2); planet(cx, 262, 72, 32, T.col, S.at);
      for (let i = 0; i < p.dev * 4; i++) rect(cx, 240 + (i * 17) % 44, 60 + (i * 23) % 34, 3, 3, C.gold);   // światła miast
      ship(cx, 'me' + S.ship.kind, 150, 54, 3.5, false, '#a9b4c9', 0);
      head(A, cx, p.name); fit(cx, T.name, 10, 47, 130, C.text, 11); text(cx, DEV[p.dev], 10, 62, C.gold, 11); stars3(cx, p.dev, 84, 62); text(cx, FACTIONS[p.fac].name, 10, 77, FACTIONS[p.fac].col, 10);
      rect(cx, 0, 90, 320, 64, C.panel);
      const [t, c] = debtLine(S); fit(cx, t, 10, 99, 300, c, 10);
      fit(cx, A.note || (p.ev ? p.ev.t : `tanio: ${cheap(S, S.at)}`), 10, 114, 300, A.note ? C.teal : p.ev ? C.gold : C.text, 10);
      fit(cx, `potrzebuje: ${need(p)}`, 10, 129, 300, C.text, 10); colony(cx, p, 10, 144);
    },
  },

  zlecenia: {
    btns(A) {
      const S = A.S, line = j => ({ t: w.jobText(S, j), left: true, w: 304, x: 8 });
      return [
        ...S.jobs.map((j, i) => ({ k: 'm' + i, y: 54 + i * 45, h: 41, ...line(j), col: C.teal, sub: A.sure === i ? 'porzucić? dotknij jeszcze raz' : `zostało dni: ${j.due - S.day} · nagroda ${cr(j.pay)}`, fn: () => { if (A.sure === i) { w.finishJob(S, j, false); A.sure = null; A.save(); } else A.sure = i; } })),
        ...w.port(S).jobs.map((j, i) => ({ k: 'o' + i, y: 208 + i * 47, h: 43, ...line(j), sub: `termin ${j.due} dni · nagroda ${cr(j.pay)}`, off: S.jobs.length >= 3 || (j.k === 'przemyt' && w.room(S) < j.n), fn: () => { if (w.takeJob(S, j)) { A.sure = null; A.cash(); A.save(); } } })),
        BACK(A),
      ];
    },
    draw(A, cx) {
      const S = A.S; head(A, cx, 'zlecenia'); text(cx, S.jobs.length ? 'twoje zlecenia' : 'nie masz zleceń', 10, 44, C.gold, 10);
      text(cx, w.port(S).jobs.length ? 'tablica ogłoszeń' : 'tablica jest pusta', 10, 197, C.gold, 10); fit(cx, 'dostawę kupujesz sam na targu', 312, 373, 190, C.dim, 9, 'right');
    },
  },

  swiat: {
    btns: A => [BACK(A), { k: 'krol', x: 110, y: 352, w: 202, h: 42, t: 'wyzwij króla wraków', off: !w.ready(A.S), hot: w.ready(A.S), fn: () => A.battle('krol') }],
    draw(A, cx) {
      const S = A.S; head(A, cx, 'rubież');
      Object.entries(FACTIONS).forEach(([k, f], i) => {
        const y = 50 + i * 20, v = S.rep[k]; text(cx, f.name, 10, y, f.col, 11); rect(cx, 110, y - 4, 140, 8, C.panel); rect(cx, 180, y - 6, 1, 12, C.dim);
        rect(cx, v < 0 ? 180 + v * 0.7 : 180, y - 4, Math.abs(v) * 0.7, 8, v < 0 ? C.red : C.teal);
        text(cx, v < -50 ? 'wrogość' : v < -20 ? 'cło' : v > 40 ? 'przyjaźń' : 'spokój', 312, y, C.dim, 9, 'right');
      });
      rect(cx, 8, 108, 304, 1, C.line);
      S.sys.forEach((q, i) => { const x = 10 + (i % 2) * 154, y = 120 + (i / 2 | 0) * 16; fit(cx, q.name, x, y, 74, q.pir ? C.red : q.own ? C.gold : C.text, 10); if (q.pir) text(cx, 'piraci', x + 80, y, C.red, 9); else { stars3(cx, q.dev, x + 80, y); bar(cx, x + 110, y - 2, 34, 4, q.sup / 100, q.sup < 25 ? C.red : C.teal, C.panel); } });
      rect(cx, 8, 184, 304, 1, C.line); text(cx, 'cel: pokonaj króla wraków', 10, 196, C.gold, 11);
      w.goals(S).forEach((g, i) => { rect(cx, 10, 208 + i * 15, 7, 7, g.ok ? C.teal : C.line); text(cx, g.t, 24, 212 + i * 15, g.ok ? C.teal : C.text, 10); });
      rect(cx, 8, 254, 304, 1, C.line); text(cx, 'kronika', 10, 265, C.gold, 11); fit(cx, `kapitan ${S.cap} · walki ${S.stat.wins} · zlecenia ${S.stat.jobs}`, 312, 265, 210, C.dim, 9, 'right');
      S.log.slice(-5).reverse().forEach((l, i) => { text(cx, l.d, 34, 281 + i * 14, C.dim, 9, 'right'); fit(cx, l.t, 42, 281 + i * 14, 270, i ? C.dim : C.text, 10); });
    },
  },

  zaloga: {
    btns(A) {
      const S = A.S;
      return [
        ...S.crew.map((c, i) => ({ k: 'c' + i, x: 8, y: 40 + i * 46, w: 304, h: 42, t: A.sure === i ? 'zwolnić? dotknij jeszcze raz' : '', c, fn: () => { if (A.sure === i) { w.fire(S, c); A.sure = null; A.save(); } else A.sure = i; } })),
        ...w.port(S).hire.map((c, i) => ({ k: 'h' + i, x: 8, y: 246 + i * 49, w: 304, h: 45, t: '', c, pay: true, off: S.crew.length >= CREW || S.money < c.cost, fn: () => { if (w.hire(S, c)) { A.sure = null; A.api.beep(400, 800, 150); A.api.buzz('pick'); A.save(); } } })),
        BACK(A),
      ];
    },
    draw(A, cx) { head(A, cx, 'załoga'); text(cx, w.port(A.S).hire.length ? 'szukają pracy:' : 'nikt nie szuka tu pracy', 10, 235, C.gold, 10); text(cx, `koszty: ${w.upkeep(A.S)} cr dziennie`, 312, 373, C.dim, 10, 'right'); },
    over(A, cx) {
      for (const b of this.btns(A)) if (b.c && !b.t) {
        const c = b.c, K = SKILLS[c.sk], y = b.y + b.h / 2, col = b.off ? '#5d6785' : C.text;
        man(cx, b.x + 12, y - 11, 2.4, K.col); fit(cx, `${c.n} · ${K.name} ${w.level(c)}`, b.x + 38, y - 8, 190, col, 12); fit(cx, K.what, b.x + 38, y + 8, 200, C.dim, 9);
        if (b.pay) text(cx, cr(c.cost), b.x + 294, y, b.off ? col : C.gold, 12, 'right'); else pips(cx, b.x + 262, y - 4, HP, Math.ceil(c.hp), 0, C.teal, 8);
      }
    },
  },

  bron: {
    btns(A) {
      const S = A.S, p = w.port(S);
      return [
        ...S.ship.wp.map((id, i) => ({ k: 'w' + i, x: 8, y: 56 + i * 44, w: 304, h: 40, left: true, col: WEAPONS[id].col, t: `${WEAPONS[id].name} · energia ${WEAPONS[id].en}`, sub: S.ship.wp.length > 1 ? `sprzedaj za ${cr(w.resale(id))}` : 'ostatniej broni nie sprzedasz', off: S.ship.wp.length < 2, fn: () => { if (w.sellWeapon(S, i)) { A.cash(); A.save(); } } })),
        ...p.arms.map((id, i) => ({ k: 'a' + i, x: 8, y: 208 + i * 47, w: 304, h: 43, left: true, t: `${WEAPONS[id].name} · energia ${WEAPONS[id].en} · ${cr(WEAPONS[id].cost)}`, sub: WEAPONS[id].what, off: S.ship.wp.length >= SLOTS || S.money < WEAPONS[id].cost, fn: () => { if (w.buyWeapon(S, id)) { A.api.beep(260, 780, 200); A.api.buzz('level'); A.save(); } } })),
        BACK(A),
      ];
    },
    draw(A, cx) { const S = A.S; head(A, cx, 'zbrojownia'); text(cx, `na statku ${S.ship.wp.length}/${SLOTS} · energia dział do ${S.ship.up.dzi + 1}`, 10, 46, C.gold, 10); text(cx, 'na sprzedaż', 10, 197, C.gold, 10); },
  },

  targ: {
    btns(A) {
      const S = A.S, g = A.good, n = S.cargo[g] || 0, can = w.made(S, g) && w.room(S) > 0 && S.money >= w.buyPrice(S, g);
      const trade = f => () => { const k = f(); if (k) { A.cash(); A.save(); } };
      const rows = Math.ceil(GOODS.length / 2), h = Math.floor(216 / rows) - 4;
      return [
        ...GOODS.map((q, i) => ({ k: 'g' + q.id, x: 8 + (i % 2) * 154, y: 40 + (i / 2 | 0) * (h + 4), w: 150, h, t: '', on: q.id === g, good: q, fn: () => { A.good = q.id; } })),
        { k: 'k1', x: 8, y: 300, w: 73, h: 46, t: 'kup 1', fn: trade(() => w.buy(S, g)), off: !can },
        { k: 'km', x: 85, y: 300, w: 73, h: 46, t: 'kup max', fn: trade(() => w.buy(S, g, 99)), off: !can },
        { k: 's1', x: 162, y: 300, w: 73, h: 46, t: 'sprz. 1', fn: trade(() => w.sell(S, g)), off: !n },
        { k: 'sm', x: 239, y: 300, w: 73, h: 46, t: 'sprz. max', fn: trade(() => w.sell(S, g, 999)), off: !n },
        BACK(A),
      ];
    },
    draw(A, cx) { head(A, cx, 'targ'); },
    over(A, cx) {
      const S = A.S, p = w.port(S);
      for (const b of this.btns(A)) if (b.good) {
        const q = b.good, m = w.mid(S, S.at, q.id) / q.base, n = S.cargo[q.id] || 0, my = b.y + b.h / 2;
        rect(cx, b.x + 8, my - 9, 18, 18, q.col); rect(cx, b.x + 8, my - 9, 18, 4, '#ffffff40'); rect(cx, b.x + 16, my - 9, 2, 18, '#00000040');
        fit(cx, q.name, b.x + 34, my - 10, 74, C.text, 12); text(cx, cr(w.made(S, q.id) ? w.buyPrice(S, q.id) : w.sellPrice(S, q.id)), b.x + 34, my + 9, m < 0.82 ? C.teal : m > 1.2 ? C.gold : C.dim, 12);
        if (n) text(cx, 'x' + n, b.x + 142, my + 9, C.gold, 13, 'right');
        const tag = !w.made(S, q.id) ? 'skup' : m < 0.82 ? 'tanio' : m > 1.2 ? 'drogo' : ''; text(cx, tag, b.x + 142, my - 10, tag === 'tanio' ? C.teal : tag === 'skup' ? C.dim : C.gold, 9, 'right');
        if (NEED[p.type].includes(q.id)) rect(cx, b.x + 2, b.y + 2, 3, b.h - 4, C.gold);
      }
      const g = A.good; rect(cx, 8, 258, 304, 36, C.panel);
      fit(cx, w.made(S, g) ? `${G[g].name}: kupno ${w.buyPrice(S, g)}, sprzedaż ${w.sellPrice(S, g)}` : `${G[g].name}: tylko skup, ${w.sellPrice(S, g)} cr`, 16, 269, 288, C.text, 10);
      fit(cx, p.ev?.g === g ? p.ev.t : NEED[p.type].includes(g) ? 'kolonia tego potrzebuje: dostawa ją rozwija' : G[g].from && !w.made(S, g) ? `powstaje tu: ${TYPES[G[g].from].name}, ${DEV[G[g].dev]}` : 'duże zakupy i dostawy przesuwają cenę', 16, 284, 288, p.ev?.g === g || NEED[p.type].includes(g) ? C.gold : C.dim, 9);
    },
  },

  stocznia: {
    btns(A) {
      const S = A.S, d = w.port(S).dev, ding = () => { A.api.beep(260, 780, 200); A.api.buzz('level'); A.save(); };
      return [...UPS.map((u, i) => {
        const c = w.upCost(S, u.id), small = c && S.ship.up[u.id] >= w.maxUp(S);
        return { k: u.id, x: 8, y: 40 + i * 49, w: 304, h: 45, left: true, t: `${u.name} ${S.ship.up[u.id]}/${MAXUP}`, sub: small ? 'dalej tylko w mieście lub ośrodku' : c ? `${u.what} · ${cr(c)}` : 'najwyższy poziom', off: !c || small || S.money < c, fn: () => { if (w.upgrade(S, u.id)) ding(); } };
      }), ...HULLS.slice(1).map((H, i) => {
        const k = i + 1, own = S.ship.kind >= k, far = d < H.dev;
        return { k: 'h' + k, x: 8, y: 252 + i * 49, w: 304, h: 45, left: true, col: C.gold, t: `${H.name} · ${cr(H.cost)}`, sub: own ? 'już masz ten lub lepszy' : far ? `do kupienia tylko tu: ${DEV[H.dev]}` : `${H.what}. ulepszenia zostają`, off: own || far || S.money < H.cost, fn: () => { if (w.buyHull(S, k)) ding(); } };
      }), BACK(A)];
    },
    draw(A, cx) { head(A, cx, 'stocznia'); fit(cx, `twój statek: ${HULLS[A.S.ship.kind].name}`, 10, 243, 300, C.gold, 10); fit(cx, 'lepszy statek kusi piratów', 312, 373, 190, C.dim, 9, 'right'); },
  },

  mapa: {
    btns(A) {
      const S = A.S, go = w.port(S).links.includes(A.sel);
      return [
        ...S.sys.map((s, i) => ({ k: 's' + i, x: s.x - 22, y: s.y + 13, w: 44, h: 42, bare: true, fn: () => { A.sel = i; if (S.sys[S.at].links.includes(i)) A.focus = 'lec'; } })),
        { ...BACK(A), y: 352 },
        { k: 'lec', x: 110, y: 352, w: 202, h: 42, t: go ? (S.sys[A.sel].pir ? `odbij: ${w.days(S, S.at, A.sel)} dni` : `leć: ${w.days(S, S.at, A.sel)} dni`) : A.sel === S.at ? 'wybierz cel' : 'za daleko', off: !go, hot: go, fn: () => A.fly(A.sel) },
      ];
    },
    draw(A, cx) {
      const S = A.S; stars(cx, 0, 0, 320, 400, 0, 60);
      S.sys.forEach((s, i) => s.links.forEach(j => {
        if (j < i) return;
        const q = S.sys[j], near = i === S.at || j === S.at, pl = PLACES[w.place(S, i, j)], n = Math.hypot(q.x - s.x, q.y - s.y) / 7 | 0;
        for (let k = 1; k < n; k++) rect(cx, s.x + (q.x - s.x) * k / n - 1, s.y + 34 + (q.y - s.y) * k / n - 1, 2, 2, near ? pl?.col ?? C.gold : C.line);
      }));
      S.sys.forEach((s, i) => {
        planet(cx, s.x, s.y + 34, 10, TYPES[s.type].col, i);
        if (i === A.sel) { cx.strokeStyle = C.gold; cx.lineWidth = 2; cx.strokeRect(s.x - 14, s.y + 20, 28, 28); }
        if (i === S.at) text(cx, 'tu', s.x, s.y + 8, C.gold, 9, 'center');
        if (s.ev) rect(cx, s.x + 12, s.y + 20, 5, 5, C.gold);
        if (s.pir) { for (let k = -7; k < 8; k += 2) { rect(cx, s.x + k - 1, s.y + 33 + k, 3, 3, C.red); rect(cx, s.x + k - 1, s.y + 33 - k, 3, 3, C.red); } } else for (let k = 0; k < s.dev; k++) rect(cx, s.x - 17, s.y + 38 - k * 6, 4, 4, s.sup < 25 ? C.red : C.gold);
        if (S.jobs.some(j => j.to === i)) text(cx, '!', s.x + 18, s.y + 38, C.teal, 14, 'center');
        fit(cx, s.name, s.x, s.y + 60, 72, i === S.at ? C.gold : C.text, 9, 'center');
      });
      head(A, cx, 'mapa');
      const s = S.sys[A.sel], job = S.jobs.find(j => j.to === A.sel); rect(cx, 0, 280, 320, 68, C.panel);
      fit(cx, `${s.name} · ${TYPES[s.type].name}${s.pir ? '' : ' · ' + DEV[s.dev]}`, 10, 290, 300, C.gold, 11);
      if (s.pir) { fit(cx, 'zajęta przez piratów. przylot to walka o kolonię', 10, 306, 300, C.red, 10); } else {
        fit(cx, job ? w.jobText(S, job) + `, dni: ${job.due - S.day}` : s.ev ? s.ev.t : `tanio: ${cheap(S, A.sel)}`, 10, 304, 300, job ? C.teal : s.ev ? C.gold : C.text, 10);
        fit(cx, `potrzebuje: ${need(s)}`, 10, 317, 300, C.text, 10); colony(cx, s, 10, 329);
      }
      const pl = w.port(S).links.includes(A.sel) && !s.pir && PLACES[w.place(S, S.at, A.sel)];
      fit(cx, `ryzyko napadu ${Math.round(w.danger(S) * 100)}% · ${pl ? `${pl.name}: ${pl.what}` : debtLine(S)[0]}`, 10, 341, 300, pl ? pl.col : C.dim, 9);
    },
  },

  lot: {
    btns: () => [],
    draw(A, cx) {
      const S = A.S, T = A.trip, k = 1 - (T.left - Math.min(1, A.day)) / T.days;
      stars(cx, 0, 0, 320, 400, A.t * 60, 90); ship(cx, 'me' + A.S.ship.kind, 110, 165, 8, false, '#a9b4c9', A.t);
      head(A, cx, 'w podróży'); text(cx, `${S.sys[T.from].name} - ${S.sys[T.to].name}`, 160, 270, C.text, 12, 'center');
      bar(cx, 40, 288, 240, 8, k, C.gold, C.panel); const pl = PLACES[T.place]; if (pl) { drawPlace(cx, T.place, A.t); fit(cx, `${pl.name}: ${pl.what}`, 160, 340, 300, pl.col, 10, 'center'); } if (A.note) fit(cx, A.note, 160, 316, 300, C.teal, 11, 'center');
      const [t, c] = debtLine(S); fit(cx, t, 160, 380, 300, c, 10, 'center');
    },
  },

  kapitan: {
    btns: A => [{ k: 'dalej', x: 8, y: 344, w: 304, h: 48, t: 'zaczynam od nowa', hot: true, fn: () => { A.go('port'); A.save(); } }],
    draw(A, cx) {
      const S = A.S; stars(cx, 0, 34, 320, 366, A.t * 3, 80); head(A, cx, `kapitan nr ${S.cap}`); ship(cx, 'me0', 110, 70, 7);
      wrap(cx, `Poprzedni statek przepadł z całym ładunkiem. Bank dopisał 1000 cr do długu i dał ci stary Szpak. Twoje kolonie wciąż stoją: ${S.sys.filter(q => q.own).length}. Zaczynasz w układzie ${w.port(S).name}.`, 18, 160, 284, C.text, 12, 18);
    },
  },

  final: {
    btns: A => [{ k: 'dalej', x: 8, y: 344, w: 304, h: 48, t: 'zakończ kampanię', hot: true, fn: () => A.win() }],
    draw(A, cx) {
      const S = A.S; stars(cx, 0, 34, 320, 366, A.t * 3, 80); head(A, cx, 'rubież jest wolna');
      S.sys.forEach((q, i) => planet(cx, 26 + i * 38, 62, 8 + q.dev * 3, TYPES[q.type].col, i));
      const y = wrap(cx, w.ending(S), 14, 100, 292, C.text, 11, 16); rect(cx, 14, y - 2, 292, 1, C.line);
      S.log.slice(1).slice(-Math.max(1, Math.floor((330 - y) / 14))).forEach((l, i) => { text(cx, l.d, 38, y + 12 + i * 14, C.dim, 9, 'right'); fit(cx, l.t, 46, y + 12 + i * 14, 262, C.dim, 9); });
    },
  },

  zdarzenie: {
    btns(A) {
      if (A.result) return [{ k: 'dalej', x: 8, y: 344, w: 304, h: 48, t: A.fight ? 'do dział!' : 'dalej', hot: true, fn: () => A.fight ? A.battle() : A.go('lot') }];
      const c = A.ev.c, h = 48;
      return c.map((q, i) => ({ k: 'c' + i, x: 8, y: 392 - (c.length - i) * (h + 5), w: 304, h, left: true, t: q.t, off: !zd.allowed(A.S, q), fn: () => A.choose(q) }));
    },
    draw(A, cx) {
      stars(cx, 0, 34, 320, 90, A.t * 6); ship(cx, 'me' + A.S.ship.kind, 30, 60, 5, false, '#a9b4c9', A.t); planet(cx, 260, 80, 24, '#5a6385', A.ev.t.length);
      head(A, cx, 'spotkanie'); rect(cx, 8, 128, 304, 100, C.panel); wrap(cx, A.result || A.ev.t, 18, 144, 284, C.text, 12, 17);
    },
  },

  walka: {
    btns(A) {
      const B = A.b, S = A.S, X = i => 8 + i * 77;
      if (B.end) return [{ k: 'dalej', x: 8, y: 344, w: 304, h: 48, t: 'dalej', hot: true, fn: () => A.after() }];
      const who = () => B.me.crew.find(q => q.i === B.sel && q.hp > 0);
      const send = (c, sh, k) => { if (walka.order(B, B.me, c, sh, k)) { B.sel = null; A.api.beep(420, 520, 60); } else { B.msg = c.go > 0 ? `${c.n} jest w drodze` : 'tarcze wroga odbiją kapsułę, najpierw je zbij'; A.api.beep(200, 150, 90); } };
      const mine = k => () => { const c = who(); B.msg = null; if (B.vent) { const r = B.me.sys[k]; r.open = !r.open; B.vent = false; A.api.beep(r.open ? 700 : 200, r.open ? 150 : 400, 250, 'sawtooth', 0.03); } else if (c) send(c, B.me, k); else if (walka.KEYS.includes(k)) { walka.cycle(B.me, k); A.api.beep(300, 360, 40); } };
      const foe = k => () => { const c = who(); B.msg = null; B.vent = false; if (c) send(c, B.foe, k); else { B.me.aim = k; A.api.beep(500, 600, 40); } };
      return [
        ...walka.ROOMS.map(k => ({ k: 'f' + k, ...room(false, k), bare: true, fn: foe(k) })),
        ...walka.ROOMS.map(k => ({ k: 'm' + k, ...room(true, k), bare: true, fn: mine(k) })),
        ...B.me.crew.filter(c => c.hp > 0).map((c, i) => ({ k: 'z' + c.i, x: X(i), y: 291, w: 73, h: 46, bare: true, c, fn: () => { B.msg = null; B.vent = false; B.sel = B.sel === c.i ? null : c.i; A.api.beep(600, 640, 40); } })),
        { k: 'run', x: X(0), y: 346, w: 73, h: 46, t: B.me.run ? 'zostań' : 'uciekaj', on: B.me.run, fn: () => { B.me.run = !B.me.run; } },
        { k: 'okup', x: X(1), y: 346, w: 73, h: 46, t: 'okup', sub: w.cargoValue(S) ? 'ładunek' : 'gotówka', off: B.foe.boss, fn: () => { A.paid = walka.surrender(S, B); } },
        { k: 'sluza', x: X(2), y: 346, w: 73, h: 46, t: 'śluza', sub: B.vent ? 'gdzie?' : 'próżnia', on: B.vent, fn: () => { B.msg = null; B.sel = null; B.vent = !B.vent; A.api.beep(500, 300, 60); } },
        { k: 'stop', x: X(3), y: 346, w: 73, h: 46, t: B.paused ? 'walcz!' : 'pauza', hot: B.paused, fn: () => { B.paused = !B.paused; } },
      ];
    },
    draw(A, cx) {
      const B = A.b, blue = '#6fb7ff', pl = PLACES[B.place]; stars(cx, 0, 0, 320, 400, A.t * 8, 70); drawPlace(cx, B.place, A.t);
      const side = (sh, y, own) => {
        const x = own ? 34 : 104, w = own ? 100 : 110;
        fit(cx, own ? 'ty' : sh.name, 10, y, x - 14, own ? C.teal : C.red, 12);
        bar(cx, x, y - 4, w, 8, sh.hull / sh.max, own ? C.teal : C.red, C.panel); text(cx, `${Math.max(0, sh.hull)}/${sh.max}`, x + w + 5, y, C.text, 9);
        for (let i = 0; i < walka.layers(sh); i++) rect(cx, x + w + 46 + i * 11, y - 4, 8, 8, i < sh.sh ? blue : C.panel);
        if (sh.run) { bar(cx, x, y + 5, w, 3, sh.jump, C.gold, C.panel); text(cx, 'skok', x + w + 5, y + 9, C.gold, 8); }
      };
      side(B.foe, 9, false); side(B.me, 257, true); if (pl) fit(cx, pl.name, 312, 257, 76, pl.col, 9, 'right');
      const guns = (sh, y, c) => sh.wp.forEach((q, i) => { const W = WEAPONS[q.id], x = 10 + i * 102; fit(cx, q.brk ? `${W.name}: awaria` : W.name, x, y, 94, q.brk ? C.red : q.on === false ? '#5d6785' : c, 9); bar(cx, x, y + 6, 94, 4, q.brk ? 1 - q.brk : q.ch, q.brk ? C.red : W.col, C.panel); });
      guns(B.foe, 23, C.dim); guns(B.me, 272, C.text);
      drawShip(cx, B, false, B.foe.kind, B.me.aim, A.t); drawShip(cx, B, true, 'me' + A.S.ship.kind, null, A.t, w.load(A.S)); drawPeople(cx, B, A.t);
      for (const b of this.btns(A)) if (b.c) {
        const c = b.c, on = B.sel === c.i; rect(cx, b.x, b.y, b.w, b.h, on ? C.line : C.bg); cx.strokeStyle = on ? C.gold : C.line; cx.lineWidth = on ? 2 : 1; cx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        man(cx, b.x + 6, b.y + 13, 2.2, SKILLS[c.sk].col); fit(cx, c.n, b.x + 24, b.y + 11, 46, C.text, 10); bar(cx, b.x + 24, b.y + 20, 42, 5, c.hp / HP, c.hp < 1.5 ? C.red : C.teal, C.dark);
        fit(cx, c.away ? 'u wroga' : SKILLS[c.sk].name, b.x + 24, b.y + 35, 46, c.away ? C.gold : C.dim, 8);
      }
      const free = walka.spare(B.me); if (free) { text(cx, 'energia', 316, 160, C.gold, 8, 'right'); text(cx, '+' + free, 316, 171, C.gold, 10, 'right'); }
      // pociski i trafienia
      drawShots(cx, B, ['me' + A.S.ship.kind, B.foe.kind], A.t); if (B.end && (B.me.hull <= 0 || B.foe.hull <= 0)) drawWreck(cx, B.me.hull <= 0, B.after ?? 0);
      if (B.end) { rect(cx, 0, 140, 320, 110, C.panel); wrap(cx, A.result, 18, 160, 284, C.text, 12, 18); }
      else if (B.paused || B.log || B.msg || B.vent || B.sel !== null) {
        const t = B.msg ?? (B.vent ? 'śluza: wskaż swój pokój, by ją otworzyć lub zamknąć' : B.sel !== null ? 'dokąd? wskaż pokój, swój lub wroga' : B.paused ? (B.t ? 'pauza: cel u góry, energia i ludzie na dole' : B.why === 'siege' ? 'walka o kolonię! wygraj, by ją odzyskać' : FOES[B.foe.kind].hint) : B.log), lit = B.paused || B.vent || B.sel !== null;
        rect(cx, 0, 135, 320, 15, lit ? C.gold : C.panel); fit(cx, t, 160, 142, 312, lit ? C.dark : C.gold, 10, 'center');
      }
    },
  },
};
