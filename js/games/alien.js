// ALIEN ATTACK: obcy krążą w formacjach i nurkują po ogniwa bazy. Koniec gry, gdy nie zostanie żadne.
const W = 160, H = 200, GY = 182, CELLS = 5;
const PACE = [0.75, 1, 1.3];
const LIT = 1, TAKEN = 2, LOST = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cellX = i => 20 + i * 30;
// Własne sylwetki: meduza, nasiono, trójnóg.
const ART = [
  { c: '#7be0c3', d: '#2f8f86', a: ['...##...', '.######.', '##o##o##', '########', '.#.##.#.', '#..#..#.'], b: ['...##...', '.######.', '##o##o##', '########', '.#.##.#.', '.#..#..#'] },
  { c: '#ffb35c', d: '#b8602f', a: ['#......#', '.#.##.#.', '..####..', '..#oo#..', '..####..', '...##...'], b: ['........', '##.##.##', '..####..', '..#oo#..', '..####..', '...##...'] },
  { c: '#ef7fb2', d: '#8e3f7d', a: ['..####..', '.##oo##.', '.##oo##.', '..####..', '.#.##.#.', '#..##..#'], b: ['..####..', '.##oo##.', '.##oo##.', '..####..', '..####..', '.#.##.#.'] },
];

export default {
  id: 'alien', title: 'ALIEN ATTACK', tagline: 'broń ogniw bazy',
  help: 'obcy kradną ogniwa. zestrzel złodzieja i złap ogniwo, zanim spadnie',
  pixel: [W, H], touch: 'drag', dirs: 'x', action: 'strzał',
  options: [{ key: 'pace', label: 'Inwazja', def: 1, values: [[0, 'zwiad'], [1, 'desant'], [2, 'szturm']] }],
  bestKey: o => String(o.pace),
  icon: ['.....##.....', '...######...', '..########..', '.##..##..##.', '.##..##..##.', '.##########.', '..########..', '...#.##.#...', '..#..##..#..', '............', '....####....', '....####....'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#1b1433', '0 9 16 4 #f4efe2,3 6 10 3 #f4efe2,7 1 2 5 #6fc3d8,0 5 2 5 #e8843c,14 5 2 5 #e8843c', 'twój łazik. A strzela'],
    ['#1b1433', '2 2 12 12 #473056,4 4 8 8 #120b1c,5 4 6 8 #ffd257,7 5 2 6 #fff1a8', 'ogniwo bazy: bez ogniw koniec gry'],
    ['#1b1433', '6 2 2 2 #7be0c3,8 2 2 2 #7be0c3,2 4 2 2 #7be0c3,4 4 2 2 #7be0c3,6 4 2 2 #7be0c3,8 4 2 2 #7be0c3,10 4 2 2 #7be0c3,12 4 2 2 #7be0c3,0 6 2 2 #7be0c3,2 6 2 2 #7be0c3,4 6 2 2 #1b1433,6 6 2 2 #7be0c3,8 6 2 2 #7be0c3,10 6 2 2 #1b1433,12 6 2 2 #7be0c3,14 6 2 2 #7be0c3,0 8 2 2 #7be0c3,2 8 2 2 #7be0c3,4 8 2 2 #7be0c3,6 8 2 2 #7be0c3,8 8 2 2 #7be0c3,10 8 2 2 #7be0c3,12 8 2 2 #7be0c3,14 8 2 2 #7be0c3,2 10 2 2 #2f8f86,6 10 2 2 #2f8f86,8 10 2 2 #2f8f86,12 10 2 2 #2f8f86,0 12 2 2 #2f8f86,6 12 2 2 #2f8f86,12 12 2 2 #2f8f86', 'obcy: nurkuje i kradnie ogniwa'],
    ['#1b1433', '4 2 2 2 #ef7fb2,6 2 2 2 #ef7fb2,8 2 2 2 #ef7fb2,10 2 2 2 #ef7fb2,2 4 2 2 #ef7fb2,4 4 2 2 #ef7fb2,6 4 2 2 #1b1433,8 4 2 2 #1b1433,10 4 2 2 #ef7fb2,12 4 2 2 #ef7fb2,2 6 2 2 #ef7fb2,4 6 2 2 #ef7fb2,6 6 2 2 #1b1433,8 6 2 2 #1b1433,10 6 2 2 #ef7fb2,12 6 2 2 #ef7fb2,4 8 2 2 #ef7fb2,6 8 2 2 #ef7fb2,8 8 2 2 #ef7fb2,10 8 2 2 #ef7fb2,2 10 2 2 #8e3f7d,6 10 2 2 #8e3f7d,8 10 2 2 #8e3f7d,12 10 2 2 #8e3f7d,0 12 2 2 #8e3f7d,6 12 2 2 #8e3f7d,8 12 2 2 #8e3f7d,14 12 2 2 #8e3f7d', 'pancerny: wymaga dwóch trafień'],
    ['#1b1433', '7 0 2 2 #7be0c3,7 3 2 2 #7be0c3,5 6 6 7 #ffd257,7 7 2 5 #fff1a8', 'spadające ogniwo: złap je łazikiem'],
    ['#1b1433', '7 3 2 4 #5f9a35,6 7 4 4 #a6e05a', 'śluz: spowalnia i blokuje strzał'],
  ],

  create(api) {
    const o = api.options;
    let x, foes, shots, goo, falls, sparks, cells, wave, score, time, cool, stun, diveIn, gooIn, breakT, dead;

    const add = n => { score += n; api.score(score); };
    const stars = Array.from({ length: 40 }, () => [rnd(0, W) | 0, rnd(0, 150) | 0, Math.random()]);

    function spawnWave() {
      wave++;
      const n = Math.min(10 + wave * 2, 22), inner = Math.floor(n / 3);
      foes = Array.from({ length: n }, (_, i) => {
        const ring = i < inner ? 0 : 1, a = ring ? (i - inner) / (n - inner) : i / inner;
        const kind = ring ? (i % 3 === 0 ? 1 : 0) : wave > 1 ? 2 : 1;
        return { kind, ring, a: a * Math.PI * 2, hp: kind === 2 ? 2 : 1, st: 'form', x: i % 2 ? W + 10 + i * 5 : -10 - i * 5, y: rnd(-20, 40), cell: -1, hurt: 0 };
      });
      diveIn = 3; gooIn = 2.5;
    }
    // Formacje: wirujące pierścienie, pętla w kształcie ósemki, falująca wstęga.
    function slot(f) {
      const t = time * (0.9 + wave * 0.03);
      switch ((wave - 1) % 3) {
        case 0: { const p = f.a + t * (f.ring ? 0.6 : -0.9), r = f.ring ? 40 : 18; return [80 + Math.sin(t * 0.5) * 26 + Math.cos(p) * r * 1.15, 56 + Math.sin(p) * r * 0.8]; }
        case 1: { const p = f.a + t * 0.5; return [80 + Math.sin(p) * (f.ring ? 64 : 34), 54 + Math.sin(2 * p) * (f.ring ? 30 : 12)]; }
        default: { const p = f.a + t * (f.ring ? 0.35 : -0.35); return [80 + Math.sin(p) * 64, (f.ring ? 62 : 30) + Math.cos(p) * 12 + Math.sin(p * 3 + t) * 6]; }
      }
    }
    function reset() {
      x = W / 2; foes = []; shots = []; goo = []; falls = []; sparks = []; cells = Array(CELLS).fill(LIT);
      wave = 0; score = 0; time = 0; cool = 0; stun = 0; breakT = 0; dead = false; spawnWave();
    }
    function burst(px, py, c, n = 12) {
      for (let i = 0; i < n; i++) sparks.push({ x: px, y: py, vx: rnd(-50, 50), vy: rnd(-50, 50), t: rnd(0.2, 0.55), c });
    }
    function kill(f) {
      f.gone = true; burst(f.x, f.y, ART[f.kind].c); api.buzz('hit'); api.beep(500, 90, 120, 'sawtooth');
      add(f.st === 'carry' ? 40 : f.st === 'dive' ? 25 : 10);
      if (f.st === 'carry') falls.push({ x: f.x, y: f.y + 7, cell: f.cell });
    }
    function lose(i) { cells[i] = LOST; api.buzz('hurt'); api.beep(220, 60, 350, 'triangle', 0.09); }

    function update(dt, input) {
      time += dt; cool -= dt; stun -= dt;
      const k = PACE[o.pace], heat = k * (1 + (wave - 1) * 0.08);
      const slow = stun > 0 ? 0.4 : 1;
      x += input.x * 105 * slow * dt;
      x += clamp(input.takeDrag() * W, -200 * dt, 200 * dt) * slow;
      x = clamp(x, 8, W - 8);
      if (input.action && cool <= 0 && stun <= 0) { cool = 0.3; shots.push({ x, y: GY - 14 }); api.beep(1100, 420, 60, 'square', 0.025); }

      diveIn -= dt; gooIn -= dt;
      const form = foes.filter(f => f.st === 'form' && f.x > 0 && f.x < W);
      if (diveIn <= 0 && form.length) {
        const free = cells.map((c, i) => i).filter(i => cells[i] === LIT && !foes.some(f => f.cell === i));
        if (free.length) {
          const f = form[Math.random() * form.length | 0];
          f.st = 'dive'; f.cell = free[Math.random() * free.length | 0]; f.t = 0;
          api.beep(700, 350, 200, 'triangle', 0.05);
        }
        diveIn = Math.max(0.9, rnd(2.2, 3.6) / heat);
      }
      if (gooIn <= 0 && form.length) {
        const f = form[Math.random() * form.length | 0];
        goo.push({ x: f.x, y: f.y + 4 }); gooIn = Math.max(0.6, rnd(1.4, 2.6) / heat);
      }
      for (const f of foes) {
        f.hurt -= dt;
        if (f.st === 'form') {
          const [tx, ty] = slot(f), dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy), s = Math.min(d, 110 * dt);
          if (d > 0.01) { f.x += dx / d * s; f.y += dy / d * s; }
        } else if (f.st === 'dive') {
          f.t += dt;
          const tx = cellX(f.cell);
          f.y += 44 * heat * dt;
          f.x += clamp(tx + Math.sin(f.t * 4) * Math.max(0, GY - 30 - f.y) * 0.25 - f.x, -80 * dt, 80 * dt);
          if (f.y >= GY - 8) { f.y = GY - 8; if (Math.abs(f.x - tx) < 3) { f.st = 'carry'; cells[f.cell] = TAKEN; api.buzz('warn'); api.beep(300, 600, 200, 'triangle', 0.08); } }
        } else {
          f.y -= 32 * heat * dt;
          if (f.y < -10) { f.gone = true; lose(f.cell); }
        }
      }
      for (const s of shots) {
        s.y -= 200 * dt;
        if (s.y < -6) { s.gone = true; continue; }
        const f = foes.find(f => !f.gone && Math.abs(f.x - s.x) < 7 && Math.abs(f.y - s.y) < 7);
        if (!f) continue;
        s.gone = true;
        if (--f.hp > 0) { f.hurt = 0.12; api.beep(400, 300, 40); } else kill(f);
      }
      for (const g of goo) {
        g.y += 52 * heat * dt;
        if (g.y > GY + 4) g.gone = true;
        else if (stun < -0.8 && Math.abs(g.x - x) < 9 && Math.abs(g.y - GY + 4) < 8) {
          g.gone = true; stun = 1.2; burst(x, GY - 6, '#a6e05a'); api.buzz('hurt'); api.beep(160, 60, 250, 'sawtooth');
        }
      }
      for (const c of falls) {
        c.y += 42 * dt;
        if (Math.abs(c.x - x) < 13 && c.y > GY - 16) { c.gone = true; cells[c.cell] = LIT; add(50); api.buzz('pick'); api.beep(520, 1040, 140, 'triangle', 0.09); burst(c.x, GY - 12, '#fff1a8', 8); }
        else if (c.y > GY + 3) { c.gone = true; burst(c.x, GY, '#ffd257'); lose(c.cell); }
      }
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (s.t <= 0) s.gone = true; }
      const live = a => a.filter(e => !e.gone);
      foes = live(foes); shots = live(shots); goo = live(goo); falls = live(falls); sparks = live(sparks);

      if (!dead && cells.every(c => c === LOST)) { dead = true; api.over(); return; }
      if (!foes.length && !falls.length) {
        if (breakT <= 0) {
          breakT = 2; add(10 * cells.filter(c => c === LIT).length);
          const i = cells.indexOf(LOST); if (i >= 0) cells[i] = LIT;      // nagroda za falę: jedno ogniwo wraca
          api.beep(440, 1320, 350, 'triangle', 0.08); api.buzz('level');
        } else if ((breakT -= dt) <= 0) spawnWave();
      }
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      ['#1b1433', '#271a42', '#38214f', '#512b58', '#73395b'].forEach((c, i) => px(0, i * 38, W, 38, c));
      for (const [a, b, r] of stars) if (Math.sin(time * 2 + r * 9) > -0.6) px(a, b, 1, 1, r > 0.7 ? '#fff1a8' : '#8f7bb0');
      px(118, 16, 14, 18, '#e9b7a0'); px(116, 18, 18, 14, '#e9b7a0'); px(121, 20, 4, 3, '#c98d86'); px(127, 26, 3, 3, '#c98d86');
      for (let i = 0; i < W; i += 4) { const h = 8 + 5 * Math.sin(i * 0.07) + 3 * Math.sin(i * 0.19); px(i, GY - h, 4, h, '#3a2145'); }
      px(0, GY, W, H - GY, '#1c1228'); px(0, GY, W, 2, '#a0607a');
      cells.forEach((c, i) => {
        const a = cellX(i);
        px(a - 6, GY + 4, 12, 11, '#473056'); px(a - 4, GY + 6, 8, 7, '#120b1c');
        if (c === LIT) { px(a - 3, GY + 6, 6, 7, '#ffd257'); px(a - 1, GY + 7, 2, 5, '#fff1a8'); }
        else if (c === TAKEN && time % 0.4 < 0.2) px(a - 3, GY + 6, 6, 7, '#8a2f36');
      });
      const cell = (a, b) => { px(a - 3, b - 3, 6, 7, '#ffd257'); px(a - 1, b - 2, 2, 5, '#fff1a8'); };
      for (const f of foes) {
        const s = ART[f.kind], m = (time * 4 + f.a) % 2 < 1 ? s.a : s.b, a = Math.round(f.x) - 6, b = Math.round(f.y) - 5;
        if (f.st === 'carry') cell(f.x, f.y + 8);
        m.forEach((row, j) => { for (let i = 0; i < 8; i++) if (row[i] !== '.') px(a + i * 1.5, b + j * 1.6, 2, 2, f.hurt > 0 ? '#fff' : row[i] === 'o' ? '#1b1433' : j > 3 ? s.d : s.c); });
      }
      for (const c of falls) cell(c.x, c.y);
      for (const g of goo) { px(g.x - 1, g.y - 3, 2, 3, '#5f9a35'); px(g.x - 2, g.y, 4, 3, '#a6e05a'); }
      for (const s of shots) { px(s.x - 1, s.y - 3, 2, 5, '#bff4ff'); }
      for (const s of sparks) px(s.x, s.y, 2, 2, s.c);
      const a = Math.round(x) + (stun > 0 ? (time * 30 & 1) : 0), c = stun > 0 ? '#a6e05a' : '#f4efe2';
      // łazik z chwytakiem na ogniwa
      px(a - 8, GY - 6, 16, 4, c); px(a - 5, GY - 9, 10, 3, c); px(a - 1, GY - 14, 2, 5, '#6fc3d8');
      px(a - 9, GY - 10, 2, 5, '#e8843c'); px(a + 7, GY - 10, 2, 5, '#e8843c');
      for (const w of [-7, -1, 5]) px(a + w, GY - 3, 3, 3, '#120b1c');
      if (!foes.length && breakT > 0) for (let i = 0; i < Math.min(wave, 12); i++) px(80 - Math.min(wave, 12) * 4 + i * 8, 70, 5, 5, '#ffd257');
    }
    return { reset, update, draw };
  },
};
