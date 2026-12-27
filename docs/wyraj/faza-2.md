# Faza 2: kampania

## Decyzje
- **Pula ludzi** (`pool` w `kampania.js`): start 40. Wysłani ją opuszczają, po wygranej wraca 12% wszystkich ludzi z wyspy, a w puli jest wtedy co najmniej 10, żeby wygrana nigdy nie kończyła kampanii.
- **Przegrana wyspa** nie kończy gry: można próbować ponownie, dopóki pula ma co najmniej 6 ludzi. Punkty liczą się z najlepszej próby na danej wyspie, inaczej opłacałoby się przegrywać.
- **Pięć wysp** (`ISLES`): epoki startu 0, 1, 1, 2, 3, coraz więcej ludzi rywala i trochę szybszy rywal (`str`). Obaj bogowie zaczynają w tej samej epoce.
- **Lądowanie samo** po 45 s, żeby bezczynny gracz przegrał.
- **Zapis v2** trzyma kampanię, a wyspę w polu `S`. `migrate()` robi z zapisu v1 pierwszą wyspę.
- **`bestKey`** zaczyna się teraz od `k`. Punkty są dziesięć razy mniejsze niż w fazie 1, żeby mieściły się w pasku konsolki.

## Balans
Po 200 kampanii na poziom. Bot niedbały (decyzja co 3–4,5 s) wygrywa 100% / 89% / 9%, szybszy 100% / 97% / 68%. Na „zawziętym” bot niedbały wysyłający zawsze najwięcej ludzi wygrywa 64%, a najmniej 4%, więc liczba wysłanych ma znaczenie. Kampania trwa 11–32 minuty. Bez ruchu zawsze porażka z wynikiem 0.

## Otwarte
„Łagodny” jest dla botów pewną wygraną, a „srogi” mocno zależy od tempa decyzji. Do oceny w grze.
