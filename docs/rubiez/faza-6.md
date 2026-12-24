# Faza 6: statek od środka

## Przekrój (`js/games/rubiez/przekroj.js`)
- Oba statki w poziomie, dziób do dziobu wroga: silnik na rufie, tarcze nad ładownią, działa na dziobie. Pokoje leżą w kadłubie i są zarazem przyciskami.
- Drzwi: działa–tarcze–silnik–ładownia–działa oraz tarcze–ładownia. Ta sama kolejność rządzi rozchodzeniem się ognia.
- Załoga chodzi pokój po pokoju (`STEP` s na pokój). Między działami a silnikiem idzie dwa pokoje i wybiera bezpieczniejszy.

## Abordaż
- Wróg ma prawdziwą załogę: naprawia, gasi i broni się. Ogień i trafienia ją ranią.
- Wskazany człowiek + pokój wroga = kapsuła. Leci tylko wtedy, gdy tarcze celu są na zerze. Powrót zawsze wolny.
- W pokoju z obcymi trwa walka wręcz, a napraw nie ma. Bez obrońców intruz psuje system; w ładowni wroga pakuje łup, w Twojej kradnie towar.
- Śmierć całej załogi wroga to przejęty statek i większy łup. Nie dotyczy Króla Wraków.
- Gdy wróg skoczy z Twoimi ludźmi na pokładzie, przepadają. Twój skok czeka, aż wrócą.
- Nowy wróg: korsarz. Gasi tarcze jonem i wysyła dwóch ludzi.

## Miejsca
Zależą od szlaku, są stałe i widoczne na mapie przed odlotem. Działają na obie strony.
- **Pas asteroid:** co kilka sekund głaz trafia w losowy statek; tarcza go zatrzymuje.
- **Burza jonowa:** tarcze odnawiają się dwa razy wolniej.
- **Mgławica:** uniki +15 punktów procentowych.

## Sprawdzenie
Testy: drogi i czas przejścia, walka wręcz, sabotaż, blokada przez tarcze, przejęcie, strata i oczekiwanie ludzi, korsarz, każde miejsce. Bot: spłata kredytu blisko 100 / 95 / 79% z fazy 5. Przeglądarka: 390×844 i 320×568.

## Wynik
Bot broniący pokładu spłaca kredyt w 99 / 93 / 79% partii, więc trudność jest jak w fazie 5. Bot, który atakuje przy każdej okazji, wygrywa więcej starć (90 / 79 / 78% zamiast 90 / 75 / 68%), ale traci 2-4 razy więcej ludzi i spłaca 99 / 86 / 69%: abordaż opłaca się z wyczuciem, a nie zawsze.
Zmiany po testach: głazy co 2,5-5 s (przy rzadszych tarcza zdążała się odnowić), mocniejsza walka wręcz załogi, łup z przejętego statku x1,8.
