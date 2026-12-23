# Faza 0: zapis stanu w powłoce

## Kontrakt
- Deklaracja: `saves: 1` to numer wersji zapisu; opcjonalne `migrate(dane, wersja)` podnosi starszy zapis (zwraca dane albo `null`).
- `api.save(dane)`: dane w JSON, `null` kasuje. Klucz `<id>.save` = `{ v, o, d }`: wersja, opcje partii, dane.
- `api.load()`: dane albo `null`, gdy zapisu nie ma, jest uszkodzony lub z nowszej wersji.
- `resume()` w grze: wczytuje stan, ustawia wynik i zwraca `true`; inaczej powłoka zaczyna nową partię.
- Powłoka przywraca opcje partii przed `resume()`, więc rekord trafia pod właściwy klucz.
- `api.over()` kasuje zapis w powłoce.

## Kroki
1. `app.js`, `index.html`: zapis, „kontynuuj”, „nowa gra” z potwierdzeniem.
2. `smoke.mjs`: atrapa zapisu (kopia przez JSON), zapis → odczyt, `measureText`, podkatalogi w `ASSETS`.
3. `AGENTS.md`: opis kontraktu i wyjątek od bezczynności.

## Sprawdzenie
Smoke wszystkich gier, przeglądarka: wznowienie po przeładowaniu, potwierdzenie nowej gry, uszkodzony zapis.
