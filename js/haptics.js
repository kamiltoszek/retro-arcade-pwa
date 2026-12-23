// Nazwane wibracje: [wzór w ms, ważność]. Słabsza nie przerywa mocniejszej, która jeszcze trwa.
const KINDS = {
  tap: [10, 0], turn: [8, 0], hit: [12, 1], pick: [22, 2], place: [28, 2], warn: [[18, 50, 18], 2],
  level: [[25, 45, 25, 45, 50], 3], hurt: [[45, 35, 90], 4], over: [[60, 40, 60, 40, 140], 5], record: [[30, 40, 30, 40, 30, 40, 120], 5],
};
const canVibrate = 'vibrate' in navigator;
// Safari nie ma navigator.vibrate. Natywny przełącznik daje tam lekkie stuknięcie, ale tylko podczas tapnięcia.
const canSwitch = !canVibrate && 'switch' in HTMLInputElement.prototype;
export const supported = canVibrate || canSwitch;
let on = true, until = 0, level = 0, label;

export function setHaptics(v) { on = v; if (!v) stopHaptics(); }
export function stopHaptics() { until = 0; if (canVibrate) navigator.vibrate(0); }
export function buzz(kind) {
  if (!on || !canVibrate) return;
  const [pattern, prio] = KINDS[kind], now = performance.now();
  if (now < until && prio < level) return;
  level = prio; until = now + [pattern].flat().reduce((a, b) => a + b, 0);
  navigator.vibrate(pattern);
}
export function clickTick() {
  if (!on || !canSwitch) return;
  if (!label) {
    label = document.createElement('label'); label.ariaHidden = 'true'; label.style.display = 'none';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', '');
    label.append(i); document.head.append(label);
  }
  label.click();
}
