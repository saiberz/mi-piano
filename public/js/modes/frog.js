// "¿Qué nota es?": a frog sits on a key of a piano with no names; he says which note it is
// by tapping a name button or by playing that note on his real piano (mic / USB).
import { h, sleep, speak, topbar, bigButton, confetti, starsRow } from '../ui.js';
import { createKeyboard } from '../keyboard.js';
import { onNote } from '../input/index.js';
import { begin, expect, record } from '../log.js';
import { successSound, oopsSound, fanfare } from '../audio.js';
import { noteName, color, pc, hint, playedText } from '../notes.js';
import { prog, starsFor } from '../settings.js';
import { T, pick, PRAISE } from '../i18n.js';
import { finishButtons } from '../today.js';

const LEVELS = [
  { pcs: [0, 2, 4], label: 'Do, Re, Mi' },
  { pcs: [0, 2, 4, 5, 7], label: 'Do, Re, Mi, Fa, Sol' },
  { pcs: [0, 2, 4, 5, 7, 9, 11], label: 'todas las notas' },
];
const LOW = 60; // picture shows Do4..Mi5
const COUNT = 17;
const ROUNDS = 10;

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

export async function frogGame(root, signal) {
  let level = Math.min(prog.get().frogLevel || 0, LEVELS.length - 1);
  begin('🐸 ¿Qué nota es?');
  const stage = h('main', { class: 'stage frog-stage' });
  root.append(h('div', { class: 'screen game' }, topbar('🐸 ¿Qué nota es?'), stage));

  // start screen
  await new Promise((resolve) => {
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '🐸'),
      h('p', { class: 'say' }, 'La rana salta a una tecla. ¿Qué nota es?'),
      h('p', null, `Nivel ${level + 1}: ${LEVELS[level].label}`),
      h('p', { class: 'hint' }, 'Responde con los botones o tocando esa nota en tu piano.'),
      h('div', { class: 'row' }, bigButton('▶ ¡Jugar!', resolve, 'primary'))));
  });

  const kb = createKeyboard({ low: LOW, count: COUNT, labels: 'never' });
  kb.el.classList.add('picture');
  const question = h('p', { class: 'say' }, T.frogQ);
  const answers = h('div', { class: 'answers' });
  const info = h('div', { class: 'frog-info' });
  const dots = h('div', { class: 'dots' });
  stage.replaceChildren(h('div', { class: 'card frog-card' },
    question, h('div', { class: 'frog-kb' }, kb.el), info, answers, dots));
  speak(T.frogQ);

  let mistakes = 0;
  let prevPc = null;
  for (let r = 0; r < ROUNDS; r++) {
    dots.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => h('span', { class: i < r ? 'done' : i === r ? 'now' : '' })));
    const pcs = LEVELS[level].pcs;
    let targetPc;
    do targetPc = pick(pcs); while (pcs.length > 1 && targetPc === prevPc);
    prevPc = targetPc;
    const choices = [LOW + targetPc, LOW + 12 + targetPc].filter((m) => m < LOW + COUNT);
    const target = pick(choices);
    const keyEl = kb.el.querySelector(`[data-midi="${target}"]`);
    kb.el.querySelectorAll('.frog, .answer').forEach((e) => e.remove());
    keyEl.append(h('span', { class: 'frog' }, '🐸'));
    info.replaceChildren();

    const options = shuffle([targetPc, ...shuffle(pcs.filter((p) => p !== targetPc)).slice(0, 2)]);
    let firstTry = true;
    let resolveAnswer;
    const answered = new Promise((res) => (resolveAnswer = res));
    const buttons = options.map((p) => {
      const b = h('button', { class: 'answer-btn', style: { '--c': color(LOW + p) }, onClick: () => check(p, b) }, noteName(LOW + p));
      return b;
    });
    answers.replaceChildren(...buttons);

    expect(() => [target]);
    function check(p, btn, playedMidi) {
      record([target], playedMidi ?? LOW + p, p === targetPc);
      if (p === targetPc) {
        buttons.forEach((b) => (b.disabled = true));
        (btn || buttons[options.indexOf(p)])?.classList.add('right');
        keyEl.append(h('span', { class: 'answer', style: { '--c': color(target) } }, noteName(target)));
        successSound();
        info.replaceChildren(h('div', { class: 'feedback good' }, pick(PRAISE)));
        speak(T.itIs(noteName(target)));
        expect(null);
        resolveAnswer();
        return;
      }
      mistakes++;
      oopsSound();
      if (btn) {
        btn.classList.add('wrong', 'shake');
        btn.disabled = true;
      }
      info.replaceChildren(
        playedMidi != null && h('div', { class: 'feedback bad' }, playedText(playedMidi)),
        h('p', { class: 'hint-line' }, '💡 ' + hint(target)));
      if (firstTry) speak(hint(target));
      firstTry = false;
    }

    // answer by playing the note on the real piano
    const off = onNote(({ midi, source }) => {
      if (source === 'touch') return;
      check(pc(midi), null, midi);
    });
    signal.addEventListener('abort', off);
    await answered;
    off();
    await sleep(1500, signal);
  }

  // results
  const stars = starsFor(mistakes);
  const levelUp = mistakes <= 2 && level < LEVELS.length - 1;
  if (levelUp) level++;
  prog.setValue('frogLevel', level);
  fanfare();
  if (stars === 3) confetti();
  const praise = pick(PRAISE);
  speak([praise, levelUp && T.levelUp]);
  stage.replaceChildren(h('div', { class: 'card finish' },
    h('div', { class: 'big-emoji' }, '🐸'),
    h('p', { class: 'say' }, praise),
    starsRow(stars),
    levelUp && h('p', { class: 'say level-up' }, `${T.levelUp} Ahora: ${LEVELS[level].label}`),
    h('div', { class: 'row' },
      finishButtons([
        [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
        [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
      ]).map((b) => bigButton(...b)))));
}
