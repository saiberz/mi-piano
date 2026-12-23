// Mi Piano: hash router + startup.
import { menu, lessonsList, songsList, stickers, settingsScreen } from './screens.js';
import { micTest } from './modes/mictest.js';
import { lessonScreen } from './modes/lesson.js';
import { songPath, songStep } from './modes/songpath.js';
import { freePlay, simonGame, practice } from './modes/play.js';
import { syncInputs } from './input/index.js';
import { ac } from './audio.js';
import { stopVoice } from './voice.js';
import { frogGame } from './modes/frog.js';
import { readGame } from './modes/read.js';
import { cheatsheet } from './cheatsheet.js';

const routes = [
  [/^#?\/?$/, menu],
  [/^#\/lecciones$/, lessonsList],
  [/^#\/leccion\/([\w-]+)$/, lessonScreen],
  [/^#\/canciones$/, songsList],
  [/^#\/cancion\/([\w-]+)$/, songPath],
  [/^#\/cancion\/([\w-]+)\/([1-4])$/, songStep],
  [/^#\/hoja$/, cheatsheet],
  [/^#\/libre$/, freePlay],
  [/^#\/simon$/, simonGame],
  [/^#\/practica$/, practice],
  [/^#\/rana$/, frogGame],
  [/^#\/leer$/, readGame],
  [/^#\/stickers$/, stickers],
  [/^#\/ajustes$/, settingsScreen],
  [/^#\/mic$/, micTest],
];

const app = document.getElementById('app');
let ctrl;

function render() {
  ctrl?.abort();
  ctrl = new AbortController();
  stopVoice();
  app.replaceChildren();
  const hash = location.hash || '#/';
  for (const [re, screen] of routes) {
    const m = hash.match(re);
    if (!m) continue;
    Promise.resolve(screen(app, ctrl.signal, ...m.slice(1))).catch((e) => {
      if (e?.name !== 'AbortError') console.error(e);
    });
    window.scrollTo(0, 0);
    return;
  }
  location.hash = '#/';
}

window.addEventListener('hashchange', render);
render();

// Browsers only allow audio/mic after a tap: unlock on the first touch.
window.addEventListener('pointerdown', () => { ac(); syncInputs(); }, { once: true, capture: true });

if ('serviceWorker' in navigator && window.isSecureContext && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
