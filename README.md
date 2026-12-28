# Retro Arcade (PWA)

Zbiór małych gier retro w jednej kieszonkowej konsolce. Statyczne pliki, zero builda, działa offline.

- **Snake**: klasyczny wąż, trzy prędkości, ze ścianami lub bez.
- **Nurt**: nocny spływ ślizgaczem. Energia zasila reflektor, więc im jej mniej, tym mniej widać. Zbieraj lilie, strzelaj do kłód i min, omijaj wiry, przebijaj lodowe tamy.
- **Alien Attack**: obcy krążą w formacjach i kradną ogniwa bazy. Zestrzel złodzieja i złap ogniwo, zanim spadnie. Koniec, gdy stracisz wszystkie pięć.
- **Kret**: uciekaj w głąb przed falą powodzi i zbieraj kryształy. Deszcz, podziemne jeziora i lawa płyną wykopanymi tunelami. Podpora odcina tunel i na chwilę wstrzymuje falę, a woda gasi lawę.
- **Latarnik**: snopem światła nadajesz statkom kurs, a one trzymają go także po zgaszeniu. Przeprowadź je między skałami, dalej same wpłyną do portu. Piratów kieruj na skały.
- **Cegły**: odbijaj piłkę, rozbij mur i łap bonusy. Bomby wysadzają sąsiednie cegły.
- **Resoraki**: wyścig albo drift czterech zabawkowych aut na trzech torach, a opony zostawiają ślady do końca zawodów. W wyścigu liczy się kolejność na mecie, a w drifcie punkty za jazdę bokiem: długa seria je mnoży, a pobocze i klocek kasują. Dwa pierwsze miejsca dają awans, trzecie i czwarte zabiera szansę. A to gaz, lewo i prawo skręca, a dwa szybkie tąpnięcia w gaz włączają turbo.
- **Kopanina**: mecz na orliku z bandami, bez autów. A strzela (dłużej to mocniej), drugi przycisk podaje, a po strzale można podkręcić piłkę. Remis rozstrzyga złoty gol.
- **Rubież**: kosmiczny handlarz z kredytem na karku. Handluj, przyjmuj zlecenia, zbieraj załogę i broń się w walce z aktywną pauzą: widzisz oba statki od środka, gasisz pożary i wysyłasz ludzi na abordaż. Kolonie rosną od twoich dostaw, a zaniedbane podupadają. Cel: spłacić dług, zbudować ośrodki i pokonać Króla Wraków. Gra zapisuje się w każdym porcie, a zapis można skopiować na inne urządzenie. Plany: [roadmapa](docs/rubiez/roadmapa.md).
- **Kręgi**: taktyka turowa. Obcy sieją się w zbożu, a gminy broni czworo ochotników. Kryj się za osłonami, zachodź z boku, czuwaj, urządzaj zasadzki w łanie i uważaj na ogień, bo idzie po polu. Co noc wybierasz, której wsi pomóc: każda daje coś innego, a mgła, deszcz, susza i pełnia zmieniają bitwę; polegli nie wracają. Z awansem wybierasz talent, a ciężka rana zostawia bliznę. Cel: zebrać trop i zabić siewcę w mateczniku. Gra zapisuje się po każdym ruchu.
- **Tactical Strike**: drużynowa strzelanka z góry, 4 na 4 z botami. Atakujący podkładają ładunek w A albo B, obrońcy pilnują celów i rozbrajają. Stój, żeby strzelać celnie, słuchaj kroków za ścianą i zachodź rywali od tyłu, bo widzą tylko przed sobą. Za wygrane i trafienia kupujesz broń, kamizelkę i granaty. Po śmierci przejmujesz kolegę. Mecz do 5 rund, zapis między rundami. Grafika do wyboru, także w pauzie: retro, dzień albo noc.
- **Głębina**: symulator okrętu podwodnego. Namierz konwój peryskopem, wyceluj z wyprzedzeniem i traf torpedą, a potem zejdź pod warstwę i ujdź bombom. Mapa i przekrój morza pokazują, gdzie eskorta cię słyszy i jak głęboko toną bomby. Szybka jazda hałasuje i zjada prąd, a zbyt duża głębokość gniecie kadłub. Kolejne patrole trwają w dzień, o zmierzchu i w nocy. Między nimi wybierasz naprawę, torpedy albo ulepszenie, a gra się zapisuje.
- **Wyraj**: strategia czasu rzeczywistego. Jako Perun, Mokosz, Weles albo Swaróg dzielisz ludzi między badania, kuźnię i modły, a wolni się mnożą. Zakładaj grody, wchodź w kolejne epoki, wysyłaj wojsko i zdobądź pięć wysp. Przed każdą decydujesz, ilu ludzi wyląduje, a ilu poczeka w zaświatach na następne. Na dalszych wyspach czeka kilku rywali naraz: możesz zawrzeć z jednym sojusz, ale Weles lubi zdradzać. Kamienny krąg, bogata ruda i święty gaj przyspieszają w grodzie jedną z prac. Zimą ludzi prawie nie przybywa, a modły dają cud.

## Uruchomienie

    python3 -m http.server 8000

i otwórz http://localhost:8000 (moduły JS nie działają z `file://`).

## Sterowanie

Joystick (albo krzyżak, do wyboru osobno w każdej grze) i przycisk A, albo palec na ekranie. Układ zależy od gry: Snake ma same kierunki, Alien Attack, Cegły i Resoraki tylko lewo/prawo, a Kopanina dodatkowe przyciski. Strony przycisków i joysticka można zamienić. Każda gra ma krótką instrukcję z obrazkami (przycisk na ekranie startowym i w pauzie). Klawiatura: strzałki/WASD, spacja (akcja), X i C (dodatkowe przyciski), P (pauza), M (dźwięk), Esc (pauza, potem menu).

Wibracje włącza się i wyłącza w menu oraz na ekranie startu i pauzy. Działają na Androidzie. Safari na iPhonie nie udostępnia ich stronom, więc przełącznik jest tam ukryty.

## Aplikacja na Androida

Te same gry w paczce APK. Budowanie: [mobile/README.md](mobile/README.md).

## Nowa gra

Architektura, kontrakt gry, lista kroków i sposób testowania są w [AGENTS.md](AGENTS.md).

## Publikacja

GitHub Pages: Settings → Pages → Deploy from branch `main` / root. Po każdej zmianie plików podbij wersję `CACHE` w `sw.js`.

Czcionka: Silkscreen (SIL Open Font License 1.1).
