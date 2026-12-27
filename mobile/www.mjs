// Składa www/ dla aplikacji z plików PWA. Lista plików pochodzi z ASSETS w sw.js, więc nowa gra trafia tu sama.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const here = import.meta.dirname, root = join(here, '..'), out = join(here, 'www');
const list = readFileSync(join(root, 'sw.js'), 'utf8').match(/const ASSETS = \[([^\]]*)\]/)?.[1];
if (!list) throw new Error('Nie znaleziono ASSETS w sw.js');
const files = [...list.matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './' && f !== 'manifest.webmanifest');

rmSync(out, { recursive: true, force: true });
for (const f of files) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(root, f), join(out, f)); }
cpSync(join(here, 'native.js'), join(out, 'native.js'));

let html = readFileSync(join(root, 'index.html'), 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('index.html zmienił się, brak: ' + from);
  html = html.replace(from, to);
};
swap('src="js/app.js"', 'src="native.js"');
swap('<link rel="manifest" href="manifest.webmanifest">\n', '');
swap(',viewport-fit=cover', '');                     // obudowa nie wchodzi pod paski systemu
writeFileSync(join(out, 'index.html'), html);
console.log(`www: ${files.length + 1} plików`);
