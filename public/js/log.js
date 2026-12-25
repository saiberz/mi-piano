// Practice log: which note was expected and which one he played. Kept only on this device.
// The adult page (#/avance) reads it, and scripts/ui-check.mjs uses expecting() to know what to play.
import { onNote } from './input/index.js';

const KEY = 'mipiano.log';
const MAX_SESSIONS = 30;
const MAX_NOTES = 400; // per session
const MAX_DAYS = 60;
const MAX_TRIES = 40; // per note; then old tries weigh half, so the page shows how he plays lately
const PAUSE_MS = 30000; // a longer gap between notes is a break, not practice

const EMPTY = () => ({ days: {}, notes: {}, sessions: [] });
let data = load();
let title = '';
let session = null; // created with the first note of an activity
let current = null; // what he should play now: { id, notes }
let lastNote = 0;
let saving = null;

function load() {
  try {
    return { ...EMPTY(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return EMPTY();
  }
}

function save() {
  clearTimeout(saving);
  saving = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* storage full or missing: the game goes on */ }
}
const saveSoon = () => (saving ??= setTimeout(save, 1000));
globalThis.addEventListener?.('pagehide', () => saving && save());

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const practiceLog = () => data;

export function clearLog() {
  restoreLog(EMPTY());
}

export function restoreLog(saved) {
  data = { ...EMPTY(), ...saved };
  session = null;
  save();
}

// A new activity starts on screen.
export function begin(name) {
  title = name;
  session = null;
  current = null;
}

// getNotes: () => accepted notes, or null when nothing is expected.
let nextId = 0;
export function expect(getNotes) {
  current = getNotes ? { id: ++nextId, get notes() { return getNotes(); } } : null;
}
export const expecting = () => current;

function openSession() {
  if (session) return;
  session = { t: Date.now(), title, notes: [] };
  data.sessions.push(session);
  data.sessions.splice(0, data.sessions.length - MAX_SESSIONS);
}

// For games that aren't about finding a key (rhythm, ear): only how many came out right.
export function recordTry(ok) {
  openSession();
  session.tries ??= { right: 0, wrong: 0 };
  session.tries[ok ? 'right' : 'wrong']++;
  saveSoon();
}

// midi null: he didn't play it in time.
export function record(targets, midi, ok) {
  openSession();
  const wanted = targets.length === 1 ? targets[0] : null; // null: any of a group, like "a white key"
  if (session.notes.length < MAX_NOTES) session.notes.push([wanted, midi, ok ? 1 : 0]);
  if (wanted !== null && midi !== null) {
    const n = (data.notes[wanted] ??= { tries: 0, wrong: 0, as: {} });
    n.tries++;
    if (!ok) {
      n.wrong++;
      n.as[midi] = (n.as[midi] || 0) + 1;
    }
    if (n.tries > MAX_TRIES) {
      n.tries /= 2;
      n.wrong /= 2;
      for (const k in n.as) n.as[k] /= 2;
    }
  }
  saveSoon();
}

// Practice time of the day: the time between notes, without the breaks.
onNote(() => {
  const now = Date.now();
  const day = (data.days[dayKey()] ??= { ms: 0, notes: 0 });
  if (now - lastNote < PAUSE_MS) day.ms += now - lastNote;
  day.notes++;
  lastNote = now;
  const old = Object.keys(data.days).sort().slice(0, -MAX_DAYS);
  old.forEach((k) => delete data.days[k]);
  saveSoon();
});
