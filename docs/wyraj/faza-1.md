# Faza 1: jedna wyspa

## Decyzje
- **Stan to czysty JSON** w `wyspa.js`; `step(S, dt)` zwraca zdarzenia, a dźwięki i napisy robi `wyraj.js`.
- **Badania, broń i wiara są wspólne** dla wszystkich grodów boga. Osobno liczą się tylko ludzie, mury i specjalizacja ziemi.
- **Wojsko** bierze najlepszą broń. W wolnym sektorze zakłada gród, a po zdobyciu cudzego przejmuje 30% jego ludzi.
- **Rywal** gra według tych samych zasad; poziom zmienia tempo decyzji, przyrost, pracę i ostrożność. Z czasem atakuje śmielej, więc partia nie utknie.
- **Rekordy** osobno dla każdego boga i poziomu, bo cuda różnią się siłą.

## Balans
Liczby sprzed kampanii; aktualne są w `faza-2.md`.

Prosty bot z decyzją co 3–4,5 s (200 partii na poziom) wygrywał 98,5% / 91% / 52%. Bot szybszy, ale atakujący mniejszą siłą, 86% / 54,5% / 36%. Bez ruchu zawsze porażka z wynikiem 0. Partia trwa średnio 2,5–4 minuty.

## Otwarte
Mokosz wygrywa najczęściej, a Swaróg najrzadziej. Boty używają cudów od razu, więc różnicę trzeba ocenić w grze.
