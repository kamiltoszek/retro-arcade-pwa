// Zdarzenia w podróży. do(S) zwraca tekst wyniku albo { t, fight: true }, gdy zaczyna się walka.
import { rnd, int, pick, addCargo, takeCargo, cargoValue, load, room, has, person, fameUp, finishJob } from './swiat.js';
import { G, CREW } from './dane.js';

const cash = (S, n) => { n = Math.round(n); S.money = Math.max(0, S.money + n); return n; };
// Zdarzenie nigdy nie zabija wprost: zostaje przynajmniej 1 punkt kadłuba.
const hurt = (S, n) => { const k = Math.min(n, S.ship.hull - 1); S.ship.hull -= k; return k; };
const use = (S, g, n) => { S.cargo[g] -= n; if (S.cargo[g] <= 0) delete S.cargo[g]; };
const luck = p => Math.random() < p;
const gift = (S, g, n) => { const k = addCargo(S, g, n); return k ? `${G[g].name}: ${k}` : 'brak miejsca w ładowni'; };

// Kontrola pojawia się tylko, gdy wieziesz przemyt.
const drop = S => { const j = S.jobs.find(j => j.k === 'przemyt'); if (j) finishJob(S, j, false); };
export const CUSTOMS = { id: 'kontrola', t: 'Celnicy z psem. Pies patrzy prosto na skrzynie, których „nie ma”.', c: [
  { t: 'łapówka: 90 cr', ok: S => S.money >= 90, do: S => { cash(S, -90); return 'Pies dostaje kość, celnik kopertę.'; } },
  { t: 'udawaj głupiego', do: S => { if (luck(0.4)) return 'Pies kicha. Kontrola skończona.'; drop(S); const n = -cash(S, -Math.min(S.money, 60)); return `Znaleźli wszystko. Towar przepada, grzywna ${n} cr`; } },
  { t: 'wyrzuć skrzynie', do: S => { drop(S); return 'Skrzynie toną w próżni. Pies jest zawiedziony.'; } },
  { t: 'do dział!', do: () => ({ t: 'Celnicy nie są do tego przyzwyczajeni. Ich eskorta jest.', fight: true, foe: 'patrol' }) } ] };
export const EVENTS = [
  { id: 'wrak', t: 'Dryfujący wrak. Światła zgaszone, ale jedna śluza wciąż mruga na zielono.', c: [
    { t: 'wejdź na pokład', do: S => luck(0.65) ? `Ładownia nietknięta! ${gift(S, pick(['cze', 'lek', 'ele', 'pal']), int(2, 4))}` : `Pułapka. Ładunek wybucha, kadłub -${hurt(S, 3)}` },
    { t: 'zbierz złom z zewnątrz', do: S => `Bez ryzyka. ${gift(S, 'cze', 1)}` },
    { t: 'leć dalej', do: () => 'Wrak gaśnie za rufą.' } ] },
  { id: 'sos', t: 'Wezwanie pomocy: prom z osadnikami, silnik martwy, powietrza na dwa dni.', c: [
    { t: 'daj im 2 części', ok: S => S.cargo.cze >= 2, do: S => { use(S, 'cze', 2); return `Prom rusza. Zrzutka od osadników: ${cash(S, rnd(190, 280))} cr`; } },
    { t: 'podejdź bliżej', do: S => luck(0.6) ? `Holujesz ich na szlak. Dziękują: ${cash(S, rnd(50, 110))} cr` : { t: 'To wabik! Zza promu wychodzi pirat.', fight: true } },
    { t: 'zignoruj', do: () => 'Wyłączasz odbiornik. Cisza ciąży.' } ] },
  { id: 'kupiec', t: 'Kupiec bez świateł proponuje skrzynię „bez pytań”. Chce 120 cr.', c: [
    { t: 'kup skrzynię: 120 cr', ok: S => S.money >= 120 && room(S) > 0, do: S => { cash(S, -120); return luck(0.6) ? `W środku ${gift(S, pick(['ele', 'lek']), int(2, 3))}` : `Piasek i kamienie. ${gift(S, 'rud', 1)}`; } },
    { t: 'odmów', do: () => 'Wzrusza ramionami i znika.' } ] },
  { id: 'patrol', t: 'Patrol celny każe zgasić silniki. „Rutynowa kontrola, kapitanie”.', c: [
    { t: 'daj się sprawdzić', do: S => load(S) && luck(0.4) ? `Znaleźli „braki w papierach”. Zabierają: ${takeCargo(S, 60)}` : 'Papiery w porządku. Szerokiej drogi.' },
    { t: 'wręcz 40 cr', ok: S => S.money >= 40, do: S => { cash(S, -40); return 'Kontrola trwa trzy sekundy.'; } },
    { t: 'uciekaj', do: S => luck(0.55) ? 'Gubisz ich w cieniu księżyca.' : `Strzał ostrzegawczy trafia. Kadłub -${hurt(S, 3)}` } ] },
  { id: 'burza', t: 'Burza jonowa zamyka szlak. Czujniki szumią.', c: [
    { t: 'leć na wprost', do: S => luck(0.5) ? 'Trzęsie, ale statek wytrzymał.' : `Wyładowania! Kadłub -${hurt(S, int(2, 4))}` },
    { t: 'okrąż: +2 dni', do: (S, trip) => { trip.left += 2; trip.days += 2; return 'Spokojnie i daleko od błyskawic.'; } } ] },
  { id: 'roj', t: 'Gęsty rój meteorów. W kamieniach błyszczy ruda.', c: [
    { t: 'zbieraj rudę', do: S => { const k = gift(S, 'rud', int(3, 5)); return luck(0.4) ? `${k}. Jeden kamień trafił: kadłub -${hurt(S, 2)}` : k; } },
    { t: 'omiń rój', do: () => 'Kamienie przechodzą bokiem.' } ] },
  { id: 'pielgrzymi', t: 'Pielgrzymi na starym żaglowcu słonecznym proszą o żywność.', c: [
    { t: 'daj 2 żywności', ok: S => S.cargo.zyw >= 2, do: S => { use(S, 'zyw', 2); const n = Math.min(4, S.ship.max - S.ship.hull); S.ship.hull += n; return n ? `W zamian łatają ci poszycie: kadłub +${n}` : `Dają ci stary zegar. Wart ${cash(S, 90)} cr`; } },
    { t: 'sprzedaj im zapas: 1 za 45', ok: S => S.cargo.zyw >= 1, do: S => { use(S, 'zyw', 1); cash(S, 45); return 'Płacą bez słowa. Nikt nie macha.'; } },
    { t: 'odmów', do: () => 'Żaglowiec powoli odpływa.' } ] },
  { id: 'hazard', t: 'Załoga holownika zaprasza na partię kości. Stawka: 100 cr.', c: [
    { t: 'graj za 100 cr', ok: S => S.money >= 100, do: S => luck(0.48) ? `Szóstki! Wygrywasz ${cash(S, 100)} cr` : `Pusto. Tracisz ${-cash(S, -100)} cr` },
    { t: 'tylko popatrz', do: S => luck(0.3) ? `Podsłuchujesz cynk i sprzedajesz go dalej: ${cash(S, 35)} cr` : 'Miły wieczór, pełny portfel.' } ] },
  { id: 'boja', t: 'Zapomniana boja nadaje współrzędne skrytki. Sygnał ma ze dwadzieścia lat.', c: [
    { t: 'sprawdź: +1 dzień', do: (S, trip) => { trip.left++; trip.days++; return luck(0.6) ? `Skrytka! ${gift(S, pick(['pal', 'lek', 'cze']), int(2, 5))}` : 'Ktoś był tu przed tobą.'; } },
    { t: 'szkoda czasu', do: () => 'Boja nadaje dalej, do nikogo.' } ] },
  { id: 'myto', t: 'Trzy myśliwce przy bramie. „Myto albo pogadamy inaczej”.', c: [
    { t: 'zapłać', ok: S => S.money > 0, do: S => `Biorą ${-cash(S, -Math.min(S.money, 60 + cargoValue(S) * 0.06))} cr i otwierają drogę.` },
    { t: 'blefuj', do: S => luck(0.45) ? 'Wierzą, że wieziesz inspektora. Uciekają.' : { t: '„Nie dziś, kapitanie”. Uzbrajają działa.', fight: true } },
    { t: 'walcz', do: () => ({ t: 'Jeden zostaje, dwa zwiewają.', fight: true }) } ] },
  { id: 'gapowicz', t: 'W ładowni ktoś kaszle. Gapowicz! Blady, głodny i bardzo przepraszający.', c: [
    { t: 'przyjmij do załogi', ok: S => S.crew.length < CREW, do: S => { const { cost, ...c } = person(S); c.xp = 0; S.crew.push(c); return `${c.n} dostaje koję i klucz francuski.`; } },
    { t: 'niech zapłaci za bilet', do: S => `Oddaje wszystko, co ma: ${cash(S, rnd(15, 45))} cr` },
    { t: 'wysadź na boi', do: () => 'Patrzy przez iluminator, aż znika.' } ] },
  { id: 'reaktor', t: 'Reaktor wyje. Temperatura rośnie szybciej, niż powinna.', c: [
    { t: 'mechanik: opanuj to', ok: S => !!has(S, 'mec'), do: S => { const c = has(S, 'mec'); c.xp += 2; return `${c.n} ratuje dzień gołymi rękami i dostaje doświadczenie.`; } },
    { t: 'wymień części: 1', ok: S => S.cargo.cze >= 1, do: S => { use(S, 'cze', 1); return 'Nowy zawór, stary spokój.'; } },
    { t: 'wyłącz i dryfuj: +2 dni', do: (S, trip) => { trip.left += 2; trip.days += 2; return 'Zimno, ciemno, ale bezpiecznie.'; } } ] },
  { id: 'asteroida', t: 'Skrót przez pole asteroid oszczędziłby dzień drogi.', c: [
    { t: 'pilot: prowadź', ok: S => !!has(S, 'pil'), do: (S, trip) => { has(S, 'pil').xp += 2; trip.left = Math.max(1, trip.left - 1); return `${has(S, 'pil').n} mija skały o włos i się śmieje.`; } },
    { t: 'zaryzykuj sam', do: (S, trip) => { trip.left = Math.max(1, trip.left - 1); return luck(0.5) ? 'Udało się, ręce drżą do wieczora.' : `Skrót kosztuje kadłub: -${hurt(S, 3)}`; } },
    { t: 'trzymaj się szlaku', do: () => 'Długo, nudno i cało.' } ] },
  { id: 'zasadzka', t: 'Czujniki łapią statek ukryty w cieniu lodowej bryły. Jeszcze cię nie widzi.', c: [
    { t: 'strzelec: strzał ostrzegawczy', ok: S => !!has(S, 'str'), do: S => { has(S, 'str').xp += 2; return `${has(S, 'str').n} trafia w antenę. Tamci wolą się wycofać.`; } },
    { t: 'atakuj pierwszy', do: () => ({ t: 'Zaskoczenie po twojej stronie!', fight: true }) },
    { t: 'przemknij obok', do: S => luck(0.6) ? 'Nikt nic nie widział.' : { t: 'Gasisz światła za późno.', fight: true } } ] },
  { id: 'zaraza', t: 'Statek szpitalny prosi o leki. Mają dzieci na pokładzie.', c: [
    { t: 'oddaj 1 leki', ok: S => S.cargo.lek >= 1, do: S => { use(S, 'lek', 1); for (const c of S.crew) c.xp += 2; return 'Załoga chodzi dumna przez tydzień i rośnie w siłę.'; } },
    { t: 'sprzedaj 1 leki za 170', ok: S => S.cargo.lek >= 1, do: S => { use(S, 'lek', 1); return `Kapitan szpitala liczy drobne. Masz ${cash(S, 170)} cr`; } },
    { t: 'nic nie masz', do: () => 'Życzą ci dobrej drogi. To gorsze niż krzyk.' } ] },
  { id: 'sonda', t: 'Stara sonda badawcza krąży wokół pustego słońca. W środku działa rejestrator.', c: [
    { t: 'osłonowy: rozbrój pole', ok: S => !!has(S, 'osl'), do: S => { has(S, 'osl').xp += 2; return `Dane są bezcenne. ${gift(S, 'ele', int(2, 3))}`; } },
    { t: 'wyrwij rejestrator', do: S => luck(0.5) ? `Jest! ${gift(S, 'ele', 1)}` : `Pole ochronne pali poszycie: kadłub -${hurt(S, 2)}` },
    { t: 'zostaw w spokoju', do: () => 'Sonda mruga ci na pożegnanie.' } ] },
  { id: 'klotnia', t: 'Kłótnia w mesie. Poszło o ostatnią kawę, a naprawdę o wszystko.', c: [
    { t: 'postaw kolejkę: 30 cr', ok: S => S.money >= 30, do: S => { cash(S, -30); for (const c of S.crew) c.xp++; return 'Kończy się śpiewem. Załoga trzyma się razem.'; } },
    { t: 'niech się dogadają', do: S => { const c = pick(S.crew); if (!c || luck(0.5)) return 'Rano nikt nie pamięta, o co poszło.'; c.hp = Math.max(1, c.hp - 1); return `${c.n} chodzi z podbitym okiem.`; } } ] },
  { id: 'kometa', t: 'Kometa pełna lodu i paliwa przecina szlak.', c: [
    { t: 'zatankuj z warkocza', do: S => luck(0.7) ? `Zbiorniki pełne. ${gift(S, 'pal', int(2, 4))}` : `Bryła lodu w dziób: kadłub -${hurt(S, 2)}` },
    { t: 'popatrz i leć', do: S => { for (const c of S.crew) c.hp = Math.min(3, c.hp + 1); return 'Pięknie. Załoga odpoczywa.'; } } ] },
  { id: 'rejent', t: 'Bankowy kurier dogania cię na pełnym ciągu. Ma propozycję.', c: [
    { t: 'spłać 200, umorzą 260', ok: S => S.money >= 200 && S.debt.left >= 300, do: S => { cash(S, -200); S.debt.left -= 260; return `Podpis, pieczątka. Dług: ${S.debt.left} cr`; } },
    { t: 'odłóż ratę: dług +60', ok: S => S.debt.left > 0, do: S => { S.debt.due += 5; S.debt.left += 60; return 'Masz pięć dni więcej. Bank nigdy nie traci.'; } },
    { t: 'odpraw go', do: () => 'Zostawia ulotkę.' } ] },
  { id: 'wiec', t: 'Górnicy strajkują na platformie. Proszą, byś przewiózł ich list.', c: [
    { t: 'weź list', do: S => luck(0.7) ? `Na miejscu czeka zrzutka: ${cash(S, rnd(60, 130))} cr` : `Ochrona kopalni strzela na postrach: kadłub -${hurt(S, 2)}` },
    { t: 'dorzuć 2 żywności', ok: S => S.cargo.zyw >= 2, do: S => { use(S, 'zyw', 2); return `Dają ci, co mają. ${gift(S, 'rud', int(4, 6))}`; } },
    { t: 'nie mieszaj się', do: () => 'Megafony cichną za rufą.' } ] },
  { id: 'zlomiarz', t: 'Złomiarz oferuje łatanie kadłuba w locie. Ma podejrzanie nowe narzędzia.', c: [
    { t: 'napraw za 50 cr', ok: S => S.money >= 50 && S.ship.hull < S.ship.max, do: S => { cash(S, -50); const n = Math.min(6, S.ship.max - S.ship.hull); S.ship.hull += n; return `Robota pierwsza klasa: kadłub +${n}`; } },
    { t: 'sprzedaj mu złom', do: S => S.cargo.cze ? (use(S, 'cze', 1), `Płaci ${cash(S, 95)} cr za jedną część`) : 'Nie masz nic, co by go skusiło.' },
    { t: 'podziękuj', do: () => 'Macha palnikiem i odlatuje.' } ] },
  { id: 'cisza', t: 'Radio milczy na wszystkich pasmach. Potem słyszysz własny głos sprzed roku.', c: [
    { t: 'posłuchaj do końca', do: S => { return luck(0.5) ? `Podaje kurs do skrytki. ${gift(S, pick(['ele', 'lek', 'cze']), 2)}` : 'Mówi: „nie kupuj tej skrzyni”. Której skrzyni?'; } },
    { t: 'wyłącz radio', do: () => 'Cisza po ciszy jest jeszcze gorsza.' } ] },
  { id: 'wyscig', t: 'Dwa kliprowe jachty zapraszają na wyścig do boi. Stawka: 80 cr.', c: [
    { t: 'ścigaj się', ok: S => S.money >= 80, do: S => luck(0.25 + S.ship.up.sil * 0.13 + (has(S, 'pil') ? 0.15 : 0)) ? `Pierwszy przy boi! +${cash(S, 80)} cr` : `Przegrywasz o długość dysz. ${cash(S, -80)} cr` },
    { t: 'nie dziś', do: () => 'Jachty znikają w sekundę.' } ] },
  { id: 'cmentarz', t: 'Pole wraków po dawnej bitwie. Coś tu jeszcze strzela do cieni.', c: [
    { t: 'szukaj broni', do: S => luck(0.35) && S.ship.wp.length < 3 ? (S.ship.wp.push('las'), 'Sprawny laser! Montujesz go od ręki.') : luck(0.6) ? `Trochę złomu. ${gift(S, 'cze', int(1, 3))}` : `Stara wieżyczka budzi się: kadłub -${hurt(S, 4)}` },
    { t: 'oddaj honory i leć', do: S => { for (const c of S.crew) c.xp++; return 'Załoga stoi na baczność. Milczenie łączy.'; } } ] },
  { id: 'uchodzcy', t: 'Rodzina prosi o podwiezienie. Zajmą dwa miejsca w ładowni, ale zapłacą na końcu.', c: [
    { t: 'zabierz ich', ok: S => room(S) >= 2, do: S => luck(0.8) ? `Dziadek był kiedyś bankierem: ${cash(S, rnd(110, 190))} cr` : 'Na postoju znikają bez słowa. Zostawili rysunek.' },
    { t: 'nie ma miejsca', do: () => 'Kiwają głowami. Słyszeli to już wiele razy.' } ] },
];
// Zdarzenia nie powtarzają się, dopóki nie przejdą prawie wszystkie.
export function draw(S) {
  if (S.seen.length > EVENTS.length - 4) S.seen = S.seen.slice(-3);
  const e = pick(EVENTS.filter(e => !S.seen.includes(e.id))); S.seen.push(e.id);
  return e;
}
export const allowed = (S, c) => !c.ok || !!c.ok(S);
