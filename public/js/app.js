// Mi Piano: hash router + startup.
import { menu, lessonsList, songsList, stickers, settingsScreen, adultsOnly } from './screens.js';
import { T } from './i18n.js';
import { micTest } from './modes/mictest.js';
import { cableTest } from './modes/cabletest.js';
import { backupScreen } from './modes/backup.js';
import { lessonScreen } from './modes/lesson.js';
import { songPath, songStep } from './modes/songpath.js';
import { freePlay, simonGame, practice } from './modes/play.js';
import { syncInputs } from './input/index.js';
import { ac } from './audio.js';
import { stopVoice } from './voice.js';
import { frogGame } from './modes/frog.js';
import { readGame } from './modes/read.js';
import { drumGame } from './modes/drum.js';
import { earGame } from './modes/ear.js';
import { cheatsheet } from './cheatsheet.js';
import { todayScreen } from './modes/today.js';
import { progressScreen } from './modes/progress.js';
import { begin } from './log.js';
import { keepScreenOn } from './awake.js';
import { saveForOffline } from './offline.js';

const routes = [
  [/^#?\/?$/, menu],
  [/^#\/hoy$/, todayScreen],
  [/^#\/lecciones$/, lessonsList],
  [/^#\/leccion\/([\w-]+)$/, lessonScreen],
  [/^#\/canciones$/, songsList],
  [/^#\/cancion\/([\w-]+)$/, songPath],
  [/^#\/cancion\/([\w-]+)\/([1-6])$/, songStep],
  [/^#\/hoja$/, cheatsheet],
  [/^#\/libre$/, freePlay],
  [/^#\/simon$/, simonGame],
  [/^#\/practica$/, practice],
  [/^#\/rana$/, frogGame],
  [/^#\/leer$/, readGame],
  [/^#\/tambor$/, drumGame],
  [/^#\/oido$/, earGame],
  [/^#\/stickers$/, stickers],
  [/^#\/ajustes$/, adultsOnly(T.settings, settingsScreen)],
  [/^#\/avance$/, adultsOnly('Su avance', progressScreen)],
  [/^#\/copia$/, adultsOnly('Copia de su progreso', backupScreen)],
  [/^#\/mic$/, micTest],
  [/^#\/cable$/, cableTest],
];

const app = document.getElementById('app');
let ctrl;

function render() {
  ctrl?.abort();
  ctrl = new AbortController();
  stopVoice();
  begin('');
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

keepScreenOn();

if ('serviceWorker' in navigator && window.isSecureContext && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').then(saveForOffline).catch(() => {});
}
