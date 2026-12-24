# Faza 7: strzały, uszkodzenia, próżnia

- **Wygląd strzałów** (`przekroj.js`): smuga lasera, serie impulsowe, rakieta z ogniem i dymem, kula jonowa, żar zapalnika, ciągły promień przesuwany po dwóch pokojach. Startują z wieżyczki swojej broni. Trafienie sypie odłamkami, tarcza faluje, chybiony pocisk leci dalej. Bez błysków ekranu.
- **Uszkodzona broń:** trafienie w działa ma 30% szans zepsuć jedną z nich (`brk`). Zepsuta nie ładuje się i nie bierze energii, naprawia ją załoga w działach. Działa w obie strony.
- **Śluzy:** przycisk „śluza”, potem własny pokój. Otwarta wysysa powietrze (`air`) w ok. 3 s. Próżnia gasi ogień i rani każdego w środku. Intruzi z niej uciekają. Zamknięty pokój napełnia się sam.
- **Lazaret:** piąty pokój na obu statkach. Leczy, gdy jest cały, bez ognia i bez intruzów. Ranni wrogowie też z niego korzystają.
- **Układ:** silnik | tarcze nad ładownią i lazaretem | działa. Drzwi opisuje `NEAR`; droga omija ogień, wyłom i próżnię. Po tych samych drzwiach idzie ogień i drugi pokój promienia.

## Sprawdzenie
Testy: drogi, zepsuta broń i naprawa, próżnia gasi i rani, intruz ucieka, lazaret leczy i przestaje po trafieniu. Bot: spłata blisko 99 / 93 / 79%. Przeglądarka: 390×844 i 320×568.

## Wynik
Spłata kredytu: 100 / 97 / 81%. Bot atakujący abordażem: 99 / 97 / 73%. Bot otwierający śluzę przy każdym pożarze i intruzie: 100 / 94 / 79%, a z korsarzami wygrywa rzadziej, bo zabiera obrońców z pokoju. Śluza jest więc narzędziem na trudną chwilę, a nie lepszą obroną.
Lazaret leczy 0,1 punktu zdrowia na sekundę; przy 0,2 prawie nikt nie ginął, a „trudno” dawało 87% spłat.
