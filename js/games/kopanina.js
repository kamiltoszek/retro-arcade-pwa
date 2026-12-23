// KOPANINA: szybka piłka na orliku z bandami, bez autów i fauli. Po strzale możesz podkręcić piłkę.
import { digits } from '../px.js';
const W = 160, H = 200, HUD = 14, PW = 220, PH = 330, GOAL = 24, BAR = 14, MATCH = 75;
const SKILL = [{ v: 46, save: 0.42, rate: 1.1 }, { v: 53, save: 0.56, rate: 1.8 }, { v: 59, save: 0.68, rate: 2.6 }];
const ME = 63, MY_SAVE = 0.66;
const FORM = [[0.5, 0.22], [0.2, 0.42], [0.8, 0.42], [0.32, 0.7], [0.68, 0.7]];     // x, odległość od własnej bramki
const KITS = [['#e8463c', '#f4efe2'], ['#3f6fd8', '#ffd257'], ['#f0b83c', '#2a2d33'], ['#8a5ac8', '#f4efe2'], ['#f4efe2', '#2a2d33'], ['#2a2d33', '#e8843c']];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export default {
  id: 'kopanina', title: 'KOPANINA', tagline: 'mecz na orliku',
  help: 'atakujesz w górę. A strzela, im dłużej trzymasz, tym mocniej. po strzale wychyl gałkę, by podkręcić piłkę',
  pixel: [W, H], touch: 'analog', action: 'strzał', more: ['podaj'],
  options: [{ key: 'foe', label: 'Rywal', def: 1, values: [[0, 'podwórko'], [1, 'liga'], [2, 'mistrz']] }],
  bestKey: o => String(o.foe),
  icon: ['............', '...######...', '..#..##..#..', '.#...##...#.', '.#..####..#.', '.#########..', '.##.####.##.', '.#...##...#.', '.#..#..#..#.', '..##....##..', '...######...', '............'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#4f9a4a', '7 0 3 2 #fff1a8,6 3 5 3 #5a3a28,6 5 5 2 #f0c090,5 7 7 4 #e8463c,6 11 5 2 #f4efe2,6 13 2 2 #1c1a22,9 13 2 2 #1c1a22', 'twój zawodnik: kreska wskazuje, kim grasz'],
    ['#4f9a4a', '6 3 5 3 #5a3a28,6 5 5 2 #f0c090,5 7 7 4 #3f6fd8,6 11 5 2 #ffd257,6 13 2 2 #1c1a22,9 13 2 2 #1c1a22', 'rywal: atakuje w dół'],
    ['#4f9a4a', '2 9 3 3 #ffffff,7 10 1 1 #d5f0c8,9 10 1 1 #d5f0c8,11 10 1 1 #d5f0c8,13 10 1 1 #d5f0c8', 'podaj: piłka do kolegi z przodu'],
    ['#4f9a4a', '3 12 3 3 #ffffff,5 9 1 1 #d5f0c8,7 6 1 1 #d5f0c8,10 4 1 1 #d5f0c8,13 3 1 1 #d5f0c8,2 2 9 2 #1c1a22,2 2 6 2 #ffd257', 'A: strzał, dłużej to mocniej. podkręć gałką'],
    ['#4f9a4a', '1 8 8 4 #e8463c,9 9 4 2 #f4efe2,13 10 2 2 #ffffff', 'bez piłki oba przyciski: wślizg. pudło kosztuje czas'],
    ['#4f9a4a', '0 0 16 3 #7a4e30,0 3 16 1 #f4efe2,8 9 3 3 #ffffff,5 6 1 1 #d5f0c8,3 9 1 1 #d5f0c8', 'banda: piłka odbija się, nie ma autów'],
    ['#15121c', '1 5 4 5 #e8463c,11 5 4 5 #3f6fd8,7 7 2 1 #f4efe2', 'wygrana: dalej. remis: gra do złotego gola'],
  ],

  create(api) {
    const o = api.options;
    let men, ball, me, goals, left, round, score, phase, clock, cam, wasA, wasB, charge, time, kit, curl, won;

    const add = n => { score += n; api.score(score); };
    const fwd = (t, y) => t ? y / PH : 1 - y / PH;                        // 0 przy własnej bramce, 1 przy cudzej
    const goalY = t => t ? PH : 0;
    const foe = () => SKILL[o.foe];
    const foeV = () => Math.min(66, foe().v + round * 1.5);

    function lineUp(kick) {
      men = [];
      for (const t of [0, 1]) {
        men.push({ t, gk: true, x: PW / 2, y: t ? 8 : PH - 8 });
        for (const [fx, ff] of FORM) { const f = ff * 0.62; men.push({ t, gk: false, hx: fx, hf: ff, x: fx * PW, y: t ? f * PH : PH - f * PH }); }
      }
      for (const m of men) Object.assign(m, { fx: 0, fy: m.t ? 1 : -1, down: 0, slide: 0, run: 0, hold: 0 });
      const k = men.find(m => m.t === kick && m.hf === 0.7); k.x = PW / 2; k.y = PH / 2 + (kick ? -5 : 5);
      ball = { x: PW / 2, y: PH / 2, z: 0, vx: 0, vy: 0, vz: 0, own: k, last: k, free: 0, roll: 0, safe: 1, team: kick };
      me = kick === 0 ? k : closest(0); charge = null; curl = 0;
    }
    const closest = t => men.filter(m => m.t === t && !m.gk && m.down <= 0).sort((a, b) => far(a, ball) - far(b, ball))[0] ?? men.find(m => m.t === t && !m.gk);
    function newMatch() {
      goals = [0, 0]; left = MATCH; kit = KITS[1 + round % (KITS.length - 1)]; phase = 'play'; won = false; lineUp(0);
      cam = { x: PW / 2, y: PH / 2 };
    }
    function reset() { round = 0; score = 0; time = 0; wasA = wasB = false; newMatch(); api.beep(1400, 1500, 250, 'square', 0.03); }

    function kick(m, dx, dy, v, vz = 0) {
      const d = Math.hypot(dx, dy) || 1;
      Object.assign(ball, { own: null, last: m, free: 0.28, team: m.t, vx: dx / d * v, vy: dy / d * v, vz, z: 1, roll: Math.random() });
      m.fx = dx / d; m.fy = dy / d; api.beep(180, 90, 50, 'square', 0.05);
    }
    function pass(m) {
      let best = null, top = -9;
      for (const p of men) if (p.t === m.t && p !== m && !p.gk) {
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1, cos = (dx * m.fx + dy * m.fy) / d;
        if (d < 18 || d > 170 || cos < 0.25) continue;
        const crowd = men.some(q => q.t !== m.t && far(q, p) < 14) ? 0.4 : 0, s = cos * 1.6 - d / 220 - crowd;
        if (s > top) { top = s; best = p; }
      }
      if (!best) { kick(m, m.fx, m.fy, 190); return; }
      // Podanie dolatuje z zapasem prędkości mimo tarcia, ale poniżej 190, żeby kolega je przyjął.
      const d = far(m, best), v = 110 + d * (d > 90 ? 0.9 : 1.1);
      kick(m, best.x - m.x, best.y + (m.t ? 8 : -8) - m.y, v, d > 90 ? 45 : 0);
      if (m.t === 0) me = best;
    }
    function shoot(m, power, side) {
      const gy = goalY(m.t), dy = gy - m.y, dist = Math.abs(dy);
      let dx = m.fx, ddy = m.fy;
      // Pomoc w celowaniu: strzał mniej więcej w stronę bramki trafia w jej światło.
      if (dist < 170 && m.fy * Math.sign(dy) > 0.45) { dx = PW / 2 + clamp(side, -1, 1) * (GOAL - 4) + rnd(-5, 5) * dist / 70 - m.x; ddy = dy; }
      kick(m, dx, ddy, 165 + power * 95, 18 + power * 32); curl = m.t === 0 ? 0.7 : 0; api.buzz('hit');
    }
    function take(m) {
      if (ball.own === m) return;
      if (ball.own) ball.own.down = 0.35;
      ball.own = m; ball.last = m; ball.team = m.t; ball.safe = 0.55; curl = 0; charge = null; m.hold = m.gk ? 0.8 : 0;
      if (m.t === 0 && !m.gk) { me = m; api.buzz('tap'); }
    }
    function move(m, dx, dy, v, dt) {
      const d = Math.hypot(dx, dy);
      if (m.down > 0) return;
      if (d < 0.05) { m.run = 0; return; }
      const s = Math.min(1, d) * v; m.fx = dx / d; m.fy = dy / d; m.run += s * dt;
      m.x = clamp(m.x + m.fx * s * dt, 4, PW - 4); m.y = clamp(m.y + m.fy * s * dt, 4, PH - 4);
    }
    const go = (m, x, y, v, dt) => { const d = Math.hypot(x - m.x, y - m.y); if (d > 1.5) move(m, (x - m.x) / Math.max(d, 6), (y - m.y) / Math.max(d, 6), v, dt); else m.run = 0; };

    function keeper(m, dt) {
      const line = m.t ? 8 : PH - 8, v = m.t ? foeV() : 56, save = m.t ? Math.min(0.8, foe().save + round * 0.02) : MY_SAVE;
      if (ball.own === m) {
        if ((m.hold -= dt) > 0) return;
        const free = men.filter(p => p.t === m.t && !p.gk).map(p => [p, Math.min(...men.filter(q => q.t !== m.t).map(q => far(p, q)))]).sort((a, b) => b[1] - a[1])[0][0];
        kick(m, free.x - m.x, free.y - m.y, 110 + far(m, free) * 0.6, 55); if (!m.t) me = free;
        return;
      }
      const near = far(m, ball), loose = !ball.own && Math.hypot(ball.vx, ball.vy) < 90;
      if ((loose && near < 42) || (ball.own && ball.own.t !== m.t && near < 26)) go(m, ball.x, ball.y, v, dt);
      else go(m, clamp(PW / 2 + (ball.x - PW / 2) * 0.35, PW / 2 - GOAL, PW / 2 + GOAL), line, v, dt);
      if (m.t !== ball.team || loose) {
        const fast = !ball.own && Math.hypot(ball.vx, ball.vy) > 140;
        const reach = fast ? 13 : 8;
        if (Math.abs(ball.x - m.x) < reach && Math.abs(ball.y - m.y) < 7 && ball.z < BAR && ball.free < 0.2 && (!fast || ball.roll < save) && (!ball.own || ball.safe <= 0)) {
          take(m); if (fast) { api.beep(120, 100, 90, 'square', 0.06); if (!m.t) api.buzz('place'); }
        }
      }
    }
    function brain(m, dt) {
      const t = m.t, own = ball.own, v = t ? foeV() : 57;
      if (own === m) {                                                      // tylko rywal: swoich z piłką prowadzi gracz
        const f = fwd(t, m.y), threat = men.filter(p => p.t !== t && !p.gk && p.down <= 0).sort((a, b) => far(a, m) - far(b, m))[0], d = far(threat, m);
        const dist = Math.abs(goalY(t) - m.y);
        if (dist < 105 && Math.random() < foe().rate * (dist < 60 ? 2.5 : 0.8) * dt) { m.fy = t ? 1 : -1; m.fx = 0; shoot(m, rnd(0.2, 0.9), rnd(-1, 1)); return; }
        if (d < 20 && Math.random() < foe().rate * 1.4 * dt) { m.fy = t ? 1 : -1; m.fx = clamp((PW / 2 - m.x) / 100, -0.7, 0.7); pass(m); return; }
        let dx = (PW / 2 - m.x) / PW * (f > 0.6 ? 1.6 : 0.5), dy = t ? 1 : -1;
        if (d < 32 && (threat.y - m.y) * dy > -4) dx += (m.x >= threat.x ? 1 : -1) * (m.x < 20 || m.x > PW - 20 ? -1 : 1) * 1.1;
        const n = Math.hypot(dx, dy); move(m, dx / n, dy / n, v * 0.93, dt); return;
      }
      const chaser = closest(t) === m;
      if (chaser && (t === 1 || me !== m) && !(own && own.t === t) && !(own && own.gk) && !(t === 0 && own)) {
        const lead = own ? 0.12 : 0.3; go(m, ball.x + ball.vx * lead, ball.y + ball.vy * lead, v, dt);
      } else {
        const bf = fwd(t, ball.y), mine = ball.team === t;
        const f = clamp(m.hf * 0.62 + bf * 0.5 - 0.1 + (mine ? 0.12 : 0), 0.08, 0.9);
        go(m, clamp(m.hx * PW + (ball.x - PW / 2) * 0.3, 10, PW - 10), t ? f * PH : PH - f * PH, v * 0.9, dt);
      }
      if (own && own.t !== t && !own.gk && ball.safe <= 0 && m.down <= 0 && far(m, ball) < 7 && Math.random() < (t ? foe().rate : 1.4) * dt) { take(m); if (t) api.buzz('warn'); }
    }
    function human(dt, input) {
      const own = ball.own === me, press = input.action && !wasA, tap = input.b && !wasB;
      if (!own && !(ball.own && ball.own.t === 0)) {                        // przełączanie na najbliższego, bez migotania
        const c = closest(0); if (c !== me && me.slide <= 0 && far(c, ball) + 12 < far(me, ball)) me = c;
      }
      if (me.slide > 0) {
        me.slide -= dt; me.x = clamp(me.x + me.fx * 125 * dt, 4, PW - 4); me.y = clamp(me.y + me.fy * 125 * dt, 4, PH - 4);
        if (ball.own?.t !== 0 && !ball.own?.gk && ball.z < 6 && far(me, ball) < 9) { take(me); me.slide = 0; me.down = 0; api.buzz('hit'); }
        else if (me.slide <= 0) me.down = 0.55;
        return;
      }
      move(me, input.x, input.y, own ? ME * 0.95 : ME, dt);
      if (own) {
        if (tap) { charge = null; pass(me); return; }
        if (press) charge = 0;
        if (charge !== null) {
          charge += dt;
          if (!input.action || charge > 0.5) { const power = clamp((charge - 0.08) / 0.42, 0, 1); charge = null; shoot(me, power, input.x * 1.2); }
        }
      } else if ((press || tap) && !(ball.own && ball.own.t === 0) && me.down <= 0) { me.slide = 0.26; api.beep(300, 120, 120, 'sawtooth', 0.03); }
      else if (ball.own?.t === 1 && !ball.own.gk && ball.safe <= 0 && far(me, ball) < 7 && Math.random() < 3 * dt) take(me);
    }
    function roll(dt, input) {
      ball.free -= dt; ball.safe -= dt;
      const m = ball.own;
      if (m) {
        const k = Math.min(1, dt * 16); ball.x += (m.x + m.fx * 5 - ball.x) * k; ball.y += (m.y + m.fy * 5 + 2 - ball.y) * k;
        ball.z = m.gk ? 4 : 0; ball.vx = ball.vy = ball.vz = 0;
        ball.x = clamp(ball.x, 2, PW - 2); ball.y = clamp(ball.y, 2, PH - 2); return;
      }
      if (curl > 0) { curl -= dt; ball.vx += input.x * 190 * dt; }
      const drag = Math.exp(-(ball.z > 0.5 ? 0.35 : 1.1) * dt); ball.vx *= drag; ball.vy *= drag;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.vz -= 170 * dt; ball.z += ball.vz * dt;
      if (ball.z < 0) { ball.z = 0; ball.vz = ball.vz < -25 ? -ball.vz * 0.5 : 0; }
      const mouth = Math.abs(ball.x - PW / 2) < GOAL && ball.z < BAR;
      if (ball.x < 2 || ball.x > PW - 2) { ball.x = clamp(ball.x, 2, PW - 2); ball.vx *= -0.75; api.beep(150, 110, 40, 'square', 0.03); }
      if (ball.y < 0 || ball.y > PH) {
        if (mouth) { goal(ball.y < 0 ? 0 : 1); return; }
        ball.y = clamp(ball.y, 0, PH); ball.vy *= -0.7; api.beep(150, 110, 40, 'square', 0.03);
      }
      if (ball.z > 7) return;
      const v = Math.hypot(ball.vx, ball.vy);
      for (const p of men) {
        if (p.gk || p.down > 0 || (p === ball.last && ball.free > 0) || far(p, ball) > 6) continue;
        if (v < 150 || p.t === ball.team) { if (v < 190) { take(p); return; } }
        else if (ball.free < 0.2) { ball.vx = ball.vx * -0.2 + rnd(-40, 40); ball.vy *= -0.25; ball.last = p; ball.team = p.t; ball.free = 0.15; curl = 0; api.beep(200, 120, 40, 'square', 0.04); return; }
      }
    }
    function goal(t) {
      goals[t]++; phase = 'goal'; clock = 1.8; curl = 0; charge = null; won = t === 0; ball.vx *= 0.2; ball.vy *= 0.2;
      if (t === 0) { add(100); api.buzz('level'); api.beep(440, 1320, 450, 'triangle', 0.09); } else { api.buzz('hurt'); api.beep(260, 90, 450, 'sawtooth', 0.05); }
    }
    function finish() {
      phase = 'end'; clock = 2.4; won = goals[0] > goals[1]; api.beep(1400, 1500, 500, 'square', 0.03);
      if (won) { add(200 + round * 50 + 25 * (goals[0] - goals[1])); api.buzz('level'); }
    }
    function update(dt, input) {
      time += dt;
      const k = Math.min(1, dt * 5);
      cam.x += (ball.x - cam.x) * k; cam.y += (ball.y + (ball.own ? ball.own.fy * 22 : 0) - cam.y) * k;
      if (phase !== 'play') {
        wasA = !!input.action; wasB = !!input.b;
        if ((clock -= dt) > 0) return;
        if (phase === 'goal') { if (left <= 0) { finish(); return; } phase = 'play'; lineUp(won ? 1 : 0); return; }
        if (!won) { api.over(); return; }
        round++; newMatch(); return;
      }
      if (left > 0 && (left -= dt) <= 0) {
        left = 0;
        if (goals[0] !== goals[1]) { finish(); return; }
        api.beep(900, 1400, 300, 'square', 0.04); api.buzz('warn');          // remis: złoty gol
      }
      for (const m of men) m.down -= dt;
      human(dt, input); wasA = !!input.action; wasB = !!input.b;
      for (const m of men) { if (m.gk) keeper(m, dt); else if (m !== me) brain(m, dt); }
      for (const a of men) for (const b of men) if (a.t === b.t && a !== b && !a.gk && !b.gk) {   // koledzy się nie zlewają
        const d = far(a, b); if (d < 9 && d > 0 && a !== me) { a.x += (a.x - b.x) / d * 20 * dt; a.y += (a.y - b.y) / d * 20 * dt; }
      }
      roll(dt, input);
    }

    function draw(cx) {
      const px = (a, b, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
      const vh = H - HUD, ox = Math.round(clamp(cam.x - W / 2, -8, PW + 8 - W)), oy = Math.round(clamp(cam.y - vh / 2, -18, PH + 18 - vh));
      const X = v => Math.round(v) - ox, Y = v => Math.round(v) - oy, line = (a, b, w, h) => px(X(a), Y(b), w, h, '#a8d39a');
      px(0, 0, W, vh, '#7a4e30');
      for (let i = 0; i < 11; i++) px(X(0), Y(i * 30), PW, 30, i & 1 ? '#4f9a4a' : '#489044');
      line(0, PH / 2, PW, 1); line(PW / 2 - 1, PH / 2 - 1, 3, 3);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; line(PW / 2 + Math.cos(a) * 28, PH / 2 + Math.sin(a) * 28, 2, 1); }
      for (const b of [0, PH]) {
        const s = b ? -1 : 1, top = b ? PH - 46 : 0;
        line(50, top, 1, 46); line(PW - 50, top, 1, 46); line(50, b + s * 46, PW - 100, 1);
        const g = b ? PH : -12;                                              // bramka z siatką
        px(X(PW / 2 - GOAL), Y(g), GOAL * 2, 12, '#3a6a3a');
        for (let i = 0; i <= GOAL * 2; i += 4) px(X(PW / 2 - GOAL + i), Y(g), 1, 12, '#c8d8c8');
        for (let i = 0; i < 12; i += 4) px(X(PW / 2 - GOAL), Y(g + i), GOAL * 2, 1, '#c8d8c8');
        px(X(PW / 2 - GOAL - 2), Y(g), 2, 13, '#fff'); px(X(PW / 2 + GOAL), Y(g), 2, 13, '#fff');
      }
      for (const [a, w] of [[-2, PW / 2 - GOAL], [PW / 2 + GOAL + 2, PW / 2 - GOAL]]) { px(X(a), Y(-2), w, 2, '#f4efe2'); px(X(a), Y(PH), w, 2, '#f4efe2'); }
      px(X(-2), Y(-2), 2, PH + 4, '#f4efe2'); px(X(PW), Y(-2), 2, PH + 4, '#f4efe2');
      const showBall = () => { px(X(ball.x) - 1, Y(ball.y), 3, 2, '#00000055'); px(X(ball.x) - 1, Y(ball.y - ball.z) - 2, 3, 3, '#fff'); };
      let drawn = false;
      for (const m of [...men].sort((a, b) => a.y - b.y)) {
        if (!drawn && m.y > ball.y) { showBall(); drawn = true; }
        const a = X(m.x), b = Y(m.y), [shirt, pants] = m.gk ? ['#6fd0a8', '#2a2d33'] : m.t ? kit : KITS[0];
        px(a - 3, b, 7, 2, '#00000033');
        if (m.slide > 0 || m.down > 0) { px(a - 4, b - 3, 6, 3, shirt); px(a + 2, b - 3, 3, 2, pants); px(a - 6, b - 3, 2, 3, '#f0c090'); }
        else {
          const s = m.run > 0 && m.run % 12 < 6 ? 1 : 0;
          px(a - 2, b - 1 - s, 2, 2, '#1c1a22'); px(a + 1, b - 2 + s, 2, 2, '#1c1a22'); px(a - 2, b - 3, 5, 2, pants);
          px(a - 3, b - 7, 7, 4, shirt); px(a - 2, b - 10, 5, 3, '#5a3a28');
          if (m.fy > -0.5) px(a - 2 + Math.round(m.fx), b - 9, 4, 2, '#f0c090');
        }
        if (m === me) { px(a - 1, b - 14, 3, 2, '#fff1a8'); if (charge > 0.05) { px(a - 7, b - 18, 15, 3, '#1c1a22'); px(a - 6, b - 17, 13 * Math.min(1, charge / 0.5), 1, '#ffd257'); } }
      }
      if (!drawn) showBall();
      px(0, vh, W, HUD, '#15121c');
      px(6, vh + 3, 5, 8, KITS[0][0]); digits(cx, goals[0], 14, vh + 2, '#f4efe2', 2); digits(cx, '-', 26, vh + 5, '#8b84a0');
      digits(cx, goals[1], 32, vh + 2, '#f4efe2', 2); px(42 + (goals[1] > 9 ? 8 : 0), vh + 3, 5, 8, kit[0]);
      const s = Math.ceil(left); digits(cx, Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), 66, vh + 2, left > 0 && left < 10 ? '#ff8f7a' : left > 0 ? '#ffd257' : '#6fd0e8', 2);
      for (let i = 0; i <= Math.min(round, 7); i++) px(W - 9 - i * 7, vh + 5, 5, 5, i < round ? '#ffd257' : '#4a4458');
      if (phase !== 'play') {
        px(30, 62, 100, 34, '#15121c'); digits(cx, goals[0], goals[0] > 9 ? 36 : 44, 69, won ? '#ffd257' : '#f4efe2', 4); digits(cx, '-', 74, 69, '#8b84a0', 4); digits(cx, goals[1], 104, 69, won ? '#f4efe2' : '#ff8f7a', 4);
      }
    }
    return { reset, update, draw };
  },
};
