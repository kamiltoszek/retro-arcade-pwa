# Faza 2: załoga i głębsza walka

## Załoga
- `S.crew`: `{ n, sk, xp, hp }`, najwyżej 4 osoby, start z dwiema. Śmierć na stałe. Leczenie w podróży i w porcie.
- Fachy: strzelec (szybsze ładowanie), osłonowy (szybsza tarcza), pilot (uniki i skok), mechanik (naprawy i gaszenie x2). Premia działa w pomieszczeniu fachu i rośnie z doświadczeniem.
- Najem w porcie (`S.sys[i].hire`), żołd dolicza się do kosztów dnia.

## Walka
- 4 pomieszczenia: działa, tarcze, silnik, ładownia. Każde ma pożar i wyłom od 0 do 1.
- Pożar niszczy system lub ładunek, rani załogę i przeskakuje dalej. Wyłom gasi ogień, ale rani i blokuje naprawę.
- Naprawia tylko załoga na miejscu. Wybór osoby, potem dotknięcie pomieszczenia; bez wybranej osoby dotknięcie zmienia energię.
- Ładownia: trafienie u gracza niszczy towar, paliwo może wybuchnąć, części przyspieszają naprawy. U wroga daje dodatkowe obrażenia kosztem łupu.
- 6 broni, 3 gniazda: laser, impulsowe (tarcze), rakieta (omija tarcze), jon (wyłącza system), zapalnik, promień.
- 4 wrogowie: rabuś, taran, widmo, podpalacz.

## Reszta
Ekrany „załoga” i „zbrojownia”, 15 nowych zdarzeń, część z wyborem dla fachu lub ładunku.

## Sprawdzenie
Testy: pożar gaśnie dzięki załodze, śmierć usuwa z listy, każda broń działa, walka się kończy, stan bez NaN. Boty: każdego wroga pokonują co najmniej dwa różne zestawy broni; balans kredytu zostaje w okolicach 95 / 60 / 25%.

## Wynik
Każdego z 4 wrogów pokonuje co najmniej 8 z 10 sprawdzonych zestawów broni. Kredyt spłaca 99% / 76% / 54% partii rozsądnego bota; poziom „trudno” do ponownego strojenia w fazie 3.
Zmiany po testach: nadmiar jonów przebija się przez tarczę, promień słabnie na tarczach zamiast znikać, energia na starcie walki idzie najpierw w broń.
