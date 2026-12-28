// Po każdej zmianie plików podbij wersję.
const PREFIX = 'retro-arcade-', CACHE = PREFIX + 'v33';
const ASSETS = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/sound.js', 'js/haptics.js', 'js/games/index.js', 'js/games/snake.js', 'js/games/nurt.js', 'js/games/alien.js', 'js/games/kret.js', 'js/games/latarnik.js', 'js/games/cegly.js', 'js/games/resoraki.js', 'js/games/kopanina.js', 'js/games/rubiez.js',
  'js/games/rubiez/dane.js', 'js/games/rubiez/swiat.js', 'js/games/rubiez/walka.js', 'js/games/rubiez/przekroj.js', 'js/games/rubiez/zdarzenia.js', 'js/games/rubiez/ui.js', 'js/games/rubiez/ekrany.js', 'js/px.js',
  'js/games/kregi.js', 'js/games/kregi/dane.js', 'js/games/kregi/pole.js', 'js/games/kregi/gmina.js', 'js/games/kregi/rysunki.js', 'js/games/kregi/ekrany.js',
  'js/games/strike.js', 'js/games/strike/dane.js', 'js/games/strike/mapa.js', 'js/games/strike/walka.js', 'js/games/strike/bryly.js', 'js/games/strike/rysunki.js', 'js/games/strike/retro.js',
  'js/games/glebina.js', 'js/games/glebina/morze.js', 'js/games/glebina/widoki.js',
  'js/games/wyraj.js', 'js/games/wyraj/wyspa.js', 'js/games/wyraj/sojusze.js', 'js/games/wyraj/kampania.js', 'js/games/wyraj/widok.js', 'js/games/wyraj/rysunki.js', 'js/games/wyraj/odlot.js',
  'fonts/silkscreen.woff2', 'fonts/silkscreen-ext.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
// Usuwamy tylko własne stare cache: na github.io domenę współdzielą też inne projekty.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Najpierw cache: wszystkie moduły pochodzą zawsze z tej samej wersji.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
