# Faza 5: szlak, na którym coś się dzieje

## Problem
Gracz zgłosił, że lata po układach i nic się nie dzieje. Pomiar botem: 39-40% lotów było pustych (do 10 z rzędu), walka wypadała w co czwartym, a pierwsza zwykle dopiero w 4. locie, w co dziesiątej partii w 11. lub później.

## Decyzje
- `S.calm` liczy loty od ostatniej walki, a `danger()` rośnie z nim o 14 punktów procentowych za lot (najwyżej 70%, eskorta dodaje 20). Mapa pokazuje dokładnie to ryzyko, z eskortą włącznie.
- `S.quiet`: po pustym locie następny zawsze ma walkę albo zdarzenie.
- Starć jest więcej, więc łup w gotówce jest mniejszy o 40%.
- Stare zapisy działają bez migracji: brak pól oznacza wartości startowe.

## Sprawdzenie
Testy: nigdy dwa puste loty z rzędu, pierwsza walka najpóźniej w 6. locie w co najmniej 95% partii, zapis bez nowych pól działa. Bot: 150 partii na poziom, po 300 dni.

## Wynik
| | przed | po |
|---|---|---|
| walka | ok. 25% lotów | ok. 38% |
| puste loty | 39-40%, do 10 z rzędu | 16-17%, najwyżej 1 z rzędu |
| pierwsza walka (mediana) | 4. lot | 2. lot |
| spłacony kredyt | 99 / 90 / 76% | 100 / 95 / 79% |
