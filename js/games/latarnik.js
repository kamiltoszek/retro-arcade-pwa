// LATARNIK: statki płyną za snopem światła. Bez światła znosi je prąd, prosto na skały.
const W = 160, H = 200, LX = 80, LY = 170, SHORE = 158, PORT = 26;   // PORT: połowa szerokości wejścia
const SEA = [0.8, 1, 1.3], MAXA = 1.3, NARROW = 0.11, WIDE = 0.34, HORN = 11;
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
  help: 'statki płyną za światłem. omijaj skały, a piratów nie wpuszczaj do portu',
  pixel: [W, H], touch: 'aim', action: 'syrena',
  options: [{ key: 'sea', label: 'Morze', def: 1, values: [[0, 'spokój'], [1, 'fala'], [2, 'sztorm']] }],
  bestKey: o => String(o.sea),
  icon: ['#...........', '.##..##.....', '...#####....', '.##.####....', '#....##.....', '....####....', '....####....', '....#..#....', '...######...', '...#....#...', '..########..', '############'],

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
      ships.push({ kind, x, y: -6, vx: 0, vy: 10, lit: false }); left--;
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
        const d = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        spin = d ? toward(spin, d * 1.5, 6 * dt) : 0;
        ang = clamp(ang + spin * dt, -MAXA, MAXA);
        half = clamp(half + ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * 0.35 * dt, NARROW, WIDE);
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
        s.lit = Math.abs(off) < half + 0.02;
        let vx = current, vy = s.y < 12 ? 10 : 5 * k;
        if (s.lit) {
          const side = clamp(off * d * 1.6, -22, 22);
          vx = (dx / d * pull + dy / d * side) * q.v; vy = (dy / d * pull - dx / d * side) * q.v;
        }
        if (halt > 0) vx = vy = 0;
        for (const p of ships) {                            // statki trzymają odstęp
          const ex = s.x - p.x, ey = s.y - p.y, e = Math.hypot(ex, ey);
          if (p !== s && e < 11 && e > 0) { vx += ex / e * 10; vy += ey / e * 10; }
        }
        s.vx = toward(s.vx, vx, 60 * dt); s.vy = toward(s.vy, vy, 60 * dt);
        s.x = clamp(s.x + s.vx * dt, 5, W - 5); s.y = Math.max(-8, s.y + s.vy * dt);
        if (rocks.some(r => Math.hypot(r.x - s.x, r.y - s.y) < r.r + q.r - 1)) wreck(s);
        else if (s.y > SHORE - 4) { if (Math.abs(s.x - LX) < PORT) dock(s); else wreck(s); }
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
      for (const s of ships) {
        const q = KINDS[s.kind], x = Math.round(s.x), y = Math.round(s.y), b = q.r + 2;
        const bob = Math.sin(time * 4 + s.x) > 0 ? 1 : 0;
        cx.globalAlpha = s.lit ? 1 : 0.65;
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
