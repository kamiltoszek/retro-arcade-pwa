// KRET: kopiesz w głąb, goni Cię fala powodzi, a deszcz, jeziora i lawa spływają Twoimi tunelami.
const W = 160, H = 200, S = 10, COLS = 16, VIEW = 19, HUD = 14, CHUNK = 12, FULL = 8;
const OPEN = 0, DIRT = 1, ROCK = 2, GEM = 3, PROP = 4, BASALT = 5;
const RAIN = [2, 6, 14], GROUND = 4, MAXP = 5;
const HOLD = 2.5;                       // fala stoi tyle sekund po postawieniu podpory
// Zależnie od deszczu: prędkość fali (wiersze/s), jej największy dystans za kretem, zapas powietrza (s).
const SPEED = [0.45, 0.8, 1.25], LEAD = [15, 11, 8], AIR = [6.5, 5, 3.8];
const SOIL = [['#a8683a', '#8f5530', '#3b2119'], ['#7f7a4a', '#69653c', '#29291d'], ['#4f7180', '#40606f', '#182831'], ['#7d5583', '#68456f', '#2a1a30']];
const DIRS = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
const rnd = (a, b) => a + Math.random() * (b - a);
const int = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default {
  id: 'kret', title: 'KRET', tagline: 'kop i nie utoń',
  help: 'uciekaj w głąb przed falą i zbieraj kryształy. A stawia podporę: odcina tunel i na chwilę wstrzymuje falę',
  pixel: [W, H], touch: 'stick', action: 'podpora',
  options: [{ key: 'rain', label: 'Deszcz', def: 1, values: [[0, 'mżawka'], [1, 'deszcz'], [2, 'ulewa']] }],
  bestKey: o => 'fala' + o.rain,   // osobne rekordy: wersja bez fali była dużo łatwiejsza
  icon: ['............', '....####....', '...######...', '..##.##.##..', '..########..', '#.###..###.#', '##.######.##', '.#.######.#.', '...######...', '....#..#....', '.#........#.', '###..##..###'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#3b2119', '3 3 10 10 #4a3f55,4 2 8 12 #4a3f55,4 3 5 2 #6b5c79,12 7 3 2 #ff9fa6,10 5 1 1 #fff,10 12 3 2 #ffc2b0,4 12 3 2 #ffc2b0', 'ty. kop w dół, byle dalej od wody'],
    ['#a8683a', '0 0 16 8 #2f6fc4,0 7 4 2 #d8efff,4 8 4 2 #d8efff,8 7 4 2 #d8efff,12 8 4 2 #d8efff', 'fala: goni cię z góry i przyspiesza'],
    ['#a8683a', '6 3 5 9 #2fb5d6,4 6 9 3 #2fb5d6,7 5 3 4 #8df0ff', 'kryształ: punkty. co 5 dostajesz podporę'],
    ['#3b2119', '1 1 14 3 #d9a55b,2 4 3 12 #b07a3a,11 4 3 12 #b07a3a,5 5 6 11 #8a5a2b', 'podpora (A): zatyka tunel, wstrzymuje falę'],
    ['#a8683a', '2 2 12 12 #8b8a92,2 10 12 4 #5f5e69,4 4 4 2 #b9b8bf', 'głaz: nie przekopiesz, omiń'],
    ['#3b2119', '0 5 16 11 #e5532d,0 5 16 1 #ffd257,3 9 4 1 #ffa53d,10 12 4 1 #ffa53d', 'lawa: zabija. woda zmienia ją w bazalt'],
    ['#15100f', '1 6 14 5 #f4efe2,2 7 12 3 #15100f,2 7 8 3 #7fd0ff', 'powietrze: ucieka, gdy jesteś pod wodą'],
  ],

  create(api) {
    const o = api.options;
    let rows, first, path, cam, mole, tap, wasA, props, gems, air, lives, safe, score, deepest, rainAcc, tWater, tLava, sparks, time, dead, flood, hold;

    const at = r => rows[r - first];
    const solid = (c, r) => c < 0 || c >= COLS || !at(r) || at(r).t[c] !== OPEN;
    const add = n => { score += n; api.score(score); };
    const blank = t => ({ t: Array(COLS).fill(t), w: Array(COLS).fill(0), l: Array(COLS).fill(0), n: Array.from({ length: COLS }, () => Math.random()) });

    function pool(base, kind, safePath) {
      const cx = rnd(2, COLS - 3), cy = base + rnd(3, CHUNK - 3), rx = rnd(1.4, kind === 'w' ? 3.6 : 2.4), ry = rnd(0.8, 1.7);
      for (let r = base; r < base + CHUNK; r++) for (let c = 0; c < COLS; c++) {
        if (((c - cx) / rx) ** 2 + ((r - cy) / ry) ** 2 > 1) continue;
        if (kind === 'l' && safePath.has(c + ',' + r)) continue;
        const q = at(r);
        if (q.w[c] || q.l[c]) continue;
        q.t[c] = OPEN; q[kind][c] = FULL;
      }
    }
    // Każdy fragment ma ukrytą ścieżkę bez skał i lawy, więc zawsze da się zejść niżej.
    function addChunk() {
      const base = first + rows.length, level = base / 25, free = new Set();
      for (let i = 0; i < CHUNK; i++) rows.push(blank(DIRT));
      for (let r = base; r < base + CHUNK; r++) {
        const next = clamp(path + int(-2, 2), 1, COLS - 2);
        for (let c = Math.min(path, next); c <= Math.max(path, next); c++) free.add(c + ',' + r);
        path = next;
      }
      const rock = Math.min(0.17, 0.07 + level * 0.015);
      for (let r = base; r < base + CHUNK; r++) for (let c = 0; c < COLS; c++) {
        const k = Math.random();
        if (k < rock) { if (!free.has(c + ',' + r)) at(r).t[c] = ROCK; } else if (k < rock + 0.065) at(r).t[c] = GEM;
      }
      if (base < 10) return;
      for (let i = int(1, 2); i > 0; i--) pool(base, 'w', free);
      for (let i = int(level > 1 ? 1 : 0, Math.min(3, 1 + Math.floor(level / 2))); i > 0; i--) pool(base, 'l', free);
    }
    function reset() {
      rows = Array.from({ length: GROUND }, () => blank(OPEN)); first = 0; path = 8; cam = 0;
      mole = { c: 8, r: GROUND - 1, pc: 8, pr: GROUND - 1, t: 1, d: 1, face: 1, back: null };
      tap = null; wasA = false; props = 3; gems = 0; air = 1; lives = 3; safe = 0; score = 0; deepest = GROUND - 1;
      rainAcc = 0; tWater = 0; tLava = 0; sparks = []; time = 0; dead = false; flood = -5; hold = 0;
      while (rows.length < 40) addChunk();
    }
    function burst(c, r, col, n = 8) {
      for (let i = 0; i < n; i++) sparks.push({ x: c * S + 5, y: r * S + 5, vx: rnd(-35, 35), vy: rnd(-45, 20), t: rnd(0.2, 0.5), c: col });
    }

    function flow(k, lo, hi) {
      const other = k === 'w' ? 'l' : 'w';
      for (let r = hi; r >= lo; r--) {
        const q = at(r), b = at(r + 1);
        for (let c = 0; c < COLS; c++) {
          if (!q[k][c]) continue;
          if (k === 'w') {
            for (const [dx, dy] of DIRS) {                 // woda gasi lawę: powstaje kruchy bazalt
              const n = at(r + dy), cc = c + dx;
              if (!q.w[c] || !n || cc < 0 || cc >= COLS || !n.l[cc]) continue;
              n.l[cc] = 0; n.t[cc] = BASALT; q.w[c] = Math.max(0, q.w[c] - 2);
              burst(cc, r + dy, '#e8e4da', 5); add(5); api.beep(1400, 500, 90, 'sawtooth', 0.015);
            }
          }
          if (b && b.t[c] === OPEN && !b[other][c]) {
            const m = Math.min(q[k][c], FULL - b[k][c]); q[k][c] -= m; b[k][c] += m;
          }
          const s = Math.random() < 0.5 ? 1 : -1;
          for (const cc of [c + s, c - s]) {
            if (cc < 0 || cc >= COLS || q.t[cc] !== OPEN || q[other][cc]) continue;
            const diff = q[k][c] - q[k][cc];
            if (diff > 1) { q[k][c] -= diff >> 1; q[k][cc] += diff >> 1; }
          }
          if (k === 'w' && q.w[c] === 1 && Math.random() < 0.03) q.w[c] = 0;   // cienka warstwa wsiąka
        }
      }
    }
    function rain(dt) {
      rainAcc += RAIN[o.rain] * (1 + deepest / 90) * dt;
      const q = at(Math.max(first, Math.floor(cam), Math.floor(flood) + 1));
      if (!q) return;
      while (rainAcc >= 1) {
        rainAcc--;
        const free = q.t.map((t, c) => c).filter(c => q.t[c] === OPEN && !q.l[c] && q.w[c] < FULL);
        if (free.length) q.w[free[int(0, free.length - 1)]]++;
      }
    }

    // Fala zalewa wszystko z góry. Przyspiesza z głębokością i nigdy nie zostaje daleko w tyle.
    function chase(dt) {
      hold = Math.max(0, hold - dt);
      if (!hold) flood += SPEED[o.rain] * (1 + deepest / 220) * dt;
      if (deepest >= GROUND + LEAD[o.rain]) flood = Math.max(flood, mole.r - LEAD[o.rain]);
      for (let r = Math.max(first, 0); r <= flood && at(r); r++) for (let c = 0; c < COLS; c++) {
        const q = at(r); if (q.t[c] === OPEN && !q.l[c]) q.w[c] = FULL;
      }
    }

    function step(dx, dy) {
      const c = mole.c + dx, r = mole.r + dy;
      if (dx) mole.face = dx;
      if (c < 0 || c >= COLS || r < Math.max(GROUND - 1, Math.ceil(cam))) return false;
      const q = at(r), t = q.t[c];
      if (t === ROCK) return false;
      mole.d = t === BASALT ? 0.3 : t === OPEN ? (q.w[c] > 3 ? 0.19 : 0.11) : Math.min(0.27, 0.19 + r / 1500);
      if (t !== OPEN) {
        q.t[c] = OPEN;
        burst(c, r, t === GEM ? '#8df0ff' : SOIL[Math.floor(r / 25) % 4][0], t === GEM ? 10 : 4);
        if (t === GEM) {
          add(15); gems++; api.buzz('pick'); api.beep(700, 1400, 100, 'triangle', 0.08);
          if (gems % 5 === 0) props = Math.min(MAXP, props + 1);
        } else if (t === PROP) props = Math.min(MAXP, props + 1);
        else api.beep(130, 80, 40, 'square', 0.02);
      }
      mole.back = [mole.c, mole.r]; mole.pc = mole.c; mole.pr = mole.r; mole.c = c; mole.r = r; mole.t = 0;
      if (r > deepest) {
        add(2 * (r - deepest)); deepest = r;
        if (r % 25 === 0) { props = Math.min(MAXP, props + 1); api.beep(440, 1100, 300, 'triangle', 0.08); api.buzz('level'); }
      }
      return true;
    }
    function brace() {
      if (!props || !mole.back) return;
      const [c, r] = mole.back, q = at(r);
      if (!q || r < GROUND || q.t[c] !== OPEN || (c === mole.c && r === mole.r)) return;
      q.t[c] = PROP; q.w[c] = q.l[c] = 0; props--; hold = HOLD; api.buzz('place'); api.beep(240, 180, 90, 'square', 0.05);
    }
    function crash() {
      burst(mole.c, mole.r, '#ffb0a8', 20); api.buzz('hurt'); api.beep(200, 45, 400, 'sawtooth');
      if (--lives <= 0) { dead = true; api.over(); return; }
      flood = Math.min(flood, mole.r - LEAD[o.rain]); hold = 1;
      for (let r = Math.max(first, Math.floor(flood) + 1); r <= mole.r; r++) at(r).w.fill(0);
      for (let r = mole.r - 3; r <= mole.r + 3; r++) for (let c = mole.c - 3; c <= mole.c + 3; c++) {
        const q = at(r); if (!q || c < 0 || c >= COLS) continue;
        q.w[c] = 0;
        if (q.l[c]) { q.l[c] = 0; if (c !== mole.c || r !== mole.r) q.t[c] = BASALT; }
      }
      air = 1; safe = 2;
    }

    function update(dt, input) {
      time += dt; safe -= dt;
      mole.t = Math.min(1, mole.t + dt / mole.d);
      if (input.action && !wasA) brace();
      wasA = !!input.action;
      if (mole.t >= 1) {
        const dir = tap ?? DIRS.find(d => input[d[2]] && !blocked(d)) ?? DIRS.find(d => input[d[2]]);
        tap = null;
        if (dir) step(dir[0], dir[1]);
        else if (at(mole.r).w[mole.c] > 5 && !solid(mole.c, mole.r - 1) && at(mole.r - 1).w[mole.c] > 2) step(0, -1);   // wyporność
      }
      cam = Math.max(cam, cam + (mole.r - 7 - cam) * Math.min(1, dt * 6));
      while (first + rows.length < cam + VIEW + CHUNK) addChunk();
      const drop = Math.floor(cam) - 2 - first;
      if (drop > 0) { rows.splice(0, drop); first += drop; }

      chase(dt); rain(dt);
      const lo = Math.max(first, Math.floor(flood) + 1), hi = Math.min(first + rows.length - 2, Math.ceil(cam) + VIEW + 3);
      for (tWater += dt; tWater > 0.06; tWater -= 0.06) flow('w', lo, hi);
      for (tLava += dt; tLava > 0.32; tLava -= 0.32) flow('l', lo, hi);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; s.t -= dt; }
      sparks = sparks.filter(s => s.t > 0);

      const q = at(mole.r);
      if (q.l[mole.c] && safe <= 0) { crash(); return; }
      const under = q.w[mole.c] > 4, was = air;
      air = clamp(air + (under ? -dt / AIR[o.rain] : dt / 2.5), 0, 1);
      if (under && air < 0.4 && Math.floor(was * 12) !== Math.floor(air * 12)) { api.beep(520, 380, 70, 'triangle', 0.07); api.buzz('warn'); }
      if (air <= 0) crash();
    }
    const blocked = d => {
      const c = mole.c + d[0], r = mole.r + d[1];
      return c < 0 || c >= COLS || r < Math.max(GROUND - 1, Math.ceil(cam)) || at(r).t[c] === ROCK;
    };
    function press(x, y) { tap = DIRS.find(d => d[0] === x && d[1] === y) ?? null; }

    function draw(cx) {
      const oy = Math.round(cam * S);
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      px(0, 0, W, H, '#8fa3b5');
      for (let r = Math.max(first, Math.floor(cam)); r <= cam + VIEW; r++) {
        const q = at(r); if (!q) continue;
        const y = r * S - oy, [a, b, dark] = SOIL[Math.floor(r / 25) % 4];
        for (let c = 0; c < COLS; c++) {
          const x = c * S, t = q.t[c], n = q.n[c];
          if (r < GROUND) { if ((time * 9 + n * 9 | 0) % 5 === 0) px(x + n * 9, y + (time * 60 + n * 40) % 10, 1, 4, '#d5e2ea'); }
          else px(x, y, S, S, t === OPEN || t === PROP ? dark : a);
          if (t === DIRT || t === GEM) {
            px(x + (n * 7 | 0), y + (n * 53 % 7 | 0), 3, 2, b); px(x + (n * 31 % 8 | 0), y + (n * 17 % 8 | 0), 2, 2, b);
            if (r === GROUND) px(x, y, S, 3, '#6fae4e');
          }
          if (t === ROCK) { px(x, y, S, S, b); px(x + 1, y + 1, 8, 8, '#8b8a92'); px(x + 1, y + 6, 8, 3, '#5f5e69'); px(x + 2, y + 2, 3, 2, '#b9b8bf'); }
          if (t === BASALT) { px(x, y, S, S, '#3a3640'); px(x + 2, y + 2, 2, 3, '#57515f'); px(x + 6, y + 5, 2, 3, '#57515f'); }
          if (t === GEM) { const g = Math.sin(time * 4 + n * 20) > 0.6; px(x + 3, y + 2, 4, 6, '#2fb5d6'); px(x + 2, y + 4, 6, 2, '#2fb5d6'); px(x + 4, y + 3, 2, 3, g ? '#fff' : '#8df0ff'); }
          if (t === PROP) { px(x, y, S, 2, '#d9a55b'); px(x + 1, y + 2, 2, 8, '#b07a3a'); px(x + 7, y + 2, 2, 8, '#b07a3a'); px(x + 3, y + 3, 4, 7, '#8a5a2b'); }
          const w = q.w[c], l = q.l[c];
          if (w) { const h = Math.max(1, Math.round(w / FULL * S)), top = !(at(r - 1)?.w[c]); px(x, y + S - h, S, h, '#3f86d8'); if (top) px(x, y + S - h, S, 1, '#a9d6ff'); else if (n > 0.7) px(x + 3, y + (time * 8 + n * 10) % 9, 2, 1, '#6aa9ec'); }
          if (l) { const h = Math.max(1, Math.round(l / FULL * S)); px(x, y + S - h, S, h, '#e5532d'); px(x, y + S - h, S, 1, '#ffd257'); if (Math.sin(time * 3 + n * 30) > 0) px(x + (n * 7 | 0), y + S - Math.ceil(h / 2), 3, 1, '#ffa53d'); }
        }
      }
      const fy = Math.floor(flood + 1) * S - oy;
      if (fy > 0) {
        cx.globalAlpha = 0.45; px(0, 0, W, fy, '#2f6fc4'); cx.globalAlpha = 1;
        for (let x = 0; x < W; x += 4) px(x, fy - 2 + Math.round(Math.sin(x * 0.12 + time * (hold ? 1 : 5)) * 1.5), 4, 2, hold ? '#d9a55b' : '#d8efff');
      }
      for (const s of sparks) px(s.x, s.y - oy, 2, 2, s.c);
      if (!dead && (safe <= 0 || time % 0.2 < 0.12)) {
        const x = Math.round((mole.pc + (mole.c - mole.pc) * mole.t) * S), y = Math.round((mole.pr + (mole.r - mole.pr) * mole.t) * S) - oy;
        const f = mole.face, p = mole.t < 1 && time % 0.16 < 0.08 ? 1 : 0, m = (a, w) => f > 0 ? x + a : x + S - a - w;
        px(x + 1, y + 1, 8, 8, '#4a3f55'); px(x + 2, y, 6, 10, '#4a3f55'); px(x + 2, y + 1, 4, 2, '#6b5c79');
        px(m(8, 3), y + 4, 3, 2, '#ff9fa6'); px(m(6, 1), y + 3, 1, 1, '#fff');
        px(m(6, 3), y + 7 - p, 3, 2, '#ffc2b0'); px(m(1, 3), y + 7 + p, 3, 2, '#ffc2b0');
      }
      px(0, H - HUD, W, HUD, '#15100f');
      px(5, H - 10, 62, 6, '#f4efe2'); px(6, H - 9, 60, 4, '#15100f');
      px(6, H - 9, Math.ceil(air * 60), 4, air < 0.4 ? (time % 0.3 < 0.15 ? '#ff6f61' : '#8a2f36') : '#7fd0ff');
      for (let i = 0; i < props; i++) { px(76 + i * 9, H - 11, 7, 2, '#d9a55b'); px(77 + i * 9, H - 9, 1, 6, '#b07a3a'); px(81 + i * 9, H - 9, 1, 6, '#b07a3a'); }
      for (let i = 0; i < lives; i++) { px(126 + i * 11, H - 10, 7, 6, '#7a688a'); px(131 + i * 11, H - 8, 3, 2, '#ff9fa6'); }
    }
    return { reset, update, draw, press };
  },
};
