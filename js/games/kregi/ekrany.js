// Ekrany Kręgów. Każdy to { btns(A), draw(A, cx) }; A trzyma stan S i to, co chwilowe (widok bitwy, wybór).
import { W, H, CLS, RANKS, FOES, KINDS, TROP, CIRCLES, VILLAGES, UPS, SQUAD, ROSTER, ROUNDS, LOST, TALENTS, SCARS, PERKS, QUIET, WEATHER, SAVE } from './dane.js';
import * as p from './pole.js';
import * as g from './gmina.js';
import { C, rect, text, fit, wrap, pips } from '../rubiez/ui.js';
import { T, figure, ground, shade, stalks, glow, flame, person, shield, rings, perk, sky, map, village } from './rysunki.js';

export const TOP = 24, BOT = 338;                    // pole bitwy między paskami
const BACK = A => ({ k: 'wroc', x: 8, y: 352, w: 96, h: 42, t: 'wróć', fn: () => A.go('baza') });
function head(A, cx, title) {
  const S = A.S; rect(cx, 0, 0, 320, 34, C.panel); fit(cx, title, 10, 17, 160, C.gold, 14);
  text(cx, `${S.money} zł · kłosy ${S.kl}`, 312, 11, C.text, 10, 'right'); text(cx, `noc ${S.night}`, 312, 25, C.dim, 9, 'right');
}
const threat = l => Math.min(6, Math.max(1, Math.round(l.reduce((a, k) => a + (FOES[k].cost || 6), 0) / 5)));

const who = A => A.S.men.find(m => m.id === A.who);

export const SCREENS = {
  baza: {
    btns(A) {
      const S = A.S;
      return [
        ...S.sig.map((s, i) => ({ k: 's' + i, x: VILLAGES[s.v][1] - 46, y: VILLAGES[s.v][2] - 30, w: 92, h: 96, bare: true, fn: () => { A.job = s; A.go('odprawa'); } })),
        ...VILLAGES.flatMap(([, x, y], i) => S.sig.some(s => s.v === i) ? [] : [{ k: 'v' + i, x: x - 46, y: y - 30, w: 92, h: 78, bare: true, fn: () => A.go('wsie') }]),
        ...(g.ready(S) ? [{ k: 'mat', x: 8, y: 242, w: 304, h: 44, t: 'atak na matecznik', sub: 'ostatnia bitwa', hot: true, fn: () => { A.job = g.final(S); A.go('odprawa'); } }] : []),
        { k: 'ludzie', x: 8, y: 292, w: 150, h: 48, t: 'ludzie', hot: !!g.waiting(S), sub: g.waiting(S) ? 'awans: wybierz talent' : `zdrowi: ${g.fit(S).length}/${S.men.length}`, fn: () => A.go('ludzie') },
        { k: 'warsztat', x: 162, y: 292, w: 150, h: 48, t: 'warsztat', sub: 'sprzęt za kłosy', fn: () => A.go('warsztat') },
        { k: 'czekaj', x: 8, y: 346, w: 304, h: 46, t: A.sure ? 'na pewno przeczekać?' : 'przeczekaj noc', sub: 'ranni odpoczną, ale przybędą kręgi', col: A.sure ? C.red : C.text, fn: () => { if (!A.sure) { A.sure = true; return; } g.settle(S); A.go('raport'); A.save(); } },
      ];
    },
    draw(A, cx) {
      const S = A.S; map(cx, [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5]].map(r => r.map(i => [VILLAGES[i][1], VILLAGES[i][2] + 6])));
      VILLAGES.forEach(([n, x, y], i) => {
        const dead = S.vil[i] >= CIRCLES, sig = S.sig.find(s => s.v === i); village(cx, x, y, dead, A.t);
        if (sig) { const k = 26 + Math.sin(A.t * 4) * 2; cx.strokeStyle = C.red; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y - 1, k, 0, 7); cx.stroke(); }
        rect(cx, x - 44, y + 18, 88, sig ? sig.w ? 47 : 37 : 28, '#0a0d18b8'); rect(cx, x + 25, y - 17, 18, 18, '#0a0d18b8');
        fit(cx, n, x, y + 26, 90, dead ? C.dim : C.text, 10, 'center'); rings(cx, x - 13, y + 38, S.vil[i]);
        perk(cx, VILLAGES[i][3], x + 27, y - 15, 2, S.vil[i] >= QUIET);
        if (sig) { fit(cx, KINDS[sig.kind].name, x, y + 49, 92, C.red, 9, 'center'); if (sig.w) fit(cx, WEATHER[sig.w].name, x, y + 59, 92, C.text, 9, 'center'); }
      });
      head(A, cx, 'gmina');
      if (!g.ready(S)) { fit(cx, A.note || 'jedź do wsi z sygnałem. inna wieś: co daje', 160, 250, 304, A.note ? C.teal : C.dim, 9, 'center'); text(cx, 'trop do matecznika', 10, 272, C.text, 10); pips(cx, 176, 268, TROP, S.trop, 0, C.gold, 8); text(cx, `${S.trop}/${TROP}`, 312, 272, C.gold, 10, 'right'); }
    },
  },

  // Co daje każda wieś i czy jeszcze działa.
  wsie: {
    btns: A => [BACK(A)],
    draw(A, cx) {
      const S = A.S; head(A, cx, 'wsie');
      VILLAGES.forEach(([n, , , k], i) => {
        const y = 40 + i * 50, off = S.vil[i] >= QUIET, q = PERKS[k]; rect(cx, 8, y, 304, 47, C.panel); perk(cx, k, 16, y + 13, 3, off);
        fit(cx, `${n}: ${q.name}`, 46, y + 10, 205, off ? C.dim : C.text, 11); rings(cx, 268, y + 10, S.vil[i]);
        fit(cx, S.vil[i] >= CIRCLES ? 'wieś pusta' : off ? `nie działa: ${q.info}` : q.info, 46, y + 24, 260, off ? C.red : C.teal, 10); fit(cx, `za ratunek: ${q.thx}`, 46, y + 38, 260, C.dim, 9);
      });
      fit(cx, 'przy dwóch kręgach nie pomaga', 312, 373, 198, C.dim, 9, 'right');
    },
  },

  odprawa: {
    btns: A => [BACK(A), { k: 'ludzie', x: 110, y: 352, w: 86, h: 42, t: 'ludzie', fn: () => A.go('ludzie') }, { k: 'start', x: 202, y: 352, w: 110, h: 42, t: 'ruszamy', hot: true, off: !g.squad(A.S).length, fn: () => A.begin(A.job) }],
    draw(A, cx) {
      const S = A.S, J = A.job, K = KINDS[J.kind], n = threat(J.foes), Q = J.v < 0 ? null : PERKS[VILLAGES[J.v][3]], F = WEATHER[J.w ?? '']; head(A, cx, K.name);
      fit(cx, J.v < 0 ? 'środek pola, gdzieś w lesie' : `${VILLAGES[J.v][0]}: ${Q.name}`, 10, 44, 300, C.text, 11); fit(cx, K.goal, 10, 59, 300, C.gold, 11);
      fit(cx, J.w ? `${F.name}: ${F.info}` : F.name, 10, 74, 300, J.w ? '#6fb7ff' : C.dim, 10); if (Q) fit(cx, `za ratunek: ${Q.thx}`, 10, 256, 300, C.teal, 10);
      text(cx, 'zagrożenie', 10, 90, C.dim, 10); pips(cx, 90, 86, 6, n, 0, C.red, 8);
      text(cx, `obcych: ${J.foes.length}`, 312, 90, C.dim, 10, 'right');
      [...new Set(J.foes)].slice(0, 5).forEach((k, i) => { const y = 101 + i * 29; rect(cx, 8, y, 304, 27, C.panel); figure(cx, k, 14, y + 1, 2); text(cx, FOES[k].name, 48, y + 8, C.text, 11); fit(cx, FOES[k].info, 48, y + 20, 200, C.dim, 9); text(cx, `x${J.foes.filter(q => q === k).length}`, 304, y + 14, C.gold, 12, 'right'); });
      text(cx, 'jadą', 10, 272, C.dim, 10);
      g.squad(S).forEach((m, i) => { const x = 8 + i * 77; rect(cx, x, 282, 73, 60, C.panel); figure(cx, m.cls, x + 24, 286, 2); fit(cx, m.n, x + 36, 322, 68, C.text, 10, 'center'); fit(cx, CLS[m.cls].name, x + 36, 334, 68, C.dim, 9, 'center'); });
      if (!g.squad(S).length) text(cx, 'nikt nie jest zdolny do walki', 160, 310, C.red, 11, 'center');
    },
  },

  ludzie: {
    btns(A) {
      const S = A.S;
      return [
        ...S.men.map((m, i) => { const on = g.squad(S).includes(m); return { k: 'm' + m.id, x: 8, y: 40 + i * 38, w: 242, h: 35, on, t: '', fn: () => { A.note = g.toggle(S, m) ? '' : m.rest ? 'jest ranny' : `jedzie najwyżej ${SQUAD}`; A.save(); } }; }),
        ...S.men.map((m, i) => ({ k: 'o' + m.id, x: 253, y: 40 + i * 38, w: 59, h: 35, t: g.choice(m) ? 'awans' : 'karta', size: 10, hot: !!g.choice(m), fn: () => { A.who = m.id; A.go('osoba'); } })),
        { k: 'pamiec', x: 110, y: 352, w: 86, h: 42, t: 'polegli', sub: `${S.dead.length}`, fn: () => A.go('pamiec') },
        ...(S.men.length < ROSTER ? [{ k: 'nabor', x: 202, y: 352, w: 110, h: 42, t: 'zwerbuj', sub: `${g.hireCost(S)} zł`, off: S.money < g.hireCost(S), fn: () => A.go('nabor') }] : []), BACK(A)];
    },
    draw(A, cx) { head(A, cx, 'ludzie'); if (A.note) fit(cx, A.note, 312, 346, 200, C.red, 9, 'right'); },
    over(A, cx) {
      const S = A.S;
      S.men.forEach((m, i) => {
        const y = 40 + i * 38, on = g.squad(S).includes(m), r = g.rank(m), next = RANKS[r + 1]; figure(cx, m.cls, 14, y + 5, 2, false, m.rest > 0);
        text(cx, m.n, 48, y + 12, on ? C.gold : C.text, 11); fit(cx, `${CLS[m.cls].name}, ${RANKS[r][0]}`, 48, y + 25, 134, C.dim, 9);
        fit(cx, m.rest ? `ranny, noce: ${m.rest}` : on ? 'jedzie' : 'czeka', 244, y + 12, 100, m.rest ? C.red : on ? C.gold : C.dim, 10, 'right'); fit(cx, next ? `${m.xp}/${next[1]}` : '', 244, y + 25, 50, C.dim, 9, 'right');
      });
    },
  },

  // Karta jednej osoby (A.who): liczby, talenty i blizny.
  osoba: {
    btns: A => [{ ...BACK(A), fn: () => A.go('ludzie') }, ...(who(A) && g.choice(who(A)) ? [{ k: 'wybor', x: 110, y: 352, w: 202, h: 42, t: 'wybierz talent', hot: true, fn: () => { A.from = 'osoba'; A.go('awans'); } }] : [])],
    draw(A, cx) {
      const m = who(A); head(A, cx, m?.n ?? ''); if (!m) return;
      const r = g.rank(m), s = p.stats({ ...m, rank: r }, g.gear(A.S)), next = RANKS[r + 1]; rect(cx, 8, 42, 304, 66, C.panel); figure(cx, m.cls, 16, 54, 3, false, m.rest > 0);
      fit(cx, `${CLS[m.cls].name}, ${RANKS[r][0]}`, 62, 53, 244, C.gold, 11); fit(cx, `zdrowie ${s.max} · celność ${s.aim} · ruch ${s.mob / 2}`, 62, 69, 244, C.text, 10);
      fit(cx, `obrażenia ${s.dmg[0]}-${s.dmg[1]} · widzi na ${s.sight}`, 62, 83, 244, C.text, 10); fit(cx, `trafieni: ${m.k}${next ? ` · doświadczenie ${m.xp}/${next[1]}` : ''}`, 62, 97, 244, C.dim, 9);
      text(cx, 'talenty', 10, 122, C.dim, 10); if (m.cls === 'san') fit(cx, `powalony przeżyje: ${SAVE[1] * 100}%, bez niego ${SAVE[0] * 100}%`, 312, 122, 244, C.teal, 9, 'right');
      g.tiers(m.cls).forEach((t, i) => { const own = t.find(([k]) => m.tal.includes(k)), y = 132 + i * 38; rect(cx, 8, y, 304, 35, C.panel); fit(cx, own ? own[1] : r > i ? 'do wyboru' : `od stopnia: ${RANKS[i + 1][0]}`, 16, y + 11, 288, own ? C.teal : r > i ? C.gold : C.dim, 11); fit(cx, own ? own[2] : t.map(q => q[1]).join(' albo '), 16, y + 25, 288, C.dim, 9); });
      text(cx, 'blizny', 10, 260, C.dim, 10); if (!m.scars.length) text(cx, 'żadnych', 312, 260, C.dim, 10, 'right');
      m.scars.forEach((s, i) => { const y = 270 + i * 38; rect(cx, 8, y, 304, 35, C.panel); text(cx, SCARS[s.k].name, 16, y + 11, SCARS[s.k].good ? C.teal : C.red, 11); fit(cx, g.scarText(s), 16, y + 25, 288, C.dim, 9); });
    },
  },

  // Wybór talentu dla A.who. Można odłożyć: wybór czeka na karcie.
  awans: {
    btns(A) {
      const m = who(A), c = m && g.choice(m);
      return [...(c ?? []).map(([k, name, info], i) => ({ k, x: 8, y: 122 + i * 78, w: 304, h: 68, t: name, sub: info, left: true, size: 14, fn: () => { g.learn(m, k); A.api.beep(500, 1000, 160); A.api.buzz('level'); A.save(); A.promoted(); } })), { k: 'potem', x: 8, y: 352, w: 304, h: 42, t: 'później', fn: () => A.go(A.from) }];
    },
    draw(A, cx) {
      const m = who(A); head(A, cx, 'awans'); if (!m) return;
      rect(cx, 8, 42, 304, 48, C.panel); figure(cx, m.cls, 16, 46, 3); text(cx, m.n, 62, 58, C.gold, 13); fit(cx, `${CLS[m.cls].name}, ${RANKS[g.rank(m)][0]}`, 62, 76, 244, C.dim, 10);
      text(cx, 'wybierz jeden talent, na stałe', 160, 107, C.text, 10, 'center');
    },
  },

  pamiec: {
    btns: A => [{ ...BACK(A), fn: () => A.go('ludzie') }],
    draw(A, cx) {
      const l = A.S.dead.slice(-9).reverse(); head(A, cx, 'polegli');
      if (!l.length) text(cx, 'oby tak zostało', 160, 180, C.dim, 11, 'center');
      l.forEach((d, i) => {
        const y = 42 + i * 33; rect(cx, 8, y, 304, 30, C.panel); if (d.cls) figure(cx, d.cls, 14, y + 2, 2, false, true); text(cx, d.n, 48, y + 10, C.text, 11);
        if (d.cls) { fit(cx, `${CLS[d.cls].name}, ${RANKS[d.r][0]}`, 304, y + 10, 170, C.dim, 9, 'right'); fit(cx, `noc ${d.night}, ${d.v < 0 ? 'matecznik' : VILLAGES[d.v][0]}: ${d.by === 'ogien' ? 'ogień' : FOES[d.by]?.name ?? 'został w polu'}`, 48, y + 22, 176, C.red, 9); text(cx, `trafieni: ${d.k}`, 304, y + 22, C.dim, 9, 'right'); }
      });
      if (A.S.dead.length > l.length) text(cx, `i jeszcze ${A.S.dead.length - l.length}`, 304, 373, C.dim, 10, 'right');
    },
  },

  nabor: {
    btns: A => [...Object.keys(CLS).map((k, i) => ({ k, x: 8, y: 44 + i * 74, w: 304, h: 68, t: '', fn: () => { if (g.hire(A.S, k)) { A.api.beep(500, 800, 90); A.api.buzz('place'); A.go('ludzie'); A.save(); } } })), { ...BACK(A), fn: () => A.go('ludzie') }],
    draw(A, cx) { head(A, cx, `zwerbuj: ${g.hireCost(A.S)} zł`); },
    over(A, cx) { Object.entries(CLS).forEach(([k, c], i) => { const y = 44 + i * 74; figure(cx, k, 18, y + 15, 3); text(cx, c.name, 66, y + 13, C.gold, 12); fit(cx, `${c.gun}, obrażenia ${c.dmg[0]}-${c.dmg[1]}, zdrowie ${c.hp}`, 66, y + 28, 238, C.text, 10); fit(cx, k === 'san' ? 'leczy i podnosi powalonych' : `umie: ${c.skill} (${c.sub})`, 66, y + 42, 238, C.dim, 10); fit(cx, `talenty: ${TALENTS[k].map(t => t[0][1]).join(', ')}`, 66, y + 56, 238, C.teal, 10); }); },
  },

  warsztat: {
    btns: A => [...UPS.map((u, i) => ({ k: u.k, x: 8, y: 40 + i * 50, w: 304, h: 46, left: true, t: u.name, on: !!A.S.up[u.k], off: !A.S.up[u.k] && (A.S.money < g.upCost(A.S, u) || A.S.kl < u.kl), sub: A.S.up[u.k] ? `${u.sub} · masz` : `${u.sub} · ${g.upCost(A.S, u)} zł, kłosy ${u.kl}`, fn: () => { if (g.buy(A.S, u.k)) { A.api.beep(600, 1000, 120); A.api.buzz('place'); A.save(); } } })), BACK(A)],
    draw(A, cx) { head(A, cx, 'warsztat'); fit(cx, 'kłosy obcych zbierasz w bitwach', 312, 373, 196, C.dim, 9, 'right'); },
  },

  raport: {
    btns: A => [{ k: 'dalej', x: 8, y: 346, w: 304, h: 48, t: A.S.over ? 'koniec' : 'następna noc', hot: true, fn: () => A.next() }],
    draw(A, cx) {
      const S = A.S, R = S.rep; head(A, cx, 'raport');
      const t = S.over === 'won' ? 'siewca nie żyje' : S.over ? 'gmina opuszczona' : !R.kind ? 'noc bez wyjazdu' : R.won ? 'udało się' : { late: 'siewnik zdążył zasiać', away: 'odwrót' }[R.end] ?? 'porażka';
      text(cx, t, 160, 56, R.won || S.over === 'won' ? C.teal : R.kind || S.over ? C.red : C.text, 16, 'center'); let y = 80;
      if (S.over) y = wrap(cx, S.over === 'won' ? 'kręgi zarastają. ludzie wracają do domów, a wy do zwykłych pożarów.' : `obcy przejęli ${LOST} wsie. nie ma już kogo bronić.`, 12, y, 296, C.text, 11) + 4;
      for (const m of R.men) { rect(cx, 8, y, 304, 30, C.panel); figure(cx, m.cls, 14, y + 2, 2, false, m.bad); text(cx, m.n, 48, y + 10, C.text, 11); fit(cx, m.t, 48, y + 22, m.up ? 200 : 250, m.bad ? C.red : C.dim, 9); text(cx, `${m.care ? `pomoc: ${m.care} · ` : ''}trafieni: ${m.k}`, 304, y + 10, C.dim, 9, 'right'); if (m.up) text(cx, 'awans!', 304, y + 22, C.gold, 9, 'right'); y += 33; }
      y += 10; for (const m of R.msg) { fit(cx, m, 12, y, 296, /zniknął|podzięce|był sanitariusz/.test(m) ? C.teal : C.red, 10); y += 15; }
      text(cx, `trop ${S.trop}/${TROP} · wynik ${S.pts}`, 160, 332, C.gold, 10, 'center');
    },
  },

  bitwa: { btns: battleButtons, draw: battle, over: battleOver },
};

/* ---------- bitwa: przyciski ---------- */
function battleButtons(A) {
  const B = A.S.b; if (!B || !p.idle(B) || A.fx) return [];
  const u = A.me(), Y = 356, HH = 41, r = [], btn = (k, i, t, sub, fn, o = {}) => r.push({ k, x: 3 + i * 63, y: Y, w: 61, h: HH, t, sub, fn, size: 10, ...o });
  const quit = { k: 'odwrot', x: 250, y: 1, w: 69, h: 22, t: A.sure === 'odwrot' ? 'na pewno?' : 'odwrót', size: 9, col: A.sure === 'odwrot' ? C.red : C.dim, fn: () => { if (A.sure !== 'odwrot') { A.sure = 'odwrot'; A.say = 'wrócą tylko ludzie z trzech dolnych rzędów'; return; } g.retreat(A.S); A.dirty(); } };
  if (A.mode === 'cel') {
    const e = p.get(B, A.tgt), pc = p.chance(B, u, e, p.aimBonus(u, A.how)), more = (A.how === 'mierz' ? 2 : 0) + p.extra(u, e);
    btn('nie', 0, 'wróć', '', A.cancel, { w: 72 }); btn('inny', 0, 'inny cel', `${p.targets(B, u).length}`, () => A.cycle(1), { x: 78, w: 80 });
    r.push({ k: 'ogien', x: 161, y: Y, w: 156, h: HH, t: `ogień ${pc}%`, sub: `obrażenia ${u.dmg[0] + more}-${u.dmg[1] + more}${A.how === 'seria' ? ' x2' : ''}`, hot: true, size: 13, fn: A.fireAt });
    return r;
  }
  if (A.mode === 'granat' || A.mode === 'sus') {
    btn('nie', 0, 'wróć', '', A.cancel, { w: 72 });
    const ok = A.mode === 'granat' ? p.far(u, A.cur) <= p.THROW : A.reach.has(p.ix(A.cur.x, A.cur.y));
    r.push({ k: 'rzuc', x: 78, y: Y, w: 239, h: HH, t: A.mode === 'granat' ? 'rzuć granat' : 'sus', sub: 'obejmie ramkę na polu', hot: true, off: !ok, size: 13, fn: () => A.tile(A.cur.x, A.cur.y, true), ...(A.mode === 'sus' ? { sub: 'ruch bez utraty akcji' } : {}) });
    return r;
  }
  if (u) {
    const c = CLS[u.kind], no = u.acts < 1, n = p.targets(B, u).length, use = p.use(B, u);
    btn('strzal', 0, 'strzał', n ? `cele: ${n}` : 'brak celu', () => A.aim(''), { off: no || !n, hot: !no && n > 0 });
    btn('granat', 1, 'granat', `${u.gren}`, () => { A.mode = 'granat'; A.dest = null; A.cur = { x: u.x, y: Math.max(0, u.y - 4) }; A.focus = ''; A.look(A.cur.y); }, { off: no || !u.gren });
    const heal = u.kind === 'san', off = no || u.cd > 0 || (heal ? !u.med || !p.patient(B, u) : u.kind !== 'zwi' && !n) || (u.kind === 'mys' && u.acts < 2);
    const up = heal && !off && p.patient(B, u).dead;
    btn('umie', 2, up ? 'podnieś' : c.skill, heal ? `${u.med}` : u.cd ? `za ${u.cd}` : c.sub, () => heal ? A.order(p.heal(B, u)) : u.kind === 'zwi' ? A.leap() : A.aim(c.skill), { off, hot: up });
    btn('czuwaj', 3, 'czuwaj', 'reaguj', () => { A.order(p.watch(B, u)); A.api.beep(500, 620, 60); }, { off: no });
    if (use && !no) r.push({ k: 'uzyj', x: 90, y: BOT - 40, w: 140, h: 34, t: use.t, hot: true, fn: () => A.order(p.doUse(B, u)) });
  }
  btn('tura', 4, A.sure === 'tura' ? 'pewne?' : 'tura', A.sure === 'tura' ? 'są akcje' : 'koniec', () => { if (A.sure !== 'tura' && p.mine(B).some(m => m.acts > 0)) { A.sure = 'tura'; return; } p.endTurn(B); A.dirty(); }, { col: A.sure === 'tura' ? C.red : C.text });
  r.push(quit); return r;
}

/* ---------- bitwa: obraz ---------- */
const HIT = 0.22;                                    // po tylu sekundach pocisk dolatuje
function battle(A, cx) {
  const B = A.S.b; if (!B) return;
  const cam = A.cam, fx = A.fx, k = fx ? Math.min(1, A.fxT / fx.t) : 0, X = x => x * T, Y = y => y * T - cam + TOP, idle = p.idle(B) && !fx, u = A.me();
  const y0 = Math.max(0, cam / T | 0), y1 = Math.min(H - 1, (cam + BOT - TOP) / T | 0);
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) ground(cx, B, x, y, X(x), Y(y), A.t);
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) shade(cx, A.vis, x, y, X(x), Y(y));
  B.fire.forEach((f, i) => { const y = i / W | 0; if (f && y >= y0 - 1 && y <= y1 + 1) glow(cx, X(i % W), Y(y), A.t, i); });
  if (B.round > 0 && y1 > 16) rect(cx, 0, Y(17), 320, 1, '#5fc7b555');       // linia odwrotu
  // Zasięg ruchu: jaśniej za jedną akcję, żółto za dwie.
  if (idle && u && (A.mode === '' || A.mode === 'sus')) for (const [i, r] of A.reach) { if (!r.c) continue; rect(cx, X(i % W) + 2, Y(i / W | 0) + 2, 28, 28, r.c <= u.mob ? '#5fc7b52e' : '#f2b84b26'); }
  if (idle && u && A.mode === 'granat') { cx.strokeStyle = '#f2b84b66'; cx.lineWidth = 1; for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) if (p.far(u, { x, y }) <= p.THROW) cx.strokeRect(X(x) + 4, Y(y) + 4, 24, 24); }
  for (const s of B.spores) { rect(cx, X(s.x - 1), Y(s.y - 1), 96, 96, A.t * 3 % 2 < 1 ? '#b98fc94a' : '#b98fc932'); cx.strokeStyle = '#d9a8ee'; cx.lineWidth = 2; cx.strokeRect(X(s.x - 1) + 1, Y(s.y - 1) + 1, 94, 94); }
  for (const f of B.folk) if (!f.st) person(cx, X(f.x), Y(f.y), A.t);
  for (const r of B.rust) { text(cx, '?', X(r.x) + 16, Y(r.y) + 14 + Math.sin(A.t * 5 + r.x) * 2, C.gold, 14, 'center'); }
  if (idle && u && A.dest !== null && A.reach.has(A.dest)) {
    for (const [x, y] of p.route(A.reach, A.dest)) rect(cx, X(x) + 13, Y(y) + 13, 6, 6, C.text);
    const x = A.dest % W, y = A.dest / W | 0; cx.strokeStyle = C.text; cx.lineWidth = 2; cx.strokeRect(X(x) + 2, Y(y) + 2, 28, 28);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const c = p.coverAt(B, x + dx, y + dy); if (c) shield(cx, X(x) + 16 + dx * 16, Y(y) + 16 + dy * 16, c); }
  }
  for (const q of B.units) if (q.me && q.dead) body(A, cx, B, q, X(q.x), Y(q.y));
  for (const q of [...B.units].sort((a, b) => a.y - b.y)) unit(A, cx, B, q, X, Y, k, idle);
  B.fire.forEach((f, i) => { const y = i / W | 0; if (f && y >= y0 && y <= y1) flame(cx, X(i % W), Y(y), A.t, i); });
  sky(cx, B.w, A.t, TOP, BOT - TOP);
  if (idle && (A.mode === 'granat')) { const { x, y } = A.cur, ok = p.far(u, A.cur) <= p.THROW; cx.strokeStyle = ok ? C.gold : C.red; cx.lineWidth = 2; cx.strokeRect(X(x - 1) + 1, Y(y - 1) + 1, 94, 94); rect(cx, X(x) + 13, Y(y) + 13, 6, 6, ok ? C.gold : C.red); }
  if (idle && A.stick && A.mode !== 'granat' && !A.focus) { const { x, y } = A.cur, a = X(x), b = Y(y); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { rect(cx, a + i * 23, b + j * 29, 9, 3, C.text); rect(cx, a + i * 29, b + j * 23, 3, 9, C.text); } }
  if (idle && A.mode === 'cel') { const e = p.get(B, A.tgt), a = X(e.x) + 16, b = Y(e.y) + 15, r = 17 + Math.sin(A.t * 6) * 2; cx.strokeStyle = C.red; cx.lineWidth = 2; cx.beginPath(); cx.arc(a, b, r, 0, 7); cx.stroke(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) rect(cx, a + i * r - 2, b + j * r - 2, 4, 4, C.red); }
  if (fx) effect(cx, fx, A.fxT, X, Y);
  for (const f of A.floats) text(cx, f.s, f.x * T + 16, Y(f.y) - 2 - f.t * 22, f.c, f.big ? 14 : 11, 'center');
}
const falling = (A, B, q) => q.dead && ((A.fx?.k === 'dead' && A.fx.u === q.id) || B.q.some(o => o.fx?.k === 'dead' && o.fx.u === q.id));
// Powalony leży na boku. Liczba: ile tur zostało sanitariuszowi, żeby go podnieść.
function body(A, cx, B, q, x, y) {
  if (falling(A, B, q) || y < TOP - 34 || y > BOT) return;
  const n = p.medic(B) ? p.lies(B, q) : 0; rect(cx, x + 2, y + 25, 28, 4, '#0a0d1880');
  cx.save(); cx.translate(x + 30, y + 6); cx.rotate(Math.PI / 2); figure(cx, q.kind, 0, 0, 2, false, !n); cx.restore();
  if (n) { rect(cx, x + 20, y - 3, 12, 13, C.dark); text(cx, `${n}`, x + 26, y + 4, C.red, 11, 'center'); }
}
function unit(A, cx, B, q, X, Y, k, idle) {
  const fx = A.fx, dying = falling(A, B, q);
  if (q.dead && !dying) return;
  if (!q.me && !dying && !A.seen.has(q.id)) return;
  let x = X(q.x), y = Y(q.y); if (fx?.k === 'go' && fx.u === q.id) { x += (fx.fx - q.x) * T * (1 - k); y += (fx.fy - q.y) * T * (1 - k) - Math.abs(Math.sin(k * 3.1)) * 2; }
  if (y < TOP - 34 || y > BOT) return;
  if (fx?.k === 'dead' && fx.u === q.id) { if (k > 0.9) return; y += k * 8; }
  if (q.me && q.id === A.sel && idle) { const p2 = 1 + Math.sin(A.t * 5); rect(cx, x + 3 - p2, y + 26, 26 + p2 * 2, 4, C.gold); } else rect(cx, x + 5, y + 26, 22, 4, '#0a0d1880');
  const walk = fx?.k === 'go' && fx.u === q.id; figure(cx, q.kind, x + 4, y + 1, 2, !q.me, q.dead || (q.me && B.side === 'my' && q.acts < 1), walk || q.dead ? 0 : Math.sin(A.t * 2.6 + q.id * 1.7) * 0.7, walk ? 1 + (A.t * 8 & 1) : 0);
  if (B.t[p.ix(q.x, q.y)] === 'w' && !(fx?.k === 'go' && fx.u === q.id && k < 0.5)) stalks(cx, x, y, p.ix(q.x, q.y), A.t);
  const late = fx && (fx.k === 'shot' || fx.k === 'cut') && fx.hit && fx.x === q.x && fx.y === q.y && A.fxT < HIT, hp = Math.min(q.max, q.hp + (late ? fx.n : 0)), w = 26 / q.max;
  rect(cx, x + 2, y - 3, 28, 5, C.dark); rect(cx, x + 3, y - 2, w * hp, 3, q.me ? C.teal : C.red); for (let i = 1; i < q.max; i++) rect(cx, x + 3 + w * i, y - 2, 0.7, 3, C.dark);
  if (q.watch) { rect(cx, x + 21, y + 3, 10, 7, C.dark); rect(cx, x + 22, y + 4, 8, 5, q.me ? C.gold : C.red); rect(cx, x + 25, y + 5, 2, 3, C.dark); }
  if (!q.me && !q.on && !q.dead) text(cx, 'z', x + 27, y + 4 + Math.sin(A.t * 3) * 2, C.text, 10, 'center');
  if (q.me && p.hidden(B, q)) rect(cx, x + 1, y + 4, 4, 4, '#8fbf5a');
}
function effect(cx, fx, t, X, Y) {
  const k = t / fx.t, mid = v => v * T + 16;
  if (fx.k === 'shot' && t < HIT) {
    const h = t / HIT, off = fx.hit ? 0 : 12, ax = mid(fx.ax), ay = Y(fx.ay) + 14, bx = mid(fx.x) + off, by = Y(fx.y) + 12 - off, l = Math.max(0, h - 0.3);
    cx.strokeStyle = fx.me ? '#ffe9a8' : '#ff8fd0'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(ax + (bx - ax) * l, ay + (by - ay) * l); cx.lineTo(ax + (bx - ax) * h, ay + (by - ay) * h); cx.stroke();
  }
  if (fx.k === 'cut') { cx.strokeStyle = '#dfe8f0'; cx.lineWidth = 3; cx.beginPath(); cx.arc(mid(fx.x), Y(fx.y) + 14, 14, k * 5, k * 5 + 2); cx.stroke(); }
  if ((fx.k === 'shot' || fx.k === 'cut') && fx.hit && t > HIT) for (let i = 0; i < 7; i++) { const d = (t - HIT) * 60; rect(cx, mid(fx.x) + Math.cos(i * 0.9) * d - 2, Y(fx.y) + 14 + Math.sin(i * 0.9) * d - 2, 4, 4, fx.me ? '#c5dfa8' : '#ff9d8c'); }
  if (fx.k === 'throw') { const x = mid(fx.ax + (fx.x - fx.ax) * k), y = Y(fx.ay + (fx.y - fx.ay) * k) + 16 - Math.sin(k * 3.14) * 40; rect(cx, x - 4, y - 4, 8, 8, fx.foe ? '#d9a8ee' : '#8fbf5a'); }
  if (fx.k === 'blast') for (let i = 0; i < 26; i++) { const a = i * 2.4, d = (14 + i % 5 * 9) * Math.sqrt(k), s = 9 * (1 - k); rect(cx, mid(fx.x) + Math.cos(a) * d - s / 2, Y(fx.y) + 16 + Math.sin(a) * d - s / 2, s, s, fx.foe ? (i % 2 ? '#b98fc9' : '#f0dcff') : (i % 2 ? '#e0632c' : '#ffcf5a')); }
  if (fx.k === 'sow' || fx.k === 'saved' || fx.k === 'off' || fx.k === 'taken') { cx.strokeStyle = fx.k === 'sow' || fx.k === 'taken' ? C.red : C.teal; cx.lineWidth = 3; cx.beginPath(); cx.arc(mid(fx.x), Y(fx.y) + 16, 6 + k * 24, 0, 7); cx.stroke(); }
}
function battleOver(A, cx) {
  const B = A.S.b; if (!B) return;
  const u = A.me(), idle = p.idle(B) && !A.fx, K = KINDS[B.kind]; rect(cx, 0, 0, 320, TOP, C.panel);
  const goal = B.kind === 'siew' ? `siewnik: zostało tur ${B.left}` : B.kind === 'lud' ? `ludzie: ${B.saved} ocalonych, ${B.folk.filter(f => !f.st).length} czeka` : K.goal;
  text(cx, `t${B.round}`, 8, 12, C.dim, 10); fit(cx, B.w ? `${WEATHER[B.w].name} · ${goal}` : goal, 34, 12, 210, B.kind === 'siew' && B.left < 4 ? C.red : C.gold, 10);
  rect(cx, 0, BOT, 320, 400 - BOT, C.panel);
  if (A.fx?.k === 'turn') { rect(cx, 0, 160, 320, 40, '#0a0d18cc'); text(cx, A.fx.me ? `tura ${B.round}: wasz ruch` : 'ruch obcych', 160, 180, A.fx.me ? C.teal : C.red, 16, 'center'); }
  if (A.fx?.k === 'alarm') { rect(cx, 0, TOP, 320, 26, '#0a0d18cc'); fit(cx, `zauważeni: ${A.fx.names.map(n => FOES[n].name).join(', ')}`, 160, TOP + 13, 304, C.red, 12, 'center'); }
  if (!idle) { text(cx, B.end ? '' : B.side === 'my' ? '' : 'obcy się ruszają', 160, 376, C.dim, 11, 'center'); return; }
  if (A.say) { rect(cx, 0, TOP, 320, 20, '#0a0d18cc'); fit(cx, A.say, 160, TOP + 10, 308, C.text, 10, 'center'); }
  if (!u) return;
  if (A.mode === 'cel') {
    const e = p.get(B, A.tgt), c = p.cover(B, e, u); text(cx, `${e.name} ${e.hp}/${e.max}`, 8, BOT + 8, C.red, 10);
    fit(cx, !e.on ? 'zaskoczony: mocny cios' : ['odsłonięty: mocniejszy cios', 'za niską osłoną', 'za pełną osłoną'][c], 312, BOT + 8, 180, c && e.on ? C.dim : C.teal, 10, 'right'); return;
  }
  fit(cx, `${u.name}, ${CLS[u.kind].name}`, 8, BOT + 8, 150, C.text, 10); text(cx, `zdr. ${u.hp}/${u.max}`, 232, BOT + 8, C.teal, 10, 'right');
  text(cx, 'akcje', 284, BOT + 8, C.dim, 9, 'right'); pips(cx, 288, BOT + 4, 2, u.acts, 0, C.gold, 8);
}
