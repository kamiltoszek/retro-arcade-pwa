// RESORAKI: wyścigi zabawkowych aut po podłodze, piasku i biurku. Dwa pierwsze miejsca dają awans.
import { digits } from '../px.js';
const W = 160, H = 200, HUD = 14, SIZE = 480, CELL = 2, GN = SIZE / CELL, HALF = 24, LAPS = 3, STEP = 6;
const STEER = 3.1, ASSIST = 1.8, HELP = 0.3;        // skręt gracza i prostowanie auta wzdłuż toru, w rad/s; HELP: ile sekund prostuje
const RIVALS = [0.76, 0.85, 0.91], VMAX = 88;
const PAINT = [['#e8463c', '#ffd2c8'], ['#3f86d8', '#cfe6ff'], ['#f0b83c', '#fff1c0'], ['#6fbf6a', '#dcf5d6']];
const TRACKS = [
  { ground: ['#5b4a7a', '#534270'], road: ['#b9a7c9', '#af9cc0'], edge: '#f4efe2',      // dywan
    pts: [[80, 120], [150, 65], [330, 65], [410, 130], [400, 230], [335, 285], [330, 350], [265, 415], [140, 415], [70, 330]] },
  { ground: ['#d9b56a', '#cfaa5e'], road: ['#8a7a5c', '#827255'], edge: '#f7ecd0',      // piaskownica
    pts: [[65, 120], [130, 60], [195, 110], [210, 205], [270, 250], [330, 205], [340, 110], [395, 62], [430, 140], [420, 330], [350, 415], [150, 415], [70, 330]] },
  { ground: ['#8a5636', '#7f4e30'], road: ['#4a5266', '#454c60'], edge: '#e8d25a',      // biurko
    pts: [[75, 130], [150, 62], [340, 62], [420, 125], [380, 200], [275, 215], [235, 265], [285, 315], [385, 325], [420, 380], [350, 428], [140, 425], [65, 340]] },
];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Punkty co STEP pikseli wzdłuż gładkiej, zamkniętej krzywej.
// Zakręty są zaokrąglane, żeby dało się je przejechać kierownicą.
const ROUND = 18;
function smooth(pts) {
  const n = pts.length, line = [];
  let raw = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map(k => pts[(i + k + n) % n]);
    for (let j = 0; j < 40; j++) {
      const t = j / 40, f = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      raw.push([f(0), f(1)]);
    }
  }
  const all = raw.length;
  for (let pass = 0; pass < 2; pass++) raw = raw.map((_, i) => {
    let x = 0, y = 0;
    for (let k = -ROUND; k <= ROUND; k++) { const p = raw[(i + k + all) % all]; x += p[0]; y += p[1]; }
    return [x / (2 * ROUND + 1), y / (2 * ROUND + 1)];
  });
  let left = 0;
  raw.forEach((p, i) => {
    const q = raw[(i + 1) % raw.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; left < d; left += STEP) line.push({ x: p[0] + (q[0] - p[0]) * left / d, y: p[1] + (q[1] - p[1]) * left / d });
    left -= d;
  });
  line.forEach((p, i) => { const q = line[(i + 1) % line.length]; p.a = Math.atan2(q.y - p.y, q.x - p.x); });
  return line;
}

export default {
  id: 'resoraki', title: 'RESORAKI', tagline: 'małe auta, duży wyścig',
  help: 'trzymaj A, żeby jechać, i skręcaj w lewo lub w prawo. dwa pierwsze miejsca dają awans',
  pixel: [W, H], touch: 'analog', dirs: 'x', action: 'gaz', more: ['turbo', 'hamuj'],
  options: [{ key: 'foe', label: 'Rywale', def: 1, values: [[0, 'niedzielni'], [1, 'szybcy'], [2, 'ostrzy']] }],
  bestKey: o => String(o.foe),
  icon: ['............', '..########..', '.#........#.', '.#.######.#.', '.#.#....#.#.', '.#.#....#.#.', '.#.######.#.', '.#........#.', '.##########.', '.##########.', '..##....##..', '............'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#b9a7c9', '3 3 3 2 #1c1a22,10 3 3 2 #1c1a22,3 11 3 2 #1c1a22,10 11 3 2 #1c1a22,2 5 12 6 #e8463c,8 6 3 4 #ffd2c8', 'twoje auto. trzymaj A: gaz, lewo i prawo: skręt'],
    ['#b9a7c9', '3 3 3 2 #1c1a22,10 3 3 2 #1c1a22,3 11 3 2 #1c1a22,10 11 3 2 #1c1a22,2 5 12 6 #3f86d8,8 6 3 4 #cfe6ff', 'rywale: możesz ich spychać z drogi'],
    ['#5b4a7a', '0 0 9 16 #b9a7c9,9 0 2 4 #f4efe2,9 8 2 4 #f4efe2', 'pobocze: mocno zwalnia'],
    ['#b9a7c9', '3 3 10 10 #d9743c,4 4 8 4 #f0a060', 'klocek: twarda przeszkoda'],
    ['#b9a7c9', '2 5 12 7 #3a3550,4 3 8 11 #3a3550,5 6 3 2 #6f6890', 'plama: auto traci przyczepność'],
    ['#15121c', '1 6 14 5 #f4efe2,2 7 12 3 #15121c,2 7 9 3 #6fd0e8', 'turbo: gdy pasek jest pełny. hamuj: także cofa'],
    ['#15121c', '2 3 5 5 #e8463c,9 3 5 5 #e8463c,2 11 12 1 #4a4458', 'szanse: miejsce 3 lub 4 zabiera jedną'],
  ],

  create(api) {
    const o = api.options;
    let race, tr, line, near, dist, pic, cars, things, dust, lives, score, turbo, phase, clock, place, cam, wasUp, time, lost;

    const add = n => { score += n; api.score(score); };
    // Mapa odległości od osi toru służy i do rysowania, i do fizyki.
    function buildTrack() {
      tr = TRACKS[race % TRACKS.length]; line = smooth(tr.pts);
      dist = new Float32Array(GN * GN).fill(1e9); near = new Uint16Array(GN * GN);
      const reach = 34;
      line.forEach((p, i) => {
        for (let gy = Math.max(0, (p.y - reach) / CELL | 0); gy < Math.min(GN, (p.y + reach) / CELL); gy++)
          for (let gx = Math.max(0, (p.x - reach) / CELL | 0); gx < Math.min(GN, (p.x + reach) / CELL); gx++) {
            const d = Math.hypot(gx * CELL + 1 - p.x, gy * CELL + 1 - p.y), k = gy * GN + gx;
            if (d < dist[k]) { dist[k] = d; near[k] = i; }
          }
      });
      things = [];
      const n = line.length;
      for (let i = 0, at = 22; at < n - 14; i++, at += Math.floor(rnd(15, 24) - Math.min(race, 6))) {
        const p = line[at], side = Math.random() < 0.5 ? -1 : 1, off = side * rnd(9, 15), solid = i % 2 === 0;
        things.push({ solid, i: at, off, x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off, r: solid ? 5 : 7 });
      }
      pic = document.createElement('canvas'); pic.width = pic.height = SIZE;
      const g = pic.getContext('2d'), dot = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
        const k = gy * GN + gx, d = dist[k], alt = ((gx >> 3) + (gy >> 3)) & 1;
        dot(gx * CELL, gy * CELL, CELL, CELL, d < HALF ? tr.road[alt] : d < HALF + 2.5 && near[k] % 4 < 2 ? tr.edge : tr.ground[alt]);
      }
      for (let i = -HALF; i < HALF; i += 4) for (let j = 0; j < 2; j++) {          // szachownica mety
        const p = line[0]; dot(p.x - Math.sin(p.a) * (i + 2) + Math.cos(p.a) * j * 4 - 2, p.y + Math.cos(p.a) * (i + 2) + Math.sin(p.a) * j * 4 - 2, 4, 4, ((i + HALF) / 4 + j) & 1 ? '#fff' : '#1c1a22');
      }
      for (const t of things) {
        if (t.solid) { dot(t.x - 5, t.y - 4, 11, 11, '#00000044'); dot(t.x - 5, t.y - 5, 10, 10, '#d9743c'); dot(t.x - 4, t.y - 4, 8, 4, '#f0a060'); }
        else { dot(t.x - 7, t.y - 4, 14, 8, '#3a3550'); dot(t.x - 5, t.y - 6, 10, 12, '#3a3550'); dot(t.x - 3, t.y - 3, 3, 2, '#6f6890'); }
      }
    }
    function newRace() {
      buildTrack();
      cars = PAINT.map((c, i) => {
        const k = i === 0 ? 3 : i - 1, p = line[line.length - 5 - k * 4], off = k % 2 ? 9 : -9;
        return { me: i === 0, c, x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off, h: p.a, vx: 0, vy: 0, i: line.length - 5 - k * 4, lap: -1, slip: 0, st: 0, bend: 0, help: 0, away: 0, lane: off,
          top: VMAX * Math.min(1.02, RIVALS[o.foe] + race * 0.015) * (1 - (i - 1) * 0.025), done: 0 };
      });
      dust = []; turbo = 1; phase = 'ready'; clock = 2.4; place = 4; lost = 0;
      cam = { x: cars[0].x, y: cars[0].y };
    }
    function reset() { race = 0; lives = 3; score = 0; time = 0; wasUp = false; newRace(); }
    const total = c => c.lap * line.length + c.i;
    const depth = (x, y) => { const gx = x / CELL | 0, gy = y / CELL | 0; return gx < 0 || gy < 0 || gx >= GN || gy >= GN ? 1e9 : dist[gy * GN + gx]; };

    // Rywale podają kierunek jazdy (tx, ty), gracz skręt kierownicy (steer od -1 do 1).
    function drive(c, dt, tx, ty, gas, boost, steer = null) {
      const off = depth(c.x, c.y) > HALF + 2;
      let fw = c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h);
      if (steer !== null) {
        // Kierownica szybko dochodzi do połowy, a do końca dopiero przy trzymaniu: krótkie naciśnięcie krzyżaka skręca łagodnie jak gałka.
        const wheel = c.st * steer > 0 && Math.abs(c.st) >= 0.5 && Math.abs(steer) > Math.abs(c.st) ? 1.5 : 16;
        c.st += clamp(steer - c.st, -wheel * dt, wheel * dt);
        c.bend += (c.st - c.bend) * Math.min(1, dt);                             // średni skręt: to on zwalnia auto, nie pojedyncze naciśnięcia
        // Chwilę po puszczeniu kierownicy auto samo układa się wzdłuż toru. Dłużej nie, bo sam gaz wygrywałby wyścigi.
        c.help = Math.abs(steer) < 0.15 ? c.help - dt : HELP;
        const road = wrap(line[(c.i + 3) % line.length].a - c.h);
        if (Math.abs(steer) < 0.15 && c.help > 0 && fw > 15 && Math.abs(road) < 1) c.h += clamp(road, -ASSIST * dt, ASSIST * dt);
        c.h += c.st * STEER * clamp(fw / 35, fw < -4 ? -0.6 : 0.3, 1) * (c.slip > 0 ? 0.5 : 1) * dt;
      } else if (gas > 0.05) c.h += clamp(wrap(Math.atan2(ty, tx) - c.h), -4.6 * dt, 4.6 * dt) * (c.slip > 0 ? 0.35 : 1);
      const top = (c.me ? VMAX : c.top) * gas * (off ? 0.55 : 1) * (boost ? 1.45 : 1) * (1 - 0.25 * Math.abs(c.bend));
      const cos = Math.cos(c.h), sin = Math.sin(c.h);
      fw = c.vx * cos + c.vy * sin;
      let sd = -c.vx * sin + c.vy * cos;
      fw += clamp(top - fw, -(off || gas < 0 ? 260 : 90) * dt, (boost ? 230 : 120) * dt);
      sd *= Math.exp(-(c.slip > 0 ? 0.8 : 5.5) * dt);
      c.vx = fw * cos - sd * sin; c.vy = fw * sin + sd * cos;
      c.x = clamp(c.x + c.vx * dt, 6, SIZE - 6); c.y = clamp(c.y + c.vy * dt, 6, SIZE - 6); c.slip -= dt;
      if ((Math.abs(sd) > 26 || boost) && Math.random() < 0.5) dust.push({ x: c.x - cos * 5, y: c.y - sin * 5, t: 0.35 });
      for (const t of things) {
        const dx = c.x - t.x, dy = c.y - t.y, d = Math.hypot(dx, dy) || 1;
        if (t.solid && d < t.r + 4) {
          const v = (c.vx * dx + c.vy * dy) / d;
          c.x = t.x + dx / d * (t.r + 4); c.y = t.y + dy / d * (t.r + 4);
          if (v < 0) { c.vx -= dx / d * v * 1.5; c.vy -= dy / d * v * 1.5; if (c.me && v < -30) { api.buzz('hit'); api.beep(180, 80, 90, 'square', 0.05); } }
        } else if (!t.solid && d < t.r && c.slip <= 0) { c.slip = 0.7; if (c.me) { api.buzz('turn'); api.beep(700, 300, 180, 'triangle', 0.04); } }
      }
      // Postęp liczymy tylko w pobliżu ostatniego miejsca, więc skróty przez środek nic nie dają.
      const n = line.length; let best = 1e9, bi = c.i;
      for (let k = -6; k <= 10; k++) { const j = (c.i + k + n) % n, d = Math.hypot(line[j].x - c.x, line[j].y - c.y); if (d < best) { best = d; bi = j; } }
      if (best < HALF + 24) { if (bi < c.i - n / 2) c.lap++; else if (bi > c.i + n / 2) c.lap--; c.i = bi; c.away = 0; }
      else if ((c.away += dt) > 1.3) { const p = line[c.i]; Object.assign(c, { x: p.x, y: p.y, h: p.a, vx: 0, vy: 0, away: 0 }); if (c.me) api.buzz('warn'); }
    }
    function pilot(c, dt) {
      const n = line.length, ahead = things.find(t => { const g = (t.i - c.i + n) % n; return g > 0 && g < 13; });
      const want = ahead ? -Math.sign(ahead.off) * 8 : clamp(c.lane, -9, 9);
      c.lane += clamp(want - c.lane, -30 * dt, 30 * dt);
      const p = line[(c.i + 6) % n], tx = p.x - Math.sin(p.a) * c.lane - c.x, ty = p.y + Math.cos(p.a) * c.lane - c.y;
      const bend = Math.abs(wrap(Math.atan2(ty, tx) - c.h)), gap = total(cars[0]) - total(c);
      drive(c, dt, tx, ty, clamp(1.05 - bend * 0.5, 0.45, 1) * (gap > 25 ? 1.07 : gap < -30 ? 0.9 : 1), false);
    }
    function update(dt, input) {
      time += dt; clock -= dt;
      const me = cars[0];
      for (const d of dust) d.t -= dt; dust = dust.filter(d => d.t > 0);
      if (phase === 'ready') {
        if (Math.ceil(clock / 0.8) !== Math.ceil((clock + dt) / 0.8)) api.beep(clock <= 0 ? 880 : 440, clock <= 0 ? 880 : 440, 120, 'square', 0.05);
        if (clock > 0) return;
        phase = 'race'; clock = 0; api.buzz('place');
      }
      if (phase === 'end') {
        if (clock > 0) { for (const c of cars) pilot(c, dt); aimCam(dt); return; }
        if (lives <= 0) { api.over(); return; }
        race++; newRace(); return;
      }
      const up = input.b || input.up;                   // strzałki góra i dół działają na klawiaturze
      if (up && !wasUp && turbo >= 1) { turbo = 0; lost = 1; api.buzz('turn'); api.beep(200, 900, 350, 'sawtooth', 0.04); }
      wasUp = up; lost -= dt; turbo = Math.min(1, turbo + dt / 6);
      const lap = me.lap;
      drive(me, dt, 0, 0, input.c || input.down ? -0.3 : input.action || lost > 0 ? 1 : 0, lost > 0, input.x);
      for (const c of cars) if (!c.me) pilot(c, dt);
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const a = cars[i], b = cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d >= 9) continue;
        const nx = dx / d, ny = dy / d, push = (9 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        if (v < 0) { a.vx += nx * v * 0.8; a.vy += ny * v * 0.8; b.vx -= nx * v * 0.8; b.vy -= ny * v * 0.8; if (a.me && v < -25) { api.buzz('tap'); api.beep(240, 140, 50, 'square', 0.03); } }
      }
      const now = 1 + cars.filter(c => !c.me && (c.done || total(c) > total(me))).length;
      if (now < place && clock < 0 && me.lap >= 0) api.beep(600, 900, 80, 'triangle', 0.04);
      place = now;
      for (const c of cars) if (!c.done && c.lap >= LAPS) c.done = 1;
      if (me.lap > lap && me.lap > 0 && me.lap < LAPS) { add(20); api.beep(660, 990, 150, 'triangle', 0.07); api.buzz('pick'); }
      if (me.done || cars.filter(c => c.done).length === 3) {
        phase = 'end'; clock = 2.6; add([300, 150, 50, 0][place - 1]);
        if (place > 2) { lives--; api.buzz('hurt'); api.beep(300, 90, 500, 'sawtooth', 0.05); } else { api.buzz('level'); api.beep(440, 1320, 400, 'triangle', 0.08); }
      }
      aimCam(dt);
    }
    function aimCam(dt) {
      const me = cars[0], k = Math.min(1, dt * 5);
      cam.x += (me.x + me.vx * 0.35 - cam.x) * k; cam.y += (me.y + me.vy * 0.35 - cam.y) * k;
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), w, h); };
      const vh = H - HUD, ox = Math.round(clamp(cam.x - W / 2, 0, SIZE - W)), oy = Math.round(clamp(cam.y - vh / 2, 0, SIZE - vh));
      cx.drawImage(pic, -ox, -oy);
      for (const d of dust) px(d.x - ox - 1, d.y - oy - 1, 2, 2, '#ffffff77');
      for (const c of cars) {
        const bx = Math.round(c.x) - ox, by = Math.round(c.y) - oy, cos = Math.cos(c.h), sin = Math.sin(c.h);
        if (bx < -8 || by < -8 || bx > W + 8 || by > vh + 8) continue;
        px(bx - 4, by - 2, 10, 7, '#00000033');
        for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
          const u = dx * cos + dy * sin, v = Math.abs(-dx * sin + dy * cos);
          if (Math.abs(u) > 6 || v > 4.2) continue;
          const wheel = v > 3 && Math.abs(Math.abs(u) - 3.5) < 1.5;
          if (v > 3 && !wheel) continue;
          px(bx + dx, by + dy, 1, 1, wheel ? '#1c1a22' : u > 0 && u < 3 && v < 2.2 ? c.c[1] : c.c[0]);
        }
      }
      const me = cars[0];
      px(0, vh, W, HUD, '#15121c');
      digits(cx, place, 6, vh + 2, place < 3 ? '#ffd257' : '#ff8f7a', 2);
      digits(cx, '/4', 15, vh + 5, '#8b84a0');
      digits(cx, clamp(me.lap + 1, 1, LAPS) + '/' + LAPS, 34, vh + 5, '#f4efe2');
      px(56, vh + 4, 50, 6, '#f4efe2'); px(57, vh + 5, 48, 4, '#15121c'); px(57, vh + 5, Math.floor(turbo * 48), 4, turbo >= 1 ? '#6fd0e8' : '#3a6a7a');
      for (let i = 0; i < lives; i++) px(116 + i * 9, vh + 4, 6, 6, '#e8463c');
      for (const c of cars) if (!c.me) {                                       // kreska na brzegu: rywal poza ekranem
        const a = c.x - ox, b = c.y - oy; if (a >= 0 && a < W && b >= 0 && b < vh) continue;
        px(clamp(a, 1, W - 5), clamp(b, 1, vh - 5), 4, 4, c.c[0]);
      }
      if (phase === 'ready') for (let i = 0; i < 3; i++) { px(56 + i * 17, 40, 14, 14, '#15121c'); px(58 + i * 17, 42, 10, 10, clock < 2.4 - (i + 1) * 0.6 ? '#ffd257' : '#4a4458'); }
      if (phase === 'end') { px(58, 56, 44, 50, '#15121c'); digits(cx, place, 68, 61, place < 3 ? '#ffd257' : '#ff8f7a', 8); }
    }
    return { reset, update, draw };
  },
};
