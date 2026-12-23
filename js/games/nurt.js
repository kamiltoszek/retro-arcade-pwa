// NURT: nocny spływ. Energia napędza łódź i reflektor, więc im jej mniej, tym mniej widać.
const W = 160, H = 200, ROW = 4, SHIP = 38;       // SHIP: odległość łodzi od dolnej krawędzi
const DAM_W = 56, SECTION = 1500;
const TEMPO = [0.8, 1, 1.25];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, t, d) => v + clamp(t - v, -d, d);

export default {
  id: 'nurt', title: 'NURT', tagline: 'nocny spływ',
  help: 'zbieraj świecące lilie, omijaj wiry, rozbijaj lód. bez energii gaśnie światło',
  pixel: [W, H], touch: 'drag', action: 'strzał',
  options: [{ key: 'tempo', label: 'Nurt', def: 1, values: [[0, 'leniwy'], [1, 'żwawy'], [2, 'rwący']] }],
  bestKey: o => String(o.tempo),
  icon: ['##........##', '###...#...##', '##...###..##', '#....#.#..##', '#...##.##.##', '##..##.##..#', '##..#####..#', '###..###...#', '##.........#', '##...#.#..##', '#...#...#.##', '#.........##'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#17404f', '7 1 2 3 #fff1a8,6 3 4 4 #f4efe2,4 6 8 8 #f4efe2,6 7 4 4 #e8843c,4 14 2 2 #e8843c,10 14 2 2 #e8843c', 'twoja łódź. góra: szybciej, dół: wolniej'],
    ['#17404f', '2 6 12 5 #3f9b6c,4 4 8 8 #3f9b6c,5 5 6 5 #ffd257,7 3 2 8 #fff1a8', 'lilia: dodaje energii'],
    ['#17404f', '0 5 16 6 #8a5636,2 6 11 1 #b47b4d,13 6 2 4 #e0b080', 'kłoda: pływa w poprzek. strzelaj'],
    ['#17404f', '3 7 10 2 #ff6f61,7 3 2 10 #ff6f61,5 5 6 6 #c23b45,7 7 2 2 #fff', 'mina: podpływa do ciebie. strzelaj'],
    ['#17404f', '7 7 2 2 #071c26,9 6 2 2 #071c26,6 9 2 2 #071c26,5 5 2 2 #6fb3bf,8 3 2 2 #6fb3bf,12 5 2 2 #6fb3bf,12 9 2 2 #6fb3bf,9 12 2 2 #6fb3bf,4 12 2 2 #6fb3bf,2 8 2 2 #6fb3bf', 'wir: wciąga i niszczy. tylko omijaj'],
    ['#17404f', '0 4 8 8 #bfeaf2,1 9 6 2 #7fb9cc,8 4 8 8 #bfeaf2,9 9 6 2 #7fb9cc', 'lód: dwa strzały w jeden blok'],
    ['#0b0f1c', '1 6 14 5 #f4efe2,2 7 12 3 #0b0f1c,2 7 8 3 #ffd257', 'energia: ciągle spada. zero to utrata łodzi'],
  ],

  create(api) {
    const o = api.options;
    let cam, rows, first, tgt, things, shots, sparks, x, speed, energy, lives, score, dist, section, nextDam, nextThing, nextLily, cool, safe, time, dead;

    const rowAt = wy => rows[clamp(Math.floor(wy / ROW) - first, 0, rows.length - 1)];
    const add = n => { score += n; api.score(Math.floor(score)); };

    function newTarget(wy) {
      if (wy > nextDam - 240) {                    // zwężenie przed tamą
        const c = clamp((tgt.l + tgt.r) / 2, 44, W - 44);
        tgt = { l: c - DAM_W / 2, r: c + DAM_W / 2, isl: 0, end: nextDam + 40 };
        return;
      }
      const w = rnd(Math.max(52, 84 - section * 5), Math.max(84, 138 - section * 6)), l = rnd(8, W - 8 - w);
      tgt = { l, r: l + w, isl: w > 100 && Math.random() < 0.6 ? rnd(8, 20) : 0, end: wy + rnd(100, 220) };
    }
    function spawnThing(wy, row) {
      const mid = (row.l + row.r) / 2, k = Math.random();
      const side = row.isl > 0 ? (Math.random() < 0.5 ? [row.l, mid - row.isl] : [mid + row.isl, row.r]) : [row.l, row.r];
      const sx = rnd(side[0] + 10, side[1] - 10);
      if (k < 0.5) things.push({ t: 'log', x: sx, y: wy, w: 8, h: 3, v: rnd(8, 16 + section * 4) * (Math.random() < 0.5 ? -1 : 1) });
      else if (k < 0.82 || row.isl > 0 || row.r - row.l < 74) things.push({ t: 'mine', x: sx, y: wy, w: 4, h: 4 });
      else things.push({ t: 'whirl', x: sx, y: wy, w: 4, h: 4 });
    }
    function extend() {
      while ((first + rows.length) * ROW < cam + H + 24) {
        const wy = (first + rows.length) * ROW, p = rows.at(-1);
        if (wy >= tgt.end || (wy > nextDam - 240 && wy < nextDam && tgt.end !== nextDam + 40)) newTarget(wy);
        const r = { l: toward(p.l, tgt.l, 1.5), r: toward(p.r, tgt.r, 1.5) };
        r.isl = clamp(toward(p.isl, tgt.isl, 1.2), 0, Math.max(0, (r.r - r.l) / 2 - 30));
        rows.push(r);
        if (wy >= nextDam) {
          const n = Math.ceil((r.r - r.l) / 8);
          for (let i = 0; i < n; i++) things.push({ t: 'ice', x: r.l + 4 + i * 8, y: wy, w: 4, h: 4, hp: 2 });
          section++; nextDam += SECTION + section * 100;
          nextThing = Math.max(nextThing, wy + 90);
        } else if (wy >= nextThing && wy < nextDam - 70) {
          spawnThing(wy, r); nextThing = wy + rnd(40, 80) * Math.max(0.55, 1 - section * 0.07);
        }
        if (wy >= nextLily) {
          const mid = (r.l + r.r) / 2;
          things.push({ t: 'lily', x: r.isl > 0 ? (Math.random() < 0.5 ? (r.l + mid - r.isl) / 2 : (r.r + mid + r.isl) / 2) : rnd(r.l + 14, r.r - 14), y: wy + 12, w: 6, h: 6 });
          nextLily = wy + rnd(150, 210) + section * 8;
        }
      }
      const drop = Math.floor(cam / ROW) - first - 2;
      if (drop > 0) { rows.splice(0, drop); first += drop; }
    }
    function reset() {
      cam = 0; first = 0; rows = [{ l: 30, r: 130, isl: 0 }]; tgt = { l: 30, r: 130, isl: 0, end: 220 };
      things = []; shots = []; sparks = [];
      x = W / 2; speed = 45; energy = 100; lives = 3; score = 0; dist = 0; section = 0;
      nextDam = SECTION; nextThing = 200; nextLily = 260; cool = 0; safe = 1.5; time = 0; dead = false;
      extend();
    }
    function burst(px, py, c, n = 10) {
      for (let i = 0; i < n; i++) sparks.push({ x: px, y: py, vx: rnd(-40, 40), vy: rnd(-40, 40), t: rnd(0.2, 0.6), c });
    }
    function crash() {
      if (safe > 0 || dead) return;
      const wy = cam + SHIP;
      burst(x, wy, '#ffd27a', 24); api.buzz('hurt'); api.beep(180, 40, 400, 'sawtooth');
      if (--lives <= 0) { dead = true; api.over(); return; }
      const r = rowAt(wy);
      things = things.filter(e => e.y > cam + H || e.t === 'lily');
      x = r.isl > 0 ? (r.l + (r.l + r.r) / 2 - r.isl) / 2 : (r.l + r.r) / 2;
      energy = Math.max(energy, 60); safe = 2; speed = 45; shots = [];
    }
    const hit = (a, bx, by, bw, bh) => Math.abs(a.x - bx) < a.w + bw && Math.abs(a.y - by) < a.h + bh;

    function update(dt, input) {
      time += dt; cool -= dt; safe -= dt;
      const k = TEMPO[o.tempo], wy = cam + SHIP;
      const want = 45 - input.y * (input.y < 0 ? 37 : 17);
      speed = toward(speed, want, 110 * dt);
      const adv = speed * k * dt;
      cam += adv; dist += adv; add(adv / 20);
      x += input.x * 95 * dt;
      x += clamp(input.takeDrag() * W, -170 * dt, 170 * dt);
      energy -= (3.4 + section * 0.15) * dt;
      extend();

      if (input.action && cool <= 0) { cool = 0.24; shots.push({ x, y: wy + 9 }); api.beep(900, 300, 60, 'square', 0.025); }
      for (const s of shots) {
        s.y += 230 * dt;
        const r = rowAt(s.y), mid = (r.l + r.r) / 2;
        if (s.y > cam + H || s.x < r.l || s.x > r.r || Math.abs(s.x - mid) < r.isl) s.gone = true;
      }
      for (const e of things) {
        const r = rowAt(e.y), mid = (r.l + r.r) / 2;
        if (e.t === 'log') {
          e.x += e.v * dt;
          const lo = r.isl > 0 && e.x > mid ? mid + r.isl : r.l, hi = r.isl > 0 && e.x <= mid ? mid - r.isl : r.r;
          if (e.x < lo + 9) { e.x = lo + 9; e.v = Math.abs(e.v); } else if (e.x > hi - 9) { e.x = hi - 9; e.v = -Math.abs(e.v); }
        } else if (e.t === 'mine' && e.y - wy < 90 && e.y > wy) {
          e.x = clamp(toward(e.x, x, (9 + section * 2) * dt), r.l + 5, r.r - 5);
        } else if (e.t === 'whirl') {
          const dx = e.x - x, dy = e.y - wy, d = Math.hypot(dx, dy);
          if (d < 34) x += Math.sign(dx) * (34 - d) * 1.3 * dt;
        }
        if (e.t !== 'lily' && e.t !== 'whirl') for (const s of shots) if (!s.gone && hit(e, s.x, s.y, 1, 4)) {
          s.gone = true;
          if (e.hp > 1) { e.hp--; api.beep(500, 400, 40); continue; }
          e.gone = true; add(e.t === 'log' ? 20 : e.t === 'mine' ? 40 : 30);
          burst(e.x, e.y, e.t === 'ice' ? '#bfeaf2' : e.t === 'log' ? '#b47b4d' : '#ff6f61');
          api.beep(260, 70, 130, 'sawtooth'); api.buzz('hit');
          break;
        }
        if (!e.gone && hit(e, x, wy, e.t === 'lily' ? 6 : 3, 6)) {
          if (e.t === 'lily') { e.gone = true; energy = Math.min(100, energy + 30); add(10); api.buzz('pick'); api.beep(520, 1040, 140, 'triangle', 0.09); }
          else if (safe > 0) { if (e.t !== 'whirl') e.gone = true; }
          else { crash(); break; }
        }
        if (e.y < cam - 12) e.gone = true;
      }
      if (dead) return;
      things = things.filter(e => !e.gone); shots = shots.filter(s => !s.gone);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; }
      sparks = sparks.filter(s => s.t > 0);

      const r = rowAt(cam + SHIP), mid = (r.l + r.r) / 2;
      const bank = x - 4 < r.l || x + 4 > r.r || (r.isl > 0 && Math.abs(x - mid) < r.isl + 4);
      if (bank) {
        if (safe <= 0) crash();
        else {
          x = clamp(x, r.l + 5, r.r - 5);
          if (r.isl > 0 && Math.abs(x - mid) < r.isl + 5) x = mid + (x < mid ? -1 : 1) * (r.isl + 5);
        }
      }
      if (energy <= 0 && !dead) { energy = 0; safe = 0; crash(); }
      else if (energy < 25 && Math.floor(time * 2) !== Math.floor((time - dt) * 2)) {
        api.beep(330, 300, 60, 'triangle', 0.06);
        if (Math.floor(time) !== Math.floor(time - dt)) api.buzz('warn');
      }
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      const sy = wy => H - (wy - cam);
      px(0, 0, W, H, '#17404f');
      const i0 = Math.floor(cam / ROW);
      for (let i = i0; i <= i0 + H / ROW + 1; i++) {
        const r = rows[i - first]; if (!r) continue;
        const y = sy((i + 1) * ROW), l = Math.round(r.l), rr = Math.round(r.r), n = (i * 7919 + (i * i) % 31) % 97;
        const land = i % 6 < 3 ? '#3c3355' : '#42395c';
        px(0, y, l, 5, land); px(rr, y, W - rr, 5, land);
        px(l - 2, y, 2, 5, '#8c7aa8'); px(rr, y, 2, 5, '#8c7aa8');
        if (n % 5 === 0) { px(n % Math.max(6, l - 8), y - 3, 5, 6, '#574a78'); px(rr + 6 + n % 24, y - 2, 4, 6, '#574a78'); }
        if (n % 4 === 0) px(l + n % Math.max(8, rr - l - 10), y + (time * 12 + n) % 4, 7, 1, '#2b6373');
        if (r.isl > 0) { const m = Math.round((r.l + r.r) / 2), q = Math.round(r.isl); px(m - q, y, q * 2, 5, '#8c7aa8'); if (q > 2) px(m - q + 2, y, q * 2 - 4, 5, land); }
      }
      for (const e of things) {
        const a = Math.round(e.x), b = Math.round(sy(e.y));
        if (e.t === 'log') { px(a - 8, b - 3, 16, 6, '#8a5636'); px(a - 6, b - 2, 11, 1, '#b47b4d'); px(a + 5, b - 2, 2, 4, '#e0b080'); }
        else if (e.t === 'mine') { px(a - 5, b - 1, 10, 2, '#ff6f61'); px(a - 1, b - 5, 2, 10, '#ff6f61'); px(a - 3, b - 3, 6, 6, '#c23b45'); if (time % 0.6 < 0.3) px(a - 1, b - 1, 2, 2, '#fff'); }
        else if (e.t === 'ice') { px(a - 4, b - 4, 8, 8, '#bfeaf2'); px(a - 3, b + 1, 6, 2, '#7fb9cc'); if (e.hp < 2) { px(a - 2, b - 3, 1, 4, '#28596b'); px(a - 1, b, 3, 1, '#28596b'); } }
        else if (e.t === 'whirl') for (let i = 0; i < 14; i++) { const g = i * 0.75 - time * 5, d = 2 + i * 0.7; px(a + Math.cos(g) * d, b + Math.sin(g) * d, 2, 2, i < 5 ? '#071c26' : '#6fb3bf'); }
      }
      // Reflektor: ciemność w blokach 4x4, promień zależny od energii.
      const by = H - SHIP, R = 42 + energy * 1.15;
      for (let gy = 0; gy < H; gy += 4) for (let gx = 0; gx < W; gx += 4) {
        const d = Math.hypot(gx + 2 - x, (gy + 2 - by) * 0.85) / R;
        if (d > 0.7) { cx.fillStyle = d > 1 ? 'rgba(6,10,22,.86)' : d > 0.85 ? 'rgba(6,10,22,.55)' : 'rgba(6,10,22,.25)'; cx.fillRect(gx, gy, 4, 4); }
      }
      // Lilie i pociski świecą same, więc rysujemy je nad ciemnością.
      for (const e of things) if (e.t === 'lily') {
        const a = Math.round(e.x), b = Math.round(sy(e.y)), g = Math.sin(time * 5 + e.y) > 0;
        px(a - 6, b - 2, 12, 5, '#3f9b6c'); px(a - 4, b - 4, 8, 8, '#3f9b6c');
        px(a - 3, b - 3, 6, 5, g ? '#fff1a8' : '#ffd257'); px(a - 1, b - 5, 2, 8, '#fff1a8');
      }
      for (const s of shots) px(s.x - 1, sy(s.y) - 3, 2, 6, '#fff1a8');
      for (const s of sparks) px(s.x, sy(s.y), 2, 2, s.c);
      if (!dead && (safe <= 0 || time % 0.2 < 0.12)) {
        const a = Math.round(x);
        px(a - 1, by - 7, 2, 3, '#fff1a8'); px(a - 2, by - 5, 4, 4, '#f4efe2'); px(a - 4, by - 2, 8, 8, '#f4efe2');
        px(a - 2, by - 1, 4, 4, '#e8843c'); px(a - 4, by + 6, 2, 2, '#e8843c'); px(a + 2, by + 6, 2, 2, '#e8843c');
        const w = 2 + (time * 20 % 3 | 0); px(a - 4 - w, by + 9, w, 1, '#8fc7d1'); px(a + 4, by + 9, w, 1, '#8fc7d1');
      }
      px(0, H - 14, W, 14, '#0b0f1c');
      px(6, H - 10, 102, 6, '#f4efe2'); px(7, H - 9, 100, 4, '#0b0f1c');
      px(7, H - 9, Math.ceil(energy), 4, energy < 25 ? (time % 0.4 < 0.2 ? '#ff6f61' : '#8a2f36') : '#ffd257');
      for (let i = 0; i < lives; i++) { px(118 + i * 12, H - 10, 2, 2, '#f4efe2'); px(116 + i * 12, H - 8, 6, 5, '#f4efe2'); px(118 + i * 12, H - 7, 2, 3, '#e8843c'); }
    }
    return { reset, update, draw };
  },
};
