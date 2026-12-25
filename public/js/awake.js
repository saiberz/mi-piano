// Keeps the screen on while he practises. On the real piano he doesn't touch the tablet,
// so without this the screen goes dark in the middle of a song.
import { onNote } from './input/index.js';

const IDLE_MS = 5 * 60 * 1000; // nothing played or touched for this long: let the screen sleep

let lock = null;
let asking = false;
let last = 0;

async function stayAwake() {
  last = Date.now();
  if (lock || asking || document.hidden || !navigator.wakeLock) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => (lock = null));
  } catch { /* low battery or not allowed */ }
  asking = false;
}

export function keepScreenOn() {
  onNote(stayAwake);
  window.addEventListener('pointerdown', stayAwake, { capture: true });
  // the browser lets go of the screen when the page is hidden
  document.addEventListener('visibilitychange', () => !document.hidden && Date.now() - last < IDLE_MS && stayAwake());
  setInterval(() => Date.now() - last > IDLE_MS && lock?.release(), 30000);
}
