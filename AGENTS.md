# Retro Arcade: przewodnik dla agentów i autorów gier

Zbiór gier retro w jednej „konsolce”: statyczna PWA, moduły ES, zero builda, zero zależności, działa offline.
Interfejs, komentarze i commity są po polsku, z pełnymi znakami diakrytycznymi. Uruchamianie i opis gier: `README.md`.

## Architektura

| Plik | Rola |
|---|---|
| `js/app.js` | Powłoka: menu, routing po `#id`, stany, pętla, całe sterowanie, opcje i rekordy. Nie zna zasad żadnej gry. |
| `js/games/<id>.js` | Jedna gra = jeden moduł z deklaracją i `create(api)`. Nie dotyka DOM ani `localStorage`. |
| `js/games/index.js` | Lista gier, kolejność jak w menu |
| `js/sound.js`, `js/haptics.js` | Dźwięki i nazwane wibracje; gra dostaje je przez `api` |
| `js/px.js` | `digits()`: cyfry 3×5 rysowane na canvasie |
| `js/games/rubiez/` | Moduły Rubieży: dane, zasady, walka, zdarzenia, ekrany. Plany faz: `docs/rubiez/` |
| `js/games/kregi/` | Moduły Kręgów: dane, bitwa (`pole.js`), kampania (`gmina.js`), rysunki, ekrany. Tekst i przyciski biorą z `rubiez/ui.js`. Plany faz: `docs/kregi/` |
| `js/games/strike/` | Moduły Tactical Strike: dane i ceny, mapa z widocznością i szukaniem drogi, runda z botami (`walka.js`), pole walki z perspektywą, dniem i nocą (`bryly.js`), paski i sklep (`rysunki.js`) oraz osobny wygląd retro (`retro.js`, napisy z `rubiez/ui.js`) |
| `js/games/glebina/` | Moduły Głębiny: patrol z konwojem, eskortą, torpedami i bombami (`morze.js`), peryskop, mapa, przekrój i port (`widoki.js`, napisy z `rubiez/ui.js`) |
| `js/games/wyraj/` | Moduły Wyraju: wyspa z pracą, marszami, oblężeniami, cudami i rywalami (`wyspa.js`), charaktery, docinki i sojusze (`sojusze.js`), pula ludzi i pięć wysp (`kampania.js`), mapa i panel (`widok.js`), ludzie, broń i grody epok (`rysunki.js`), ekran między wyspami (`odlot.js`); przyciski z `rubiez/ui.js`. Plany faz: `docs/wyraj/` |
| `tools/smoke.mjs` | Test wszystkich gier bez przeglądarki |
| `tools/rubiez.mjs` | Test zasad Rubieży; uruchamiaj po każdej zmianie w tej grze |
| `tools/kregi.mjs` | Test zasad Kręgów i całych kampanii przez przyciski; uruchamiaj po każdej zmianie w tej grze i w `rubiez/ui.js` |
| `tools/strike.mjs` | Test zasad Tactical Strike: mapa, ładunek, rundy botów i zapis; uruchamiaj po każdej zmianie w tej grze |
| `tools/glebina.mjs` | Test zasad Głębiny: wyprzedzenie, torpedy, bomby, prąd, port i zapis; uruchamiaj po każdej zmianie w tej grze |
| `tools/wyraj.mjs` | Test zasad Wyraju: praca, specjalizacje, marsze, oblężenia, cuda, sojusze, kampania, sterowanie i zapis; uruchamiaj po każdej zmianie w tej grze i w `rubiez/ui.js` |
| `sw.js` | Service worker: najpierw cache, wersja w `CACHE`, lista plików w `ASSETS` |
| `mobile/` | Aplikacja na Androida (Capacitor), jedyne miejsce z zależnościami i budowaniem. Pliki gier bierze z `ASSETS` w `sw.js`. Opis: `mobile/README.md` |

Stany powłoki: `list` → `ready` → `run` ⇄ `pause` → `over`. `update` działa tylko w `run`, a `draw` zawsze, także przed startem i po końcu gry.

## Kontrakt gry

Moduł eksportuje domyślnie obiekt:

| Pole | Znaczenie |
|---|---|
| `id`, `title`, `tagline`, `help` | `id` to też hash i przedrostek kluczy `localStorage`; `help` to 1–2 zdania |
| `pixel: [160, 200]` | Stały pikselowy ekran 4:5. Bez tego pola gra rysuje w pikselach CSS, a szerokość dostaje w `draw(cx, W)` (tak robi Snake) |
| `touch` | Palec na ekranie: `swipe` (gest → `press`), `drag` (`takeDrag()` i trzymane A), `stick` (4 kierunki), `analog` (płynna gałka), `aim` (`input.point`) |
| `dirs: 'x'` | Tylko lewo/prawo: dwa duże przyciski albo gałka pozioma |
| `action` | Podpis przycisku A; `null` usuwa go i środkuje kierunki |
| `more: ['turbo', 'hamuj']` | Do dwóch dodatkowych przycisków: `input.b`, `input.c` (klawisze X, C). Podpis do ok. 5 liter |
| `options` | `[{ key, label, def, values: [[wartość, podpis]], live? }]`; `live` pozwala zmieniać w pauzie. `look: true` oznacza sam wygląd: bez osobnego rekordu, a wczytany zapis jej nie zmienia |
| `bestKey(o)` | Klucz rekordu, zwykle poziom trudności. Zmień go, gdy trudność zmieni się tak, że stare rekordy nie mają sensu |
| `icon` | 12 wierszy po 12 znaków, `#` to piksel |
| `legend` | Instrukcja, najwyżej 7 pozycji: `[tło, 'x y w h kolor,…' na polu 16×16, opis]`. Opis do ok. 50 znaków |
| `saves` | Numer wersji zapisu partii. Powłoka pokazuje wtedy „kontynuuj / nowa gra”, a gra musi mieć `resume()`. Opcjonalne `migrate(dane, wersja)` podnosi stary zapis |
| `create(api)` | Zwraca `{ reset, update(dt, input), draw(cx, W), press?(x, y), optionChanged?(key, old), resume?() }` |

- `api`: `options` (żywy obiekt, czytaj na bieżąco), `score(n)` (ustawia wynik, nie dodaje), `over(win?)`, `beep(od, do, ms, typ, głośność)`, `buzz(nazwa)`, `label(i, tekst)` (zmienia podpis przycisku z `more` w trakcie gry). Nazwy wibracji: `tap turn hit pick place warn level hurt`; `over` i `record` wysyła powłoka.
- Zapis partii: `api.save(dane)` (JSON, `null` kasuje) i `api.load()` (dane albo `null`). `resume()` wczytuje stan, ustawia wynik i zwraca `true`. `reset()` nie może zapisywać, bo powłoka woła je już przy wejściu do gry. Po `over` zapis kasuje powłoka. Ona też daje przyciski „kopiuj zapis” i „wklej zapis”.
- `input`: `x`, `y` od −1 do 1 (gałka płynnie, reszta −1/0/1), `up/down/left/right`, `action`, `b`, `c`, `point {x, y}` od 0 do 1 albo `null`, `takeDrag()` (przesunięcie od ostatniego odczytu, ułamek szerokości ekranu).
- `dt` jest w sekundach, najwyżej 0,05. Przyciski to stan, nie zdarzenie: naciśnięcie wykrywaj sam (`input.action && !wasA`).
- `reset()` musi ustawić cały stan. Powłoka woła go przy wejściu do gry i przed każdą partią.
- Po `api.over()` od razu wyjdź z `update`.

## Nowa gra: lista kroków

1. Napisz `js/games/<id>.js`. Wzory: `cegly.js` (`drag`, `dirs: 'x'`), `kopanina.js` (`analog`, `more`), `kret.js` (siatka).
2. Dopisz ją w `js/games/index.js` **i** w `ASSETS` w `sw.js`. Bez tego drugiego nie zadziała offline.
3. Podbij `CACHE` w `sw.js`. Rób to przy każdej zmianie plików aplikacji, inaczej telefony zostaną przy starej wersji.
4. Dodaj wiersz w `README.md`.
5. Przetestuj jak niżej.

## Zasady

- **Własne projekty.** Gra może nawiązywać do klasyka gatunku, ale ma własną nazwę, grafikę, poziomy i pomysł.
- **Ta sama konsolka wszędzie.** Obudowa i ekran nie zmieniają rozmiaru między grami i menu.
- **Bez wstrząsów i błysków ekranu.** Zdarzenia sygnalizuj cząstkami, dźwiękiem i wibracją.
- **Gra ma stawiać wyzwanie i być sprawiedliwa.** Coś musi naciskać na gracza (fala, czas, rywale), a układ losowy zawsze musi dać się przejść. Bezczynny gracz ma przegrać, i to z wynikiem dużo niższym niż grający. Wyjątki: Cegły czekają na wypuszczenie piłki, Snake bez ścian może krążyć bez końca, w Rubieży czas płynie tylko w podróży, a Kręgi są turowe (przegrywa ten, kto tylko kończy tury).
- **Sterowanie pod kciuki.** Dobierz `dirs` i `more` do gry. Nie chowaj ważnych akcji pod długością naciśnięcia ani pod przypadkowym wychyleniem gałki.
- **Instrukcja jest obowiązkowa**, a jej obrazki mają wyglądać jak w grze.

## Testowanie

1. **Po każdej zmianie:** `node tools/smoke.mjs` (kilka sekund, Node 22+; `node tools/smoke.mjs kret` sprawdza jedną grę). Pilnuje deklaracji, instrukcji, listy plików w `sw.js` i rozgrywa partie na każdym zestawie opcji: losowo i bez ruchu. Nowe gry obejmuje sam. Nie sprawdza trudności, wyglądu, `app.js` ani podbicia `CACHE`.
2. **Bot do balansu:** pisz go w katalogu tymczasowym, poza repo. Wywołaj `create()` z atrapą `api`, wołaj `update(1/60, input)` i co jakiś czas `draw` z atrapą `cx`, która wykrywa `NaN`. Resoraki potrzebują też atrapy `document.createElement`. Żeby bot widział stan, dodaj w tymczasowej kopii modułu pole do zwracanego obiektu. Zagraj po kilka partii na każdym poziomie, a także bez żadnego ruchu. Poziomy powinny wyraźnie różnić się wynikiem.
3. **Bot jak człowiek:** opóźnienie reakcji 0,15–0,25 s. Gra strojona na bocie bez opóźnienia wychodzi za trudna.
4. **Przeglądarka:** emulacja telefonu 390×844 i 320×568, joystick i krzyżak, obie strony przycisków, kilka palców naraz, brak błędów w konsoli, tryb offline po przeładowaniu. Obejrzyj zrzuty ekranu.

Pułapki:
- `python3 -m http.server` zrywa równoległe połączenia (`ERR_CONNECTION_RESET`). Przy testach równoległych ustaw większe `request_queue_size`.
- Service worker podaje stare pliki. W testach go zablokuj, a offline sprawdź osobno.
- System plików macOS nie rozróżnia wielkości liter w nazwach.
- Safari na iPhonie nie ma `navigator.vibrate`, a `user-scalable=no` może zignorować. Dlatego `app.js` sam blokuje zoom; nie usuwaj tego.
- `localStorage` i cache są wspólne dla całej domeny github.io, więc `sw.js` usuwa tylko cache z własnym przedrostkiem.

## Dane w `localStorage`

`<id>.<opcja>`, `<id>.best` (obiekt `bestKey` → wynik), `<id>.seen` (instrukcja pokazana), `<id>.save` (zapis partii `{ v, o, d }`), `<id>.stick` (joystick w danej grze), `arcade.stick`, `arcade.swap`, `arcade.sound`, `arcade.haptics`. Nie zmieniaj `id` ani kluczy istniejących gier, bo gracze stracą rekordy.

## Publikacja

GitHub Pages z `main`: push od razu publikuje stronę i całe repo jest publiczne. Commituj i wypychaj tylko na prośbę właściciela, nie wpisuj prywatnych danych. Po pushu sprawdź, czy strona podaje nową wersję `CACHE`.
