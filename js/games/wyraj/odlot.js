// Ekran między wyspami: zaświaty z ptakami (czekającymi ludźmi), szlak wysp i wybór, ilu ludzi wyląduje.
import { C, rect, text, fit } from '../rubiez/ui.js';
import { GODS, ERAS } from './wyspa.js';
import { ISLES, MIN, room, count, rivals } from './kampania.js';

function bird(cx, x, y, up, c) { rect(cx, x, y, 3, 2, c); rect(cx, x + 3, y, 1, 1, C.gold); rect(cx, x - 3, y + (up ? -2 : 1), 3, 1, c); rect(cx, x - 5, y + (up ? -3 : 2), 2, 1, c); }
function sky(A, cx) {
  ['#1a2140', '#232b52', '#2f3563', '#443f70', '#5f4b78'].forEach((c, i) => rect(cx, 0, i * 32, 320, 32, c));
  for (let i = 0; i < 30; i++) rect(cx, (i * 97) % 320, (i * 41) % 110, 1, 1, '#c8cfe8');
  // Drzewo świata: tu odpoczywają dusze.
  rect(cx, 0, 150, 320, 10, '#2b3a3a'); rect(cx, 236, 84, 12, 68, '#4a3428'); rect(cx, 230, 146, 24, 6, '#4a3428'); rect(cx, 214, 98, 24, 4, '#4a3428'); rect(cx, 246, 90, 26, 4, '#4a3428');
  for (const [x, y, w, h] of [[196, 78, 50, 20], [214, 58, 62, 24], [244, 72, 52, 20], [226, 46, 34, 14]]) { rect(cx, x, y, w, h, '#2f6b4f'); rect(cx, x + 4, y + 2, w - 14, 3, '#48906a'); }
  const n = Math.min(26, Math.max(0, A.C.pool - A.C.land));
  for (let i = 0; i < n; i++) { const a = A.t * (0.25 + i % 3 * 0.06) + i * 2.4, r = 40 + (i * 17) % 60; bird(cx, 160 + Math.cos(a) * r * 1.4, 92 + Math.sin(a) * r * 0.42, Math.sin(A.t * 7 + i) > 0, i % 2 ? '#e3e8d6' : '#b9c4dd'); }
}
function trail(A, cx) {
  const K = A.C; rect(cx, 0, 160, 320, 60, '#1d4a63');
  ISLES.forEach((_, i) => {
    const x = 32 + i * 64, y = 192 + (i % 2) * 5, now = i === K.n && !K.end;
    if (i) for (let k = 0; k < 4; k++) rect(cx, x - 44 + k * 7, y - (i % 2 ? 4 : 0) + 3, 3, 2, i <= K.n ? C.gold : '#4f7f95');
    rect(cx, x - 15, y, 30, 9, '#d9c58a'); rect(cx, x - 13, y - 3, 26, 9, i <= K.n ? '#5d9a4a' : '#4d6b5c');
    if (i < K.n) { rect(cx, x, y - 17, 1, 14, '#e3e8d6'); rect(cx, x + 1, y - 17, 9, 6, GODS[K.god].col); }
    else { rect(cx, x - 6, y - 11, 12, 9, '#6b4a30'); rect(cx, x - 6, y - 13, 3, 2, '#6b4a30'); rect(cx, x + 3, y - 13, 3, 2, '#6b4a30'); rect(cx, x, y - 21, 1, 9, '#e3e8d6'); rivals(K, i).forEach((g, j) => rect(cx, x + 1, y - 21 + j * 3, 8 - j, 3, GODS[g].col)); }
    if (now) { cx.strokeStyle = C.gold; cx.lineWidth = 2; cx.strokeRect(x - 20, y - 25, 40, 38); }
  });
}
export function buttons(A) {
  const K = A.C, max = room(K); if (K.end) return [];
  const b = (k, x, w, t, d, off, rep) => ({ k, x, y: 290, w, h: 38, t, off, rep, size: rep ? 18 : 12, fn: () => { count(K, d); A.click(); } });
  return [b('mniej', 8, 56, '-', -1, K.land <= MIN, true), b('wiecej', 72, 56, '+', 1, K.land >= max, true), b('min', 136, 84, 'najmniej', -999, K.land <= MIN), b('max', 228, 84, 'najwięcej', 999, K.land >= max),
    { k: 'start', x: 8, y: 358, w: 304, h: 38, t: `ląduj (${Math.max(0, Math.ceil(A.left))})`, hot: true, size: 14, fn: () => A.land() }];
}
export function draw(A, cx) {
  const K = A.C, L = K.last; rect(cx, 0, 0, 320, 400, C.bg); sky(A, cx); trail(A, cx); rect(cx, 0, 0, 320, 34, '#0a0d18a0');
  fit(cx, L ? `${L.won ? 'wyspa zdobyta' : 'wyspa stracona'}: ${L.name}` : 'wyraj, kraina ptaków i dusz', 8, 11, 304, L ? L.won ? C.gold : C.red : C.gold, 13);
  fit(cx, !L ? 'ludzie czekają tu na swoją wyspę' : L.won ? `do wyraju wróciło ludzi: ${L.back}` : K.end ? 'nie ma już kogo wysłać' : 'wysłani przepadli. spróbuj jeszcze raz', 8, 25, 304, C.text, 10);
  if (K.end) { text(cx, K.end === 'won' ? 'wszystkie wyspy są twoje' : 'koniec wyprawy', 160, 290, K.end === 'won' ? C.gold : C.red, 14, 'center'); return; }
  const I = ISLES[K.n], foes = rivals(K).map(g => GODS[g]), D = GODS[K.god];
  text(cx, `wyspa ${K.n + 1}/${ISLES.length}: ${I.name}`, 8, 234, C.text, 13); text(cx, `epoka: ${ERAS[I.tech].name}`, 312, 234, C.dim, 11, 'right');
  text(cx, foes.length > 1 ? 'rywale' : 'rywal', 8, 254, C.dim, 11); foes.forEach((f, i) => text(cx, f.name, 78 + i * 80, 254, f.col, 12));
  text(cx, `wyślij ludzi: ${K.land}`, 8, 276, C.gold, 14); text(cx, `czeka ${K.pool - K.land}`, 312, 276, C.dim, 11, 'right');
  fit(cx, A.t % 10 < 5 ? 'więcej ludzi to lepszy start, reszta czeka na potem' : `twój cud, ${D.cud}: ${D.info}`, 8, 343, 304, C.dim, 10);
}
