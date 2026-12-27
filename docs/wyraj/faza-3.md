# Faza 3: więcej bogów na wyspie

## Decyzje
- **Rywale** na kolejnych wyspach: 1, 2, 2, 3, 3 (`ISLES[].foes`). Ekran Wyraju pokazuje ich przed lądowaniem.
- **Charaktery** (`CHARS` w `sojusze.js`): Perun atakuje wcześnie i rzadko się brata, Mokosz jest ostrożna i wierna, Weles zdradza, Swaróg stawia na badania. Opis widać po dotknięciu grodu.
- **Sojusz** trwa 60 s, a każdy bóg ma najwyżej jeden naraz. Rywal zgadza się, gdy ktoś trzeci jest dla niego dość groźny; sam też proponuje. Sojusznicy nie walczą, a wojsko u sojusznika broni jego grodu.
- **Bez wspólnego wroga nie ma sojuszu**: gdy zostaje dwóch bogów, pakt znika.
- **Zerwanie** wymaga drugiego naciśnięcia. Zdradzony nie wybaczy do końca wyspy, reszta nie rozmawia z graczem przez minutę.
- **Łagodni rywale** nie zmawiają się między sobą.
- **Granica ludności** obejmuje wszystkich ludzi boga, także wojsko w marszu. Wcześniej wysyłanie wojska w kółko mnożyło ludzi do setek i wyspa nie miała końca.
- **Zmierzch i noc:** od 8. minuty obrona wszystkich słabnie, a w 14. wygrywa bóg z największą liczbą grodów. Samo słabnięcie murów nie wystarczało, bo grody tylko szybciej zmieniały właściciela.
- **Zapis v3** (migracja z v1 i v2), `bestKey` zaczyna się od `r`. Cud Swaroga daje 24 sztuki broni zamiast 18.

## Balans
Po 100 kampanii na poziom, wygrane z sojuszami / bez nich:

| Bot | łagodni | zawzięci | srodzy |
|---|---|---|---|
| niedbały (decyzja co 3–4,5 s) | 99% / 100% | 66% / 53% | 20% / 3% |
| szybszy | 100% / 100% | 86% / 76% | 38% / 26% |

Kampania trwa 16–37 minut. Bez ruchu zawsze porażka z wynikiem 0.

## Otwarte
Mokosz wciąż wygrywa najczęściej (na „srogich” dużo częściej niż inni). Boty nie zdradzają, więc opłacalność zdrady gracza trzeba ocenić w grze.
