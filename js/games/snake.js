const COLS = 16, ROWS = 20, SPEEDS = [230, 140, 75];

export default {
  id: 'snake', title: 'SNAKE', tagline: 'zjadaj i rośnij',
  help: 'przesuwaj palcem po ekranie albo używaj joysticka lub krzyżaka',
  touch: 'swipe', action: null,
  options: [
    { key: 'speed', label: 'Prędkość', def: 1, live: true, values: [[0, 'wolno'], [1, 'normalnie'], [2, 'szybko']] },
    { key: 'walls', label: 'Ściany', def: 1, values: [[1, 'ściany'], [0, 'bez ścian']] },
  ],
  bestKey: o => o.speed + '_' + o.walls,
  icon: ['............', '.########...', '.#......#...', '.#..........', '.########...', '........#...', '........#...', '.########...', '.#..........', '.#.......##.', '.#####...##.', '............'],
  // Instrukcja: [tło, prostokąty 'x y w h kolor' na polu 16×16, opis]. Kształty jak w draw().
  legend: [
    ['#c4cf9a', '1 6 4 4 #33422a,6 6 4 4 #27331c,11 6 4 4 #1a2412,13 7 1 1 #c4cf9a,13 9 1 1 #c4cf9a', 'wąż: rośnie z każdym kęsem i przyspiesza'],
    ['#c4cf9a', '6 5 4 6 #27331c,5 6 6 4 #27331c', 'jedzenie: 1 punkt'],
    ['#c4cf9a', '0 0 16 2 #27331c,0 0 2 16 #27331c,6 8 4 4 #33422a', 'ściana i własny ogon: koniec gry'],
    ['#c4cf9a', '1 7 6 2 #27331c,9 7 6 2 #27331c,3 5 2 6 #27331c,11 5 2 6 #27331c', 'bez ścian: wychodzisz z drugiej strony'],
  ],

  create(api) {
    const o = api.options;
    let snake, dir, queue, food, score, step, acc, flash, time = 0;

    function placeFood() {
      const occ = new Set(snake.map(p => p.x + ',' + p.y)), free = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!occ.has(x + ',' + y)) free.push({ x, y });
      food = free.length ? free[Math.random() * free.length | 0] : null;
    }
    function reset() {
      const mx = COLS >> 1, my = ROWS >> 1;
      snake = [{ x: mx, y: my }, { x: mx - 1, y: my }, { x: mx - 2, y: my }];
      dir = { x: 1, y: 0 }; queue = []; score = 0; acc = 0; flash = 0;
      step = SPEEDS[o.speed]; placeFood();
    }
    function press(x, y) {
      const ref = queue.at(-1) ?? dir;
      if ((x === -ref.x && y === -ref.y) || (x === ref.x && y === ref.y)) return;
      if (queue.length < 3) queue.push({ x, y });
    }
    // Zwraca false, gdy gra się skończyła.
    function tick() {
      if (queue.length) dir = queue.shift();
      const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (!o.walls) { h.x = (h.x + COLS) % COLS; h.y = (h.y + ROWS) % ROWS; }
      const eat = food && h.x === food.x && h.y === food.y;
      const body = eat ? snake : snake.slice(0, -1);
      if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || body.some(p => p.x === h.x && p.y === h.y)) {
        api.beep(200, 50, 350); api.over(); return false;
      }
      snake.unshift(h);
      if (!eat) { snake.pop(); return true; }
      api.score(++score); flash = 1; api.buzz('pick'); api.beep(440, 880, 70);
      step = Math.max(SPEEDS[o.speed] * 0.6, step - 1.5);
      placeFood();
      if (!food) { api.over(true); return false; }
      return true;
    }
    function update(dt) {
      acc += dt * 1000;
      flash = Math.max(0, flash - dt * 5);
      while (acc >= step) { acc -= step; if (!tick()) return; }
    }
    function draw(cx, W) {
      time += 1 / 60;
      const s = W / COLS, H = s * ROWS;
      const cell = (x, y, c, pad, r) => {
        cx.fillStyle = c; cx.beginPath();
        cx.roundRect((x + pad) * s, (y + pad) * s, s * (1 - 2 * pad), s * (1 - 2 * pad), r * s); cx.fill();
      };
      cx.fillStyle = '#c4cf9a'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = '#b9c48e';
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if ((x + y) & 1) cx.fillRect(x * s, y * s, s, s);
      if (o.walls) { cx.strokeStyle = '#27331c'; cx.lineWidth = 3; cx.strokeRect(1.5, 1.5, W - 3, H - 3); }
      if (food) cell(food.x, food.y, '#27331c', 0.18 + 0.05 * Math.sin(time * 5.5), 0.5);
      for (let i = snake.length - 1; i >= 0; i--) cell(snake[i].x, snake[i].y, i === 0 ? '#1a2412' : i & 1 ? '#27331c' : '#33422a', 0.06, 0.22);
      const h = snake[0]; cx.fillStyle = '#c4cf9a';
      for (const k of [1, -1]) {
        cx.beginPath();
        cx.arc((h.x + 0.5 + dir.x * 0.15 + dir.y * 0.2 * k) * s, (h.y + 0.5 + dir.y * 0.15 + dir.x * 0.2 * k) * s, s * 0.12, 0, 7);
        cx.fill();
      }
      if (flash > 0) { cx.fillStyle = `rgba(39,51,28,${flash * 0.12})`; cx.fillRect(0, 0, W, H); }
    }
    function optionChanged(key, old) {
      if (key === 'speed') step *= SPEEDS[o.speed] / SPEEDS[old];
    }
    return { reset, update, draw, press, optionChanged };
  },
};
