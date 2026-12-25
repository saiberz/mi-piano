// Settings and progress, saved in the browser (localStorage).
import { songById } from './lessons/data.js';

const SKEY = 'mipiano.settings';
const PKEY = 'mipiano.progress';

const DEFAULTS = {
  name: '',
  lowNote: 45, // lowest key of the real keyboard (45 = La2). 35 keys from La2 end at Sol5.
  keyCount: 35,
  labels: "auto", // note names on screen keys: "auto" (fade as he learns) | "always" | "never"
  notation: 'auto', // written notes: "auto" (names, then colors, fade as he learns) | "color"
  fingers: true, // finger numbers on easy songs he already knows; never judged
  voice: true,
  mic: false,
  midi: false,
  exactOctave: false, // false: any Do counts as Do (better for mic and toy keyboards)
  micSensitivity: 0.6,
  words: {}, // song id -> words typed by the family, one line per phrase (only on this device)
};

function load(key, fallback) {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') };
  } catch {
    return { ...fallback };
  }
}

let current = load(SKEY, DEFAULTS);

export const settings = {
  get: () => current,
  set(patch) {
    current = { ...current, ...patch };
    localStorage.setItem(SKEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent('settings-changed', { detail: current }));
  },
  // From a copy: only values of the right type. The microphone and cable depend on the device, so they stay.
  restore(saved) {
    const patch = {};
    for (const [k, v] of Object.entries(DEFAULTS)) {
      if (k !== 'mic' && k !== 'midi' && saved[k] != null && typeof saved[k] === typeof v) patch[k] = saved[k];
    }
    this.set(patch);
  },
};

// A phrase's words: the family's own if they typed them, or the song's.
export const lyricOf = (song, i) => current.words[song.id]?.split('\n')[i]?.trim() || song.phrases[i].lyric;

const NO_PROGRESS = () => ({ lessons: {}, songs: {}, simonBest: 0, mastery: {}, songPath: {}, songPart: {}, songExtra: {}, reading: {}, songReview: {} });
let progress = load(PKEY, NO_PROGRESS());
const saveProgress = () => localStorage.setItem(PKEY, JSON.stringify(progress));

// Correct answers in a row (roughly) per note name; at MASTERED the screen label hides.
export const MASTERED = 8;

// Written notes: right answers needed to hide a note's name, then its color.
const READ_LEVELS = [0, 15, 35];

// Days before a finished song is suggested again; longer each time he still remembers it.
const REVIEW_DAYS = [2, 5, 14];
const DAY = 24 * 60 * 60 * 1000;
// How overdue a song is, in ms (negative: not yet). Songs finished before this existed are due.
const overdue = (id, now) => {
  const r = progress.songReview[id];
  return r ? now - r.last - REVIEW_DAYS[r.box] * DAY : now;
};

export const prog = {
  get: () => progress,
  stars: (kind, id) => progress[kind]?.[id] || 0,
  setStars(kind, id, stars) {
    progress[kind] = progress[kind] || {};
    progress[kind][id] = Math.max(progress[kind][id] || 0, stars);
    localStorage.setItem(PKEY, JSON.stringify(progress));
  },
  setSimonBest(n) {
    if (n > (progress.simonBest || 0)) {
      progress.simonBest = n;
      localStorage.setItem(PKEY, JSON.stringify(progress));
      return true;
    }
    return false;
  },
  setValue(k, v) {
    progress[k] = v;
    saveProgress();
  },
  // Steps of a song's path already finished (0-4). A song he had already played has every step open.
  songSteps: (id) => Math.max(progress.songPath[id] || 0, progress.songs[id] ? 3 : 0),
  finishSongStep(id, n) {
    progress.songPath[id] = Math.max(progress.songPath[id] || 0, n);
    saveProgress();
  },
  // The finished song that most needs a review, or null.
  dueSong(now = Date.now()) {
    const due = Object.keys(progress.songs).filter((id) => songById(id) && progress.songs[id] > 0 && overdue(id, now) >= 0);
    return due.sort((a, b) => overdue(b, now) - overdue(a, now))[0] || null;
  },
  songPlayed(id, mistakes, now = Date.now()) {
    const r = progress.songReview[id];
    let box = r?.box || 0;
    if (mistakes > 6) box = 0;
    else if (r && overdue(id, now) >= 0) box = Math.min(box + 1, REVIEW_DAYS.length - 1);
    progress.songReview[id] = { last: now, box };
    saveProgress();
  },
  // Playing together (steps 5 and 6): extras, they don't unlock anything.
  extraDone: (id, n) => !!progress.songExtra[id]?.[n],
  finishExtra(id, n) {
    (progress.songExtra[id] ??= {})[n] = true;
    saveProgress();
  },
  songPart: (id) => progress.songPart[id] || 0,
  setSongPart(id, n) {
    progress.songPart[id] = n;
    saveProgress();
  },
  // 0: color and name, 1: only color, 2: black note
  readLevel(midi) {
    const n = progress.reading[midi]?.n || 0;
    return n >= READ_LEVELS[2] ? 2 : n >= READ_LEVELS[1] ? 1 : 0;
  },
  // Two mistakes in a row on a note bring back its color or name.
  practiceReading(midi, ok) {
    const r = progress.reading[midi] || { n: 0, misses: 0 };
    if (ok) {
      r.n = Math.min(r.n + 1, READ_LEVELS[2] + 4);
      r.misses = 0;
    } else if (++r.misses >= 2) {
      r.n = READ_LEVELS[Math.max(0, this.readLevel(midi) - 1)];
      r.misses = 0;
    }
    progress.reading[midi] = r;
    saveProgress();
  },
  mastery: (pcNum) => progress.mastery?.[pcNum] || 0,
  // ok=true: one more correct answer; ok=false: a mistake on this note brings its label back.
  practice(pcNum, ok) {
    progress.mastery = progress.mastery || {};
    const n = progress.mastery[pcNum] || 0;
    progress.mastery[pcNum] = ok ? Math.min(n + 1, MASTERED + 4) : Math.max(0, Math.min(n, MASTERED) - 3);
    saveProgress();
  },
  // Could this be saved progress? Every part it has must be of the right type.
  fits: (p) => !!p && typeof p === 'object' && !Array.isArray(p)
    && Object.entries(NO_PROGRESS()).every(([k, v]) => p[k] === undefined || (p[k] !== null && typeof p[k] === typeof v && !Array.isArray(p[k]))),
  restore(saved) {
    progress = { ...NO_PROGRESS(), ...saved };
    saveProgress();
  },
  reset() {
    progress = NO_PROGRESS();
    localStorage.setItem(PKEY, JSON.stringify(progress));
  },
};

export function starsFor(mistakes) {
  if (mistakes <= 2) return 3;
  if (mistakes <= 6) return 2;
  return 1;
}
