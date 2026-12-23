// Nazwane wibracje: [wzór w ms, ważność]. Słabsza nie przerywa mocniejszej, która jeszcze trwa.
const KINDS = {
  tap: [10, 0], turn: [8, 0], hit: [12, 1], pick: [22, 2], place: [28, 2], warn: [[18, 50, 18], 2],
  level: [[25, 45, 25, 45, 50], 3], hurt: [[45, 35, 90], 4], over: [[60, 40, 60, 40, 140], 5], record: [[30, 40, 30, 40, 30, 40, 120], 5],
};
const canVibrate = 'vibrate' in navigator;
// Safari na iPhonie nie ma navigator.vibrate, więc przełącznik jest tam ukryty.
export const supported = canVibrate;
let on = true, until = 0, level = 0;

export function setHaptics(v) { on = v; if (!v) stopHaptics(); }
export function stopHaptics() { until = 0; if (canVibrate) navigator.vibrate(0); }
export function buzz(kind) {
  if (!on || !canVibrate) return;
  const [pattern, prio] = KINDS[kind], now = performance.now();
  if (now < until && prio < level) return;
  level = prio; until = now + [pattern].flat().reduce((a, b) => a + b, 0);
  navigator.vibrate(pattern);
}
