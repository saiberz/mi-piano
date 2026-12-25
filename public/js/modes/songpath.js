// Learning a song in 4 steps: listen, learn it in parts, read it, and play it with hidden notes.
import { h, sleep, speak, topbar, starsRow, bigButton, hand } from '../ui.js';
import { songById } from '../lessons/data.js';
import { prog, settings, starsFor, lyricOf } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { gameLayout } from './lesson.js';
import { finishScreen } from './finish.js';
import { demoPassage, playPassage, flatten, fingerOf } from './song.js';
import { duetStep, rhythmStep } from './together.js';

const STEPS = [
  { emoji: '👂', title: 'Escucha', text: 'Oye la canción y mira las notas', run: listenStep },
  { emoji: '🧩', title: 'Por partes', text: 'El loro toca un pedacito y tú lo repites', run: partsStep },
  { emoji: '👀', title: 'Lee y toca', text: 'Toda la canción mirando las notas', run: readStep },
  { emoji: '🎩', title: 'Notas mágicas', text: 'Algunas notas se esconden', run: magicStep },
];

// Steps 5 and 6: playing with the tablet. They open once he can play the whole song (step 3).
const EXTRAS = [
  { emoji: '🤝', title: T.duet, text: 'Tú tocas y la tableta te acompaña', run: duetStep },
  { emoji: '🥁', title: T.rhythm, text: 'Toca siguiendo las luces', run: rhythmStep },
];
const EXTRAS_AFTER = 3;

export function songPath(root, signal, id) {
  const song = songById(id);
  if (!song) return (location.hash = '#/canciones');
  const done = prog.songSteps(id);
  root.append(h('div', { class: 'screen list' },
    topbar(`${song.emoji} ${song.title}`, '#/canciones'),
    h('div', { class: 'path-stars' }, starsRow(prog.stars('songs', id))),
    h('div', { class: 'cards' }, STEPS.map((s, i) => {
      const open = i <= done;
      return h('a', {
        class: `item ${open ? '' : 'locked'} ${i === done ? 'next-step' : ''}`,
        href: open ? `#/cancion/${id}/${i + 1}` : null,
        onClick: open ? null : () => speak(T.stepLocked),
      },
        h('span', { class: 'num' }, i + 1),
        h('span', { class: 'item-emoji' }, open ? s.emoji : '🔒'),
        h('span', { class: 'item-title' }, s.title, h('small', null, s.text)),
        i < done && h('span', { class: 'step-done' }, '✅'));
    }),
    EXTRAS.map((s, i) => {
      const n = STEPS.length + i + 1;
      const open = done >= EXTRAS_AFTER;
      return h('a', {
        class: `item extra ${open ? '' : 'locked'}`,
        href: open ? `#/cancion/${id}/${n}` : null,
        onClick: open ? null : () => speak(T.stepLocked),
      },
        h('span', { class: 'item-emoji' }, open ? s.emoji : '🔒'),
        h('span', { class: 'item-title' }, s.title, h('small', null, s.text)),
        prog.extraDone(id, n) && h('span', { class: 'step-done' }, '✅'));
    }))));
}

export async function songStep(root, signal, id, num) {
  const song = songById(id);
  const n = Number(num);
  const extra = n > STEPS.length;
  const step = [...STEPS, ...EXTRAS][n - 1];
  if (!song || !step) return (location.hash = '#/canciones');
  if ((extra ? EXTRAS_AFTER : n - 1) > prog.songSteps(id)) return (location.hash = `#/cancion/${id}`);
  const { stage, kb } = gameLayout(root, signal, `${step.emoji} ${song.title}`, `#/cancion/${id}`);

  // mistakes, null (nothing to score) or { stars, text, advice }
  const missed = []; // index of the expected note, once for each mistake
  const result = await step.run(stage, kb, song, signal, startCard, (k) => missed.push(k));
  if (extra) prog.finishExtra(id, n);
  else prog.finishSongStep(id, n);
  if (n === 6) return showRhythm(stage, id, song, result);
  const mistakes = result;
  const hadSticker = prog.stars('songs', id) > 0;
  const scored = mistakes !== null;
  if (scored) {
    prog.setStars('songs', id, starsFor(mistakes));
    prog.songPlayed(id, mistakes);
  }
  const next = STEPS[n] || EXTRAS[n - STEPS.length];
  const buttons = [
    [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'secondary'],
    next
      ? [`${next.emoji} ${next.title} ➜`, () => (location.hash = `#/cancion/${id}/${n + 1}`), 'primary']
      : [`🎵 ${T.songs}`, () => (location.hash = '#/canciones'), 'primary'],
  ];
  const part = scored ? hardPart(song, missed) : null;
  let start;
  const wantsPractice = new Promise((resolve) => (start = resolve));
  finishScreen(stage, {
    stars: scored ? starsFor(mistakes) : null,
    sticker: scored ? song.emoji : step.emoji,
    newSticker: scored && !hadSticker,
    hard: part && { lyric: lyricOf(song, part.phrase), start },
    buttons,
  });
  if (!part) return;
  await wantsPractice;
  const clean = await practicePart(stage, kb, song, part, signal);
  finishScreen(stage, { message: clean ? T.hardDone : T.goodTry, sticker: '💪', buttons });
}

const HARD_MISTAKES = 2; // one slip isn't a hard part
const HARD_ROUNDS = 3;
const SLOW_BEAT = 0.9; // seconds per beat

// The phrase with the most mistakes, or null. Phrases with the same melody count together.
export function hardPart(song, missed) {
  const notes = flatten(song);
  const parts = new Map(); // melody -> { phrase, from, to, mistakes }
  const partOf = song.phrases.map((_, phrase) => {
    const from = notes.findIndex((n) => n.phrase === phrase);
    const to = notes.findLastIndex((n) => n.phrase === phrase) + 1;
    const melody = JSON.stringify(notes.slice(from, to).map((n) => [n.m, n.beats]));
    if (!parts.has(melody)) parts.set(melody, { phrase, from, to, mistakes: 0 });
    return parts.get(melody);
  });
  for (const k of missed) partOf[notes[k].phrase].mistakes++;
  const [worst] = [...parts.values()].sort((a, b) => b.mistakes - a.mistakes);
  return worst.mistakes >= HARD_MISTAKES ? worst : null;
}

// Hears the part slowly and plays it, until it comes out without mistakes (3 times at most). True if it did.
// It doesn't change the song's stars.
async function practicePart(stage, kb, song, { from, to }, signal) {
  for (let round = 1; round <= HARD_ROUNDS; round++) {
    await demoPassage(stage, kb, song, { from, to, beat: SLOW_BEAT, subtitle: `🐢 ${T.hardListen}` }, signal);
    speak(T.yourTurn);
    const mistakes = await playPassage(stage, kb, song, { from, to, listen: false, subtitle: `💪 Vuelta ${round} de ${HARD_ROUNDS}` }, signal);
    if (mistakes === 0) return true;
  }
  return false;
}

function showRhythm(stage, id, song, { stars, text, advice }) {
  finishScreen(stage, {
    stars, text, advice, sticker: song.emoji,
    buttons: [
      [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'secondary'],
      [`🎵 ${T.songs}`, () => (location.hash = '#/canciones'), 'primary'],
    ],
  });
}

// A card that explains the activity and waits for him to start.
function startCard(stage, emoji, text, signal, ...more) {
  return new Promise((resolve) => {
    signal.addEventListener('abort', resolve, { once: true });
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, emoji),
      h('p', { class: 'say' }, text),
      more,
      h('div', { class: 'row' }, bigButton('▶ ¡Vamos!', resolve, 'primary'))));
    speak(text);
  }).then(() => signal.throwIfAborted());
}

async function listenStep(stage, kb, song, signal) {
  await startCard(stage, '👂', T.songListen, signal);
  await demoPassage(stage, kb, song, {}, signal);
  return null;
}

// What to practise, in order: each new phrase alone, then joined to the one before.
// Phrases and pairs that repeat earlier ones are skipped.
export function songParts(song) {
  const notes = flatten(song);
  const range = (a, b) => ({ from: notes.findIndex((n) => n.phrase === a), to: notes.findLastIndex((n) => n.phrase === b) + 1 });
  const seen = new Set();
  const parts = [];
  const add = (a, b) => {
    const r = range(a, b);
    const key = JSON.stringify(notes.slice(r.from, r.to).map((n) => [n.m, n.beats]));
    if (seen.has(key)) return;
    seen.add(key);
    parts.push({ ...r, joined: a !== b });
  };
  song.phrases.forEach((_, p) => {
    add(p, p);
    if (p > 0) add(p - 1, p);
  });
  return parts;
}

async function partsStep(stage, kb, song, signal) {
  const parts = songParts(song);
  let at = prog.songPart(song.id); // continue where he left off
  if (at >= parts.length) at = 0;
  await startCard(stage, '🦜', T.songParts, signal);
  for (; at < parts.length; at++) {
    const { from, to, joined } = parts[at];
    const subtitle = `${joined ? '🔗 Todo junto' : '🧩 Pedacito'} · ${at + 1} de ${parts.length}`;
    await demoPassage(stage, kb, song, { from, to, subtitle: `🦜 ${T.listenFirst}` }, signal);
    speak(T.yourTurn);
    await playPassage(stage, kb, song, { from, to, subtitle }, signal);
    prog.setSongPart(song.id, at + 1);
    if (at + 1 < parts.length) {
      stage.querySelector('.card').append(h('div', { class: 'feedback good' }, pick(PRAISE)));
      await sleep(900, signal);
    }
  }
  prog.setSongPart(song.id, 0);
  return null;
}

async function readStep(stage, kb, song, signal, _start, onMistake) {
  // Finger numbers only on songs he already finished with any finger. They are never checked.
  const fingers = settings.get().fingers && prog.stars('songs', song.id) > 0 && !!fingerOf(song);
  if (fingers) await startCard(stage, '🖐️', T.fingersTip, signal, hand([1, 2, 3, 4, 5]));
  else await startCard(stage, '👀', T.songRead, signal);
  return playPassage(stage, kb, song, { fingers, onMistake }, signal);
}

async function magicStep(stage, kb, song, signal, _start, onMistake) {
  await startCard(stage, '🎩', T.songMagic, signal);
  const share = prog.songSteps(song.id) >= STEPS.length ? 0.5 : 0.25;
  const rest = flatten(song).map((_, k) => k).slice(1); // the first note is always visible
  const hidden = new Set();
  const count = Math.round(rest.length * share);
  while (hidden.size < count) hidden.add(pick(rest));
  return playPassage(stage, kb, song, { hidden, listen: false, onMistake }, signal);
}
