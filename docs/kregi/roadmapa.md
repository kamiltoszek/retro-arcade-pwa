# Kręgi: roadmapa

Walka jest gotowa: osłony, zboże, ogień, czuwanie. Rozbudowujemy przede wszystkim to, co dzieje się między bitwami.

**Wznawianie w nowej sesji:** znajdź pierwszy nieodhaczony punkt i napisz plan fazy w `docs/kregi/faza-N.md`. Kolejność: plan → implementacja → `node tools/smoke.mjs` i `node tools/kregi.mjs` → bot → przeglądarka → odhaczenie tutaj.

## Filary

1. **Ludzie mają historię.** Strata kogoś ma boleć, a dwie drużyny mają się od siebie różnić.
2. **Każda noc to wybór z kosztem.** Pomoc jednej wsi oznacza zaniedbanie drugiej.
3. **Bitwa zostaje prosta.** Żadnych nowych przycisków w bitwie ani plecaka z ekwipunkiem. Nowa zasada mieści się w jednej linijce.

## Faza 1: ludzie

- [x] Wybór jednego z dwóch talentów przy pierwszych trzech awansach
- [x] Blizny po ciężkich ranach, zależne od przyczyny
- [x] Karta osoby i tablica poległych
- [x] Migracja zapisów v1

## Faza 2: noce i wsie

- [x] Każda wieś daje coś, dopóki ma mniej niż dwa kręgi, i dziękuje za ratunek; widać to przed wyborem sygnału
- [x] Warunki bitwy: mgła, deszcz (ogień gaśnie), susza (ogień szaleje), pełnia
- [x] Nowa grafika: teren, postacie, mapa gminy, ogień i pogoda
- [x] Sanitariusz podnosi powalonych: 3 tury na ratunek, opatrunek i akcja, wstają z 2 zdrowia. Pomoc daje mu 1 doświadczenia za bitwę, a szansa przeżycia po wygranej (70% zamiast 45%) jest widoczna. „Trudno” ma przez to mnożnik obcych 1,6 zamiast 1,55

**Gotowe, gdy:** wybór wsi zależy od stanu drużyny, a nie tylko od rodzaju zadania.

## Faza 3: zadania i obcy

- [ ] Nowe zadania: obrona zagrody, eskorta wozu, wypad po próbkę
- [ ] 2–3 obcy wymuszający inną taktykę, np. kret spod ziemi, wrona zdradzająca pozycję w zbożu

**Gotowe, gdy:** każdego nowego obcego da się pokonać co najmniej dwoma sposobami.

## Faza 4: dłuższa kampania

- [ ] Trzy akty, każdy z mini-bossem
- [ ] Siewca reaguje na styl gracza, np. po częstym paleniu pól przysyła obcych odpornych na ogień
- [ ] Nowy `bestKey`, bo zmieni się długość gry i wyniki
