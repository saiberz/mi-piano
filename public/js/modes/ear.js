// "¿Qué suena?": recognizes sounds by ear. First high or low, then which of two notes, then which of three.
// He answers with the buttons or on his piano.
import { h, sleep, speak, bigButton } from '../ui.js';
import { onNote } from '../input/index.js';
import { playNote, successSound, oopsSound } from '../audio.js';
import { expect, recordTry } from '../log.js';
import { stopVoice } from '../voice.js';
import { noteName, color, pc } from '../notes.js';
import { prog, starsFor } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { gameLayout } from './lesson.js';
import { finishScreen } from './finish.js';

const ROUNDS = 8;
const DO = 60;
const DOUBLE_MS = 400; // the same answer again this soon is an accident

// An answer: { label, color, say, notes } (one of notes sounds) and is: does this piano key mean it?
const note = (m) => ({ label: noteName(m), color: color(m), say: T.itIs(noteName(m)), notes: [m], is: (k) => pc(k) === pc(m) });
const LEVELS = [
  {
    text: T.earHighLow,
    answers: [
      { label: '🐘 Grave', color: '#4361ee', say: T.earLow, notes: [43, 45, 47, 48], is: (k) => k < DO },
      { label: '🐦 Agudo', color: '#f59e0b', say: T.earHigh, notes: [84, 86, 88, 91], is: (k) => k >= DO },
    ],
  },
  { text: T.earNotes, first: DO, answers: [note(60), note(67)] },
  { text: T.earNotes, first: DO, answers: [note(60), note(64), note(67)] },
];

export async function earGame(root, signal) {
  const levelNumber = Math.min(prog.get().earLevel || 0, LEVELS.length - 1);
  const level = LEVELS[levelNumber];
  const { stage, kb } = gameLayout(root, signal, `👂 ${T.earTitle}`, '#/');
  await new Promise((resolve) => {
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '👂'),
      h('p', { class: 'say' }, level.text),
      h('p', null, `Nivel ${levelNumber + 1} de ${LEVELS.length}`),
      h('div', { class: 'row' }, bigButton('▶ ¡Jugar!', resolve, 'primary'))));
    speak(level.text);
  });

  stopVoice(); // so it doesn't cover the first sound

  let mistakes = 0;
  let repeated = 0;
  let before;
  for (let round = 0; round < ROUNDS; round++) {
    // the same answer at most twice in a row
    const right = pick(level.answers.filter((a) => a !== before || repeated < 2));
    repeated = right === before ? repeated + 1 : 1;
    before = right;
    const sound = pick(right.notes);

    let playing = false;
    async function play() {
      if (playing) return;
      playing = true;
      again.disabled = true;
      if (level.first) {
        title.textContent = `👂 Este es ${noteName(level.first)}…`;
        playNote(level.first, 0.8);
        await sleep(1100, signal);
      }
      title.textContent = level.first ? '👂 ¿Y este?' : '👂 ¿Grave o agudo?';
      playNote(sound, 1.2);
      await sleep(700, signal);
      playing = false;
      again.disabled = false;
    }

    const title = h('p', { class: 'say' });
    const again = bigButton(`🔊 ${T.again}`, () => play().catch(() => {}), 'secondary small');
    const info = h('div', { class: 'frog-info' });
    let answered;
    const done = new Promise((resolve) => (answered = resolve));
    let misses = 0;
    let over = false;
    let last = { answer: null, t: 0 };
    const buttons = level.answers.map((a) =>
      h('button', { class: 'answer-btn', style: { '--c': a.color }, onClick: () => check(a) }, a.label));

    function check(answer) {
      const t = performance.now();
      if (over || playing || (answer === last.answer && t - last.t < DOUBLE_MS)) return;
      last = { answer, t };
      recordTry(answer === right);
      if (answer === right) {
        over = true;
        return answered();
      }
      mistakes++;
      misses++;
      oopsSound();
      info.replaceChildren(h('div', { class: 'feedback bad' }, T.earAgain));
      if (misses >= 2) buttons[level.answers.indexOf(right)].classList.add('right'); // shows him the answer
      sleep(700, signal).then(() => over || play()).catch(() => {}); // left the game
    }

    stage.replaceChildren(h('div', { class: 'card ear' },
      title, h('div', { class: 'answers' }, buttons), info, h('div', { class: 'row' }, again),
      h('div', { class: 'dots' }, Array.from({ length: ROUNDS }, (_, i) => h('span', { class: i < round ? 'done' : i === round ? 'now' : '' })))));
    await play();

    const off = onNote(({ midi, source }) => {
      if (!level.first && source === 'mic') return; // the mic often hears another octave: use the buttons
      const answer = level.answers.find((a) => a.is(midi));
      if (answer) check(answer);
    });
    signal.addEventListener('abort', off, { once: true });
    expect(() => [sound]);
    await done;
    off();
    expect(null);

    buttons.forEach((b) => (b.disabled = true));
    buttons[level.answers.indexOf(right)].classList.add('right');
    if (level.first) kb.highlight([sound]);
    successSound();
    info.replaceChildren(h('div', { class: 'feedback good' }, pick(PRAISE)));
    speak(right.say);
    await sleep(1700, signal);
    kb.highlight([]);
  }

  const levelUp = mistakes <= 1 && levelNumber < LEVELS.length - 1;
  if (levelUp) prog.setValue('earLevel', levelNumber + 1);
  finishScreen(stage, {
    stars: starsFor(mistakes),
    message: levelUp ? T.levelUp : T.done,
    sticker: '👂',
    buttons: [
      [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
      [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
    ],
  });
}
