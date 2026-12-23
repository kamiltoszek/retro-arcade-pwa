# Faza 1: ludzie

## Decyzje
- **Talenty:** `TALENTS` i `COMMON` w `dane.js`. Stopnie starszy, przodownik i dowódca odblokowują po jednej parze; trzecia para jest wspólna dla klas. Wybór jest na stałe i pojawia się po raporcie, ale można go odłożyć.
- **Blizny:** dostaje je ten, kto przeżył powalenie, najwyżej dwie. Ogień zostawia strach przed ogniem, obcy w połowie przypadków zawziętość na swój rodzaj, reszta jest losowa. Dwie z pięciu blizn pomagają.
- **Liczby żołnierza** liczy tylko `stats()` w `pole.js`, wspólnie dla bitwy i karty.
- **Zapis v2:** `tal` i `scars` u ludzi, a `dead` to obiekty zamiast imion. `migrate()` zamienia dawny stały talent przodownika na wybrany, a pozostałe pary czekają na wybór.

## Balans
Bot (300 kampanii na poziom) wygrywał przed zmianą 99% / 89% / 46% kampanii. Z talentami było 100% / 94% / 62%, więc mnożnik obcych wzrósł na normalnym z 1 do 1,1, a na trudnym z 1,25 do 1,32: wychodzi 99% / 92% / 45%. Rekordy zostają porównywalne, dlatego `bestKey` się nie zmienił.
