// Tactical Strike: jedna runda. Ruch, strzały, granaty, ładunek i boty. Nie rysuje i nie zna sklepu ani meczu.
import { GUNS, ROUND, FUSE, PLANT, DEFUSE, FOES, MATE } from './dane.js';
import { SPAWN, SPOTS, PLANT_AT, ROUTES, siteAt, at, tall, ray, sees, fits, field, nextCell } from './mapa.js';

const RUN = 52, BOT_RUN = 47, BULLET = 700, HEAR = 115, STUN = 2.4;
const rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0];
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
export const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const turnTo = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
const shuffle = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

// att: 0, gdy atakuje twoja ekipa. plan: 'A', 'B' albo 'AB'. kits: [twoja czwórka, rywale]. on(nazwa, dane): zdarzenia dla dźwięku i punktów.
export function newRound({ foe, att, plan, kits, on }) {
  const men = [], shots = [], nades = [], smokes = [], rings = [], bits = [], marks = [];
  const bomb = { st: 'carry', by: null, x: 0, y: 0, left: FUSE, prog: 0, user: null };
  const R = { men, shots, nades, smokes, rings, bits, marks, bomb, me: null, left: ROUND, time: 0, end: null, swap: 0, att, hitT: 0, hurtA: null, hurtT: 0, aim: null, hold: 0 };
  const alert = [null, null];                                   // gdzie ekipa ostatnio widziała rywala

  /* ---------- przygotowanie ---------- */
  for (const t of [0, 1]) {
    const attacks = t === att, home = attacks ? SPAWN.att : SPAWN.def;
    const main = plan === 'AB' || t ? pick(['A', 'B']) : plan, other = main === 'A' ? 'B' : 'A', split = t ? Math.random() < (attacks ? 0.25 : 0.75) : plan === 'AB';
    const spots = { A: shuffle(SPOTS.A), B: shuffle(SPOTS.B) }, wait = attacks && t ? rnd(0, 9) : 0;
    kits[t].forEach((k, i) => {
      const site = split ? (i % 2 ? main : other) : attacks || t === 0 || i ? main : other, g = GUNS[k.w];
      const m = { t, i, x: home[i].x, y: home[i].y, a: attacks ? -Math.PI / 2 : Math.PI / 2, hp: 100, ar: k.ar, w: k.w, mag: g.mag, res: g.res, g: [...k.g],
        cd: 0, heat: 0, rel: 0, use: 0, stun: 0, step: rnd(0, 0.3), walk: 0, v: 0, see: 0, tgt: null, mem: null, memT: 0, look: null, lookT: 0, think: i * 0.03, side: 1, sideT: 0, burst: 0,
        site, spot: spots[site][i % spots[site].length], way: attacks ? [...pick(ROUTES[site])] : [], wait: wait + (attacks ? i * 0.5 : 0), moved: false, stuck: 0, brain: t ? FOES[foe] : MATE };
      men.push(m);
    });
  }
  R.me = men[0];
  bomb.by = att === 0 ? men[0] : men[4 + (Math.random() * 4 | 0)];
  const alive = t => men.filter(m => m.t === t && m.hp > 0);
  R.alive = alive;

  /* ---------- hałas i cząstki ---------- */
  function noise(m, r, ring) {
    if (ring) rings.push({ x: m.x, y: m.y, t: m.t, age: 0 });
    for (const o of men) if (o.t !== m.t && o.hp > 0 && o !== R.me && !o.tgt && far(o, m) < r) { o.look = { x: m.x, y: m.y }; o.lookT = 1.3; }
  }
  const spray = (x, y, n, c, v) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(0.2, 1) * v; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.2, 0.55), c }); } };

  /* ---------- walka ---------- */
  function drop(m) { if (bomb.st === 'carry' && bomb.by === m) { Object.assign(bomb, { st: 'ground', by: null, x: m.x, y: m.y }); on('drop', m); } if (bomb.user === m) { bomb.user = null; bomb.prog = 0; } }
  function hurt(m, dmg, by, pierce) {
    if (m.hp <= 0 || R.end) return;
    if (m.ar > 0 && !pierce) { const k = Math.min(m.ar, dmg * 0.45); m.ar -= k; dmg -= k; }
    m.hp -= dmg; spray(m.x, m.y, 4, '#b5402e', 45);
    if (by) {
      if (m === R.me) { R.hurtA = Math.atan2(by.y - m.y, by.x - m.x); R.hurtT = 0.8; }
      else if (!m.tgt) { m.look = { x: by.x, y: by.y }; m.lookT = 1.5; }
      if (by === R.me) R.hitT = 0.15;
    }
    on('hurt', { m, by });
    if (m.hp <= 0) { m.hp = 0; m.tgt = null; drop(m); spray(m.x, m.y, 10, '#7d2a1f', 60); on('kill', { m, by }); if (m === R.me) R.swap = 1.1; }
  }
  function reload(m) { const g = GUNS[m.w]; if (m.rel > 0 || m.mag >= g.mag || m.res <= 0) return; m.rel = g.reload; on('reload', m); }
  function fire(m, err = 0) {
    const g = GUNS[m.w];
    if (m.cd > 0 || m.rel > 0 || m.stun > 1.2) return false;
    if (m.mag <= 0) { if (m.res > 0) reload(m); else if (m.w !== 'klamka') { m.w = 'klamka'; m.mag = GUNS.klamka.mag; m.res = GUNS.klamka.res; m.cd = 0.4; } return false; }
    m.mag--; m.cd = 1 / g.rate; m.heat = Math.min(0.12, m.heat + g.kick);
    const wide = g.spread[0] + (g.spread[1] - g.spread[0]) * Math.min(1, m.v / RUN) + m.heat + (m.stun > 0 ? 0.2 : 0);
    for (let i = 0; i < (g.pellets ?? 1); i++) {
      const a = m.a + err + (g.pellets ? rnd(-1, 1) : gauss() * 0.6) * wide;
      shots.push({ x: m.x + Math.cos(m.a) * 5, y: m.y + Math.sin(m.a) * 5, a, by: m, g, d: 0, crate: false });
    }
    m.flash = 0.05; noise(m, 210, true); on('shot', m);
    if (m.mag <= 0) reload(m);
    return true;
  }
  function fly(s, dt) {
    const dx = Math.cos(s.a) * 3, dy = Math.sin(s.a) * 3;
    for (let n = Math.ceil(BULLET * dt / 3); n > 0; n--) {
      s.x += dx; s.y += dy; s.d += 3;
      const k = at(s.x, s.y);
      if (tall(k) || s.d > 340) { if (tall(k)) spray(s.x - dx, s.y - dy, 2, '#e9e2cf', 30); return false; }
      if (k === 's') { if (!s.crate && s.d > 16 && Math.random() < 0.4) { spray(s.x, s.y, 3, '#bd9455', 30); return false; } s.crate = true; } else s.crate = false;   // skrzynia zatrzymuje część kul, chyba że stoisz tuż za nią
      for (const m of men) if (m.t !== s.by.t && m.hp > 0 && Math.abs(m.x - s.x) < 5 && Math.abs(m.y - s.y) < 5) {
        const fall = s.d < s.g.fall ? 1 : Math.max(0.3, 1 - (s.d - s.g.fall) / 160);
        hurt(m, s.g.dmg * fall * (s.by === R.me ? 1 : s.by.brain.dmg), s.by, s.g.pierce); return false;
      }
    }
    return true;
  }
  function toss(m, dist = 78) {
    if (!m.g.length || m.cd > 0.3) return;
    const kind = m.g.shift(); m.cd = 0.4;
    nades.push({ kind, x: m.x, y: m.y, vx: Math.cos(m.a) * dist / 0.6, vy: Math.sin(m.a) * dist / 0.6, age: 0, t: m.t }); on('toss', m);
  }
  function pop(n) {
    if (n.kind === 'dym') { smokes.push({ x: n.x, y: n.y, age: 0 }); on('smoke', n); return; }
    on('bang', n); rings.push({ x: n.x, y: n.y, t: 2, age: -0.2 }); spray(n.x, n.y, 22, '#f4efe2', 110);
    for (const m of men) if (m.hp > 0 && far(m, n) < 62 && sees(n, m, []) && (m.t !== n.t || m === R.me)) { m.stun = STUN * (1 - far(m, n) / 130); m.tgt = null; m.see = 0; if (m.t !== n.t) hurt(m, 8, null); }
  }

  /* ---------- ładunek ---------- */
  // Zwraca, co da przytrzymanie „użyj” w tym miejscu.
  function canUse(m) {
    if (R.end || m.hp <= 0) return null;
    if (bomb.st === 'carry' && bomb.by === m && siteAt(m.x, m.y)) return 'plant';
    if (bomb.st === 'set' && m.t !== att && far(m, bomb) < 13 && (!bomb.user || bomb.user === m)) return 'defuse';
    return null;
  }
  function use(m, dt) {
    const k = canUse(m); if (!k) return false;
    if (bomb.user !== m) { bomb.user = m; bomb.prog = 0; on('use', { m, k }); if (k === 'defuse') noise(m, 70, true); }
    bomb.hold = true; bomb.prog += dt / (k === 'plant' ? PLANT : DEFUSE); m.v = 0;
    if (bomb.prog >= 1) {
      Object.assign(bomb, { prog: 0, user: null });
      if (k === 'plant') { Object.assign(bomb, { st: 'set', by: null, x: m.x, y: m.y + 3, left: FUSE, site: siteAt(m.x, m.y) }); on('plant', m); }
      else { bomb.st = 'done'; on('defuse', m); finish(m.t, 'rozbrojony'); }
    }
    return true;
  }
  R.canUse = canUse;
  function finish(t, why) { if (!R.end) { R.end = { t, why }; on('end', R.end); } }

  /* ---------- ruch ---------- */
  function move(m, dx, dy, speed, dt) {
    const d = Math.hypot(dx, dy); if (d < 0.05) return;
    const v = speed * Math.min(1, d) * GUNS[m.w].speed * (m.stun > 0 ? 0.6 : 1), mx = dx / d * v * dt, my = dy / d * v * dt;
    if (fits(m.x + mx, m.y)) m.x += mx;
    else if (Math.abs(dx) > Math.abs(dy) * 2) slip(m, mx, 0, v * dt);
    if (fits(m.x, m.y + my)) m.y += my;
    else if (Math.abs(dy) > Math.abs(dx) * 2) slip(m, 0, my, v * dt);
    m.v = v; m.walk += v * dt;
    if (v > 30 && (m.step -= dt) <= 0) { m.step = 0.36; noise(m, HEAR * 0.6, true); if (m === R.me) on('step', m); }
  }
  // Zahaczenie o róg nie zatrzymuje: postać sama ześlizguje się w wolną stronę.
  function slip(m, mx, my, k) { for (const s of [-1, 1]) { const ox = my ? s * 5 : 0, oy = mx ? s * 5 : 0; if (fits(m.x + ox + mx, m.y + oy + my) && fits(m.x + Math.sign(ox) * k, m.y + Math.sign(oy) * k)) { m.x += Math.sign(ox) * k * 0.7; m.y += Math.sign(oy) * k * 0.7; return; } } }
  const spin = (m, a, v, dt) => { const d = turnTo(m.a, a), s = v * dt; m.a += Math.abs(d) < s ? d : Math.sign(d) * s; return Math.abs(d); };

  /* ---------- gracz ---------- */
  function human(m, dt, c) {
    const useK = c.use && canUse(m);
    if (c.use && !c.wasUse && !useK) reload(m);
    if (useK) { use(m, dt); return; }
    const d = Math.hypot(c.x, c.y), dir = e => Math.atan2(e.y - m.y, e.x - m.x);
    // Trzymane A namierza widocznego rywala, także za plecami, i trzyma go do końca serii. Gałka robi wtedy uniki, nie obraca.
    const inSight = e => e.hp > 0 && Math.abs(e.x - m.x) < 88 && Math.abs(e.y - m.y) < 96 && sees(m, e, smokes);
    if (c.fire) {
      if (R.aim && !inSight(R.aim)) R.aim = null;
      if (!R.aim) { let top = 1e9; for (const e of men) if (e.t !== m.t && inSight(e)) { const k = far(e, m) + Math.abs(turnTo(m.a, dir(e))) * 30; if (k < top) { top = k; R.aim = e; } } }
      R.hold = 0.35;
    } else if ((R.hold -= dt) <= 0) R.aim = null;                                 // chwila zapasu, żeby strzelanie pojedyncze nie obracało między strzałami
    let ready = true;
    if (R.aim && inSight(R.aim)) ready = spin(m, dir(R.aim), 10, dt) < 0.3;       // zanim się obróci, nie marnuje naboi
    else if (R.hold <= 0 && d > 0.1) spin(m, Math.atan2(c.y, c.x), 14, dt);
    if (d > 0) move(m, c.x / Math.max(1, d), c.y / Math.max(1, d), c.fire ? RUN * 0.6 : RUN, dt);
    if (c.fire && ready) fire(m);
    if (c.nade && !c.wasNade) toss(m);
  }

  /* ---------- boty ---------- */
  function perceive(m) {
    let best = null, top = 1e9;
    if (m.stun <= 0) for (const e of men) if (e.t !== m.t && e.hp > 0) {
      const d = far(m, e), off = Math.abs(turnTo(m.a, Math.atan2(e.y - m.y, e.x - m.x)));
      if ((off < 1.05 || d < 14 || (e === m.tgt && off < 1.6)) && d < top && sees(m, e, smokes, 175)) { top = d; best = e; }
    }
    if (best) {
      if (m.tgt !== best) { if (!m.tgt) m.see = 0; m.tgt = best; }
      m.mem = { x: best.x, y: best.y }; m.memT = 2.2; alert[m.t] = { x: best.x, y: best.y, at: R.time, site: best.x < 150 ? 'A' : 'B' };
      if (m.t === 0) mark(best);
    } else m.tgt = null;
  }
  function mark(e) { const old = marks.find(k => k.e === e); if (old) Object.assign(old, { x: e.x, y: e.y, age: 0 }); else marks.push({ e, x: e.x, y: e.y, age: 0 }); }
  // Idzie do punktu; zwraca true, gdy jest na miejscu.
  function walk(m, p, dt, face = true, near = 5) {
    if (far(m, p) < near) return true;
    const f = field(p.x, p.y);
    if (!m.next || far(m, m.next) < 2.5 || m.goal !== f) { m.goal = f; m.next = nextCell(f, m.x, m.y) ?? p; m.stuck = 0; }
    if ((m.stuck += dt) > 0.7) { m.stuck = 0; m.next = { x: Math.floor(m.x / 10) * 10 + 5, y: Math.floor(m.y / 10) * 10 + 5 }; }   // zaklinował się: wraca na środek kafla
    const dx = m.next.x - m.x, dy = m.next.y - m.y, d = Math.hypot(dx, dy) || 1;
    if (face) spin(m, Math.atan2(dy, dx), m.brain.turn, dt);
    move(m, dx / d, dy / d, Math.min(BOT_RUN, d / dt), dt);
    return false;
  }
  function fight(m, dt) {
    const e = m.tgt, d = far(m, e), g = GUNS[m.w], lead = d / BULLET, off = spin(m, Math.atan2(e.y + (e.vy ?? 0) * lead - m.y, e.x + (e.vx ?? 0) * lead - m.x), m.brain.turn, dt);
    if ((m.see += dt) < m.brain.react) return;
    if ((m.burst -= dt) < -rnd(0.5, 1.1)) m.burst = rnd(0.25, 0.6);               // krótkie serie z przerwami
    const close = g.fall * 0.9;
    if (off < 0.16 && d < g.fall + 110 && (m.burst > 0 || g.rate < 5)) fire(m, gauss() * m.brain.err);
    else if (d > close && g.fall < 80) { walk(m, e, dt, false, 10); return; }        // broń na krótki dystans podchodzi
    if (m.burst <= 0 || m.rel > 0) {
      if ((m.sideT -= dt) < 0) { m.sideT = rnd(0.4, 1); m.side = pick([-1, 1, 0]); }
      if (m.side) move(m, -Math.sin(m.a) * m.side, Math.cos(m.a) * m.side, BOT_RUN * 0.7, dt);
    }
  }
  function sweep(m, p, dt) { spin(m, Math.atan2(p.y - m.y, p.x - m.x) + Math.sin(R.time * 1.1 + m.i * 2) * 0.55, m.brain.turn * 0.5, dt); }
  function bot(m, dt) {
    if ((m.think -= dt) <= 0) { m.think = 0.1; perceive(m); }
    if (m.tgt?.hp <= 0) m.tgt = null;
    m.memT -= dt; m.lookT -= dt;
    if (m.stun > 0) return;
    const attacker = m.t === att, defusing = bomb.user === m && bomb.st === 'set';
    if (m.tgt && !(defusing && bomb.left < DEFUSE + 1)) { fight(m, dt); return; }
    if (m.mag < GUNS[m.w].mag * 0.35 && !m.tgt) reload(m);
    // Zgubiony rywal: granat w ostatnie miejsce albo chwila pilnowania rogu.
    if (m.memT > 0 && m.mem && !defusing) {
      const d = far(m, m.mem), off = spin(m, Math.atan2(m.mem.y - m.y, m.mem.x - m.x), m.brain.turn, dt);
      if (m.g[0] === 'huk' && off < 0.15 && d > 45 && d < 120 && Math.random() < dt * 1.5) { toss(m, Math.min(d, 90)); return; }
      if (m.memT > 1.2 || !attacker) return;
    }
    if (bomb.st === 'set') {
      const p = bomb;
      if (!attacker) {
        const best = alive(m.t).filter(q => q !== R.me).sort((a, b) => far(a, p) - far(b, p))[0];
        if (R.me.t === m.t && bomb.user === R.me) { if (walk(m, m.near ??= pick(SPOTS[p.site]), dt)) sweep(m, m.near.look, dt); return; }
        if (m === best || far(m, p) > 45) { if (walk(m, p, dt, true, 9)) { if (m.g[0] === 'dym') { toss(m, 24); return; } use(m, dt); } } else sweep(m, { x: 2 * m.x - p.x, y: 2 * m.y - p.y }, dt);
        return;
      }
      // Atakujący pilnuje; gdy słyszy rozbrajanie, wraca do ładunku.
      if (bomb.user) { if (walk(m, p, dt, true, 30)) spin(m, Math.atan2(p.y - m.y, p.x - m.x), m.brain.turn, dt); return; }
      if (m.spot.site !== p.site) m.spot = { ...SPOTS[p.site][m.i % SPOTS[p.site].length], site: p.site };
      if (walk(m, m.spot, dt)) sweep(m, m.i % 2 ? p : m.spot.look, dt);
      return;
    }
    if (m.lookT > 0 && m.look && !attacker) { spin(m, Math.atan2(m.look.y - m.y, m.look.x - m.x), m.brain.turn, dt); return; }
    if (attacker) {
      if (bomb.st === 'ground') {
        const near = alive(m.t).filter(q => q !== R.me).sort((a, b) => far(a, bomb) - far(b, bomb))[0];
        if (near === m) { walk(m, bomb, dt, true, 3); return; }
      }
      if ((m.wait -= dt) > 0) { sweep(m, { x: m.x, y: m.y - 50 }, dt); return; }
      if (m.way.length) { if (walk(m, m.way[0], dt, true, 8)) m.way.shift(); return; }
      if (bomb.st === 'carry' && bomb.by === m) { m.plantAt ??= pick(PLANT_AT[m.site]); if (walk(m, m.plantAt, dt)) { if (m.g[0] === 'dym') { toss(m, 40); return; } use(m, dt); } return; }
    } else {
      // Pomoc drugiemu celowi: po meldunku rusza po chwili, i to nie każdy.
      const al = alert[m.t];
      if (al && al.site !== m.site && R.time - al.at < 0.3 && m.help === undefined) m.help = Math.random() < 0.6 ? rnd(1.5, 4) : Infinity;
      if (m.help !== undefined && (m.help -= dt) <= 0) { m.site = m.site === 'A' ? 'B' : 'A'; m.spot = pick(SPOTS[m.site]); m.help = Infinity; }
    }
    if (walk(m, m.spot, dt)) sweep(m, m.spot.look, dt);
  }

  /* ---------- krok rundy ---------- */
  R.update = (dt, c) => {
    R.time += dt; R.hitT -= dt; R.hurtT -= dt; bomb.hold = false;
    for (const m of men) { m.cd -= dt; m.heat = Math.max(0, m.heat - dt * 0.16); m.stun -= dt; m.flash = (m.flash ?? 0) - dt; m.v = 0; if (m.rel > 0 && (m.rel -= dt) <= 0) { const g = GUNS[m.w], n = Math.min(g.mag - m.mag, m.res); m.mag += n; m.res -= n; } m.ox = m.x; m.oy = m.y; }
    if (!R.end) {
      for (const m of men) if (m.hp > 0) { if (m === R.me) human(m, dt, c); else bot(m, dt); }
      for (const a of men) for (const b of men) if (a !== b && a.hp > 0 && b.hp > 0 && a !== R.me && bomb.user !== a) {   // boty się rozstępują
        const d = far(a, b); if (d < 8 && d > 0) { const k = 26 * dt / d, x = a.x + (a.x - b.x) * k, y = a.y + (a.y - b.y) * k; if (fits(x, a.y)) a.x = x; if (fits(a.x, y)) a.y = y; }
      }
    }
    for (const m of men) { m.vx = (m.x - m.ox) / dt; m.vy = (m.y - m.oy) / dt; }
    if (!bomb.hold) { bomb.user = null; bomb.prog = 0; }
    if (bomb.st === 'ground') for (const m of men) if (m.t === att && m.hp > 0 && far(m, bomb) < 8) { bomb.st = 'carry'; bomb.by = m; on('take', m); break; }
    for (let i = shots.length; i--;) if (!fly(shots[i], dt)) shots.splice(i, 1);
    for (let i = nades.length; i--;) {
      const n = nades[i]; n.age += dt;
      if (n.age < 0.6) { if (!tall(at(n.x + n.vx * dt, n.y))) n.x += n.vx * dt; else n.vx *= -0.4; if (!tall(at(n.x, n.y + n.vy * dt))) n.y += n.vy * dt; else n.vy *= -0.4; }
      if (n.age > 0.85) { nades.splice(i, 1); pop(n); }
    }
    for (const l of [smokes, rings, marks]) for (const s of l) s.age += dt;
    for (const [l, max] of [[smokes, 9], [rings, 0.5], [marks, 1.6]]) for (let i = l.length; i--;) if (l[i].age > max) l.splice(i, 1);
    for (let i = bits.length; i--;) { const b = bits[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.92; b.vy *= 0.92; if ((b.life -= dt) <= 0) bits.splice(i, 1); }
    if (R.end) return;
    if (R.me.hp <= 0 && (R.swap -= dt) <= 0) {
      const l = alive(0).sort((a, b) => far(a, R.me) - far(b, R.me));
      if (l.length) { R.me = l[0]; R.aim = null; R.hold = 0; on('swap', l[0]); }
    }
    if (bomb.st === 'set') {
      const was = bomb.left; bomb.left -= dt;
      const every = bomb.left < 8 ? 0.5 : 1; if (Math.floor(was / every) !== Math.floor(bomb.left / every)) on('tick', bomb);
      if (bomb.left <= 0) { bomb.st = 'done'; spray(bomb.x, bomb.y, 60, '#f0a040', 170); spray(bomb.x, bomb.y, 40, '#5a5048', 120); for (const m of men) if (far(m, bomb) < 50) hurt(m, 130 - far(m, bomb) * 1.6, null); on('boom', bomb); finish(att, 'wybuch'); }
      else if (!alive(1 - att).length) finish(att, 'eliminacja');
      return;
    }
    if (!alive(att).length) finish(1 - att, 'eliminacja');
    else if (!alive(1 - att).length) finish(att, 'eliminacja');
    else if ((R.left -= dt) <= 0) { R.left = 0; finish(1 - att, 'czas'); }
  };
  return R;
}
