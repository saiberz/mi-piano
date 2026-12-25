// Free play and the endless "Simón dice" game.
import { h, sleep, speak, noteChip, bigButton, confetti } from '../ui.js';
import { onNote } from '../input/index.js';
import { createJudge } from '../input/judge.js';
import { playNote, successSound, oopsSound } from '../audio.js';
import { char, color, noteName, isBlack, WHITE_C4_C5 } from '../notes.js';
import { prog, MASTERED } from "../settings.js";
import { T, pick, PRAISE } from '../i18n.js';
import { gameLayout } from './lesson.js';
import { finishButtons } from '../today.js';

export function freePlay(root, signal) {
  const { stage, kb } = gameLayout(root, signal, `🎹 ${T.freePlay}`, '#/');
  root.querySelector('.kb-wrap').classList.add('big');
  const big = h('div', { class: 'free-note' }, h('span', { class: 'big-emoji' }, '🎵'), h('b', null, '¡Toca lo que quieras!'));
  const trail = h('div', { class: 'chips trail' });
  stage.replaceChildren(h('div', { class: 'card free' }, big, trail));
  const off = onNote(({ midi }) => {
    const c = char(midi);
    big.replaceChildren(
      h('span', { class: 'big-emoji' }, isBlack(midi) ? '🎶' : c.emoji),
      h('b', { style: { color: color(midi) } }, isBlack(midi) ? 'Tecla negra' : noteName(midi)),
    );
    trail.append(noteChip(midi, 'pop'));
    while (trail.children.length > 12) trail.firstChild.remove();
  });
  signal.addEventListener('abort', off);
}

export async function simonGame(root, signal) {
  const { stage, kb } = gameLayout(root, signal, `🧠 ${T.simon}`, '#/');
  let pool;
  await new Promise((resolve) => {
    stage.replaceChildren(
      h('div', { class: 'card intro' },
        h('div', { class: 'big-emoji' }, '🦜'),
        h('p', { class: 'say' }, 'El loro toca notas. ¡Repítelas! Cada vez son más.'),
        h('p', null, `Tu récord: ${prog.get().simonBest || 0}`),
        h('div', { class: 'row' },
          bigButton('🙂 Fácil (Do a Sol)', () => { pool = WHITE_C4_C5.slice(0, 5); resolve(); }, 'primary'),
          bigButton('😎 Difícil (Do a Do)', () => { pool = WHITE_C4_C5; resolve(); }, 'secondary'),
        ),
      ),
    );
    speak(T.parrot);
  });

  const judge = createJudge(signal);
  const seq = [];
  for (;;) {
    seq.push(pick(pool));
    const title = h('p', { class: 'say' }, `🧠 ${T.listenFirst}`);
    const score = h('p', null, `Notas: ${seq.length}`);
    const row = h('div', { class: 'chips' }, seq.map(() => h('span', { class: 'chip hidden' }, '?')));
    stage.replaceChildren(h('div', { class: 'card simon' }, h('div', { class: 'big-emoji' }, '🦜'), title, score, row));
    await sleep(700, signal);
    for (const m of seq) {
      kb.highlight([m]);
      playNote(m, 0.55);
      await sleep(600, signal);
      kb.highlight([]);
      await sleep(140, signal);
    }
    title.textContent = `👉 ${T.yourTurn}`;
    for (let i = 0; i < seq.length; i++) {
      const { midi, ok } = await judge.next(() => [seq[i]]);
      if (ok) {
        kb.flash(midi, 'ok');
        row.children[i].replaceWith(noteChip(seq[i], 'pop'));
        continue;
      }
      // game over
      kb.flash(midi, 'bad');
      oopsSound();
      const reached = seq.length - 1;
      const record = prog.setSimonBest(reached);
      if (record) confetti();
      const msg = record ? `¡Nuevo récord! ${reached} notas` : `¡Llegaste a ${reached} notas!`;
      speak(record ? T.record : T.goodTry);
      await new Promise(() => {
        stage.replaceChildren(
          h('div', { class: 'card finish' },
            h('div', { class: 'big-emoji' }, record ? '🏆' : '🦜'),
            h('p', { class: 'say' }, msg),
            h('p', null, 'Era: ', seq.map((m) => noteChip(m))),
            h('div', { class: 'row' },
              finishButtons([
                [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
                [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
              ]).map((b) => bigButton(...b)),
            ),
          ),
        );
      });
    }
    successSound();
    stage.querySelector('.card').append(h('div', { class: 'feedback good' }, pick(PRAISE)));
    await sleep(1000, signal);
  }
}

// "¿Dónde está?": practise finding notes from memory. Shows which notes he already knows by heart.
export async function practice(root, signal) {
  const { stage, kb } = gameLayout(root, signal, '🧩 ¿Dónde está?', '#/');
  const { find } = await import('./steps.js');
  const map = () => h('div', { class: 'chips' }, WHITE_C4_C5.slice(0, 7).map((m) => {
    const n = prog.mastery(m % 12);
    return h('span', { class: 'mastery' }, noteChip(m), h('small', null, n >= MASTERED ? '⭐ ¡La sé!' : `${Math.min(n, MASTERED)}/${MASTERED}`));
  }));
  await new Promise((resolve) => {
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '🧩'),
      h('p', { class: 'say' }, 'Cuando aprendes una nota, su nombre se esconde del piano. ¡Aprende todas!'),
      map(),
      h('div', { class: 'row' }, bigButton('▶ ¡Jugar!', resolve, 'primary'))));
  });
  const mistakes = await find(stage, kb, { pool: WHITE_C4_C5.slice(0, 7), rounds: 10 }, signal);
  successSound();
  if (mistakes <= 1) confetti();
  stage.replaceChildren(h('div', { class: 'card finish' },
    h('p', { class: 'say' }, mistakes === 0 ? '¡Perfecto!' : `${pick(PRAISE)} ¡Cada vez lo haces mejor!`),
    map(),
    h('div', { class: 'row' },
      finishButtons([
        [`↺ ${T.again}`, () => window.dispatchEvent(new Event('hashchange')), 'primary'],
        [`🏠 ${T.menu}`, () => (location.hash = '#/'), 'secondary'],
      ]).map((b) => bigButton(...b)))));
}
