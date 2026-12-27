# Aplikacja na Androida

Capacitor pakuje te same pliki, które działają na stronie. Gry i `js/app.js` niczego o tym nie wiedzą.

| Plik | Rola |
|---|---|
| `www.mjs` | Składa `www/` z listy `ASSETS` w `sw.js` i podmienia start w `index.html` |
| `native.js` | Zapisy w pamięci aplikacji (Preferences), przycisk „wstecz”, bez service workera |
| `android/` | Projekt Gradle: ikona, ekran startowy, uprawnienia |

## Budowanie

Potrzebne: Node 24+, JDK 21 oraz Android SDK (platforma 37, build-tools 36).

    cd mobile
    npm ci
    export JAVA_HOME=~/.sdkman/candidates/java/21.0.6-tem
    export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
    npm run apk

Plik: `android/app/build/outputs/apk/debug/app-debug.apk`. Instalacja na telefonie z włączonym debugowaniem USB: `$ANDROID_HOME/platform-tools/adb install -r <plik>`.

## Przed publikacją w Google Play

- `appId` (`io.github.kamiltoszek.retroarcade`) po pierwszej publikacji jest już nie do zmiany.
- Sklep wymaga podpisanego pliku AAB (`./gradlew bundleRelease`). Klucza podpisu nie wolno wrzucać do repo.
- Każde wydanie musi mieć wyższy `versionCode` w `android/app/build.gradle`.
