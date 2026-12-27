// Start aplikacji mobilnej: podpina natywne funkcje, a potem uruchamia tę samą powłokę co na stronie.
const { App, Preferences } = window.Capacitor.Plugins;

// Zapisy trzymamy w pamięci aplikacji, a localStorage jest ich kopią roboczą, bo powłoka czyta go synchronicznie.
async function hydrate() {
  const { keys } = await Preferences.keys();
  const all = await Promise.all(keys.map(async key => [key, (await Preferences.get({ key })).value]));
  localStorage.clear();
  for (const [k, v] of all) if (v !== null) localStorage.setItem(k, v);
}
function mirror() {
  const { setItem, removeItem } = Storage.prototype, warn = e => console.warn('zapis natywny:', e);
  Storage.prototype.setItem = function (k, v) { setItem.call(this, k, v); if (this === localStorage) Preferences.set({ key: k, value: String(v) }).catch(warn); };
  Storage.prototype.removeItem = function (k) { removeItem.call(this, k); if (this === localStorage) Preferences.remove({ key: k }).catch(warn); };
}
try { await hydrate(); mirror(); } catch (e) { console.warn('zapisy tylko w localStorage:', e); }

// „Wstecz” działa jak Escape: zamyka instrukcję, pauzuje grę, wychodzi do menu. W menu chowa aplikację.
App.addListener('backButton', () => {
  if (location.hash.length > 1) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true }));
  else App.minimizeApp();
});

// Service worker jest zbędny: pliki są w paczce, a cache podawałby stare po aktualizacji.
if ('serviceWorker' in navigator) navigator.serviceWorker.register = () => Promise.reject(new Error('wyłączony w aplikacji'));

await import('./js/app.js');
