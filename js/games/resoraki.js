// RESORAKI: wyścigi i drift zabawkowych aut po podłodze, piasku i biurku. Dwa pierwsze miejsca dają awans.
import { digits } from '../px.js';
const W = 160, H = 200, HUD = 14, SIZE = 480, CELL = 2, GN = SIZE / CELL, HALF = 24, LAPS = 3, STEP = 6;
const STEER = 3.1, ASSIST = 1.8, HELP = 0.3;        // skręt gracza i prostowanie auta wzdłuż toru, w rad/s; HELP: ile sekund prostuje
const RIVALS = [0.8, 0.9, 0.97], VMAX = 88;
// Drift: przyczepność boczna, próg kąta poślizgu, ile kroków toru podnosi mnożnik ile sekund seria czeka na następny poślizg i ile może dzielić dwa tąpnięcia w gaz.
const GRIP = 2, SLIDE = 0.2, LINK = 12, REST = 0.9, TAP = 0.32, SKILL = [0.6, 0.85, 1.1], BOLD = [0.3, 0.42, 0.55];   // SKILL: mnożnik punktów rywali, BOLD: do jakiego kąta trzymają ręczny
const PAINT = [['#e8463c', '#ffd2c8', '#a82a2c'], ['#3f86d8', '#cfe6ff', '#285a9c'], ['#f0b83c', '#fff1c0', '#b07a20'], ['#6fbf6a', '#dcf5d6', '#3f8446']];
// Pół auta od osi do koła, tył po lewej: B lakier, D cień, L pasek, K szyba, W odblask, O koło, T światło stopu, F reflektor.
const CAR = ['DLLKLLLLKLLLL', 'DBBKBBBBWBBBB', 'TBBKBBBBWBBBF', 'DBBDKKKKDBBBD', '..OOO...OOO..'];
const TRACKS = [
  { ground: ['#5b4a7a', '#514069', '#8a6aa0'], road: ['#b9a7c9', '#b09dc2', '#a593b8'], edge: '#f4efe2', shade: '#43355a', dust: '#8d7bab', props: ['brick', 'ball', 'crayon'],      // dywan
    motif: (x, y) => { const a = Math.abs(x % 24 - 12) + Math.abs(y % 24 - 12); return a === 12 ? 1 : a < 2 ? 2 : a === 6 ? 1 : 0; },
    pts: [[80, 120], [150, 65], [330, 65], [410, 130], [400, 230], [335, 285], [330, 350], [265, 415], [140, 415], [70, 330]] },
  { ground: ['#d9b56a', '#cda75a', '#e6c883'], road: ['#8a7a5c', '#837356', '#77684c'], edge: '#f7ecd0', shade: '#b08c48', dust: '#ecd49a', props: ['bucket', 'shovel', 'star'],      // piaskownica
    motif: (x, y) => { const a = Math.sin(y * 0.75 + Math.sin(x * 0.11) * 2.6 + Math.sin(y * 0.05) * 3); return a > 0.8 ? 1 : a < -0.93 ? 2 : 0; },
    pts: [[65, 120], [130, 60], [195, 110], [210, 205], [270, 250], [330, 205], [340, 110], [395, 62], [430, 140], [420, 330], [350, 415], [150, 415], [70, 330]] },
  { ground: ['#8a5636', '#7f4e30', '#6a3f26'], road: ['#4a5266', '#454c60', '#3d4456'], edge: '#e8d25a', shade: '#573320', dust: '#b08a68', props: ['paper', 'pencil', 'eraser', 'coin'],      // biurko
    motif: (x, y) => { const k = y / 30 | 0; return y % 30 === 0 || y % 30 && (x + k * 77) % 130 === 0 ? 2 : Math.sin(y * 1.7 + Math.sin(x * 0.05 + k * 2) * 2.5) > 0.72 ? 1 : 0; },
    pts: [[75, 130], [150, 62], [340, 62], [420, 125], [380, 200], [275, 215], [235, 265], [285, 315], [385, 325], [420, 380], [350, 428], [140, 425], [65, 340]] },
];
// Ozdoby poza torem. dot(x, y, w, h, kolor) i disc(x, y, r, kolor) liczą od środka ozdoby; hue wybiera kolor.
const PROPS = {
  brick(dot, disc, hue) {
    const [a, b, c] = PAINT[hue]; dot(-11, -4, 26, 16, '#00000033'); dot(-13, -8, 26, 16, c); dot(-13, -8, 26, 13, a);
    for (const x of [-10, -2, 6]) for (const y of [-7, -1]) { dot(x, y + 1, 4, 4, c); dot(x, y, 4, 4, a); dot(x, y, 3, 1, b); }
  },
  ball(dot, disc, hue) { const [a, b, c] = PAINT[hue]; disc(3, 3, 11, '#00000033'); disc(0, 0, 11, c); disc(-1, -1, 10, a); dot(-10, -2, 19, 4, '#f4efe2'); disc(-4, -6, 2, b); },
  crayon(dot, disc, hue) { const [a, b, c] = PAINT[hue]; dot(-12, 0, 32, 7, '#00000033'); dot(-14, -3, 26, 7, a); dot(-14, -3, 26, 2, b); dot(-9, -3, 2, 7, c); dot(7, -3, 2, 7, c); dot(12, -2, 3, 5, a); dot(15, -1, 3, 3, c); },
  bucket(dot, disc, hue) { const [a, b, c] = PAINT[hue]; disc(3, 4, 12, '#00000033'); disc(0, 0, 12, c); disc(0, -1, 11, a); disc(0, 0, 9, c); disc(0, 1, 8, '#c49a4e'); disc(-1, 0, 5, '#e6c883'); dot(-13, -1, 3, 3, b); dot(11, -1, 3, 3, b); },
  shovel(dot, disc, hue) { const [a, b, c] = PAINT[hue]; dot(-14, 1, 34, 4, '#00000033'); dot(-16, -2, 20, 4, a); dot(-16, -2, 20, 1, b); dot(-18, -5, 3, 10, c); dot(4, -6, 11, 12, a); dot(15, -4, 3, 8, a); dot(6, -3, 9, 6, c); },
  star(dot, disc) { disc(2, 3, 9, '#00000022'); for (let i = 0; i < 5; i++) for (let k = 0; k < 11; k++) disc(Math.sin(i * 1.2566) * k, -Math.cos(i * 1.2566) * k, 3 - k / 4, k < 5 ? '#f0946a' : '#dc7650'); dot(-1, -1, 2, 2, '#ffd2b0'); },
  paper(dot) { dot(-10, -12, 26, 32, '#00000033'); dot(-13, -16, 26, 32, '#f4efe2'); dot(-9, -16, 1, 32, '#e8a0a0'); for (let y = -11; y < 14; y += 4) dot(-13, y, 26, 1, '#b8cbe0'); dot(-6, -9, 14, 1, '#5a5f80'); dot(-6, -5, 10, 1, '#5a5f80'); dot(-6, -1, 12, 1, '#5a5f80'); },
  pencil(dot) { dot(-18, 1, 40, 6, '#00000033'); dot(-20, -2, 4, 6, '#e88a9a'); dot(-16, -2, 3, 6, '#c8c8d0'); dot(-13, -2, 26, 6, '#f0b83c'); dot(-13, -2, 26, 2, '#ffdc80'); dot(-13, 2, 26, 2, '#b8842a'); dot(13, -1, 4, 4, '#f0d0a0'); dot(17, 0, 3, 2, '#1c1a22'); },
  eraser(dot) { dot(-8, -3, 21, 12, '#00000033'); dot(-10, -6, 20, 12, '#d8d4e0'); dot(-10, -6, 20, 9, '#f4efe2'); dot(-3, -6, 13, 9, '#3f86d8'); dot(-3, 3, 13, 3, '#285a9c'); },
  coin(dot, disc) { disc(2, 2, 8, '#00000033'); disc(0, 0, 8, '#a87a28'); disc(0, -1, 7, '#e8c050'); disc(0, -1, 5, '#cfa03a'); dot(-1, -4, 2, 6, '#fff1c0'); },
};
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
  id: 'resoraki', title: 'RESORAKI', tagline: 'małe auta, wyścigi i drift',
  help: 'trzymaj A i skręcaj, dwa tąpnięcia w A to turbo. dwa pierwsze miejsca dają awans',
  pixel: [W, H], touch: 'analog', dirs: 'x', action: 'gaz',
  options: [{ key: 'mode', label: 'Zawody', def: 'race', values: [['race', 'wyścig'], ['drift', 'drift']] },
    { key: 'foe', label: 'Rywale', def: 1, values: [[0, 'niedzielni'], [1, 'szybcy'], [2, 'ostrzy']] }],
  bestKey: o => (o.mode === 'drift' ? 'e' : 'r') + o.foe,       // stare klucze: sam numer to wyścigi z dawną fizyką, 'd' to drift ze słabszymi rywalami
  icon: ['............', '..########..', '.#........#.', '.#.######.#.', '.#.#....#.#.', '.#.#....#.#.', '.#.######.#.', '.#........#.', '.##########.', '.##########.', '..##....##..', '............'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#b9a7c9', '3 3 3 2 #1c1a22,10 3 3 2 #1c1a22,3 11 3 2 #1c1a22,10 11 3 2 #1c1a22,2 4 12 8 #a82a2c,2 5 12 6 #e8463c,4 5 1 6 #2a3048,9 5 2 6 #2a3048,2 7 12 2 #ffd2c8,13 5 1 1 #fff6c0,13 10 1 1 #fff6c0', 'twoje auto. trzymaj A: gaz, lewo i prawo: skręt'],
    ['#b9a7c9', '3 3 3 2 #1c1a22,10 3 3 2 #1c1a22,3 11 3 2 #1c1a22,10 11 3 2 #1c1a22,2 4 12 8 #285a9c,2 5 12 6 #3f86d8,4 5 1 6 #2a3048,9 5 2 6 #2a3048,2 7 12 2 #cfe6ff,13 5 1 1 #fff6c0,13 10 1 1 #fff6c0', 'rywale: możesz ich spychać z drogi'],
    ['#5b4a7a', '0 0 9 16 #b9a7c9,9 0 2 4 #e8463c,9 4 2 4 #f4efe2,9 8 2 4 #e8463c,9 12 2 4 #f4efe2,11 0 2 16 #43355a', 'pobocze: zwalnia, a w drifcie kasuje serię'],
    ['#b9a7c9', '1 3 7 9 #a8501f,1 3 7 7 #d9743c,2 4 2 2 #f0a060,5 4 2 2 #f0a060,2 7 2 2 #f0a060,5 7 2 2 #f0a060,9 5 6 6 #3a3550,10 4 4 8 #3a3550,10 6 2 1 #8f88b4', 'klocek: zatrzymuje. plama: auto się ślizga'],
    ['#b9a7c9', '0 3 7 2 #6d6278,0 10 7 2 #6d6278,1 5 3 4 #f4efe2,7 3 7 9 #a82a2c,7 4 7 7 #e8463c,10 4 2 7 #2a3048,7 7 7 1 #ffd2c8', 'drift: punkty za jazdę bokiem, seria je mnoży'],
    ['#15121c', '1 6 14 5 #f4efe2,2 7 12 3 #15121c,2 7 9 3 #6fd0e8', 'turbo: przy pełnym pasku tąpnij A dwa razy'],
    ['#15121c', '2 3 5 5 #e8463c,9 3 5 5 #e8463c,2 11 12 1 #4a4458', 'szanse: miejsce 3 lub 4 zabiera jedną'],
  ],

  create(api) {
    const o = api.options;
    let race, tr, line, near, dist, pic, cars, things, dust, lives, score, turbo, phase, clock, place, cam, wasA, time, lost, tapAt, ink, worn, drift, flash;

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
      for (let i = 0, at = 22; at < n - 14; i++, at += Math.floor((rnd(15, 24) - Math.min(race, 6)) * 1.7)) {
        const p = line[at], side = Math.random() < 0.5 ? -1 : 1, off = side * rnd(9, 15), solid = i % 2 === 0;
        things.push({ solid, i: at, off, x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off, r: solid ? 5 : 7 });
      }
      pic = document.createElement('canvas'); pic.width = pic.height = SIZE;
      ink = pic.getContext('2d'); worn = new Uint8Array(SIZE * SIZE);
      const g = ink, dot = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
      const disc = (x, y, r, c) => { for (let j = -Math.ceil(r); j < r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) ** 2))); if (w) dot(x - w, y + j, w * 2, 1, c); } };
      const bend = line.map((_, i) => Math.abs(wrap(line[(i + 5) % n].a - line[(i - 5 + n) % n].a)) > 0.42);
      for (let gy = 0; gy < GN; gy++) for (let gx = 0; gx < GN; gx++) {
        const k = gy * GN + gx, d = dist[k], i = near[k], grit = (gx * 73 ^ gy * 151 ^ gx * gy * 7) % 23 === 0;
        dot(gx * CELL, gy * CELL, CELL, CELL, d < HALF
          ? d < 1.3 && i % 8 < 3 ? tr.road[2] : d > HALF - 3 ? tr.road[2] : grit ? tr.road[1] : tr.road[0]
          : d < HALF + 3 ? bend[i] ? i % 4 < 2 ? '#d8483e' : '#f4efe2' : tr.edge                                   // tarki na łukach
          : d < HALF + 6 ? tr.shade : tr.ground[tr.motif(gx, gy)]);
      }
      const put = [];
      for (let i = 0; i < 260 && put.length < 16; i++) {
        const x = Math.round(rnd(22, SIZE - 22)), y = Math.round(rnd(22, SIZE - 22));
        if (line.some(p => Math.hypot(p.x - x, p.y - y) < HALF + 27) || put.some(p => Math.hypot(p[0] - x, p[1] - y) < 46)) continue;
        PROPS[tr.props[put.length % tr.props.length]]((a, b, w, h, c) => dot(x + a, y + b, w, h, c), (a, b, r, c) => disc(x + a, y + b, r, c), Math.random() * 4 | 0);
        put.push([x, y]);
      }
      for (let i = -HALF; i < HALF; i += 4) for (let j = 0; j < 2; j++) {          // szachownica mety
        const p = line[0]; dot(p.x - Math.sin(p.a) * (i + 2) + Math.cos(p.a) * j * 4 - 2, p.y + Math.cos(p.a) * (i + 2) + Math.sin(p.a) * j * 4 - 2, 4, 4, ((i + HALF) / 4 + j) & 1 ? '#fff' : '#1c1a22');
      }
      for (const t of things) {
        if (t.solid) {
          dot(t.x - 4, t.y - 2, 12, 11, '#00000033'); dot(t.x - 6, t.y - 6, 12, 13, '#a8501f'); dot(t.x - 6, t.y - 6, 12, 10, '#d9743c'); dot(t.x - 6, t.y - 6, 12, 1, '#f0a060');
          for (const a of [-4, 1]) for (const b of [-4, 0]) { dot(t.x + a, t.y + b + 1, 3, 3, '#a8501f'); dot(t.x + a, t.y + b, 3, 3, '#f0a060'); }
          for (let y = -6; y < 7; y++) for (let x = -6; x < 6; x++) worn[Math.round(t.y + y) * SIZE + Math.round(t.x + x)] = 9;      // na klocku nie ma śladów
        } else { disc(t.x, t.y, 8, tr.road[2]); disc(t.x, t.y, 7, '#3a3550'); disc(t.x + 6, t.y + 4, 3, '#3a3550'); disc(t.x - 1, t.y - 1, 5, '#443e60'); dot(t.x - 4, t.y - 4, 4, 1, '#8f88b4'); dot(t.x - 5, t.y - 3, 1, 2, '#8f88b4'); }
      }
    }
    // Ślady opon zostają na obrazie toru do końca wyścigu. Kilka przejazdów przyciemnia je tylko do pewnej granicy.
    function skid(c, on) {
      const cos = Math.cos(c.h), sin = Math.sin(c.h), at = [-4, -3, 3, 4].map(v => [Math.round(c.x - cos * 4 - sin * v), Math.round(c.y - sin * 4 + cos * v)]);
      if (on && c.mark) {
        ink.fillStyle = '#1c1a2246';
        at.forEach(([x, y], k) => {
          const [a, b] = c.mark[k], m = Math.max(Math.abs(x - a), Math.abs(y - b));
          if (m < 12) for (let i = 1; i <= m; i++) {
            const u = Math.round(a + (x - a) * i / m), v = Math.round(b + (y - b) * i / m), j = v * SIZE + u;
            if (worn[j] < 4) { worn[j]++; ink.fillRect(u, v, 1, 1); }
          }
        });
      }
      c.mark = on ? at : null;
    }
    const puff = (c, t, r) => { if (dust.length < 90) dust.push({ x: c.x - Math.cos(c.h) * 5 + rnd(-2, 2), y: c.y - Math.sin(c.h) * 5 + rnd(-2, 2), t, all: t, r, road: depth(c.x, c.y) < HALF + 3 }); };
    // Punkty driftu daje tylko droga przejechana bokiem do przodu, więc kręcenie bączków w miejscu nic nie daje.
    function bank(c) {
      const n = Math.round(c.chain); c.chain = c.len = 0;
      if (!n) return;
      c.pts += n;
      if (c.me) { add(n); flash = 0.8; api.buzz('pick'); api.beep(520, 520 + Math.min(900, n * 5), 160, 'triangle', 0.06); }
    }
    function spoil(c) {
      if (c.me && c.chain >= 1) { api.buzz('warn'); api.beep(260, 110, 200, 'sawtooth', 0.04); }
      c.chain = c.len = 0;
    }
    const times = c => 1 + Math.min(4, c.len / LINK | 0);
    function judge(c, dt, gain, fw, sd) {
      if (depth(c.x, c.y) > HALF + 5) { spoil(c); return; }
      const angle = Math.atan2(Math.abs(sd), fw), was = times(c);
      if (angle > SLIDE && angle < 1.75 && Math.hypot(fw, sd) > 38) {
        c.len += gain; c.rest = REST;
        c.chain += gain * Math.min(angle, 0.9) * times(c) * (c.me ? 1 : SKILL[o.foe] + Math.min(race, 10) * 0.03);
        if (c.me && times(c) > was) { api.buzz('tap'); api.beep(400 + was * 120, 520 + was * 120, 70, 'square', 0.03); }
      } else if ((c.rest -= dt) <= 0) bank(c);
    }
    function newRace() {
      drift = o.mode === 'drift'; flash = 0;
      buildTrack();
      cars = PAINT.map((c, i) => {
        const k = i === 0 ? 3 : i - 1, p = line[line.length - 5 - k * 4], off = k % 2 ? 9 : -9;
        return { me: i === 0, c, x: p.x - Math.sin(p.a) * off, y: p.y + Math.cos(p.a) * off, h: p.a, vx: 0, vy: 0, i: line.length - 5 - k * 4, lap: -1, slip: 0, st: 0, bend: 0, help: 0, away: 0, lane: off, pts: 0, chain: 0, len: 0, rest: 0, far: -1e9, mark: null, brake: false, fire: false,
          top: VMAX * Math.min(1.02, RIVALS[o.foe] + race * 0.015) * (1 - (i - 1) * 0.025), done: 0 };
      });
      dust = []; turbo = 1; phase = 'ready'; clock = 2.4; place = 4; lost = 0;
      cam = { x: cars[0].x, y: cars[0].y };
    }
    function reset() { race = 0; lives = 3; score = 0; time = 0; wasA = false; tapAt = -1; newRace(); }
    const total = c => c.lap * line.length + c.i;
    const depth = (x, y) => { const gx = x / CELL | 0, gy = y / CELL | 0; return gx < 0 || gy < 0 || gx >= GN || gy >= GN ? 1e9 : dist[gy * GN + gx]; };

    // Rywale podają kierunek jazdy (tx, ty), gracz skręt kierownicy (steer od -1 do 1).
    function drive(c, dt, tx, ty, gas, boost, steer = null, hand = false) {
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
        c.h += c.st * STEER * clamp(fw / 35, fw < -4 ? -0.6 : 0.3, 1) * (c.slip > 0 ? 0.5 : 1) * (hand ? 1.35 : 1) * dt;
      } else if (gas > 0.05) c.h += clamp(wrap(Math.atan2(ty, tx) - c.h), -4.6 * dt, 4.6 * dt) * (c.slip > 0 ? 0.35 : 1);
      const top = (c.me ? VMAX : c.top) * gas * (off ? 0.55 : 1) * (boost ? 1.45 : 1) * (1 - 0.25 * Math.abs(c.bend));
      const cos = Math.cos(c.h), sin = Math.sin(c.h);
      fw = c.vx * cos + c.vy * sin;
      let sd = -c.vx * sin + c.vy * cos;
      if (hand) fw += (top * 0.7 - fw) * Math.min(1, dt * 1.2);
      else fw += clamp(top - fw, -(off ? 260 : 90) * dt, (boost ? 230 : 120) * dt);
      sd *= Math.exp(-(c.slip > 0 ? 0.8 : hand ? 0.6 : !off ? GRIP : 5.5) * dt);
      const v = Math.hypot(fw, sd), max = VMAX * (boost ? 1.45 : 1.02);
      if (v > max) { fw *= max / v; sd *= max / v; }
      c.vx = fw * cos - sd * sin; c.vy = fw * sin + sd * cos;
      c.x = clamp(c.x + c.vx * dt, 6, SIZE - 6); c.y = clamp(c.y + c.vy * dt, 6, SIZE - 6); c.slip -= dt;
      const slide = Math.abs(sd) > 15;
      c.brake = gas < 0.05 || hand; c.fire = boost;
      skid(c, slide || hand || boost || gas > 0.5 && fw > 2 && fw < 24);
      if (slide && Math.random() < 0.55) puff(c, rnd(0.4, 0.75), 4);
      else if ((off && fw > 20 || boost) && Math.random() < 0.4) puff(c, 0.35, 2);
      for (const t of things) {
        const dx = c.x - t.x, dy = c.y - t.y, d = Math.hypot(dx, dy) || 1;
        if (t.solid && d < t.r + 4) {
          const v = (c.vx * dx + c.vy * dy) / d;
          c.x = t.x + dx / d * (t.r + 4); c.y = t.y + dy / d * (t.r + 4);
          if (v < -12) spoil(c);
          if (v < 0) { c.vx -= dx / d * v * 1.5; c.vy -= dy / d * v * 1.5; if (c.me && v < -30) { api.buzz('hit'); api.beep(180, 80, 90, 'square', 0.05); } }
        } else if (!t.solid && d < t.r && c.slip <= 0) { c.slip = 0.7; if (c.me) { api.buzz('turn'); api.beep(700, 300, 180, 'triangle', 0.04); } }
      }
      // Postęp liczymy tylko w pobliżu ostatniego miejsca, więc skróty przez środek nic nie dają.
      const n = line.length; let best = 1e9, bi = c.i;
      for (let k = -6; k <= 10; k++) { const j = (c.i + k + n) % n, d = Math.hypot(line[j].x - c.x, line[j].y - c.y); if (d < best) { best = d; bi = j; } }
      if (best < HALF + 24) { if (bi < c.i - n / 2) c.lap++; else if (bi > c.i + n / 2) c.lap--; c.i = bi; c.away = 0; }
      else if ((c.away += dt) > 1.3) { const p = line[c.i]; Object.assign(c, { x: p.x, y: p.y, h: p.a, vx: 0, vy: 0, away: 0, mark: null }); if (c.me) api.buzz('warn'); }
      if (drift && !c.done && phase === 'race') { const all = total(c); judge(c, dt, c.far < -1e8 ? 0 : Math.max(0, all - c.far), fw, sd); c.far = Math.max(c.far, all); }
    }
    function pilot(c, dt) {
      const n = line.length, ahead = things.find(t => { const g = (t.i - c.i + n) % n; return g > 0 && g < 13; });
      const want = ahead ? -Math.sign(ahead.off) * 8 : clamp(c.lane, -9, 9);
      c.lane += clamp(want - c.lane, -30 * dt, 30 * dt);
      const p = line[(c.i + 6) % n], tx = p.x - Math.sin(p.a) * c.lane - c.x, ty = p.y + Math.cos(p.a) * c.lane - c.y;
      const bend = Math.abs(wrap(Math.atan2(ty, tx) - c.h)), gap = total(cars[0]) - total(c);
      const speed = Math.hypot(c.vx, c.vy), slip = Math.abs(wrap(Math.atan2(c.vy, c.vx) - c.h));
      const hand = !ahead && speed > 50 && slip < BOLD[o.foe] && Math.abs(wrap(line[(c.i + 8) % n].a - line[c.i].a)) > 0.3;
      drive(c, dt, tx, ty, clamp(1.05 - bend * 0.5, 0.45, 1) * (gap > 25 ? 1.07 : gap < -30 ? 0.97 : 1), false, null, hand);
    }
    function update(dt, input) {
      time += dt; clock -= dt; flash -= dt;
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
      // Turbo to dwa szybkie tąpnięcia w gaz.
      if (input.action && !wasA) {
        if (time - tapAt < TAP && turbo >= 1) { turbo = 0; lost = 1; tapAt = -1; api.buzz('turn'); api.beep(200, 900, 350, 'sawtooth', 0.04); } else tapAt = time;
      }
      wasA = input.action; lost -= dt; turbo = Math.min(1, turbo + dt / 6);
      const lap = me.lap;
      drive(me, dt, 0, 0, input.action || lost > 0 ? 1 : 0, lost > 0, input.x);
      for (const c of cars) if (!c.me) pilot(c, dt);
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const a = cars[i], b = cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (d >= 9) continue;
        const nx = dx / d, ny = dy / d, push = (9 - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        if (v < 0) { a.vx += nx * v * 0.8; a.vy += ny * v * 0.8; b.vx -= nx * v * 0.8; b.vy -= ny * v * 0.8; if (a.me && v < -25) { api.buzz('tap'); api.beep(240, 140, 50, 'square', 0.03); } }
      }
      for (const c of cars) if (!c.done && c.lap >= LAPS) { c.done = 1; bank(c); }
      // W wyścigu liczy się kolejność na torze, w drifcie punkty.
      const now = 1 + cars.filter(c => !c.me && (drift && c.pts !== me.pts ? c.pts > me.pts : c.done > me.done || total(c) > total(me))).length;
      if (!drift && now < place && clock < 0 && me.lap >= 0) api.beep(600, 900, 80, 'triangle', 0.04);
      place = now;
      if (me.lap > lap && me.lap > 0 && me.lap < LAPS) { add(20); api.beep(660, 990, 150, 'triangle', 0.07); api.buzz('pick'); }
      if (me.done || cars.filter(c => c.done).length === 3) {
        if (drift) { for (const c of cars) bank(c); place = 1 + cars.filter(c => !c.me && c.pts >= me.pts).length; }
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
      for (const d of dust) {
        const k = d.t / d.all, r = Math.max(1, Math.round(d.r * (1.2 - k * 0.7))), x = d.x - ox, y = d.y - oy;
        cx.globalAlpha = k * 0.5;
        if (r < 2) px(x - 1, y - 1, 2, 2, d.road ? '#ffffff' : tr.dust);
        else { px(x - r, y - r + 1, r * 2, r * 2 - 2, d.road ? '#ffffff' : tr.dust); px(x - r + 1, y - r, r * 2 - 2, 1, d.road ? '#ffffff' : tr.dust); px(x - r + 1, y + r - 1, r * 2 - 2, 1, d.road ? '#ffffff' : tr.dust); }
      }
      cx.globalAlpha = 1;
      for (const c of cars) {
        const bx = Math.round(c.x) - ox, by = Math.round(c.y) - oy, cos = Math.cos(c.h), sin = Math.sin(c.h);
        if (bx < -9 || by < -9 || bx > W + 9 || by > vh + 9) continue;
        const skin = { B: c.c[0], L: c.c[1], D: c.c[2], K: '#2a3048', W: '#9fc4e0', O: '#1c1a22', T: c.brake ? '#ff5a4a' : '#7a1c22', F: '#fff6c0' }, dots = [];
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
          const u = Math.round(dx * cos + dy * sin), v = Math.abs(Math.round(-dx * sin + dy * cos)), ch = CAR[v]?.[u + 6];
          if (ch && ch !== '.') dots.push([bx + dx, by + dy, skin[ch]]);
        }
        for (const [x, y] of dots) px(x + 2, y + 2, 1, 1, '#00000038');
        if (c.fire) for (let k = 0; k < 5; k++) { const back = 7 + rnd(0, 5); px(bx - cos * back + rnd(-1, 1), by - sin * back + rnd(-1, 1), 2, 2, back < 9 ? '#fff1c0' : '#ff9a3c'); }
        for (const [x, y, k] of dots) px(x, y, 1, 1, k);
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
      if (drift) {                                                              // punkty wszystkich, a u góry bieżąca seria i mnożnik
        px(2, 2, 24, 29, '#15121ccc');
        [...cars].sort((a, b) => b.pts - a.pts).forEach((c, i) => { px(4, 4 + i * 7, 3, 5, c.c[0]); digits(cx, c.pts, 9, 4 + i * 7, c.me ? '#ffd257' : '#f4efe2'); });
        const n = Math.round(me.chain);
        if (n > 0 && phase === 'race') {
          const w = String(n).length * 8, x = 80 - (w + 18) / 2;
          px(x - 4, 4, w + 25, 18, '#15121ccc'); digits(cx, n, x, 7, '#ffd257', 2); digits(cx, 'x' + times(me), x + w + 6, 9, '#6fd0e8');
          px(x, 19, Math.round((w + 17) * clamp(me.rest / REST, 0, 1)), 1, '#6fd0e8');
        } else if (flash > 0) for (let i = 0; i < 3; i++) px(76 + i * 4, 10 - i % 2 * 3, 2, 2, '#ffd257');
      }
      if (phase === 'ready') for (let i = 0; i < 3; i++) { px(56 + i * 17, 40, 14, 14, '#15121c'); px(58 + i * 17, 42, 10, 10, clock < 2.4 - (i + 1) * 0.6 ? '#ffd257' : '#4a4458'); }
      if (phase === 'end') { px(58, 56, 44, 50, '#15121c'); digits(cx, place, 68, 61, place < 3 ? '#ffd257' : '#ff8f7a', 8); if (drift) { const t = String(me.pts); px(58, 106, 44, 14, '#15121c'); digits(cx, t, 80 - t.length * 4, 107, '#f4efe2', 2); } }
    }
    return { reset, update, draw, optionChanged: reset };
  },
};
