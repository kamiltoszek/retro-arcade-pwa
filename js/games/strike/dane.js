// Tactical Strike: broń, sprzęt, pieniądze i poziomy trudności.
// spread: rozrzut w radianach [stoisz, biegniesz]; fall: odległość, od której pocisk słabnie; res: zapas nabojów.
export const GUNS = {
  klamka: { name: 'Klamka', sub: 'masz zawsze', cost: 0, dmg: 24, rate: 4.2, mag: 12, res: 36, spread: [0.035, 0.13], kick: 0.03, fall: 90, reload: 1.2, speed: 1, tone: 520 },
  terkotka: { name: 'Terkotka', sub: 'szybka, celna z bliska', cost: 1200, dmg: 17, rate: 11, mag: 30, res: 90, spread: [0.06, 0.12], kick: 0.014, fall: 70, reload: 1.6, speed: 1, tone: 640 },
  dwururka: { name: 'Dwururka', sub: 'zabija w drzwiach', cost: 1500, dmg: 17, pellets: 7, rate: 2.6, mag: 2, res: 20, spread: [0.17, 0.22], kick: 0.02, fall: 38, reload: 1.5, speed: 0.98, tone: 240 },
  karabin: { name: 'Karabin', sub: 'celny, gdy stoisz', cost: 2700, dmg: 29, rate: 8, mag: 30, res: 90, spread: [0.022, 0.17], kick: 0.02, fall: 160, reload: 1.9, speed: 0.94, tone: 380 },
  dluga: { name: 'Długa', sub: 'jeden strzał, wolna', cost: 4200, dmg: 105, pierce: true, rate: 0.85, mag: 5, res: 15, spread: [0.004, 0.24], kick: 0.05, fall: 300, reload: 2.4, speed: 0.85, tone: 170 },
};
export const VEST = 650, NADE = 300, MAX_NADES = 2;
export const MONEY = { start: 800, win: 2900, lose: 1500, streak: 400, kill: 300, plant: 300, max: 9000 };
export const ROUND = 60, FUSE = 25, PLANT = 2.4, DEFUSE = 4.5, WINS = 5, HALF = 4;
// react: czas od zauważenia do strzału; err: błąd celowania; dmg: mnożnik obrażeń zadawanych twojej ekipie.
export const FOES = [
  { react: 0.62, err: 0.12, dmg: 0.75, turn: 5.5 },
  { react: 0.36, err: 0.065, dmg: 0.95, turn: 8.5 },
  { react: 0.28, err: 0.045, dmg: 1.05, turn: 10 },
];
export const MATE = { react: 0.6, err: 0.12, dmg: 0.75, turn: 6 };

export const kit = () => ({ w: 'klamka', ar: 0, g: [] });
// Zakupy bota: broń, na którą go stać, potem kamizelka i granat. Zwraca resztę pieniędzy.
export function botBuys(k, money) {
  if (k.w === 'klamka') {
    const r = Math.random(), w = money >= 4850 && r < 0.2 ? 'dluga' : money >= 2700 ? 'karabin' : money >= 1850 ? (r < 0.3 ? 'dwururka' : 'terkotka') : money >= 1200 && r < 0.35 ? 'terkotka' : null;
    if (w) { k.w = w; money -= GUNS[w].cost; }
  }
  if (k.ar < 60 && money >= VEST) { k.ar = 100; money -= VEST; }
  while (k.g.length < 1 && money >= NADE && Math.random() < 0.6) { k.g.push(Math.random() < 0.5 ? 'dym' : 'huk'); money -= NADE; }
  return money;
}
