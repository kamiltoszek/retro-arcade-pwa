// Rysowanie Rubieży w wirtualnych jednostkach: ekran ma zawsze 320×400, skaluje go rubiez.js.
export const C = { bg: '#0e1220', panel: '#1b2238', line: '#3d4a70', text: '#e3e8d6', dim: '#8b96b0', gold: '#f2b84b', teal: '#5fc7b5', red: '#ff6b57', dark: '#0a0d18' };
const FONT = 'Silkscreen, ui-monospace, monospace';

export function rect(cx, x, y, w, h, c) { cx.fillStyle = c; cx.fillRect(x, y, w, h); }
// Silkscreen nie ma polskich liter, więc kreski, ogonki i kropki dorysowujemy na literach podstawowych.
const BASE = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ś: 's', ź: 'z', ż: 'z' };
const plain = t => t.replace(/[ąćęłńśźż]/g, c => BASE[c]);
const width = (cx, t) => cx.measureText(plain(t)).width;
export function text(cx, t, x, y, c = C.text, size = 11, align = 'left') {
  t = String(t).toLowerCase(); const p = plain(t), u = size / 8;
  cx.font = `${size}px ${FONT}`; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.fillStyle = c;
  if (align !== 'left') x -= width(cx, t) * (align === 'right' ? 1 : 0.5);
  y += u * 2.5; cx.fillText(p, x, y);
  if (p !== t) for (let i = 0; i < t.length; i++) {
    const ch = t[i]; if (!BASE[ch]) continue;
    const l = x + cx.measureText(p.slice(0, i)).width, m = l + (cx.measureText(p[i]).width - u) / 2;
    if (ch === 'ż') cx.fillRect(m - u / 2, y - u * 6.9, u, u);
    else if (ch === 'ą' || ch === 'ę') { cx.fillRect(m + u * 0.6, y + u * 0.1, u, u * 0.8); cx.fillRect(m + u * 1.2, y + u * 0.9, u, u * 0.7); }
    else if (ch === 'ł') { cx.fillRect(l - u * 0.7, y - u * 2.7, u, u); cx.fillRect(l + u * 2, y - u * 3.7, u, u); }
    else { cx.fillRect(m, y - u * 7.4, u * 1.3, u * 0.8); cx.fillRect(m - u * 0.7, y - u * 6.7, u * 1.2, u * 0.8); }
  }
}
export function fit(cx, t, x, y, w, c, size = 11, align = 'left') {   // zmniejsza napis, aż się zmieści
  for (; size > 7; size--) { cx.font = `${size}px ${FONT}`; if (width(cx, String(t).toLowerCase()) <= w) break; }
  text(cx, t, x, y, c, size, align);
}
export function wrap(cx, t, x, y, w, c = C.text, size = 11, lh = size * 1.4) {
  cx.font = `${size}px ${FONT}`; let line = '';
  for (const word of String(t).split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && width(cx, next.toLowerCase()) > w) { text(cx, line, x, y, c, size); y += lh; line = word; } else line = next;
  }
  if (line) { text(cx, line, x, y, c, size); y += lh; }
  return y;
}
export function bar(cx, x, y, w, h, k, c, back = C.dark) { rect(cx, x, y, w, h, back); rect(cx, x, y, Math.max(0, Math.min(1, k)) * w, h, c); }
export function pips(cx, x, y, n, on, bad, c, s = 6) { for (let i = 0; i < n; i++) rect(cx, x + i * (s + 2), y, s, s, i >= n - bad ? C.red : i < on ? c : C.line); }

// Przycisk: { k, x, y, w, h, t, sub?, fn, off?, hot?, bare?, col? }. bare: ekran rysuje go sam, tu tylko ramka fokusu.
export function button(cx, b, focus) {
  if (!b.bare) {
    rect(cx, b.x, b.y, b.w, b.h, b.off ? C.bg : b.hot ? C.gold : b.on ? C.line : C.panel);
    if (!b.hot) { cx.strokeStyle = b.on ? C.gold : C.line; cx.lineWidth = 1; cx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); }
    const col = b.off ? '#5d6785' : b.hot ? C.dark : b.col ?? C.text, my = b.y + b.h / 2;
    if (b.left) { fit(cx, b.t, b.x + 10, b.sub ? my - 7 : my, b.w - 20, col, b.size ?? 12); if (b.sub) fit(cx, b.sub, b.x + 10, my + 8, b.w - 20, b.off ? '#5d6785' : C.dim, 9); }
    else { fit(cx, b.t, b.x + b.w / 2, b.sub ? my - 7 : my, b.w - 8, col, b.size ?? 12, 'center'); if (b.sub) fit(cx, b.sub, b.x + b.w / 2, my + 9, b.w - 8, b.off ? '#5d6785' : b.hot ? '#4a3510' : C.dim, 9, 'center'); }
  }
  if (focus) { cx.strokeStyle = C.text; cx.lineWidth = 2; cx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); }
}

// Sylwetki statków: # poszycie, o kabina, * dysza, + działo. Dziób w prawo.
const ART = {
  me0: ['...###........', '*#######+.....', '**########....', '..####oo####..', '**########....', '*#######+.....', '...###........'],
  me1: ['*####.........', '**########+...', '..##########..', '*######ooo####', '..##########..', '**########+...', '*####.........'],
  me2: ['**######+++...', '***#########..', '.###########..', '**#####oooo###', '.###########..', '***#########..', '**######+++...'],
  patrol: ['*####.........', '**####+++++...', '.##########...', '*######ooo####', '.##########...', '**####+++++...', '*####.........'],
  taran: ['+++++++.......', '*##########...', '**###########.', '**####oo######', '**###########.', '*##########...', '+++++++.......'],
  widmo: ['......##......', '....####......', '*#########....', '..#######oo###', '*#########....', '....####......', '......##......'],
  podpa: ['..###.........', '*#####+++++...', '.#######......', '*#######oo##..', '.#######......', '*#####+++++...', '..###.........'],
  pirat: ['##..........', '.####++++...', '*######.....', '**###oo###..', '*######.....', '.####++++...', '##..........'],
};
export function ship(cx, kind, x, y, s, flip = false, col = '#a9b4c9', t = 0) {
  const a = ART[kind] ?? ART.pirat, w = Math.max(...a.map(r => r.length)), pal = { '#': col, o: C.teal, '*': (t * 8 | 0) % 2 ? C.gold : '#d8743a', '+': C.red };
  a.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) rect(cx, x + (flip ? w - 1 - i : i) * s, y + j * s, s + 0.4, s + 0.4, pal[ch]); }));
}
const MAN = ['.oo.', '.oo.', '####', '####', '.##.', '.##.', '#..#'];
export function man(cx, x, y, s, col) { MAN.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') rect(cx, x + i * s, y + j * s, s + 0.3, s + 0.3, ch === 'o' ? '#f0c9a4' : col); })); }
export function stars(cx, x, y, w, h, off = 0, n = 46) {
  for (let i = 0; i < n; i++) { const d = 1 + i % 3, px = ((i * 97.3 - off * d) % w + w) % w, py = (i * 57.7) % h; rect(cx, x + px, y + py, d > 2 ? 2 : 1, d > 2 ? 2 : 1, d > 2 ? '#7b88ad' : '#414c70'); }
}
export function planet(cx, x, y, r, col, seed = 0) {
  const s = 4;
  for (let j = -r; j < r; j += s) for (let i = -r; i < r; i += s) {
    if ((i + 2) ** 2 + (j + 2) ** 2 > r * r) continue;
    rect(cx, x + i, y + j, s + 0.6, s + 0.6, col);
    if (Math.sin((i + seed * 37) * 0.13) + Math.sin((j * 1.7 + i * 0.4 + seed * 11) * 0.11) > 0.7) rect(cx, x + i, y + j, s, s, '#ffffff2e');
    if (i + j > r * 0.35) rect(cx, x + i, y + j, s, s, '#0a0d1880');
  }
}
