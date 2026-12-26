// GŁĘBINA: symulator okrętu podwodnego. Tu są sterowanie, port, dźwięki i zapis; patrol liczy glebina/morze.js.
import { newSea, quota, pora, PORY, PERI, clamp, turn, far } from './glebina/morze.js';
import { painter, FOV } from './glebina/widoki.js';

const FULL = 'cała', QUIET = 'cicho', WAIT = 40, CHANCES = 3, MAXT = 14;
const UPS = {
  sruby: ['cichsze śruby', 'eskorta słyszy cię z mniejszej odległości'], kadlub: ['mocniejszy kadłub', 'głębiej o 15 m i mniej szkód od bomb'],
  bateria: ['większa bateria', 'prąd schodzi o jedną trzecią wolniej'], hydrofon: ['lepszy hydrofon', 'słyszysz dalej i dokładniej'],
  wyrzutnie: ['szybsze wyrzutnie', 'ładowanie torped krótsze o jedną trzecią'], wabik: ['więcej wabików', 'dwa dodatkowe na każdy patrol'],
};

export default {
  id: 'glebina', title: 'GŁĘBINA', tagline: 'okręt podwodny',
  help: 'znajdź konwój peryskopem, traf torpedą i ucieknij przed bombami. na mapie góra i dół to głębokość',
  touch: 'analog', action: 'użyj', more: ['widok', FULL], saves: 1,
  options: [{ key: 'foe', label: 'Eskorta', def: 1, values: [[0, 'rezerwa'], [1, 'zawodowcy'], [2, 'asy']] }],
  bestKey: o => String(o.foe),
  icon: ['.....###....', '.....#......', '.....#......', '....###.....', '....###.....', '.#########..', '############', '############', '.#########..', '............', '##..##..##..', '..##..##..##'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w grze.
  legend: [
    ['#a3cbd6', '0 9 16 7 #3a7688,2 7 12 3 #39434d,6 4 3 3 #8d8f86,7 1 1 3 #39434d,8 0 1 16 #10212b,11 4 3 1 #f2b84b,12 5 1 1 #f2b84b', 'peryskop: namierz statek, potem krzyż na znacznik i A'],
    ['#0c222c', '6 7 5 3 #5fc7b5,11 8 2 1 #5fc7b5,3 2 1 1 #2f6a68,12 2 1 1 #2f6a68,3 13 1 1 #2f6a68,12 13 1 1 #2f6a68,8 1 1 1 #2f6a68,8 14 1 1 #2f6a68', 'mapa: ty. w tym kręgu eskorta cię słyszy'],
    ['#0c222c', '1 3 7 3 #f2b84b,8 4 1 1 #f2b84b,7 11 7 1 #ff6b57,12 10 2 3 #ff6b57', 'konwój. czerwony niszczyciel poluje na ciebie'],
    ['#153c50', '0 0 16 3 #a3cbd6,0 3 16 1 #cfe6df,4 6 2 3 #ffd27a,10 8 2 3 #ffd27a,3 12 9 2 #9fb0a6,6 10 3 2 #9fb0a6', 'bomby toną powoli: skręć i zmień głębokość'],
    ['#0e2a3b', '0 5 3 1 #58a6a4,5 5 3 1 #58a6a4,10 5 3 1 #58a6a4,15 5 1 1 #58a6a4,3 9 9 2 #9fb0a6,6 7 3 2 #9fb0a6,0 14 16 1 #a8433f', 'pod warstwą sonar gubi. czerwona linia: zgniecie'],
    ['#153c50', '3 3 2 2 #cfe6df,7 1 2 2 #cfe6df,11 4 2 2 #cfe6df,5 7 2 2 #cfe6df,9 9 2 2 #cfe6df,7 13 2 2 #cfe6df', 'A na mapie: wabik z bąbli myli sonar'],
    ['#050b10', '1 5 14 6 #1a2c34,2 6 7 4 #f2b84b', 'prąd: ładuje się cicho na peryskopowej'],
  ],

  create(api) {
    let S, R, V, scr, was, note, noteT, items, sel, left, endT, art, stepY, drawT, screw, label, rising;
    const paint = () => art ??= painter();
    const say = (a, b = '', c = '#f2b84b', t = 2.2) => { note = [a, b, c]; noteT = t; };
    const add = n => { S.pts += Math.round(n); api.score(S.pts); };
    const speed = () => { const k = R?.me.fast ? QUIET : FULL; if (k !== label) api.label(1, label = k); };   // podpis mówi, na co przycisk zmieni obroty

    function reset() { S = { n: 0, hull: 100, torps: 8, up: {}, fails: 0, pts: 0 }; api.score(0); sail(); }
    function sail() {
      R = newSea({ foe: api.options.foe, n: S.n, hull: S.hull, torps: S.torps, up: S.up, on });
      V = { on: false, a: R.me.a, zoom: 0, target: null, dwell: 0, next: null };
      scr = 'sea'; was = { a: true, b: true, c: true }; endT = 0; stepY = 0; drawT = 0; screw = 0; rising = false; speed();
      say(`patrol ${S.n + 1}: ${PORY[R.kind].name}`, `zatop ${R.need === 1 ? 'jeden statek' : `statki: ${R.need}`} i ujdź eskorcie`, '#5fc7b5', 3.2);
    }
    function dock() {
      scr = 'port'; R = null; sel = 0; left = WAIT; was = { a: true, b: true, c: true }; stepY = 1; note = null;
      items = [
        { k: 'fix', t: 'naprawa', d: 'kadłub +45%' }, { k: 'torp', t: 'torpedy', d: 'cztery dodatkowe torpedy' },
        S.offer ? { k: S.offer, t: UPS[S.offer][0], d: UPS[S.offer][1] } : { k: 'rest', t: 'odpoczynek', d: 'kadłub +20% i dwie torpedy' },
      ];
      speed();
    }
    function resume() {
      const d = api.load(), num = v => Number.isFinite(v);
      if (!d || ![d.n, d.hull, d.torps, d.pts, d.fails].every(num) || !d.last || !d.up || !(d.hull > 0) || d.fails >= CHANCES || d.offer && !UPS[d.offer]) return false;
      S = d; dock(); api.score(S.pts); return true;
    }
    function choose() {
      const k = items[sel].k;
      if (k === 'fix') S.hull = Math.min(100, S.hull + 45); else if (k === 'torp') S.torps = Math.min(MAXT, S.torps + 4);
      else if (k === 'rest') { S.hull = Math.min(100, S.hull + 20); S.torps = Math.min(MAXT, S.torps + 2); } else S.up[k] = 1;
      api.beep(440, 880, 200, 'triangle', 0.07); api.buzz('place'); sail();
    }
    function settle() {                                                    // po patrolu: premia albo porażka, potem port i zapis
      if (R.end.dead) { api.over(); return; }
      const ok = R.end.ok, bonus = ok ? Math.round(50 + R.me.hull / 2 + S.n * 20) : 0; add(bonus);
      if (!ok && ++S.fails >= CHANCES) { api.over(); return; }
      S.last = { ok, sunk: R.sunk, bonus, left: CHANCES - S.fails }; S.n++; S.hull = R.me.hull; S.torps = clamp(R.stock + 4, 3 + quota(S.n) * 2, MAXT);
      const free = Object.keys(UPS).filter(k => !S.up[k]); S.offer = free.length ? free[Math.random() * free.length | 0] : '';
      S.next = `${PORY[pora(S.n)].name}, cel ${quota(S.n)}`;
      dock(); api.save(S);
    }

    /* ---------- zdarzenia patrolu ---------- */
    const vol = (p, r = 500) => clamp(1 - far(p, R.me) / r, 0, 1);
    function on(what, d) {
      if (what === 'fire') { api.beep(180, 420, 260, 'triangle', 0.08); api.buzz('hit'); }
      else if (what === 'hit') { api.beep(150, 35, 900, 'sawtooth', 0.1); api.buzz('level'); if (d.hp > 0) say('trafiony', `${d.name} jeszcze płynie`); }
      else if (what === 'sunk') { add(d.pts); say(`${d.name} tonie`, d.k === 'eskorta' ? `+${d.pts}` : R.sunk >= R.need ? 'rozkaz wykonany. teraz ucieknij' : `+${d.pts}`, '#5fc7b5', 2.6); }
      else if (what === 'miss') api.beep(220, 160, 160, 'triangle', 0.04);
      else if (what === 'spotted') { say('dostrzegli peryskop', 'mapa, w dół i skręć', '#ff6b57'); api.buzz('warn'); api.beep(700, 500, 260, 'square', 0.05); }
      else if (what === 'heard') { say('usłyszeli śruby', 'zwolnij i zejdź głębiej', '#ff6b57'); api.buzz('warn'); api.beep(700, 500, 260, 'square', 0.05); }
      else if (what === 'ping') { const v = vol(d, 700) * 0.05; if (v > 0.003) api.beep(1480, 1400, 260, 'sine', v); }
      else if (what === 'echo') api.beep(1900, 1850, 120, 'sine', 0.045);
      else if (what === 'splash') { const v = vol(d, 300) * 0.05; if (v > 0.003) api.beep(500, 150, 120, 'triangle', v); }
      else if (what === 'drop') { if (far(d, R.me) < 260) { if (V.on) say('bomby w wodzie', 'mapa, w dół i skręć', '#ff6b57', 1.6); api.buzz('warn'); } }
      else if (what === 'boom') { const v = vol(d, 420) * 0.12; if (v > 0.004) api.beep(110, 28, 700, 'sawtooth', v); }
      else if (what === 'hurt') { if (d > 1) api.buzz('hurt'); }
      else if (what === 'ram') say('taranują', 'jesteś za płytko', '#ff6b57');
      else if (what === 'lost') { if (!R.hunters().some(e => e !== d)) { say('zgubili cię', '', '#5fc7b5', 1.8); api.beep(500, 760, 260, 'triangle', 0.05); } }
      else if (what === 'lure') { api.beep(900, 300, 300, 'triangle', 0.05); api.buzz('pick'); }
      else if (what === 'dead') { endT = 2.4; say('okręt zatonął', '', '#ff6b57', 9); api.beep(200, 30, 1500, 'sawtooth', 0.09); }
      else if (what === 'end') { endT = 1.8; say(d.ok ? 'morze czyste' : 'konwój uciekł', d.ok ? 'wracamy do portu' : '', d.ok ? '#5fc7b5' : '#ff6b57', 9); api.beep(...(d.ok ? [440, 1100, 400] : [300, 120, 400]), 'triangle', 0.07); }
    }

    /* ---------- sterowanie ---------- */
    // Peryskop zawsze otwiera się w stronę dziobu.
    function show(v) { V.on = v; R.me.scope = v; rising = false; if (v) { V.a = R.me.a; V.dwell = 0; api.beep(300, 500, 160, 'triangle', 0.05); } else { V.target = null; api.beep(500, 300, 120, 'triangle', 0.05); } }
    // Statek pod krzyżem staje się celem, ale samo przejechanie po innym nie zmienia już wybranego.
    function track(dt) {
      const me = R.me; let best = null, gap = 0.07;
      for (const s of R.ships) if (s.hp > 0 && R.see(s)) { const d = far(s, me), g = Math.abs(turn(Math.atan2(s.y - me.y, s.x - me.x) - V.a)) - s.len / 2 / Math.max(d, 20); if (g < gap) { gap = g; best = s; } }
      const t = V.target;
      if (t && (t.hp <= 0 || !R.see(t) || Math.abs(turn(Math.atan2(t.y - me.y, t.x - me.x) - V.a)) > 0.55)) V.target = null;
      if (best !== V.next) { V.next = best; V.dwell = 0; } V.dwell += dt;
      if (best && best !== V.target && (!V.target || gap < 0 && V.dwell > 0.7)) { V.target = best; api.beep(620, 660, 40, 'square', 0.03); }
      if (V.target) { const p = V.target.plot; V.target.plot += dt; if (p < R.F.plot && V.target.plot >= R.F.plot) { api.beep(880, 1100, 90, 'triangle', 0.05); api.buzz('tap'); } }
    }
    function update(dt, input) {
      const A = !!input.action, B = !!input.b, C = !!input.c, hitA = A && !was.a, hitB = B && !was.b, hitC = C && !was.c, x = input.x, y = input.y;
      was = { a: A, b: B, c: C }; if ((noteT -= dt) <= 0) note = null;
      const step = Math.abs(y) > 0.5 && Math.abs(y) > Math.abs(x) ? Math.sign(y) : Math.abs(y) < 0.25 ? 0 : stepY, moved = step && step !== stepY ? step : 0; stepY = step;
      if (scr === 'port') {
        if (moved) { sel = (sel + moved + items.length) % items.length; api.beep(300, 340, 25, 'square', 0.03); }
        if (hitA || (left -= dt) <= 0) choose();
        return;
      }
      drawT += dt;
      if (R.end) { if ((endT -= dt) <= 0) settle(); return; }
      const me = R.me;
      if (hitC) { if (me.bat <= 0) say('brak prądu', 'poczekaj na peryskopowej'); else { me.fast = !me.fast; api.beep(me.fast ? 140 : 240, me.fast ? 240 : 140, 160, 'square', 0.04); } }
      if (hitB) {
        if (V.on) show(false);
        else if (me.z <= PERI + 4) show(true);
        else { rising = true; me.want = PERI; say('idziemy na peryskopową', 'peryskop otworzy się sam', '#5fc7b5', 1.8); }
      }
      let rudder = 0, dive = 0;
      if (V.on) {
        V.a = turn(V.a + x * FOV[V.zoom] * 1.15 * dt); if (moved) V.zoom = moved < 0 ? 1 : 0;
        track(dt);
        if (hitA) { const no = R.fire(V.a); if (no) { api.beep(180, 120, 90, 'square', 0.04); say(no === 'empty' ? 'brak torped' : no === 'load' ? 'wyrzutnie się ładują' : 'za głęboko'); } }
      } else {
        rudder = x; if (Math.abs(y) > 0.3 && Math.abs(y) > Math.abs(x) * 0.7) dive = y;   // skręt z lekkim odchyleniem nie zmienia głębokości
        if (dive > 0) rising = false;
        if (rising && me.z <= PERI + 1) show(true);
        if (hitA && !R.lure()) { api.beep(180, 120, 90, 'square', 0.04); say('brak wabików'); }
      }
      R.update(dt, { rudder, dive });
      if (me.bat <= 0) me.fast = false;
      speed();
      // Śruby najbliższego łowcy słychać tym częściej, im jest bliżej.
      const h = Math.min(...R.hunters().map(e => far(e, me)), 999);
      if (h < 300 && (screw -= dt) <= 0) { screw = 0.16 + h / 500; api.beep(95, 60, 60, 'square', 0.05 * (1 - h / 300)); }
      if (me.z > R.safe() && Math.random() < dt * 1.5) api.beep(130, 70, 350, 'sawtooth', 0.03);
    }
    function draw(cx, w) {
      const dt = Math.min(drawT, 0.1); drawT = 0;
      cx.save(); cx.scale(w / 320, w / 320); cx.fillStyle = '#050b10'; cx.fillRect(0, 0, 320, 404);
      if (scr === 'port') paint().port(cx, S, items, sel, left); else paint().round(cx, R, V, S, note, dt);
      cx.restore();
    }
    return { reset, update, draw, resume, optionChanged: reset };
  },
};
