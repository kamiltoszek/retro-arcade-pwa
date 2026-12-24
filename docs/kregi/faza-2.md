# Faza 2: noce i wsie

## Decyzje
- **Wsie:** `PERKS` w `dane.js`, zasady w `gmina.js` (`works`, `gear`, `thank`). Stała korzyść gaśnie przy dwóch kręgach (`QUIET`), bo cała wieś upada zbyt rzadko, żeby jej strata coś zmieniała. Wygrana bitwa daje też jednorazową podziękę.
- **Pogoda:** `WEATHER`, osobno dla każdego sygnału; pierwsza noc i matecznik są zawsze pogodne. Działa na obie strony: mgła skraca wzrok do 5 pól (ogień widać dalej), deszcz gasi zapłon i zabiera 5 celności, susza przyspiesza ogień, pełnia odsłania zboże z 5 pól.
- **Pat:** po 15. turze obcy przestają czekać za osłoną (`PATIENCE`). Wcześniej ostatni obcy potrafił czuwać bez końca.
- **Zapis:** bez nowej wersji. Brak pogody w starym zapisie to zwykła noc.
- **Grafika:** `rysunki.js`. Postacie to gotowe listy odcinków z obrysem i cieniem, liczone raz przy starcie. Klatka bitwy rysuje się na komputerze poniżej 1,5 ms.

## Balans
Bot wygrywał po fazie 1 100% / 90% / 49% kampanii, a z korzyściami wsi 100% / 97% / 80%. Po zmianie mnożników obcych na 0,9 / 1,28 / 1,55 i tropu z 8 na 9 jest 100% / 90% / 52% (200 kampanii na poziom), a kampania znów trwa około 8 nocy. `bestKey` bez zmian.

## Otwarte
Bot wybierający wieś według prostych potrzeb drużyny nie wygrywał częściej niż bot biorący pierwszy sygnał. Czy wybór naprawdę waży, trzeba ocenić w grze.
