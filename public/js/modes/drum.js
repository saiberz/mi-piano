// "El tambor": hears a short rhythm and repeats it on any key, with any finger, as fast or slow as he likes.
import { h, sleep, speak, bigButton } from '../ui.js';
import { onNote } from '../input/index.js';
import { playNote, successSound } from '../audio.js';
import { recordTry } from '../log.js';
import { stopVoice } from '../voice.js';
import { prog, starsFor } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { RHYTHMS, compareRhythm } from '../rhythm.js';
import { gameLayout } from './lesson.js';
import { finishScreen } from './finish.js';

const BEAT_MS = 650;
const ROUNDS = 6;
const TRIES = 3; // then the next rhythm comes anyway
const TOGETHER_MS = 90; // keys this close in time are one hit
const STOPPED_MS = 3000; // no more hits for this long: he finished

// Waits for his hits. Resolves with their times.
function listenToHits(count, onHit, signal) {
  return new Promise((resolve, reject) => {
    const times = [];
    let timer;
    const stop = () => {
      off();
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    };
    const finish = () => {
      stop();
      resolve(times);
    };
    const onAbort = () => {
      stop();
      reject(new DOMException('aborted', 'AbortError'));
    };
    const off = onNote(() => {
      const t = performance.now();
      if (t - (times.at(-1) ?? -Infinity) < TOGETHER_MS) return;
      times.push(t);
      onHit(times.length - 1);
      clearTimeout(timer);
      if (times.length === count) finish();
      else timer = setTimeout(finish, STOPPED_MS);
    });
    signal.addEventListener('abort', onAbort);
  });
}

export async function drumGame(root, signal) {
  const level = Math.min(prog.get().drumLevel || 0, RHYTHMS.length - 1);
  const { stage } = gameLayout(root, signal, `🥁 ${T.drumTitle}`, '#/');
  await new Promise((resolve) => {
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '🥁'),
      h('p', { class: 'say' }, T.drumIntro),
      h('p', null, `Nivel ${level + 1} de ${RHYTHMS.length}`),
      h('div', { class: 'row' }, bigButton('▶ ¡Jugar!', resolve, 'primary'))));
    speak(T.drumIntro);
  });

  stopVoice(); // so it doesn't cover the first rhythm

  let mistakes = 0;
  let previous;
  for (let round = 0; round < ROUNDS; round++) {
    const beats = pick(RHYTHMS[level].filter((r) => r !== previous));
    previous = beats;
    const blocks = beats.map((b) => h('span', { class: 'drum-block', 'data-beats': b, style: { flexGrow: b } }, '🥁'));
    const title = h('p', { class: 'say' });
    const note = h('p', { class: 'song-tip' });
    const card = h('div', { class: 'card drum' },
      title, h('div', { class: 'drum-row' }, blocks), note,
      h('div', { class: 'dots' }, Array.from({ length: ROUNDS }, (_, i) => h('span', { class: i < round ? 'done' : i === round ? 'now' : '' }))));
    stage.replaceChildren(card);

    for (let tries = 1; tries <= TRIES; tries++) {
      title.textContent = `👂 ${T.listenFirst}`;
      await sleep(600, signal);
      blocks.forEach((b) => (b.className = 'drum-block'));
      for (const [i, b] of blocks.entries()) {
        b.classList.add('on');
        playNote(60, 0.3);
        await sleep(beats[i] * BEAT_MS - 80, signal);
        b.classList.remove('on');
        await sleep(80, signal);
      }

      title.textContent = `👉 ${T.drumTurn}`;
      const hits = listenToHits(beats.length, (i) => blocks[i].classList.add('on'), signal);
      card.dataset.turn = tries; // his turn (scripts/ui-check.mjs waits for this)
      const times = await hits;
      delete card.dataset.turn;

      const right = compareRhythm(beats, times);
      const all = times.length === beats.length && right.every(Boolean);
      recordTry(all);
      await sleep(300, signal);
      blocks.forEach((b, i) => b.classList.add(all || right[i] ? 'good' : i < beats.length - 1 ? 'bad' : 'on'));
      if (all) {
        successSound();
        note.textContent = pick(PRAISE);
        await sleep(1300, signal);
        break;
      }
      mistakes++;
      note.textContent = times.length < beats.length ? `Son ${beats.length} golpes. ¡Otra vez!` : T.drumAgain;
      speak(tries < TRIES ? T.drumAgain : T.goodTry);
      await sleep(2200, signal);
      note.textContent = '';
    }
  }

  const levelUp = mistakes <= 2 && level < RHYTHMS.length - 1;
  if (levelUp) prog.setValue('drumLevel', level + 1);
  finishScreen(stage, {
    stars: starsFor(mistakes),
    message: levelUp ? T.levelUp : T.done,
    sticker: '🥁',
    buttons: [
      [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
      [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
    ],
  });
}
