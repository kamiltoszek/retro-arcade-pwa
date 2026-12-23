// LATARNIK: snop światła nadaje statkom kurs. Po zgaszeniu płyną nim dalej, a za skałami same wpływają do portu.
const W = 160, H = 200, LX = 80, LY = 170, SHORE = 158, PORT = 26;   // PORT: połowa szerokości wejścia
const SEA = [0.8, 1, 1.3], MAXA = 1.3, NARROW = 0.11, WIDE = 0.34, HORN = 11;
const SAFE = 140, LANE = 147, TURN = 2.4, MAXH = 1.25;           // SAFE: linia za ostatnimi skałami, LANE: tor wzdłuż brzegu
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, t, d) => v + clamp(t - v, -d, d);
const KINDS = {
  kuter: { v: 1, r: 3, pts: 20, hull: '#e8643c', top: '#f7ecd0' },
  barka: { v: 0.72, r: 4, pts: 40, hull: '#4aa3a0', top: '#f7ecd0' },
  pirat: { v: 1.1, r: 3, pts: 30, hull: '#5b4a6b', top: '#c9354a' },
};

export default {
  id: 'latarnik', title: 'LATARNIK', tagline: 'prowadź statki',
  help: 'oświetl statek i przesuń snop, by nadać kurs. utrzyma go sam. piratów kieruj na skały',
  pixel: [W, H], touch: 'aim', action: 'syrena',
  options: [{ key: 'sea', label: 'Morze', def: 1, values: [[0, 'spokój'], [1, 'fala'], [2, 'sztorm']] }],
  bestKey: o => String(o.sea),
  icon: ['#...........', '.##..##.....', '...#####....', '.##.####....', '#....##.....', '....####....', '....####....', '....#..#....', '...######...', '...#....#...', '..########..', '############'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#0d2430', '3 0 10 5 #6b6137,4 5 8 2 #d9743c,5 7 6 2 #ffe9a3,4 9 8 7 #f7ecd0,4 11 8 2 #d9743c', 'światło: statek w snopie płynie za nim'],
    ['#0d2430', '3 10 10 2 #e8643c,4 12 8 2 #e8643c,8 3 1 7 #c8b393,9 4 4 4 #f7ecd0,4 6 4 4 #f7ecd0', 'kuter: 20 punktów w porcie'],
    ['#0d2430', '2 9 12 2 #4aa3a0,3 11 10 2 #4aa3a0,4 6 3 3 #f7ecd0,8 7 5 2 #d9a441', 'barka: wolniejsza, 40 punktów'],
    ['#0d2430', '3 10 10 2 #5b4a6b,4 12 8 2 #5b4a6b,8 3 1 7 #c8b393,9 4 4 4 #c9354a,4 6 4 4 #c9354a', 'pirat: rozbij go o skały, nie wpuść do portu'],
    ['#0d2430', '5 3 6 2 #b9a48c,3 5 10 3 #b9a48c,2 8 12 4 #806c62,1 11 14 2 #d6ecec', 'skała: rozbija każdy statek'],
    ['#0d2430', '2 4 2 2 #bfe3dc,7 4 2 2 #bfe3dc,12 4 2 2 #bfe3dc,2 10 2 2 #ff6f5a,7 10 2 2 #ff6f5a,12 10 2 2 #ff6f5a', 'kropki: kurs. czerwone: płynie na skałę'],
    ['#0a1116', '1 6 14 5 #f7ecd0,2 7 12 3 #0a1116,2 7 12 3 #ffd257', 'syrena (A): zatrzymuje statki. pasek musi być pełny'],
  ],

  create(api) {
    const o = api.options;
    let ang, half, spin, rocks, ships, sparks, night, left, spawnIn, lives, score, horn, halt, ring, wasA, dawn, time, current, dead;

    const add = n => { score += n; api.score(score); };
    // Między krawędziami skał zostaje co najmniej 19 px, więc każdy układ da się przepłynąć.
    function newRocks() {
      rocks = [];
      const n = Math.min(12, 5 + night);
      for (let i = 0; i < 400 && rocks.length < n; i++) {
        const q = { x: rnd(8, W - 8), y: rnd(38, 128), r: rnd(4, 7.5), s: Math.random() };
        if (rocks.every(p => Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r + 19)) rocks.push(q);
      }
    }
    function newNight() { night++; newRocks(); left = 5 + night * 2; spawnIn = 0.5; dawn = 0; }
    function reset() {
      ang = 0; half = 0.2; spin = 0; ships = []; sparks = []; night = 0; lives = 3; score = 0;
      horn = 1; halt = 0; ring = 9; wasA = false; time = 0; current = 0; dead = false; newNight();
    }
    function spawn() {
      const k = Math.random(), kind = night > 1 && k < 0.2 ? 'pirat' : k < 0.45 ? 'barka' : 'kuter';
      let x = rnd(16, W - 16);
      for (let i = 0; i < 8 && ships.some(s => s.y < 25 && Math.abs(s.x - x) < 24); i++) x = rnd(16, W - 16);
      ships.push({ kind, x, y: -6, h: clamp((LX - x) / 160, -0.4, 0.4), v: 10, lit: false, home: false }); left--;
    }
    function burst(x, y, c, n = 14) {
      for (let i = 0; i < n; i++) sparks.push({ x, y, vx: rnd(-35, 35), vy: rnd(-35, 35), t: rnd(0.3, 0.7), c });
    }
    function loseLife() { api.buzz('hurt'); if (--lives <= 0 && !dead) { dead = true; api.over(); } }
    function wreck(s) {
      s.gone = true; burst(s.x, s.y, KINDS[s.kind].hull); api.beep(170, 45, 380, 'sawtooth');
      if (s.kind === 'pirat') { add(KINDS.pirat.pts); api.buzz('hit'); } else loseLife();
    }
    function dock(s) {
      s.gone = true;
      if (s.kind === 'pirat') { burst(s.x, s.y, '#c9354a', 20); api.beep(300, 90, 450, 'square', 0.06); loseLife(); return; }
      add(KINDS[s.kind].pts); burst(s.x, s.y, '#ffe9a3', 8); api.buzz('pick'); api.beep(520, 1040, 150, 'triangle', 0.09);
    }

    function update(dt, input) {
      time += dt; ring += dt; halt -= dt; horn = Math.min(1, horn + dt / HORN);
      if (input.point) {
        const dx = input.point.x * W - LX, dy = LY - input.point.y * H;
        ang = toward(ang, clamp(Math.atan2(dx, Math.max(dy, 1)), -MAXA, MAXA), 3 * dt);
        half = toward(half, clamp(WIDE - (Math.hypot(dx, dy) - 45) / 95 * (WIDE - NARROW), NARROW, WIDE), 0.5 * dt);
        spin = 0;
      } else {
        const d = input.x;
        spin = d ? toward(spin, d * 1.5, 6 * dt) : 0;
        ang = clamp(ang + spin * dt, -MAXA, MAXA);
        half = clamp(half + input.y * 0.35 * dt, NARROW, WIDE);
      }
      if (input.action && !wasA && horn >= 1) { horn = 0; halt = 2.5; ring = 0; api.buzz('place'); api.beep(130, 110, 700, 'sawtooth', 0.07); }
      wasA = !!input.action;

      const k = SEA[o.sea];
      current = Math.sin(time * 0.23) * 5 * k;
      if (left > 0 && (spawnIn -= dt) <= 0) { spawn(); spawnIn = Math.max(2.4, rnd(5, 7) - night * 0.3) / k; }
      // Wąski snop prowadzi szybciej, szeroki obejmie więcej statków.
      const pull = 25 - (half - NARROW) / (WIDE - NARROW) * 11;
      for (const s of ships) {
        const q = KINDS[s.kind], dx = LX - s.x, dy = LY - s.y, d = Math.hypot(dx, dy) || 1;
        const off = ang - Math.atan2(-dx, Math.max(dy, 1));
        if (!s.home && s.y > SAFE) { s.home = true; api.beep(660, 880, 90, 'triangle', 0.05); }
        s.lit = !s.home && Math.abs(off) < half + 0.02;
        // h: kurs, 0 to prosto w dół. Światło skręca statek za snopem, bez światła kurs się nie zmienia.
        let want = s.h, v = 9 * k * q.v;
        if (s.home) {
          const inside = Math.abs(dx) < PORT - 9;
          want = inside ? Math.atan2(clamp(dx, -6, 6), 14) : Math.atan2(Math.sign(dx) * 20, LANE - s.y);
          v = 18;
        } else if (s.lit) {
          const side = clamp(off * d * 2.4, -42, 42);
          want = Math.atan2(dx / d * pull + dy / d * side, dy / d * pull - dx / d * side);
          v = pull * q.v;
        } else if ((s.x < 9 && s.h < 0) || (s.x > W - 9 && s.h > 0)) want = s.x < W / 2 ? 0.25 : -0.25;   // od krawędzi mapy zawraca
        if (!s.home) want = clamp(want, -MAXH, MAXH);
        s.h = toward(s.h, want, (s.home ? 5 : TURN) * dt);
        s.v = toward(s.v, halt > 0 ? 0 : v, 45 * dt);
        let mx = Math.sin(s.h) * s.v, my = Math.cos(s.h) * s.v;
        if (halt <= 0) for (const p of ships) {             // statki trzymają odstęp
          const ex = s.x - p.x, ey = s.y - p.y, e = Math.hypot(ex, ey);
          if (p !== s && e < 11 && e > 0) { mx += ex / e * 7; my += ey / e * 7; }
        }
        s.x = clamp(s.x + mx * dt, 5, W - 5); s.y = Math.max(-8, s.y + my * dt);
        if (s.home) {
          if (Math.abs(s.x - LX) > PORT - 8) s.y = Math.min(s.y, LANE + 2);
          if (s.y > SHORE - 4) dock(s);
        } else if (rocks.some(r => Math.hypot(r.x - s.x, r.y - s.y) < r.r + q.r - 1)) wreck(s);
        if (dead) return;
      }
      ships = ships.filter(s => !s.gone);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; }
      sparks = sparks.filter(s => s.t > 0);
      if (!left && !ships.length) {
        if (!dawn) { add(25 * night); api.beep(440, 1320, 400, 'triangle', 0.08); api.buzz('level'); }
        if ((dawn += dt) > 2.4) newNight();
      }
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      px(0, 0, W, H, '#0d2430');
      for (let i = 0; i < 46; i++) {
        const y = (i * 37) % 156, x = ((i * 53 + time * (current * 0.6 + 3)) % 170 + 170) % 170 - 8;
        px(x, y + Math.sin(time + i) * 1.5, 5 + i % 4, 1, '#1a3f4c');
      }
      for (let y = 0; y < LY; y += 4) for (let x = 0; x < W; x += 4) {
        const e = Math.abs(Math.atan2(x + 2 - LX, LY - y - 2) - ang);
        if (e < half) { cx.fillStyle = e < half * 0.6 ? 'rgba(255,226,140,.34)' : 'rgba(255,226,140,.18)'; cx.fillRect(x, y, 4, 4); }
      }
      for (const r of rocks) {
        const lit = Math.abs(Math.atan2(r.x - LX, LY - r.y) - ang) < half + 0.04, q = Math.round(r.r);
        const f = q + 1 + (Math.sin(time * 2 + r.s * 9) > 0 ? 1 : 0);
        px(r.x - f, r.y + q - 3, f * 2, 3, lit ? '#d6ecec' : '#3f6b78');
        for (let j = -q; j < q; j++) { const w = Math.round(Math.sqrt(q * q - j * j) * (0.75 + 0.25 * Math.sin(j * 2 + r.s * 9))); px(r.x - w, r.y + j, w * 2, 1, lit ? (j < -q / 3 ? '#b9a48c' : '#806c62') : (j < -q / 3 ? '#4b5661' : '#333d49')); }
      }
      // Kropki pokazują kurs, czerwone ostrzegają przed skałą.
      for (const s of ships) if (!s.home && s.y > 4) {
        const q = KINDS[s.kind], sx = Math.sin(s.h), sy = Math.cos(s.h);
        let hit = false;
        for (let i = 9; i <= 45 && !hit; i += 3) hit = rocks.some(r => Math.hypot(r.x - s.x - sx * i, r.y - s.y - sy * i) < r.r + q.r - 1);
        for (let i = 10; i <= 34; i += 6) px(s.x + sx * i, s.y + sy * i, i < 20 ? 2 : 1, i < 20 ? 2 : 1, hit ? '#ff6f5a' : '#bfe3dc');
      }
      for (const s of ships) {
        const q = KINDS[s.kind], x = Math.round(s.x), y = Math.round(s.y), b = q.r + 2;
        const bob = Math.sin(time * 4 + s.x) > 0 ? 1 : 0;
        cx.globalAlpha = s.lit || s.home ? 1 : 0.65;
        px(x - b, y + bob, b * 2, 2, q.hull); px(x - b + 1, y + 2 + bob, b * 2 - 2, 2, q.hull);
        if (s.kind === 'barka') { px(x - 4, y - 3 + bob, 3, 3, q.top); px(x, y - 2 + bob, 5, 2, '#d9a441'); }
        else { px(x, y - 6 + bob, 1, 6, '#c8b393'); px(x + 1, y - 5 + bob, 3, 3, q.top); px(x - 3, y - 3 + bob, 3, 3, q.top); }
        cx.globalAlpha = 1;
        if (time % 1 < 0.6) px(x - b, y - 1 + bob, 1, 1, s.kind === 'pirat' ? '#ff5a6a' : '#fff3c4');
        if (halt > 0) px(x - 1, y - 10, 2, 2, '#fff3c4');
      }
      for (const s of sparks) px(s.x, s.y, 2, 2, s.c);
      if (ring < 1.2) for (let i = 0; i < 40; i++) { const g = i / 40 * Math.PI * 2, d = ring * 150; if (Math.sin(g) < 0.05) px(LX + Math.cos(g) * d, LY + Math.sin(g) * d, 2, 2, '#d6ecec'); }
      // brzeg z falochronami i latarnia
      for (const [a, w] of [[0, LX - PORT], [LX + PORT, W - LX - PORT]]) { px(a, SHORE, w, 28, '#2b3a33'); px(a, SHORE, w, 2, '#7d8f6c'); }
      for (let i = 0; i < 9; i++) { px((i * 29) % 50, SHORE + 5 + i * 7 % 20, 3, 2, '#3c4e41'); px(LX + PORT + 3 + (i * 23) % 48, SHORE + 4 + i * 11 % 20, 3, 2, '#3c4e41'); }
      px(LX - PORT - 3, SHORE - 5, 5, 8, '#8b8378'); px(LX + PORT - 2, SHORE - 5, 5, 8, '#8b8378');
      px(LX - PORT - 2, SHORE - 7, 3, 2, '#ff6f5a'); px(LX + PORT - 1, SHORE - 7, 3, 2, '#7be08a');
      px(LX - 12, 180, 24, 6, '#6b6259'); px(LX - 5, 173, 10, 8, '#f7ecd0'); px(LX - 5, 176, 10, 2, '#d9743c');
      px(LX - 6, 172, 12, 1, '#3a3036'); px(LX - 3, 167, 6, 5, '#ffe9a3'); px(LX - 4, 165, 8, 2, '#d9743c');
      if (dawn) { cx.fillStyle = `rgba(255,170,110,${Math.min(0.35, dawn * 0.3)})`; cx.fillRect(0, 0, W, 186); }
      px(0, 186, W, 14, '#0a1116');
      for (let i = 0; i < lives; i++) { px(6 + i * 11, 189, 8, 8, '#f7ecd0'); px(8 + i * 11, 191, 4, 4, '#0a1116'); px(9 + i * 11, 189, 2, 2, '#e8643c'); px(9 + i * 11, 195, 2, 2, '#e8643c'); }
      px(46, 190, 44, 6, '#f7ecd0'); px(47, 191, 42, 4, '#0a1116'); px(47, 191, Math.floor(horn * 42), 4, horn >= 1 ? '#ffd257' : '#7a6a3a');
      for (let i = 0; i < Math.min(left, 14); i++) px(98 + (i % 7) * 8, i < 7 ? 189 : 194, 6, 3, '#4aa3a0');
    }
    return { reset, update, draw };
  },
};
