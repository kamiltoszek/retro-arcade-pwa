// Dane Kręgów: ludzie, obcy, teren, zadania, warsztat. Same liczby i nazwy, bez logiki.
export const W = 10, H = 20, SQUAD = 4, ROSTER = 8, ROUNDS = 8;

// Teren: osłona 1 to połowa, 2 to pełna (zasłania też widok). fire: czym się pali, to: co zostaje po zniszczeniu.
export const TILE = {
  '.': { name: 'trawa' }, ',': { name: 'ściernisko' }, w: { name: 'zboże', fire: 0.7 },
  p: { name: 'płot', cover: 1, fire: 0.3 }, k: { name: 'murek', cover: 1 },
  b: { name: 'bela słomy', cover: 2, fire: 0.6 }, d: { name: 'drzewo', cover: 2 }, m: { name: 'ściana', cover: 2 }, t: { name: 'ciągnik', cover: 2 },
  s: { name: 'siewnik', cover: 2, hard: true },
};

// range(d): poprawka do celności zależna od odległości.
export const CLS = {
  str: { name: 'strzelec', gun: 'karabin', col: '#5f8fd0', hp: 6, aim: 64, mob: 4, dmg: [3, 5], range: d => d <= 4 ? 10 : d > 8 ? -10 : 0, skill: 'seria', sub: '2 strzały', cd: 3 },
  zwi: { name: 'zwiadowca', gun: 'dubeltówka', col: '#5fc7b5', hp: 6, aim: 62, mob: 5, dmg: [4, 6], range: d => d <= 2 ? 30 : d <= 4 ? 12 : -8 * (d - 4), skill: 'sus', sub: 'ruch gratis', cd: 3 },
  mys: { name: 'myśliwy', gun: 'sztucer', col: '#c58b4a', hp: 5, aim: 70, mob: 4, dmg: [4, 6], range: d => d <= 3 ? -18 : 8, skill: 'mierz', sub: 'celny strzał', cd: 2 },
  san: { name: 'sanitariusz', gun: 'pistolet', col: '#e3e8d6', hp: 6, aim: 60, mob: 4, dmg: [2, 4], range: d => d <= 3 ? 15 : d > 6 ? -12 : 0, skill: 'lecz', sub: 'obok', cd: 0 },
};
export const RANKS = [['ochotnik', 0], ['starszy', 2], ['przodownik', 5], ['dowódca', 9], ['legenda', 14]];
// Talenty: przy pierwszych trzech awansach wybiera się jeden z pary. Dwie pary ma każda klasa, trzecia jest wspólna.
export const TALENTS = {
  str: [[['zam', 'szybki zamek', 'seria gotowa o turę wcześniej'], ['ste', 'pewna postawa', '+8 celności, gdy strzela bez ruchu']], [['czu', 'czujność', 'czuwa bez kary do celności'], ['prz', 'przebicie', 'osłony chronią obcych o połowę słabiej']]],
  zwi: [[['lek', 'lekki krok', 'w zbożu widać go dopiero z dwóch pól'], ['doj', 'z przyłożenia', '+2 obrażeń do dwóch pól']], [['uni', 'uniki', 'obcy mają -10 celności'], ['cio', 'za ciosem', 'zabicie oddaje akcję, raz na turę']]],
  mys: [[['spo', 'spokojny oddech', 'strzela po ruchu bez kary'], ['zas', 'zasadzka', '+2 obrażeń zaskoczonym']], [['dal', 'sokole oko', 'widzi o 2 pola dalej'], ['sla', 'słaby punkt', 'częściej rani mocno odsłoniętych']]],
  san: [[['tor', 'pełna torba', '5 opatrunków zamiast 3'], ['rek', 'pewna ręka', '+10 celności']], [['lec', 'wprawa', 'leczy 6 zamiast 4'], ['ada', 'zastrzyk', 'leczony kolega dostaje akcję']]],
};
export const COMMON = [['twa', 'twardziel', '+3 zdrowia'], ['gra', 'saper', 'niesie o granat więcej']];
// Blizny po ciężkich ranach. Ogień zostawia strach, obcy czasem zawziętość, reszta jest losowa.
export const SCARS = {
  ogn: { name: 'boi się ognia', info: '-15 celności obok ognia' }, zaw: { name: 'zawziętość', info: '+12 celności na: ', good: true },
  kul: { name: 'kuleje', info: 'chodzi o pole krócej' }, rec: { name: 'drżą ręce', info: '-6 celności' }, nie: { name: 'nieufność', info: 'widzi o pole dalej', good: true },
};
export const MAXSCARS = 2;
export const PEOPLE = ['Wojtek', 'Hanka', 'Zbyszek', 'Jagna', 'Staszek', 'Marta', 'Heniek', 'Bożena', 'Mietek', 'Danka', 'Rysiek', 'Halina', 'Józek', 'Renata', 'Edek', 'Wanda', 'Tadek', 'Irka', 'Gienek', 'Krysia'];

// cost: ile punktów zagrożenia zajmuje, from: od której nocy się pojawia.
export const FOES = {
  cho: { name: 'chochoł', info: 'strzela, kryje się w zbożu', hp: 5, aim: 62, mob: 4, dmg: [2, 3], range: d => d <= 4 ? 8 : d > 8 ? -10 : 0, cost: 2, from: 1, pts: 10 },
  kos: { name: 'kosiarz', info: 'biegnie i tnie z bliska', hp: 7, aim: 80, mob: 5, dmg: [3, 5], range: () => 0, melee: true, cost: 3, from: 2, pts: 15 },
  pur: { name: 'purchawka', info: 'rzuca zarodniki: uciekaj z pola', hp: 7, aim: 60, mob: 3, dmg: [3, 3], range: () => 0, cost: 4, from: 3, pts: 20 },
  sta: { name: 'strach', info: 'twardy, trafieniem odbiera akcję', hp: 11, aim: 70, mob: 4, dmg: [3, 4], range: d => d > 8 ? -10 : 0, cost: 5, from: 4, pts: 30 },
  sie: { name: 'siewca', info: 'strzela dwa razy i sieje chochoły', hp: 26, aim: 72, mob: 4, dmg: [3, 4], range: () => 0, cost: 0, from: 99, pts: 150 },
};

export const KINDS = {
  krag: { name: 'krąg w zbożu', goal: 'pokonaj wszystkich obcych', trop: 1, money: 60, kl: 1 },
  lud: { name: 'ludzie w polu', goal: 'dobiegnij do ludzi przed obcymi', trop: 1, money: 45, kl: 1 },
  siew: { name: 'siewnik', goal: `wyłącz siewnik w ${ROUNDS} tur`, trop: 2, money: 40, kl: 2 },
  mat: { name: 'matecznik', goal: 'zabij siewcę', trop: 0, money: 0, kl: 0 },
};
export const TROP = 8, CIRCLES = 3, LOST = 3;
export const VILLAGES = [['Zawady', 62, 74], ['Mokra', 160, 62], ['Stary Młyn', 256, 82], ['Borki', 70, 168], ['Kamionna', 168, 156], ['Podlesie', 258, 176]];
export const UPS = [
  { k: 'kam', name: 'kamizelki', sub: '+2 zdrowia dla każdego', cost: 70, kl: 2 },
  { k: 'amu', name: 'lepsza amunicja', sub: '+1 obrażeń', cost: 90, kl: 3 },
  { k: 'lat', name: 'noktowizory', sub: 'widzicie o 2 pola dalej', cost: 60, kl: 3 },
  { k: 'gra', name: 'drugi granat', sub: 'każdy niesie dwa', cost: 70, kl: 2 },
  { k: 'cel', name: 'celowniki', sub: '+7 celności', cost: 90, kl: 4 },
  { k: 'szp', name: 'punkt opatrunkowy', sub: 'ranni wracają szybciej', cost: 60, kl: 1 },
];
export const HIRE = 40;
// foe: mnożnik zagrożenia, aim: poprawka celności obcych, money: na start, one: ile sygnałów na noc.
export const LEVELS = [{ foe: 0.8, aim: -10, money: 140 }, { foe: 1.1, aim: 0, money: 100 }, { foe: 1.32, aim: 6, money: 70 }];
