// Dane Rubieży: towary, porty, ulepszenia, broń. Same liczby i nazwy, bez logiki.
export const GOODS = [
  { id: 'zyw', name: 'żywność', base: 20, col: '#8fbf5a' },
  { id: 'rud', name: 'ruda', base: 32, col: '#b07b4f' },
  { id: 'pal', name: 'paliwo', base: 46, col: '#e08a3c' },
  { id: 'cze', name: 'części', base: 70, col: '#9aa7bd' },
  { id: 'lek', name: 'leki', base: 105, col: '#e8e4d4' },
  { id: 'ele', name: 'układy', base: 150, col: '#5fc7b5' },
  { id: 'sta', name: 'stal', base: 90, col: '#6f8fc9', from: 'gor', dev: 2 },
  { id: 'rdz', name: 'rdzenie', base: 240, col: '#c58bff', from: 'nau', dev: 3 },
];
export const G = Object.fromEntries(GOODS.map(g => [g.id, g]));

// Towary z polem from powstają tylko w koloniach tego typu od poziomu dev.
// Mnożnik ceny w porcie danego typu: poniżej 1 tanio kupisz, powyżej 1 drogo sprzedasz.
export const TYPES = {
  rol: { name: 'świat rolniczy', col: '#6fa552', f: { zyw: 0.6, rud: 1, pal: 1.25, cze: 1.35, lek: 1.2, ele: 1.05, sta: 1.15, rdz: 1.0 } },
  gor: { name: 'kolonia górnicza', col: '#a8714a', f: { zyw: 1.45, rud: 0.6, pal: 1.15, cze: 1.25, lek: 1.25, ele: 1, sta: 0.72, rdz: 1.15 } },
  raf: { name: 'rafineria', col: '#d98436', f: { zyw: 1.3, rud: 1.1, pal: 0.62, cze: 1.15, lek: 1.1, ele: 1.2, sta: 1.25, rdz: 1.3 } },
  prz: { name: 'świat fabryk', col: '#8390a8', f: { zyw: 1.2, rud: 1.45, pal: 1.3, cze: 0.68, lek: 1.05, ele: 1.15, sta: 1.35, rdz: 1.25 } },
  nau: { name: 'stacja badawcza', col: '#4fa99b', f: { zyw: 1.25, rud: 1.05, pal: 1.1, cze: 1.1, lek: 0.7, ele: 0.74, sta: 1.2, rdz: 0.7 } },
};
// Czego kolonia potrzebuje do życia i rozwoju.
export const NEED = { rol: ['cze', 'pal'], gor: ['zyw', 'cze'], raf: ['zyw', 'sta', 'rud'], prz: ['rud', 'pal', 'sta'], nau: ['zyw', 'ele', 'pal'] };
export const DEV = ['', 'osada', 'miasto', 'ośrodek'], GROW = [0, 1500, 4200];
export const FACTIONS = { osa: { name: 'Osadnicy', col: '#8fbf5a' }, kar: { name: 'Kartel', col: '#f2b84b' }, aka: { name: 'Akademia', col: '#6fb7ff' } };
export const HULLS = [
  { name: 'Szpak', hull: 16, hold: 0, react: 0, cost: 0, dev: 1 },
  { name: 'Kliper', hull: 22, hold: 12, react: 1, cost: 2200, dev: 2, what: 'kadłub 22, ładownia +12' },
  { name: 'Fregata', hull: 32, hold: 16, react: 3, cost: 4200, dev: 3, what: 'kadłub 32, ład. +16, energia +3' },
];
export const NAMES = ['Brzask', 'Wądół', 'Kresa', 'Ostoja', 'Tarnina', 'Głusza', 'Zorza', 'Kamionka', 'Wrzos', 'Polana', 'Studnia', 'Kurhan', 'Mgielna', 'Próg', 'Łęg', 'Świerk'];

export const NEWS = [
  { g: 'zyw', k: 1.9, t: 'głód: żywność na wagę złota' }, { g: 'lek', k: 1.7, t: 'epidemia: brakuje leków' },
  { g: 'pal', k: 1.7, t: 'mrozy: paliwo drożeje' }, { g: 'cze', k: 1.6, t: 'awaria: skupują części' },
  { g: 'rud', k: 1.7, t: 'budowa: potrzebna ruda' }, { g: 'ele', k: 0.6, t: 'nadmiar układów, wyprzedaż' },
  { g: 'cze', k: 0.6, t: 'wyprzedaż części' }, { g: 'zyw', k: 0.55, t: 'rekordowe zbiory' },
];

export const MAXUP = 4;
export const UPS = [
  { id: 'lad', name: 'ładownia', cost: [350, 800, 1700], what: '+8 miejsc na towar' },
  { id: 'sil', name: 'silnik', cost: [300, 700, 1500], what: 'krótsze loty, więcej uników' },
  { id: 'tar', name: 'tarcze', cost: [400, 900, 1900], what: 'więcej energii w tarczach' },
  { id: 'dzi', name: 'działa', cost: [350, 850, 1800], what: 'więcej energii dla broni' },
];
export const SYS = { dzi: 'działa', tar: 'tarcze', sil: 'silnik' }, ROOM = { ...SYS, lad: 'ładownia', med: 'lazaret' };

// t: czas ładowania w s, shots: strzały w salwie, en: potrzebna energia, pierce: omija tarcze, strip: ile warstw zdejmuje,
// stun: na ile sekund wyłącza system, fire i hole: szansa pożaru i wyłomu, wide: rani też sąsiednie pomieszczenie
export const WEAPONS = {
  las: { name: 'laser', t: 6, shots: 2, dmg: 1, en: 1, fire: 0.06, hole: 0.04, cost: 280, col: '#ff7a5c', what: 'dwa strzały, dobry na start' },
  imp: { name: 'impulsowe', t: 8, shots: 4, dmg: 1, en: 2, fire: 0.04, cost: 620, col: '#f2b84b', what: 'cztery strzały, zdziera tarcze' },
  rak: { name: 'rakieta', t: 9, shots: 1, dmg: 2, en: 1, pierce: true, fire: 0.12, hole: 0.3, cost: 560, col: '#e3e8d6', what: 'omija tarcze, robi wyłomy' },
  jon: { name: 'jon', t: 7, shots: 1, dmg: 0, en: 1, strip: 3, stun: 7, cost: 420, col: '#6fb7ff', what: 'gasi tarcze lub wyłącza system' },
  zap: { name: 'zapalnik', t: 8, shots: 2, dmg: 1, en: 1, fire: 0.7, cost: 520, col: '#ff9d3c', what: 'wznieca pożary' },
  pro: { name: 'promień', t: 10, shots: 1, dmg: 3, en: 3, wide: true, hole: 0.15, cost: 1100, col: '#c58bff', what: 'ciężki, rani dwa pomieszczenia' },
};
export const SLOTS = 3;

// Mnożniki względem siły zagrożenia. from: od jakiej siły się pojawia, flee: przy jakiej części kadłuba ucieka.
export const FOES = {
  pirat: { names: ['Szakal', 'Hiena', 'Wrona', 'Rzezimieszek'], from: 0, hull: 1, dzi: 1, tar: 1, sil: 1, wp: ['las', 'las', 'imp'], hint: 'rabuś: zwykły pirat, poobijany ucieka' },
  taran: { names: ['Taran', 'Młot', 'Kowadło'], from: 0.9, hull: 1.45, dzi: 1, tar: 0, sil: 0.5, flee: 0, wp: ['rak', 'rak', 'las'], hint: 'taran: rakiety omijają tarcze, własnych nie ma' },
  widmo: { names: ['Widmo', 'Mgła', 'Cień'], from: 1.1, hull: 0.75, dzi: 1, tar: 0.8, sil: 2, flee: 0.45, wp: ['jon', 'las', 'las'], hint: 'widmo: uniki. najpierw celuj w silnik' },
  podpa: { names: ['Pochodnia', 'Żar', 'Krzesiwo'], from: 1.2, hull: 0.95, dzi: 1, tar: 1, sil: 0.9, wp: ['zap', 'las', 'zap'], hint: 'podpalacz: pilnuj, kto gasi pożary' },
  korsa: { names: ['Hak', 'Kotwica', 'Rozpruwacz'], from: 0.8, hull: 0.95, dzi: 1, tar: 0.9, sil: 1, guns: 2, hands: 4, raid: 2, wp: ['jon', 'las', 'las'], hint: 'korsarz: gasi tarcze i wysyła ludzi na twój pokład' },
  krol: { names: ['Król Wraków'], only: true, boss: true, from: 0, hull: 2.6, dzi: 1.3, tar: 1.2, sil: 0.9, flee: 0, wp: ['imp', 'rak', 'zap'], hint: 'król wraków: nie ma okupu, nie ma litości' },
  patrol: { names: ['Patrol'], only: true, from: 0, hull: 1.1, dzi: 1, tar: 1.1, sil: 1, flee: 0, wp: ['las', 'jon', 'imp'], hint: 'patrol frakcji: masz u nich złą opinię' },
};

// Miejsca na szlakach działają na obie strony starcia.
export const PLACES = {
  ast: { name: 'pas asteroid', col: '#b07b4f', what: 'głazy biją w oba statki' },
  bur: { name: 'burza jonowa', col: '#6fb7ff', what: 'tarcze wracają dwa razy wolniej' },
  mgl: { name: 'mgławica', col: '#c58bff', what: 'wszystkim łatwiej o unik' },
};

export const SKILLS = {
  str: { name: 'strzelec', col: '#ff7a5c', what: 'szybciej ładuje działa, lepiej się bije' }, osl: { name: 'osłonowy', col: '#6fb7ff', what: 'szybciej odnawia tarcze' },
  pil: { name: 'pilot', col: '#f2b84b', what: 'uniki i szybszy skok' }, mec: { name: 'mechanik', col: '#5fc7b5', what: 'naprawia i gasi dwa razy szybciej' },
};
export const PEOPLE = ['Iga', 'Borys', 'Lena', 'Tymon', 'Kaja', 'Olaf', 'Mira', 'Witek', 'Zoja', 'Igor', 'Hela', 'Bruno', 'Nina', 'Gustaw', 'Ada', 'Leon', 'Ruta', 'Marcel', 'Dorota', 'Kosma'];
export const CREW = 4, HP = 3;

export const LEVELS = [
  { name: 'łatwo', money: 600, debt: 2400, rate: 200, foe: 0.75 },
  { name: 'normalnie', money: 500, debt: 3300, rate: 270, foe: 1 },
  { name: 'trudno', money: 450, debt: 4500, rate: 340, foe: 1.2 },
];
export const EVERY = 14, GRACE = 7, UPKEEP = 4;
