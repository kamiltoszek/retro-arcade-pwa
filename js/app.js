import games from './games/index.js';
import { beep, setSound, unlock } from './sound.js';
import { buzz, setHaptics, stopHaptics, supported } from './haptics.js';

const $ = id => document.getElementById(id);
const cv = $('cv'), cx = cv.getContext('2d'), scr = $('scr'), ov = $('ov'), menu = $('menu');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* tryb prywatny */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* tryb prywatny */ } },
};

let def = null, game = null, opts = {}, state = 'list', score = 0, last = 0, overAt = 0, sel = 0, drag = 0;
const stick = { on: false, x: 0, y: 0 };
// x, y: płynne wychylenie od -1 do 1 (gałka) albo pełne -1/0/1 (krzyżak i klawiatura).
const held = {
  up: false, down: false, left: false, right: false, action: false, b: false, c: false, point: null,
  get x() { return stick.on ? stick.x : held.right - held.left; },
  get y() { return stick.on ? stick.y : held.down - held.up; },
  takeDrag() { const d = drag; drag = 0; return d; },
};
const best = d => store.get(d.id + '.best', {});
const loadOpts = d => Object.fromEntries(d.options.map(o => [o.key, store.get(d.id + '.' + o.key, o.def)]));
const release = () => { for (const k of ['up', 'down', 'left', 'right', 'action', 'b', 'c']) held[k] = false; held.point = null; drag = 0; showPad(0, 0); stickReset(); };

/* ---------- zapis partii ---------- */
// Zapis to { v: wersja, o: opcje partii, d: dane gry }. Zepsuty albo z nowszej wersji traktujemy jak brak zapisu.
function loadSave(d) {
  const s = d.saves ? store.get(d.id + '.save', null) : null;
  if (!s || typeof s !== 'object' || !s.d || !(s.v <= d.saves)) return null;
  try {
    const data = s.v === d.saves ? s.d : d.migrate?.(s.d, s.v);
    return data ? { o: s.o, d: data } : null;
  } catch { return null; }
}
function resume() {
  const s = loadSave(def);
  if (!s || !game.resume) return false;
  const old = { ...opts };
  for (const o of def.options) if (!o.look && o.values.some(([v]) => v === s.o?.[o.key])) opts[o.key] = s.o[o.key];
  try { if (game.resume()) return true; } catch { /* uszkodzone dane: zaczynamy od nowa */ }
  Object.assign(opts, old); return false;
}

/* ---------- menu ---------- */
function renderList() {
  $('list').replaceChildren(...games.map((g, i) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), s = document.createElement('small'), r = document.createElement('em');
    b.className = i === sel ? 'sel' : '';
    c.width = c.height = 12;
    const p = c.getContext('2d'); p.fillStyle = i === sel ? '#c4cf9a' : '#27331c';
    g.icon.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && p.fillRect(x, y, 1, 1)));
    s.textContent = g.tagline; t.append(g.title, s);
    r.textContent = best(g)[g.bestKey(loadOpts(g))] || 0; r.ariaLabel = 'rekord ' + r.textContent;
    b.append(c, t, r); b.onclick = () => { location.hash = g.id; };
    return b;
  }));
  $('list').children[sel]?.scrollIntoView({ block: 'nearest' });
}
function route() {
  const d = games.find(g => '#' + g.id === location.hash) ?? null;
  def = d; game = null; syncControl(); layout();
  menu.hidden = !!d; ov.hidden = !d; how.hidden = true;
  // Obudowa ma wyglądać tak samo w menu i w każdej grze: przyciski gasną, ale nie znikają.
  $('home').disabled = $('pause').disabled = !d;
  $('scores').style.visibility = d ? '' : 'hidden';
  cv.classList.toggle('pixel', !!d?.pixel);
  if (!d) { state = 'list'; $('actL').textContent = 'wybierz'; document.title = 'Retro Arcade'; renderList(); return; }
  sel = games.indexOf(d); document.title = d.title + ' · Retro Arcade';
  opts = loadOpts(d);
  $('actL').textContent = d.action ?? 'pauza';
  game = d.create({ options: opts, beep, buzz, over, score(n) { score = n; $('sc').textContent = n; },
    save(v) { if (v) store.set(d.id + '.save', { v: d.saves, o: opts, d: v }); else store.del(d.id + '.save'); }, load: () => loadSave(d)?.d ?? null,
    label(i, t) { $('more').children[i].textContent = t; } });
  game.reset(); score = 0; $('sc').textContent = 0; state = 'ready'; size();
  show(d.title, d.help);
  if (!store.get(d.id + '.seen', false)) showHow();   // przy pierwszym wejściu instrukcja otwiera się sama
}

/* ---------- instrukcja ---------- */
const how = $('how');
function showHow() {
  $('howL').replaceChildren(...def.legend.map(([bg, rects, text]) => {
    const li = document.createElement('li'), c = document.createElement('canvas'), t = document.createElement('span');
    c.width = c.height = 16; t.textContent = text;
    const p = c.getContext('2d'); p.fillStyle = bg; p.fillRect(0, 0, 16, 16);
    for (const r of rects.split(',')) { const [x, y, w, h, col] = r.split(' '); p.fillStyle = col; p.fillRect(+x, +y, +w, +h); }
    li.append(c, t); return li;
  }));
  how.hidden = false; how.scrollTop = 0; store.set(def.id + '.seen', true);
}
$('howB').onclick = showHow;
$('howOk').onclick = () => { how.hidden = true; };

/* ---------- przebieg gry ---------- */
function show(t, p) {
  $('ovT').textContent = t; $('ovP').textContent = p;
  const saved = state !== 'pause' && !!loadSave(def);
  $('go').textContent = state === 'pause' ? 'dalej' : saved ? 'kontynuuj' : 'graj';
  $('fresh').hidden = !saved; $('fresh').textContent = 'nowa gra'; sure = false;
  $('copy').hidden = !saved; $('copy').textContent = 'kopiuj zapis';
  $('paste').hidden = !def.saves || state === 'pause'; $('paste').textContent = 'wklej zapis';
  $('opts').replaceChildren(...def.options.filter(o => state !== 'pause' || o.live).map(o => {
    const g = document.createElement('div'); g.className = 'opts'; g.role = 'group'; g.ariaLabel = o.label;
    for (const [v, label] of o.values) {
      const b = document.createElement('button'); b.textContent = label; b.ariaPressed = opts[o.key] === v;
      b.onclick = () => {
        const old = opts[o.key]; opts[o.key] = v; store.set(def.id + '.' + o.key, v);
        for (const s of g.children) s.ariaPressed = s === b;
        game.optionChanged?.(o.key, old); showBest();
      };
      g.append(b);
    }
    return g;
  }));
  showBest(); ov.hidden = false;
}
const showBest = () => { $('hi').textContent = best(def)[def.bestKey(opts)] || 0; };
let sure = false;                                    // nowa gra kasuje zapis, więc prosi o drugie naciśnięcie
$('fresh').onclick = () => {
  if (!sure) { sure = true; $('fresh').textContent = 'skasować zapis?'; return; }
  store.del(def.id + '.save'); start();
};
// Przenoszenie zapisu między urządzeniami: tekst „id:base64”, bo wyczyszczenie przeglądarki kasuje localStorage.
$('copy').onclick = async () => {
  const code = def.id + ':' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(store.get(def.id + '.save', null)))));
  try { await navigator.clipboard.writeText(code); $('copy').textContent = 'skopiowano'; } catch { prompt('Skopiuj zapis gry:', code); }
};
$('paste').onclick = () => {
  const code = prompt('Wklej zapis gry (zastąpi obecny):')?.trim(); if (!code) return;
  const old = store.get(def.id + '.save', null);
  try {
    const [id, body] = code.split(':'); if (id !== def.id) throw 0;
    store.set(def.id + '.save', JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0)))));
    // Próbne wznowienie: kod, którego gra nie przyjmie, nie może zastąpić dobrego zapisu.
    if (!resume()) throw 0;
    show(def.title, def.help);
  } catch { if (old) store.set(def.id + '.save', old); else store.del(def.id + '.save'); show(def.title, def.help); $('paste').textContent = 'zły kod zapisu'; }
};
function start() {
  if (!how.hidden) { how.hidden = true; return; }
  if (state === 'over' && performance.now() - overAt < 500) return;   // ochrona przed przypadkowym restartem
  if (state !== 'pause') { score = 0; $('sc').textContent = 0; if (!resume()) game.reset(); showBest(); }
  drag = 0; state = 'run'; ov.hidden = true;
}
function pause() {
  if (state === 'run') { state = 'pause'; release(); stopHaptics(); show('PAUZA', 'dotknij, żeby grać dalej'); }
  else if (state !== 'list') start();
}
function over(win) {
  state = 'over'; overAt = performance.now(); release();
  const all = best(def), k = def.bestKey(opts), rec = score > (all[k] || 0);
  if (def.saves) store.del(def.id + '.save');
  buzz(win || rec ? 'record' : 'over');
  if (rec) { all[k] = score; store.set(def.id + '.best', all); }
  show(win ? 'WYGRANA!' : 'KONIEC', `wynik: ${score}` + (rec ? ' · nowy rekord!' : ''));
}
let W = 0, dpr = 1;
function size() {
  W = scr.clientWidth; dpr = Math.min(devicePixelRatio || 1, 3);
  const [w, h] = def?.pixel ?? [Math.round(W * dpr), Math.round(scr.clientHeight * dpr)];
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
new ResizeObserver(size).observe(scr);
function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  if (state === 'run') game.update(dt, held);
  if (game) {
    if (def.pixel) cx.setTransform(1, 0, 0, 1, 0, 0); else cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.draw(cx, W);
  }
  requestAnimationFrame(loop);
}

/* ---------- sterowanie ---------- */
function press(x, y) {
  if (state === 'list') {
    if (y) { sel = (sel + y + games.length) % games.length; beep(300, 360, 30); renderList(); }
    return;
  }
  if (state === 'pause') start();
  if (state === 'run') game.press?.(x, y);
}
function action() {
  if (state === 'list') location.hash = games[sel].id;
  else if (state !== 'run') start();
  else if (!def.action) pause();
}
function showPad(x, y) {
  for (const [c, on] of [['l', x < 0], ['r', x > 0], ['u', y < 0], ['d', y > 0]]) $('dp').querySelector('.' + c).classList.toggle('on', on);
}
const flat = () => def?.dirs === 'x';                 // gra używa tylko lewo/prawo
const dp = $('dp'); let dpId = null, dpMain = '';
function dpMove(e) {
  const b = dp.getBoundingClientRect(), dx = e.clientX - b.left - b.width / 2, ax = Math.abs(dx);
  let dy = e.clientY - b.top - b.height / 2, ay = Math.abs(dy);
  if (flat()) { ay = dy = 0; } else if (Math.max(ax, ay) < 12) return;
  const x = ax > ay * 0.45 ? Math.sign(dx) : 0, y = ay > ax * 0.45 ? Math.sign(dy) : 0;
  held.left = x < 0; held.right = x > 0; held.up = y < 0; held.down = y > 0; showPad(x, y);
  const m = ax > ay ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  if (m.join() !== dpMain) { dpMain = m.join(); if (e.pointerType === 'touch') buzz('tap'); press(...m); }
}
dp.addEventListener('pointerdown', e => { e.preventDefault(); dpId = e.pointerId; dpMain = ''; dp.setPointerCapture(dpId); dpMove(e); });
dp.addEventListener('pointermove', e => { if (e.pointerId === dpId) dpMove(e); });
dp.addEventListener('lostpointercapture', () => { dpId = null; held.left = held.right = held.up = held.down = false; showPad(0, 0); });

// Gałka: środek ustawia się tam, gdzie wyląduje kciuk, i podąża za nim, gdy wyjedzie poza zasięg.
const joy = $('joy'), base = joy.firstElementChild, knob = base.firstElementChild, REACH = 40, DEAD = 0.2;
let joyId = null, jx = 0, jy = 0, joyDir = '';
const NAMES = { '0,-1': 'up', '0,1': 'down', '-1,0': 'left', '1,0': 'right' };
const curve = v => { const a = Math.min(1, Math.max(0, (Math.abs(v) / REACH - DEAD) / (0.9 - DEAD))); return Math.sign(v) * a ** 1.4; };
function stickReset() {
  stick.on = false; stick.x = stick.y = 0; joyDir = '';
  knob.style.transform = '';
}
function joyMove(e) {
  let dx = e.clientX - jx, dy = flat() ? 0 : e.clientY - jy;
  const d = Math.hypot(dx, dy);
  if (d > REACH) { const k = 1 - REACH / d; jx += dx * k; jy += dy * k; dx -= dx * k; dy -= dy * k; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  stick.on = true; stick.x = curve(dx); stick.y = curve(dy);
  const ax = Math.abs(dx), ay = Math.abs(dy);
  let dir = '';
  if (Math.max(ax, ay) >= REACH * (joyDir ? 0.25 : 0.4)) {
    // Zmiana osi wymaga wyraźnej przewagi, więc drżenie kciuka na ukos nie zmienia kierunku.
    const wasX = joyDir === 'left' || joyDir === 'right', horiz = !joyDir ? ax > ay : wasX ? ay < ax * 1.3 : ax > ay * 1.3;
    dir = NAMES[horiz ? [Math.sign(dx), 0] : [0, Math.sign(dy)]];
  }
  for (const k of ['up', 'down', 'left', 'right']) held[k] = k === dir;
  if (dir === joyDir) return;
  joyDir = dir;
  if (dir) { buzz('turn'); press(...VEC[dir]); }
}
joy.addEventListener('pointerdown', e => {
  if (joyId !== null) return;
  e.preventDefault(); joyId = e.pointerId; joy.setPointerCapture(joyId); jx = e.clientX; jy = e.clientY;
  const b = joy.getBoundingClientRect(), r = base.offsetWidth / 2, ry = base.offsetHeight / 2;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cx0 = b.left + base.offsetLeft + r, cy0 = b.top + base.offsetTop + ry;
  base.style.transform = `translate(${lim(jx, b.left + r, b.right - r) - cx0}px,${lim(jy, b.top + ry - 8, b.bottom - ry + 8) - cy0}px)`;
  joy.classList.add('on'); if (e.pointerType === 'touch') buzz('tap');
});
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
joy.addEventListener('lostpointercapture', () => {
  joyId = null; held.left = held.right = held.up = held.down = false; stickReset();
  base.style.transform = ''; joy.classList.remove('on');
});

const act = $('act');
act.addEventListener('pointerdown', e => { act.setPointerCapture(e.pointerId); if (state === 'run' && def.action) held.action = true; });
act.addEventListener('lostpointercapture', () => { held.action = false; });
// Dodatkowe przyciski gry: pierwszy to input.b, drugi input.c.
function layout() {
  $('pad').classList.toggle('solo', !!def && !def.action);
  dp.classList.toggle('x', flat()); joy.classList.toggle('x', flat());
  $('more').replaceChildren(...(def?.more ?? []).map((label, i) => {
    const b = document.createElement('button'), k = 'bc'[i]; b.textContent = label;
    b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); if (state === 'run') held[k] = true; });
    b.addEventListener('lostpointercapture', () => { held[k] = false; });
    return b;
  }));
}
let fired = false;                                   // click po przytrzymaniu strzału nie może restartować gry
act.addEventListener('pointerdown', () => { fired = state === 'run' && !!def?.action; });
act.addEventListener('click', () => { if (!fired) action(); fired = false; });

// Palec na ekranie: gesty (swipe), ciągnięcie z automatycznym ogniem (drag),
// pływająca gałka (stick lub analog) albo celowanie w miejsce pod palcem (aim).
let tid = null, sx = 0, sy = 0;
function aim(e) { const b = scr.getBoundingClientRect(); held.point = { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; }
document.addEventListener('pointerdown', e => {
  unlock();
  if (tid !== null || e.target.closest('button,.dp,.joy,.menu')) return;
  tid = e.pointerId; sx = e.clientX; sy = e.clientY;
  if (state === 'run' && def.touch === 'drag') held.action = true;
  if (state === 'run' && def.touch === 'aim') aim(e);
});
document.addEventListener('pointermove', e => {
  if (e.pointerId !== tid || !def) return;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (def.touch === 'drag') {
    if (state !== 'run') return;
    drag += dx * 1.2 / W; sx = e.clientX;
    held.up = dy < -30; held.down = dy > 30;
    return;
  }
  if (def.touch === 'aim') { if (state === 'run') aim(e); return; }
  if (def.touch === 'stick') {
    if (state !== 'run') return;
    const ax = Math.abs(dx), ay = Math.abs(dy), far = Math.max(ax, ay);
    if (far < 14) return;
    const dir = ax >= ay ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    if (!held[dir]) buzz('turn');
    held.left = ax >= ay && dx < 0; held.right = ax >= ay && dx > 0; held.up = ay > ax && dy < 0; held.down = ay > ax && dy > 0;
    if (far > 40) { sx += dx * (1 - 40 / far); sy += dy * (1 - 40 / far); }   // środek gałki podąża za palcem
    return;
  }
  if (def.touch === 'analog') {                      // cały ekran działa jak gałka, w każdym kierunku
    if (state !== 'run') return;
    const d = Math.hypot(dx, dy), k = d > REACH ? REACH / d : 1;
    stick.on = true; stick.x = curve(dx * k); stick.y = flat() ? 0 : curve(dy * k);
    if (d > REACH) { sx += dx * (1 - k); sy += dy * (1 - k); }
    return;
  }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  if (state === 'run') buzz('turn');
  if (Math.abs(dx) > Math.abs(dy)) press(Math.sign(dx), 0); else press(0, Math.sign(dy));
  sx = e.clientX; sy = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => {
  if (e.pointerId !== tid) return;
  tid = null;
  if (def?.touch === 'drag') held.action = held.up = held.down = false;
  held.point = null;
  if (def?.touch === 'analog' && joyId === null) stickReset();
  if (def?.touch === 'stick') held.left = held.right = held.up = held.down = false;
});
document.addEventListener('touchmove', e => { if (e.cancelable && (e.touches.length > 1 || !e.target.closest('.menu,.ov'))) e.preventDefault(); }, { passive: false });
// iOS potrafi zignorować user-scalable=no, więc blokujemy też szczypanie i podwójne tapnięcie.
for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
let tapEnd = 0, tapX = 0, tapY = 0;
document.addEventListener('touchstart', e => { const t = e.changedTouches[0]; tapX = t.clientX; tapY = t.clientY; }, { passive: true });
document.addEventListener('touchend', e => {
  const t = e.changedTouches[0], quick = e.timeStamp - tapEnd < 400;
  tapEnd = e.timeStamp;
  if (!quick || !e.cancelable) return;
  e.preventDefault();                                // wyłącza zoom, ale też click, więc wysyłamy go sami
  if (Math.hypot(t.clientX - tapX, t.clientY - tapY) < 12) e.target.click();
}, { passive: false });
ov.addEventListener('click', e => { if (state === 'pause' && !e.target.closest('button')) start(); });
$('go').onclick = start;
$('pause').onclick = pause;
$('home').onclick = () => { location.hash = ''; };

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
const EXTRA = { KeyX: 'b', KeyC: 'c' };
const VEC = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  unlock();
  const k = KEYS[e.code];
  if (k) {
    e.preventDefault(); if (e.repeat) return;
    if (state === 'ready') start();
    if (state !== 'over') { press(...VEC[k]); held[k] = true; }
  } else if (e.code === 'Space' || e.code === 'Enter') {
    if (state !== 'run' && e.target.closest?.('button')) return;   // zwykła obsługa przycisku z fokusem
    e.preventDefault(); if (e.repeat) return;
    const was = state; action();
    if (was === 'run' && def.action) held.action = true;
  } else if (EXTRA[e.code]) { if (state === 'run') held[EXTRA[e.code]] = true; }
  else if (e.code === 'KeyP') pause();
  else if (e.code === 'Escape' && def) { if (!how.hidden) how.hidden = true; else if (state === 'run') pause(); else location.hash = ''; }
  else if (e.code === 'KeyM') $('mute').click();
});
document.addEventListener('keyup', e => {
  if (KEYS[e.code]) held[KEYS[e.code]] = false;
  if (EXTRA[e.code]) held[EXTRA[e.code]] = false;
  if (e.code === 'Space' || e.code === 'Enter') held.action = false;
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'run') pause(); });
addEventListener('blur', release);

// Tyknięcie przy każdym przycisku, od razu przy dotknięciu.
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.target.closest('button:enabled')) buzz('tap'); });

let vib = store.get('arcade.haptics', true);
const syncVib = () => {
  setHaptics(vib);
  for (const b of document.querySelectorAll('.vib')) { b.hidden = !supported; b.ariaPressed = vib; b.textContent = 'wibracje: ' + (vib ? 'wł.' : 'wył.'); }
};
for (const b of document.querySelectorAll('.vib')) b.onclick = () => { vib = !vib; store.set('arcade.haptics', vib); syncVib(); buzz('pick'); };
syncVib();

// Każda gra pamięta swoje sterowanie; wybór z menu obowiązuje tam, gdzie gra nie ma własnego.
const stickKey = () => (def?.id ?? 'arcade') + '.stick';
let useStick = true;
const syncControl = () => {
  useStick = store.get(stickKey(), store.get('arcade.stick', true));
  release(); joy.hidden = !useStick; dp.hidden = useStick;
  for (const b of document.querySelectorAll('.ctl')) { b.ariaPressed = useStick; b.textContent = 'joystick: ' + (useStick ? 'wł.' : 'wył.'); }
};
for (const b of document.querySelectorAll('.ctl')) b.onclick = () => { store.set(stickKey(), !useStick); syncControl(); };

let swap = store.get('arcade.swap', false);
const syncSide = () => {
  release(); $('pad').classList.toggle('swap', swap);
  for (const b of document.querySelectorAll('.side')) b.textContent = 'A po ' + (swap ? 'prawej' : 'lewej');
};
for (const b of document.querySelectorAll('.side')) b.onclick = () => { swap = !swap; store.set('arcade.swap', swap); syncSide(); };
syncSide();

let sound = store.get('arcade.sound', true);
const syncSound = () => { setSound(sound); $('mute').ariaPressed = sound; };
$('mute').onclick = () => { sound = !sound; store.set('arcade.sound', sound); syncSound(); };

syncSound(); addEventListener('hashchange', route); route(); requestAnimationFrame(loop);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
