// Głębina: jeden patrol. Okręt, konwój, eskorta, torpedy i bomby głębinowe. Nic nie rysuje, zdarzenia zgłasza przez on().
// Kąty: 0 to wschód, rosną zgodnie z zegarem (y w dół). Głębokość z w metrach, odległości w umownych jednostkach.
export const PERI = 12, FLOOR = 150, TORP = 80, RUN = 1100, TUBES = 4, BLAST = 46, BLASTZ = 26;
export const KINDS = {
  frach: { name: 'frachtowiec', len: 46, beam: 8, hp: 1, pts: 100 },
  tank: { name: 'tankowiec', len: 60, beam: 9, hp: 2, pts: 220 },
  krazownik: { name: 'krążownik', len: 72, beam: 9, hp: 3, pts: 500 },
  eskorta: { name: 'niszczyciel', len: 36, beam: 6, hp: 1, pts: 150 },
};
export const PORY = { dzien: { name: 'dzień', see: 1000, spot: 240 }, zmierzch: { name: 'zmierzch', see: 820, spot: 185 }, noc: { name: 'noc', see: 620, spot: 130 } };
// hear: słuch eskorty, ping: pewność echa, lead: jak dobrze przewiduje ruch, dz: błąd głębokości, guess: błąd miejsca po trafieniu, plot: sekundy do namiaru
const FOE = [
  { hear: 0.8, ping: 0.6, lead: 0.2, dz: 24, dmg: 17, drop: 3, guess: 140, plot: 1.2, give: 26, pack: 1 },
  { hear: 1, ping: 0.75, lead: 0.5, dz: 18, dmg: 21, drop: 4, guess: 105, plot: 1.8, give: 34, pack: 2 },
  { hear: 1.1, ping: 0.82, lead: 0.7, dz: 15, dmg: 25, drop: 4, guess: 80, plot: 2.6, give: 40, pack: 3 },
];
const POST = [[190, 0], [10, 180], [10, -180], [-200, 0], [150, 150]];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rnd = (a, b) => a + Math.random() * (b - a);
export const quota = n => n < 3 ? 1 : n < 8 ? 2 : 3;
export const pora = n => ['dzien', 'zmierzch', 'noc'][n % 3];

// Namiar, na który trzeba wypuścić torpedę, żeby spotkała statek na jego obecnym kursie.
export function solve(me, s) {
  const dx = s.x - me.x, dy = s.y - me.y, vx = Math.cos(s.a) * s.v, vy = Math.sin(s.a) * s.v;
  const a = vx * vx + vy * vy - TORP * TORP, b = 2 * (dx * vx + dy * vy), c = dx * dx + dy * dy, q = b * b - 4 * a * c;
  if (q < 0) return null;
  const t = (-b - Math.sqrt(q)) / (2 * a);
  return t > 0 ? { a: Math.atan2(dy + vy * t, dx + vx * t), t } : null;
}

export function newSea({ foe = 1, n = 0, hull = 100, torps = 8, up = {}, on = () => {} }) {
  const F = { ...FOE[foe], pack: Math.min(FOE[foe].pack, 1 + (n >> 1)) }, kind = pora(n), course = rnd(0, Math.PI * 2), side = Math.random() < 0.5 ? -1 : 1, off = rnd(170, 290) * side;
  const dir = [Math.cos(course), Math.sin(course)], c0 = { x: -dir[0] * 760 - dir[1] * off, y: -dir[1] * 760 + dir[0] * off };
  const me = { x: 0, y: 0, a: Math.atan2(c0.y, c0.x), z: PERI, want: PERI, v: 8, fast: false, hull, bat: 100, scope: false, hurt: 0 };
  const R = {
    me, F, kind, n, need: quota(n), sunk: 0, t: 0, ships: [], torps: [], charges: [], decoys: [], booms: [], stock: torps, lures: 3 + (up.wabik ? 2 : 0),
    tubes: Array(TUBES).fill(0), layer: Math.round(rnd(50, 80)), sweep: 0, end: null, calm: 0, echo: 0, conv: { x: c0.x, y: c0.y, a: course, v: 15, zig: 25, base: course }, alarm: false,
  };
  let id = 0;
  const ship = (k, x, y) => { const s = { id: id++, k, ...KINDS[k], max: KINDS[k].hp, x, y, a: course, v: 15, sink: 0, plot: 0 }; R.ships.push(s); return s; };
  const at = (al, ac) => [c0.x + dir[0] * al - dir[1] * ac, c0.y + dir[1] * al + dir[0] * ac];
  const cargo = Math.min(7, 3 + (n + 1 >> 1)), guards = Math.min(5, 1 + (n + 1 >> 1) + (foe === 2 && n ? 1 : 0));
  for (let i = 0; i < cargo; i++) { const al = 60 - (i >> 1) * 105, ac = i % 2 ? 48 : -48, s = ship(n % 3 === 2 && i === 0 ? 'krazownik' : i % 3 === 1 ? 'tank' : 'frach', ...at(al, ac)); s.post = [al, ac]; }
  for (let i = 0; i < guards; i++) { const s = ship('eskorta', ...at(...POST[i])); Object.assign(s, { post: POST[i], mode: 'guard', mem: null, seen: -99, look: rnd(0, 0.7), ping: rnd(1, 3), cool: 0, out: 0, load: 0, gap: 0, ram: 0, spin: rnd(0, 6) }); }

  const deep = () => me.z > R.layer;
  R.safe = () => Math.round(60 + me.hull * 0.6 + (up.kadlub ? 15 : 0));
  R.hunters = () => R.ships.filter(s => s.mode === 'hunt' && s.hp > 0);
  R.see = s => far(me, s) < PORY[kind].see;
  R.noise = () => (me.fast && me.bat > 0 ? 320 : 75) * (up.sruby ? 0.75 : 1);

  /* ---------- eskorta ---------- */
  function alert(e, x, y, z, err, sure) {
    const was = e.mode;
    e.mode = 'hunt'; e.seen = R.t; e.mem = { x: x + rnd(-err, err), y: y + rnd(-err, err), z: clamp(z + rnd(-F.dz, F.dz), 15, FLOOR), vx: sure ? Math.cos(me.a) * me.v : 0, vy: sure ? Math.sin(me.a) * me.v : 0, t: R.t };
    if (was !== 'hunt') on('hunt', e);
  }
  // Kto usłyszał, ten woła najbliższych; reszta zostaje przy konwoju.
  function call(e) {
    const free = R.ships.filter(s => s.mode === 'guard' && s.hp > 0).sort((a, b) => far(a, me) - far(b, me));
    while (R.hunters().length < F.pack && free.length) alert(free.shift(), e.mem.x, e.mem.y, e.mem.z, 40, false);
  }
  function steer(s, a, v, rate, dt) { s.a += clamp(turn(a - s.a), -rate * dt, rate * dt); s.v += clamp(v - s.v, -14 * dt, 14 * dt); }
  function guard(e, dt) {
    const c = R.conv, [al, ac] = e.post, weave = Math.sin(R.t * 0.35 + e.spin) * 45, x = c.x + Math.cos(c.a) * (al + 40) - Math.sin(c.a) * (ac + weave), y = c.y + Math.sin(c.a) * (al + 40) + Math.cos(c.a) * (ac + weave);
    steer(e, Math.atan2(y - e.y, x - e.x), clamp(Math.hypot(x - e.x, y - e.y) * 0.5, 12, 36), 0.6, dt);
  }
  function hunt(e, dt) {
    const age = R.t - e.mem.t, know = Math.min(age, 7), fall = clamp(e.mem.z / 15, 1, 9) * F.lead;
    let x = e.mem.x + e.mem.vx * (know + fall), y = e.mem.y + e.mem.vy * (know + fall);
    if (age > 12) { const r = Math.min(170, 30 + (age - 12) * 7); x += Math.cos(R.t * 0.3 + e.spin) * r; y += Math.sin(R.t * 0.3 + e.spin) * r; }
    const d = Math.hypot(x - e.x, y - e.y);
    e.cool -= dt;
    if ((e.out -= dt) > 0) steer(e, e.a, 44, 0, dt);
    else steer(e, Math.atan2(y - e.y, x - e.x), age > 12 ? 26 : 42, d < 90 ? 0.75 : 0.6, dt);
    if (e.load > 0) {
      if ((e.gap -= dt) <= 0) { e.gap = 0.42; e.load--; const p = { x: e.x - Math.cos(e.a) * 16 + rnd(-14, 14), y: e.y - Math.sin(e.a) * 16 + rnd(-14, 14), z: 0, set: clamp(e.mem.z + rnd(-F.dz, F.dz) * 0.5, 14, FLOOR) }; R.charges.push(p); on('splash', p); }
    } else if (d < 30 && e.cool <= 0 && age < 12) { e.load = F.drop; e.gap = 0; e.cool = 10; e.out = 3.6; on('drop', e); }
    if ((e.ping -= dt) <= 0) {
      e.ping = 2.7; const lure = R.decoys.find(q => far(q, e) < 280), fooled = lure && Math.random() < 0.75, q = fooled ? lure : me, r = far(q, e);
      on('ping', e);
      const front = Math.abs(turn(Math.atan2(q.y - e.y, q.x - e.x) - e.a)) < 1.9;
      if (r < 290 && r > 40 && front && Math.random() < F.ping * (1.05 - r / 290 * 0.55) * (!fooled && deep() ? 0.5 : 1)) {
        alert(e, q.x, q.y, q.z, 8 + r * 0.05, !fooled); if (!fooled) { R.echo = 1.6; on('echo', e); }
      }
    }
    if (R.t - e.seen > F.give * (R.gone ? 0.6 : 1)) { e.mode = 'guard'; e.mem = null; e.load = 0; on('lost', e); }
  }
  function listen(e, dt) {
    if ((e.look -= dt) > 0) return;
    e.look = 0.7; const d = far(e, me), H = R.noise() * F.hear * (deep() ? 0.55 : 1), S = me.scope ? PORY[kind].spot * F.hear : 0;
    const heard = d < H && Math.random() < 0.55, seen = d < S && Math.random() < 0.12 + 0.4 * (1 - d / S);
    if (heard || seen) { const was = e.mode; alert(e, me.x, me.y, me.z, 10 + d * 0.08, true); if (was !== 'hunt') { on(seen ? 'spotted' : 'heard', e); call(e); } }
  }

  /* ---------- wybuchy ---------- */
  function hurt(n) { if (n <= 0 || R.end) return; me.hull = Math.max(0, me.hull - n); me.hurt = 1; on('hurt', n); }
  R.hurt = hurt;
  function hit(s, q) {
    s.hp--; s.burn = 1; R.booms.push({ x: s.x, y: s.y, z: 0, t: 0, big: true }); on('hit', s);
    if (s.hp <= 0) { if (s.k !== 'eskorta') R.sunk++; s.mode = null; on('sunk', s); }
    if (!R.alarm) { R.alarm = true; const c = R.conv, away = turn(Math.atan2(c.y - me.y, c.x - me.x) - c.base); c.base += clamp(away, -0.5, 0.5); c.v = 18; }
    const near = R.ships.filter(e => e.hp > 0 && e.mode).sort((a, b) => far(a, me) - far(b, me));
    near.slice(0, F.pack).forEach(e => { if (e.mode !== 'hunt' || R.t - e.seen > 6) alert(e, q.ox, q.oy, PERI + 20, F.guess, false); });
  }
  R.fire = a => {
    const i = R.tubes.findIndex(t => t <= 0);
    if (me.z > PERI + 6) return 'deep';
    if (R.stock <= 0) return 'empty';
    if (i < 0) return 'load';
    R.tubes[i] = up.wyrzutnie ? 6 : 9; R.stock--;
    R.torps.push({ x: me.x, y: me.y, ox: me.x, oy: me.y, a, run: 0 }); on('fire'); return '';
  };
  R.lure = () => { if (R.lures <= 0) return false; R.lures--; R.decoys.push({ x: me.x, y: me.y, z: me.z, left: 16 }); on('lure'); return true; };

  R.update = (dt, { rudder = 0, dive = 0 }) => {
    if (R.end) return;
    R.t += dt; R.echo = Math.max(0, R.echo - dt); me.hurt = Math.max(0, me.hurt - dt);
    // okręt
    const peri = me.z < PERI + 4, power = me.bat > 0, full = me.fast && power;
    me.want = clamp(me.want + dive * 24 * dt, PERI, FLOOR);
    if (!dive && me.want < PERI + 6) me.want = PERI;
    if (!power) me.want = PERI;                                          // bez prądu okręt sam idzie w górę
    me.z += clamp(me.want - me.z, -(full ? 9 : 7) * dt, (full ? 10 : 7) * dt);
    me.v += clamp((full ? 27 : power ? 10 : 6) - me.v, -9 * dt, 7 * dt);
    me.a = turn(me.a + rudder * (full ? 0.5 : 0.36) * dt);
    me.x += Math.cos(me.a) * me.v * dt; me.y += Math.sin(me.a) * me.v * dt;
    const drain = (full ? 1.8 : 0.3) * (up.bateria ? 0.65 : 1);
    me.bat = clamp(me.bat + (peri && !full ? 3.5 : -drain) * dt, 0, 100);
    if (me.z > R.safe()) hurt((2 + (me.z - R.safe()) * 0.25) * dt);
    R.tubes = R.tubes.map(t => Math.max(0, t - dt));
    // konwój
    const c = R.conv;
    if ((c.zig -= dt) <= 0) { c.zig = rnd(18, 28); if (n > 1) c.turn = rnd(-0.35, 0.35); }
    c.a += clamp(turn(c.base + (c.turn || 0) - c.a), -0.08 * dt, 0.08 * dt);
    c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt;
    for (const s of R.ships) {
      if (s.hp <= 0) { s.sink += dt / 14; s.v = Math.max(0, s.v - 5 * dt); }
      else if (s.mode) { if (s.mode === 'hunt') hunt(s, dt); else guard(s, dt); listen(s, dt); s.ram -= dt; if (me.z < 18 && s.ram <= 0 && far(s, me) < 11) { s.ram = 5; hurt(24); on('ram', s); } }
      else {
        const [al, ac] = s.post, x = c.x + Math.cos(c.a) * (al + 60) - Math.sin(c.a) * ac, y = c.y + Math.sin(c.a) * (al + 60) + Math.cos(c.a) * ac;
        steer(s, Math.atan2(y - s.y, x - s.x), clamp(Math.hypot(x - s.x, y - s.y) / 60 * c.v, 8, 27) * (s.hp < s.max ? 0.85 : 1), 0.12, dt);
      }
      s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt;
    }
    R.ships = R.ships.filter(s => s.sink < 1);
    // torpedy
    for (const q of R.torps) {
      q.x += Math.cos(q.a) * TORP * dt; q.y += Math.sin(q.a) * TORP * dt; q.run += TORP * dt;
      for (const s of R.ships) {
        if (s.hp <= 0 || q.run < 35) continue;
        const dx = q.x - s.x, dy = q.y - s.y, al = dx * Math.cos(s.a) + dy * Math.sin(s.a), ac = -dx * Math.sin(s.a) + dy * Math.cos(s.a);
        if (Math.abs(al) < s.len / 2 + 1 && Math.abs(ac) < s.beam / 2 + 2) { q.run = 1e9; hit(s, q); break; }
      }
      if (q.run > RUN && q.run < 1e9) on('miss', q);
    }
    R.torps = R.torps.filter(q => q.run <= RUN);
    // bomby
    for (const b of R.charges) {
      b.z += 15 * dt; if (b.z < b.set) continue;
      b.done = true; R.booms.push({ x: b.x, y: b.y, z: b.z, t: 0 });
      const q = Math.hypot((b.x - me.x) / BLAST, (b.y - me.y) / BLAST, (b.z - me.z) / BLASTZ);
      on('boom', b); if (q < 1) hurt(F.dmg * (1 - q) * (up.kadlub ? 0.8 : 1));
    }
    R.charges = R.charges.filter(b => !b.done);
    for (const b of R.booms) b.t += dt; R.booms = R.booms.filter(b => b.t < 2.4);
    for (const q of R.decoys) q.left -= dt; R.decoys = R.decoys.filter(q => q.left > 0);
    // hydrofon: co 1,6 s nowy, niedokładny namiar; własne śruby go zagłuszają
    if ((R.sweep -= dt) <= 0) {
      R.sweep = 1.6; const range = (full ? 420 : 1250) * (up.hydrofon ? 1.3 : 1);
      for (const s of R.ships) {
        const d = far(s, me), eye = me.scope && s.hp > 0 && R.see(s); if (s.hp <= 0) { s.c = null; continue; }
        if (d > range && !eye) { if (s.c) s.c.old = (s.c.old || 0) + 1.6; if (s.c?.old > 12) s.c = null; continue; }
        const e = eye || d < 130 ? 0 : Math.min(60, (d - 130) * 0.09) * (up.hydrofon ? 0.5 : 1);
        s.c = { x: s.x + rnd(-e, e), y: s.y + rnd(-e, e), e, a: s.a, old: 0 };
      }
    }
    // koniec patrolu
    const left = R.ships.filter(s => s.hp > 0 && !s.mode);
    R.gone = left.every(s => far(s, me) > 620 && (s.x - me.x) * Math.cos(c.a) + (s.y - me.y) * Math.sin(c.a) > 0);
    R.calm = R.gone && !R.hunters().length && !R.charges.length && !R.torps.length ? R.calm + dt : 0;
    if (me.hull <= 0) { R.end = { dead: true }; on('dead'); }
    else if (R.calm > 2.5) { R.end = { ok: R.sunk >= R.need }; on('end', R.end); }
  };
  return R;
}
