let ctx, on = true;
export const setSound = v => { on = v; };
// AudioContext wolno uruchomić dopiero po geście użytkownika.
export function unlock() {
  try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* brak audio */ }
}
export function beep(from, to = from, ms = 80, type = 'square', vol = 0.05) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + ms / 1000);
}
