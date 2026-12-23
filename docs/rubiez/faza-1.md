# Faza 1: grywalny rdzeń

## Pliki
| Plik | Rola |
|---|---|
| `js/games/rubiez.js` | Deklaracja, `create`, sterowanie, zapis |
| `js/games/rubiez/dane.js` | Towary, typy portów, ulepszenia, broń, wrogowie |
| `js/games/rubiez/swiat.js` | Świat, ceny, czas, kredyt, podróż (czysta logika) |
| `js/games/rubiez/walka.js` | Starcie (czysta logika) |
| `js/games/rubiez/zdarzenia.js` | Teksty i skutki zdarzeń |
| `js/games/rubiez/ui.js` | Rysowanie przycisków, tekstu, statków |
| `js/games/rubiez/ekrany.js` | Ekrany: lista przycisków i `draw` |
| `tools/rubiez.mjs` | Testy zasad |

## Decyzje
- Ekran ma wirtualne 320×400 jednostek i skaluje się do szerokości. Każdy ekran podaje listę przycisków; dotyk, krzyżak i A działają na tej samej liście.
- Stan `S` to czysty JSON. Zapis po przylocie i po każdej czynności w porcie; przerwany lot wraca do portu startu.
- Lot tylko do sąsiedniego układu, jedno losowanie spotkania na lot. Im cenniejszy ładunek, tym większe ryzyko.
- Rata schodzi sama. Bez pieniędzy: kilka dni zwłoki z karą, potem koniec gry.
- Energia: system poziomu n mieści n+1 jednostek, reaktor daje mniej niż suma. 2 jednostki to warstwa tarczy, nadwyżka w działach przyspiesza ładowanie.
- Starcie zaczyna się od pauzy, działa strzelają same w wybrany cel.

## Sprawdzenie
`tools/rubiez.mjs`: spójność mapy na wielu losowaniach, brak zysku z kupna i sprzedaży w tym samym porcie, raty, zapis przez JSON, każdy wybór w każdym zdarzeniu, koniec każdej walki. Boty: rozsądny spłaca, losowy bankrutuje.

## Wynik
Boty (200 partii na poziom): rozsądny spłaca kredyt w 100% / 65% / 22% partii, losowy nigdy. Starcie trwa średnio 25–30 s.
Czcionka aplikacji nie ma polskich liter, więc `ui.js` dorysowuje znaki diakrytyczne sam.
