// A copy of his progress as text, to keep somewhere else and bring back if this device loses it.
import { prog, settings } from './settings.js';
import { practiceLog, restoreLog } from './log.js';
import { anotherRound } from './today.js';

const FORMAT = 1;
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export const makeBackup = () =>
  JSON.stringify({ app: 'mipiano', format: FORMAT, date: Date.now(), progress: prog.get(), settings: settings.get(), log: practiceLog() });

// The copy in a file's text, or null if it isn't one.
export function readBackup(text) {
  try {
    const b = JSON.parse(text);
    const fine = b.app === 'mipiano' && b.format === FORMAT && Number.isFinite(b.date) && prog.fits(b.progress) && isObject(b.settings)
      && isObject(b.log) && isObject(b.log.days) && isObject(b.log.notes) && Array.isArray(b.log.sessions);
    return fine ? b : null;
  } catch {
    return null;
  }
}

// Replaces everything on this device with the copy.
export function restoreBackup(b) {
  prog.restore(b.progress);
  settings.restore(b.settings);
  restoreLog(b.log);
  anotherRound(); // today's session was chosen for the old progress
}

export function summary(progress) {
  const done = (kind) => Object.values(progress[kind] || {}).filter((n) => n > 0);
  const stars = [...done('lessons'), ...done('songs')].reduce((a, b) => a + b, 0);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  return [count(done('lessons').length, 'lección', 'lecciones'), count(done('songs').length, 'canción', 'canciones'), count(stars, 'estrella', 'estrellas')].join(', ');
}
