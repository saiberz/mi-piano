// "Lee y toca": short new melodies on the staff. They are different every time, so he has to read them.
import { h, speak, starsRow, bigButton, confetti } from '../ui.js';
import { fanfare } from '../audio.js';
import { WHITE_C4_C5 } from '../notes.js';
import { prog, starsFor } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { finishButtons } from '../today.js';
import { gameLayout } from './lesson.js';
import { playPassage } from './song.js';

const LEVELS = [
  { pool: WHITE_C4_C5.slice(0, 3), label: 'Do, Re, Mi' },
  { pool: WHITE_C4_C5.slice(0, 5), label: 'Do, Re, Mi, Fa, Sol' },
  { pool: WHITE_C4_C5, label: 'todas las notas' },
];
const LENGTHS = [3, 3, 4, 5, 6]; // notes in each melody

// Mostly neighboring notes, sometimes a small jump; the last note is long.
export function randomMelody(pool, length) {
  const moves = [-1, -1, -1, 1, 1, 1, -2, 2];
  let at = Math.floor(Math.random() * pool.length);
  const out = [pool[at]];
  while (out.length < length) {
    at += pick(moves.filter((d) => pool[at + d] !== undefined));
    out.push(pool[at]);
  }
  out.push([out.pop(), 2]);
  return out;
}

export async function readGame(root, signal) {
  let level = Math.min(prog.get().readGameLevel || 0, LEVELS.length - 1);
  const { stage, kb } = gameLayout(root, signal, `📖 ${T.readTitle}`, '#/');
  await new Promise((resolve) => {
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '📖'),
      h('p', { class: 'say' }, T.readGame),
      h('p', null, `Nivel ${level + 1}: ${LEVELS[level].label}`),
      h('div', { class: 'row' }, bigButton('▶ ¡Jugar!', resolve, 'primary'))));
    speak(T.readGame);
  });

  let mistakes = 0;
  for (const [r, length] of LENGTHS.entries()) {
    const melody = { title: `Melodía ${r + 1} de ${LENGTHS.length}`, emoji: '📖', phrases: [{ lyric: '', notes: randomMelody(LEVELS[level].pool, length) }] };
    mistakes += await playPassage(stage, kb, melody, { listen: false }, signal);
  }

  const levelUp = mistakes <= 2 && level < LEVELS.length - 1;
  if (levelUp) level++;
  prog.setValue('readGameLevel', level);
  fanfare();
  if (mistakes <= 2) confetti();
  const praise = pick(PRAISE);
  speak([praise, levelUp && T.levelUp]);
  stage.replaceChildren(h('div', { class: 'card finish' },
    h('p', { class: 'say' }, praise),
    starsRow(starsFor(mistakes)),
    levelUp && h('p', { class: 'say level-up' }, `${T.levelUp} Ahora: ${LEVELS[level].label}`),
    h('div', { class: 'row' },
      finishButtons([
        [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
        [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
      ]).map((b) => bigButton(...b)))));
}
