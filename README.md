# Retro Arcade (PWA)

Zbiór małych gier retro w jednej kieszonkowej konsolce. Statyczne pliki, zero builda, działa offline.

- **Snake**: klasyczny wąż, trzy prędkości, ze ścianami lub bez.
- **Nurt**: nocny spływ ślizgaczem. Energia zasila reflektor, więc im jej mniej, tym mniej widać. Zbieraj lilie, strzelaj do kłód i min, omijaj wiry, przebijaj lodowe tamy.
- **Alien Attack**: obcy krążą w formacjach i kradną ogniwa bazy. Zestrzel złodzieja i złap ogniwo, zanim spadnie. Koniec, gdy stracisz wszystkie pięć.
- **Kret**: uciekaj w głąb przed falą powodzi i zbieraj kryształy. Deszcz, podziemne jeziora i lawa płyną wykopanymi tunelami. Podpora odcina tunel i na chwilę wstrzymuje falę, a woda gasi lawę.
- **Latarnik**: snopem światła nadajesz statkom kurs, a one trzymają go także po zgaszeniu. Przeprowadź je między skałami, dalej same wpłyną do portu. Piratów kieruj na skały.
- **Cegły**: odbijaj piłkę, rozbij mur i łap bonusy. Bomby wysadzają sąsiednie cegły.
- **Resoraki**: wyścig czterech zabawkowych aut na trzech torach. Dwa pierwsze miejsca dają awans, trzecie i czwarte zabiera szansę. A to gaz, lewo i prawo skręca, osobne przyciski włączają turbo i hamują.
- **Kopanina**: mecz na orliku z bandami, bez autów. A strzela (dłużej to mocniej), drugi przycisk podaje, a po strzale można podkręcić piłkę. Remis rozstrzyga złoty gol.

## Uruchomienie

    python3 -m http.server 8000

i otwórz http://localhost:8000 (moduły JS nie działają z `file://`).

## Sterowanie

Joystick (albo krzyżak, do wyboru osobno w każdej grze) i przycisk A, albo palec na ekranie. Układ zależy od gry: Snake ma same kierunki, Alien Attack, Cegły i Resoraki tylko lewo/prawo, a Resoraki i Kopanina dodatkowe przyciski. Strony przycisków i joysticka można zamienić. Każda gra ma krótką instrukcję z obrazkami (przycisk na ekranie startowym i w pauzie). Klawiatura: strzałki/WASD, spacja (akcja), X i C (dodatkowe przyciski), P (pauza), M (dźwięk), Esc (pauza, potem menu).

Wibracje włącza się i wyłącza w menu oraz na ekranie startu i pauzy. Działają na Androidzie. Safari na iPhonie nie udostępnia ich stronom, więc przełącznik jest tam ukryty.

## Nowa gra

Ekran ma zawsze proporcje 4:5, więc konsolka wygląda tak samo w każdej grze.

1. Dodaj `js/games/<nazwa>.js` z polami jak w `snake.js` i funkcją `create(api)`, która zwraca `reset`, `update(dt, input)` (`input.x`/`input.y` to wychylenie od -1 do 1, `input.left` itd. to jeden z czterech kierunków), `draw(cx, W)` oraz opcjonalnie `press(x, y)` i `optionChanged`.
   Pole `dirs: 'x'` zostawia tylko lewo/prawo, `more: ['turbo', 'hamuj']` dodaje przyciski (`input.b`, `input.c`), a `action: null` usuwa przycisk A.
2. Dopisz ją w `js/games/index.js` i w `ASSETS` w `sw.js`.

## Publikacja

GitHub Pages: Settings → Pages → Deploy from branch `main` / root. Po każdej zmianie plików podbij wersję `CACHE` w `sw.js`.

Czcionka: Silkscreen (SIL Open Font License 1.1).
