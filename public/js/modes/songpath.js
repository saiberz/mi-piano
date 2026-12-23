// Learning a song in 4 steps: listen, learn it in parts, read it, and play it with hidden notes.
import { h, sleep, speak, topbar, starsRow, bigButton } from '../ui.js';
import { songById } from '../lessons/data.js';
import { prog, starsFor } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { gameLayout } from './lesson.js';
import { finishScreen } from './finish.js';
import { demoPassage, playPassage, flatten } from './song.js';

const STEPS = [
  { emoji: '👂', title: 'Escucha', text: 'Oye la canción y mira las notas', run: listenStep },
  { emoji: '🧩', title: 'Por partes', text: 'El loro toca un pedacito y tú lo repites', run: partsStep },
  { emoji: '👀', title: 'Lee y toca', text: 'Toda la canción mirando las notas', run: readStep },
  { emoji: '🎩', title: 'Notas mágicas', text: 'Algunas notas se esconden', run: magicStep },
];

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
    }))));
}

export async function songStep(root, signal, id, num) {
  const song = songById(id);
  const n = Number(num);
  const step = STEPS[n - 1];
  if (!song || !step) return (location.hash = '#/canciones');
  if (n - 1 > prog.songSteps(id)) return (location.hash = `#/cancion/${id}`);
  const { stage, kb } = gameLayout(root, signal, `${step.emoji} ${song.title}`, `#/cancion/${id}`);

  const mistakes = await step.run(stage, kb, song, signal); // null: nothing to score
  prog.finishSongStep(id, n);
  const hadSticker = prog.stars('songs', id) > 0;
  const scored = mistakes !== null;
  if (scored) {
    prog.setStars('songs', id, starsFor(mistakes));
    prog.songPlayed(id, mistakes);
  }
  const next = STEPS[n];
  finishScreen(stage, {
    stars: scored ? starsFor(mistakes) : null,
    sticker: scored ? song.emoji : step.emoji,
    newSticker: scored && !hadSticker,
    buttons: [
      [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'secondary'],
      next
        ? [`${next.emoji} ${next.title} ➜`, () => (location.hash = `#/cancion/${id}/${n + 1}`), 'primary']
        : [`🎵 ${T.songs}`, () => (location.hash = '#/canciones'), 'primary'],
    ],
  });
}

// A card that explains the activity and waits for him to start.
function startCard(stage, emoji, text, signal) {
  return new Promise((resolve) => {
    signal.addEventListener('abort', resolve, { once: true });
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, emoji),
      h('p', { class: 'say' }, text),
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

async function readStep(stage, kb, song, signal) {
  await startCard(stage, '👀', T.songRead, signal);
  return playPassage(stage, kb, song, {}, signal);
}

async function magicStep(stage, kb, song, signal) {
  await startCard(stage, '🎩', T.songMagic, signal);
  const share = prog.songSteps(song.id) >= STEPS.length ? 0.5 : 0.25;
  const rest = flatten(song).map((_, k) => k).slice(1); // the first note is always visible
  const hidden = new Set();
  const count = Math.round(rest.length * share);
  while (hidden.size < count) hidden.add(pick(rest));
  return playPassage(stage, kb, song, { hidden, listen: false }, signal);
}
