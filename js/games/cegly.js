// CEGŁY: odbijaj piłkę, rozbijaj mur, łap spadające bonusy. Bomby wysadzają sąsiednie cegły.
import { digits } from '../px.js';
const W = 160, H = 200, COLS = 10, BW = 16, BH = 8, TOP = 26, PY = 184, R = 2;
const PACE = [80, 100, 124];
const HUES = ['#e8643c', '#f0a33c', '#e8d25a', '#6fbf6a', '#4aa3c8', '#9a78c8'];
const GIFTS = { wide: '#6fbf6a', multi: '#4aa3c8', slow: '#e8d25a', pierce: '#e8643c', life: '#ef7fb2' };
// 1 zwykła, 2 twarda (dwa trafienia), * bomba, # stal
const WALLS = [
  ['1111111111', '1111111111', '11*1111*11', '1111111111'],
  ['1........1', '11......11', '111.**.111', '1111111111', '2222222222'],
  ['.11.11.11.', '.11.11.11.', '.2*.2*.2*.', '.11.11.11.', '.11.11.11.'],
  ['....11....', '...1221...', '..12**21..', '.12211221.', '1111111111', '#..#..#..#'],
  ['1212121212', '2121212121', '..........', '1*1*11*1*1', '..........', '2222222222'],
  ['#11111111#', '#12222221#', '#12*11*21#', '#12111121#', '#11111111#'],
  ['1.1.1.1.1.', '.2.2.2.2.2', '1.*.1.*.1.', '.2.2.2.2.2', '1.1.1.1.1.', '.#..##..#.'],
  ['2222222222', '2111111112', '21*1111*12', '2111##1112', '2111111112', '2222222222'],
];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default {
  id: 'cegly', title: 'CEGŁY', tagline: 'rozbij mur',
  help: 'odbijaj piłkę paletką i łap bonusy. brzeg paletki odbija mocniej w bok',
  pixel: [W, H], touch: 'drag', dirs: 'x', action: 'wypuść',
  options: [{ key: 'pace', label: 'Piłka', def: 1, values: [[0, 'wolna'], [1, 'żwawa'], [2, 'szybka']] }],
  bestKey: o => String(o.pace),
  icon: ['###.####.###', '###.####.###', '............', '#.####.####.', '#.####.####.', '............', '......##....', '......##....', '............', '............', '...######...', '...######...'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#1a1f33', '1 9 14 4 #f4efe2,1 9 3 4 #e8643c,12 9 3 4 #e8643c,7 5 3 3 #fff1a8', 'paletka i piłka. A wypuszcza piłkę'],
    ['#1a1f33', '1 1 14 6 #e8643c,1 1 14 1 #ffffff,1 9 14 6 #8b93a8,1 9 14 1 #d5dbe8', 'cegła: 1 trafienie, szara: 2 trafienia'],
    ['#1a1f33', '1 4 14 8 #3a3036,6 5 4 6 #ff6f5a,7 6 2 2 #fff1a8', 'bomba: wysadza cegły dookoła'],
    ['#1a1f33', '1 4 14 8 #4a5266,2 5 2 2 #8b93a8,12 5 2 2 #8b93a8,2 9 2 2 #8b93a8,12 9 2 2 #8b93a8', 'stal: nie do rozbicia'],
    ['#1a1f33', '1 1 14 6 #6fbf6a,4 3 8 2 #1a1f33,1 9 14 6 #4aa3c8,3 11 2 2 #1a1f33,7 11 2 2 #1a1f33,11 11 2 2 #1a1f33', 'zielony: szersza paletka, niebieski: 3 piłki'],
    ['#1a1f33', '1 1 14 6 #e8d25a,5 3 2 2 #1a1f33,9 3 2 2 #1a1f33,1 9 14 6 #e8643c,7 10 2 4 #1a1f33', 'żółty: zwalnia, czerwony: piłka przebija mur'],
    ['#1a1f33', '1 4 14 8 #ef7fb2,7 5 2 6 #1a1f33,5 7 6 2 #1a1f33', 'różowy: dodatkowe życie'],
  ],

  create(api) {
    const o = api.options;
    let x, half, wide, balls, bricks, gifts, sparks, level, lives, score, wasA, pierce, slow, calm, breakT, time, dead;

    const add = n => { score += n; api.score(score); };
    const serve = () => { balls = [{ x, y: PY - 3, vx: 0, vy: 0, held: true }]; };
    function build() {
      const wall = WALLS[level % WALLS.length], lap = Math.floor(level / WALLS.length);
      bricks = new Map();
      wall.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        const hard = ch === '2' || (ch === '1' && Math.random() < lap * 0.25);
        bricks.set(r * COLS + c, { c, r, k: ch === '#' ? 'steel' : ch === '*' ? 'bomb' : hard ? 'hard' : 'soft', hp: hard ? 2 : 1 });
      }));
      gifts = []; pierce = slow = wide = calm = 0; serve();
    }
    function reset() {
      x = W / 2; half = 13; level = 0; lives = 3; score = 0; sparks = []; wasA = true; breakT = 0; time = 0; dead = false; build();
    }
    const speed = () => (PACE[o.pace] + Math.min(level, 12) * 3) * (slow > 0 ? 0.65 : 1);
    function aim(b, a) { b.vx = Math.sin(a); b.vy = -Math.cos(a); }
    function burst(a, b, c, n = 6) { for (let i = 0; i < n; i++) sparks.push({ x: a, y: b, vx: rnd(-40, 40), vy: rnd(-40, 30), t: rnd(0.2, 0.45), c }); }

    function smash(q, chain) {
      if (!bricks.has(q.r * COLS + q.c) || (q.k === 'steel' && !chain)) { api.beep(1500, 1300, 30, 'square', 0.02); return; }
      calm = 0;
      if (!chain && pierce <= 0 && --q.hp > 0) { api.beep(420, 380, 40, 'square', 0.03); add(5); return; }
      bricks.delete(q.r * COLS + q.c);
      const cx = q.c * BW + 8, cy = TOP + q.r * BH + 4;
      add(q.k === 'hard' ? 20 : 10); burst(cx, cy, q.k === 'bomb' ? '#ff6f5a' : HUES[q.r % 6]);
      api.beep(520 + q.r * 40, 260, 60, 'square', 0.03);
      if (q.k === 'bomb') {
        api.buzz('hit'); api.beep(160, 50, 250, 'sawtooth', 0.06);
        for (const n of [...bricks.values()]) if (Math.abs(n.c - q.c) < 2 && Math.abs(n.r - q.r) < 2) smash(n, true);
      } else if (Math.random() < 0.15 && gifts.length < 3) {
        const p = Math.random();
        gifts.push({ x: cx, y: cy, k: p < 0.3 ? 'wide' : p < 0.55 ? 'multi' : p < 0.78 ? 'slow' : p < 0.94 ? 'pierce' : 'life' });
      }
    }
    function touching(b) {
      for (const [dx, dy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) {
        const q = bricks.get(Math.floor((b.y + dy - TOP) / BH) * COLS + clamp(Math.floor((b.x + dx) / BW), 0, COLS - 1));
        if (q && b.y + dy >= TOP) return q;
      }
    }
    function fly(b, d) {
      const n = Math.ceil(d / 1.5), s = d / n;
      for (let i = 0; i < n; i++) {
        b.x += b.vx * s;
        let q = touching(b);
        if (q) { if (pierce <= 0 || q.k === 'steel') { b.x -= b.vx * s; b.vx *= -1; } smash(q); }
        if (b.x < R || b.x > W - R) { b.x = clamp(b.x, R, W - R); b.vx *= -1; api.beep(300, 280, 25, 'square', 0.015); }
        b.y += b.vy * s;
        q = touching(b);
        if (q) { if (pierce <= 0 || q.k === 'steel') { b.y -= b.vy * s; b.vy *= -1; } smash(q); }
        if (b.y < 14 + R) { b.y = 14 + R; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > PY - R && b.y < PY + 4 && Math.abs(b.x - x) < half + R) {
          b.y = PY - R; aim(b, clamp((b.x - x) / half, -1, 1) * 1.05 + rnd(-0.03, 0.03)); api.buzz('tap'); api.beep(240, 330, 45, 'square', 0.03);
        }
      }
    }
    function gift(g) {
      add(15); api.buzz('pick'); api.beep(520, 1040, 130, 'triangle', 0.08);
      if (g.k === 'wide') wide = 15;
      if (g.k === 'slow') slow = 10;
      if (g.k === 'pierce') pierce = 5;
      if (g.k === 'life') lives = Math.min(5, lives + 1);
      if (g.k === 'multi') for (const b of [...balls]) if (!b.held && balls.length < 7) for (const t of [-0.4, 0.4]) {
        const a = Math.atan2(b.vx, -b.vy) + t; balls.push({ x: b.x, y: b.y, vx: Math.sin(a), vy: -Math.cos(a), held: false });
      }
    }
    function update(dt, input) {
      time += dt; wide -= dt; slow -= dt; pierce -= dt;
      half += clamp((wide > 0 ? 20 : 13) - half, -30 * dt, 30 * dt);
      x = clamp(x + input.x * 165 * dt + input.takeDrag() * W, half, W - half);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; s.t -= dt; }
      sparks = sparks.filter(s => s.t > 0);
      if (breakT > 0) { if ((breakT -= dt) <= 0) { level++; build(); } return; }
      if (input.action && !wasA) for (const b of balls) if (b.held) { b.held = false; aim(b, rnd(0.15, 0.45) * (Math.random() < 0.5 ? -1 : 1)); api.beep(300, 600, 80, 'triangle', 0.06); }
      wasA = !!input.action;

      calm += dt;
      for (const b of balls) {
        if (b.held) { b.x = x; b.y = PY - R; calm = 0; continue; }
        if (calm > 9 && bricks.size) { aim(b, Math.atan2(b.vx, -b.vy) + rnd(-0.3, 0.3)); }   // piłka utknęła w pętli między stalą
        if (Math.abs(b.vy) < 0.25) { b.vy = 0.25 * (Math.sign(b.vy) || 1); b.vx = Math.sign(b.vx || 1) * Math.sqrt(1 - 0.0625); }
        fly(b, speed() * dt);
      }
      if (calm > 9) calm = 4;
      balls = balls.filter(b => b.y < H - 6);
      for (const g of gifts) {
        g.y += 42 * dt;
        if (Math.abs(g.x - x) < half + 6 && Math.abs(g.y - PY - 2) < 6) { g.gone = true; gift(g); }
      }
      gifts = gifts.filter(g => !g.gone && g.y < H - 4);
      if (![...bricks.values()].some(q => q.k !== 'steel')) { breakT = 1.4; add(100 + level * 20); balls = []; gifts = []; api.buzz('level'); api.beep(440, 1320, 350, 'triangle', 0.08); return; }
      if (!balls.length) {
        api.buzz('hurt'); api.beep(200, 50, 350, 'sawtooth');
        if (--lives <= 0) { dead = true; api.over(); return; }
        gifts = []; wide = slow = pierce = 0; serve();
      }
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      px(0, 0, W, H, '#1a1f33');
      for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) px(c * 16 + (r & 1) * 8, 14 + r * 16, 1, 1, '#2c3452');
      for (const q of bricks.values()) {
        const a = q.c * BW, b = TOP + q.r * BH;
        if (q.k === 'steel') { px(a, b, BW - 1, BH - 1, '#4a5266'); for (const i of [1, 12]) px(a + i, b + 1, 2, 2, '#8b93a8'); }
        else if (q.k === 'bomb') { px(a, b, BW - 1, BH - 1, '#3a3036'); px(a + 5, b + 1, 5, 5, '#ff6f5a'); if (time % 1 < 0.5) px(a + 6, b + 2, 2, 2, '#fff1a8'); }
        else {
          const hard = q.k === 'hard';
          px(a, b, BW - 1, BH - 1, hard ? '#8b93a8' : HUES[q.r % 6]); px(a, b, BW - 1, 1, hard ? '#d5dbe8' : '#ffffff66');
          if (hard && q.hp < 2) { px(a + 6, b + 1, 1, 3, '#1a1f33'); px(a + 7, b + 3, 3, 1, '#1a1f33'); }
        }
      }
      for (const g of gifts) {
        const a = Math.round(g.x) - 6, b = Math.round(g.y) - 3; px(a, b, 13, 7, GIFTS[g.k]);
        const d = { wide: [[3, 3, 7, 1]], multi: [[2, 3, 2, 2], [6, 3, 2, 2], [10, 3, 2, 2]], slow: [[4, 2, 2, 3], [8, 2, 2, 3]], pierce: [[6, 1, 2, 5]], life: [[6, 1, 2, 5], [4, 3, 6, 1]] }[g.k];
        for (const r of d) px(a + r[0], b + r[1], r[2], r[3], '#1a1f33');
      }
      const h = Math.round(half);
      px(x - h, PY, h * 2, 4, '#f4efe2'); px(x - h, PY, 3, 4, '#e8643c'); px(x + h - 3, PY, 3, 4, '#e8643c');
      for (const b of balls) px(b.x - R, b.y - R, 4, 4, pierce > 0 ? '#ff8f5a' : '#fff1a8');
      for (const s of sparks) px(s.x, s.y, 2, 2, s.c);
      px(0, 0, W, 13, '#0e1120'); px(0, 13, W, 1, '#4a5266');
      for (let i = 0; i < lives - (dead ? 0 : 1); i++) px(6 + i * 10, 5, 8, 3, '#f4efe2');
      digits(cx, level + 1, W - 6 - String(level + 1).length * 8, 2, '#e8d25a', 2);
      if (breakT > 0) digits(cx, level + 2, 80 - String(level + 2).length * 8, 90, '#e8d25a', 4);
    }
    return { reset, update, draw };
  },
};
