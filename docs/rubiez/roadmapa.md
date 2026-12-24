# Rubież: roadmapa

Kosmiczny handlarz na skraju znanego świata. Zaczynasz z rozklekotanym statkiem i kredytem, a kończysz z siecią kolonii, które wyrosły dzięki Twoim dostawom.

**Skąd inspiracje:** handel (Elite), zlecenia i kariera (Privateer), walka systemami statku i załoga (FTL), rosnące kolonie (Colonization, Civilization). Nazwy, grafika, świat i teksty są własne.

## Jak pracujemy

Każda faza ma plan w `docs/rubiez/faza-N.md`. Kolejność: plan → implementacja → `node tools/smoke.mjs` i `node tools/rubiez.mjs` → boty → przeglądarka → odhaczenie tutaj → plan następnej fazy.
**Wznawianie w nowej sesji:** znajdź pierwszy nieodhaczony punkt poniżej i otwórz plan tej fazy.

## Filary

Pomysł, który nie wzmacnia żadnego z nich, wypada.

1. **Mapa jest dziełem gracza.** Dostawy zmieniają kolonie na stałe.
2. **Handel i walka się zazębiają.** Ładunek pomaga albo szkodzi w starciu, a walka kosztuje.
3. **Decyzje zamiast refleksu.** W każdej chwili można zatrzymać grę i pomyśleć.
4. **Jeden kurs trwa 2–4 minuty.** Można zagrać w tramwaju i wrócić wieczorem.

## Pętla gry

Port (kup, napraw, ulepsz) → mapa (wybierz cel) → podróż (zdarzenie albo starcie) → port (sprzedaj, zapłać ratę) → …

- **Czas:** liczony w dniach, płynie tylko w podróży. Rata przypada co kilka dni.
- **Przegrana:** zniszczony statek albo niespłacona rata po terminie.
- **Wynik:** majątek netto, a od fazy 3 także rozwój kolonii.

## Faza 0: fundamenty w powłoce

Dziś Arcade nie pamięta stanu partii, a `reset()` jest wołane już przy wejściu do gry.

- [x] `api.save(stan)` i `api.load()`: klucz `<id>.save`, z numerem wersji zapisu
- [x] Pole deklaracji `saves: true` i wybór „kontynuuj / nowa gra”; nowa gra prosi o potwierdzenie
- [x] `reset()` nigdy nie kasuje zapisu; pozostałe gry działają bez zmian
- [x] Uszkodzony albo nieznany zapis nie wywraca gry
- [x] `tools/smoke.mjs`: atrapa zapisu, test zapis → odczyt i sprawdzanie `ASSETS` także w podkatalogach gier
- [x] `AGENTS.md`: opis zapisu i wyjątek od zasady „bezczynny gracz przegrywa” (tu czas płynie tylko w podróży)

**Gotowe, gdy:** po zamknięciu i otwarciu aplikacji, także offline, gra wraca do ostatniego portu.

## Faza 1: grywalny rdzeń

- [x] **Ekran:** bez pola `pixel`, żeby teksty z polskimi znakami były czytelne; grafika nadal pikselowa. Pola dotykowe ok. 44 px na ekranie 390 px i nie mniej niż 34 px na 320 px, a wszystko da się obsłużyć też krzyżakiem i A
- [x] **Mapa:** 8 układów, losowana w każdej nowej grze, każdy układ osiągalny
- [x] **Handel:** 6 towarów; ceny zależą od typu portu, spadają po dużej sprzedaży i wracają z czasem
- [x] **Kredyt:** raty z widocznym terminem
- [x] **Statek:** 1 kadłub i 4 ulepszenia: ładownia, silnik, tarcza, działo
- [x] **Walka:** 3 systemy (działa, tarcze, silnik), rozdział energii, wskazanie celu, aktywna pauza, ucieczka, oddanie ładunku
- [x] **Zdarzenia:** 10 krótkich, po 2–3 wybory
- [x] **Instrukcja** i poziomy trudności z osobnymi rekordami

**Gotowe, gdy:** bot handlujący rozsądnie spłaca kredyt, bot losowy zwykle bankrutuje, a żadna pojedyncza trasa nie jest najlepsza bez końca.

**Punkt decyzji:** zagrajcie kilka wieczorów. Jeśli nie ciągnie do „jeszcze jednego kursu”, poprawiamy fazę 1.

## Faza 2: załoga i głębsza walka

- [x] Załoga 2–4 osób: imię, umiejętność, doświadczenie; najem w portach, śmierć na stałe
- [x] Przekrój statku z pomieszczeniami, pożary, wyłomy i naprawy
- [x] 5–6 broni i 4 typy wrogów o wyraźnie różnym zachowaniu
- [x] Ładunek w walce: paliwo wybucha, części przyspieszają naprawę
- [x] Dodatkowe wybory w zdarzeniach dzięki załodze i sprzętowi; razem około 25 zdarzeń

**Gotowe, gdy:** każdego wroga da się pokonać co najmniej dwoma sposobami, a przegrane starcie da się wytłumaczyć własną decyzją.

## Faza 3: żywa Rubież

- [x] Kolonie rosną po dostawach: osada → miasto → ośrodek, z hutą, stocznią i nowymi towarami
- [x] Zaniedbane kolonie podupadają albo przejmują je piraci; można je odzyskać
- [x] Po stracie statku kolonie zostają, a gracz zaczyna jako nowy kapitan
- [x] Opcja „jedno życie” z osobnym rekordem
- [x] Zlecenia: eskorta, przemyt, list gończy
- [x] 3 frakcje i reputacja wpływająca na ceny, cła i spotkania
- [x] 2 większe kadłuby

**Gotowe, gdy:** po kilku wieczorach mapy dwóch graczy wyglądają wyraźnie inaczej.

## Faza 4: szlif

- [x] Cel kampanii i zakończenia zależne od stanu Rubieży
- [x] Kronika kapitana: najważniejsze wydarzenia partii
- [x] Eksport i import zapisu jako tekst, bo wyczyszczenie przeglądarki kasuje grę
- [x] Balans na danych z rozgrywki

## Faza 5: szlak, na którym coś się dzieje

- [x] Ryzyko napadu rośnie z każdym lotem bez walki, a dwa puste loty z rzędu się nie zdarzają
- [x] Mniejszy łup, żeby częstsze walki nie ułatwiły spłaty kredytu

## Faza 6: statek od środka

- [x] Przekrój obu statków: pokoje w kadłubie, drzwi, załoga chodząca między pokojami
- [x] Abordaż w obie strony, walka wręcz, przejmowanie statków, nowy wróg: korsarz
- [x] Miejsca na szlakach: pas asteroid, burza jonowa, mgławica; widoczne na mapie przed odlotem

## Faza 7: strzały, uszkodzenia, próżnia

- [x] Każda broń ma własny wygląd strzału, trafienia i dźwięk
- [x] Uszkodzenia konkretnej broni i jej naprawa
- [x] Śluzy: próżnia gasi pożar i wypędza intruzów, ale rani załogę
- [x] Lazaret, piąty pokój: leczenie w trakcie walki

## Czego nie robimy

Gry wieloosobowej, serwera, lotu 3D, lądowania na planetach ani ręcznego zarządzania koloniami. Kolonie rozwijają się przez handel, a nie przez osobne menu.

## Ryzyka

| Ryzyko | Co robimy |
|---|---|
| Za dużo tekstu na małym ekranie | Zdarzenie do ok. 200 znaków, test na 320×568 od fazy 1 |
| Jedna trasa daje pieniądze bez końca | Spadek cen po sprzedaży i boty sprawdzające balans |
| Zmiana formatu psuje zapisy | Wersja zapisu i migracje od fazy 0 |
| Gra puchnie i nigdy nie jest skończona | Każda faza jest osobno grywalna i można na niej poprzestać |
