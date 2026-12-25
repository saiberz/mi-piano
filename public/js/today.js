// "Hoy": a short session chosen for him. Something to remember, something new and a game.
import { SONGS, lessonById, songById } from './lessons/data.js';
import { prog } from './settings.js';
import { dayKey } from './log.js';
import { T } from './i18n.js';

const KEY = 'mipiano.today';

// Lessons and songs from easy to hard. Songs come right after the lesson that teaches their notes.
export const ORDER = [
  'conoce', 'do', 'doremi', 'fasol', 'corderito', 'himno', 'santos', 'lasi', 'pollitos', 'estrellita',
  'martinillo', 'navidad', 'concierto', 'manos', 'negras', 'rodolfo', 'cumple', 'elisa',
];

// anytime: needs no lesson before. The others need Do, Re, Mi.
const GAMES = [
  { href: '#/practica', emoji: '🧩', title: '¿Dónde está?' },
  { href: '#/leer', emoji: '📖', title: T.readTitle },
  { href: '#/rana', emoji: '🐸', title: '¿Qué nota es?' },
  { href: '#/simon', emoji: '🦜', title: T.simon, anytime: true },
  { href: '#/tambor', emoji: '🥁', title: T.drumTitle, anytime: true },
  { href: '#/oido', emoji: '👂', title: T.earTitle, anytime: true },
];

function nextNew() {
  for (const id of ORDER) {
    const lesson = lessonById(id);
    if (lesson) {
      if (!prog.stars('lessons', id)) return { kind: T.somethingNew, href: `#/leccion/${id}`, emoji: lesson.emoji, title: lesson.title };
      continue;
    }
    const song = songById(id);
    const step = prog.songSteps(id) + 1;
    if (step <= 4) return { kind: T.somethingNew, song: id, href: `#/cancion/${id}/${step}`, emoji: song.emoji, title: song.title };
  }
  // he knows everything: play one with the tablet
  const song = SONGS[new Date().getDate() % SONGS.length];
  return { kind: T.duet, song: song.id, href: `#/cancion/${song.id}/5`, emoji: song.emoji, title: song.title };
}

function plan() {
  const fresh = nextNew();
  const due = songById(prog.dueSong());
  const games = prog.stars('lessons', 'doremi') ? GAMES : GAMES.filter((g) => g.anytime);
  const day = Math.floor(Date.now() / 86400000);
  return [
    due && due.id !== fresh.song && { kind: T.toRemember, href: `#/cancion/${due.id}/3`, emoji: due.emoji, title: due.title },
    fresh,
    { kind: T.aGame, ...games[day % games.length] },
  ].filter(Boolean);
}

function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
  return state;
}

// Today's session: { date, items: [{ kind, href, emoji, title }], done }. A new one each day.
// A saved session can have a song that the site no longer has: then it's chosen again.
const stillThere = ({ href }) => {
  const [, song] = /^#\/cancion\/([\w-]+)/.exec(href) || [];
  return !song || !!songById(song);
};

export function today() {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(KEY));
  } catch { /* start again */ }
  return state?.date === dayKey() && state.items.every(stillThere) ? state : save({ date: dayKey(), items: plan(), done: 0 });
}

export const anotherRound = () => save({ date: dayKey(), items: plan(), done: 0 });

// Buttons for the end of an activity: if it was today's, the main one goes on with the session.
export function finishButtons(buttons) {
  const state = today();
  const i = state.items.findIndex((x) => x.href === location.hash);
  if (i < 0 || i > state.done) return buttons;
  if (i === state.done) save({ ...state, done: state.done + 1 });
  const [again, fn] = buttons[0];
  return [[again, fn, 'secondary'], [`${T.goOn} ➜`, () => (location.hash = '#/hoy'), 'primary']];
}
