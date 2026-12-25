// Lesson building blocks. Each step renders into `stage`, uses keyboard `kb`,
// and resolves with the number of mistakes.
import { h, sleep, speak, noteChip, hand, bigButton } from '../ui.js';
import { createJudge } from '../input/judge.js';
import { playNote, successSound, oopsSound } from '../audio.js';
import { char, color, noteName, pc, hint, playedText } from "../notes.js";
import { prog } from "../settings.js";
import { PRAISE, TRY_AGAIN, T, pick } from '../i18n.js';
import { playSong } from './song.js';
import { songById } from '../lessons/data.js';

function target(t) {
  if (typeof t === 'number') {
    const c = char(t);
    return { notes: [t], say: noteName(t), label: noteName(t), emoji: c.emoji, color: color(t), single: true };
  }
  return { ...t, say: t.label, color: '#6c3ce0', single: false };
}

function feedback(stage, text, cls) {
  stage.querySelector('.feedback')?.remove();
  (stage.querySelector('.card') || stage).append(h('div', { class: `feedback ${cls}` }, text));
}

export async function intro(stage, kb, step, signal) {
  const playNotes = () => step.notes?.slice(0, 8).forEach((m, i) => playNote(m, 0.6, i * 0.35));
  kb.highlight(step.notes || [], { allOctaves: !!step.allOctaves });
  let next;
  const done = new Promise((r) => (next = r));
  stage.replaceChildren(
    h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, step.emoji || '🎵'),
      h('p', { class: 'say' }, step.text),
      step.fingers && hand(step.fingers),
      step.notes && !step.allOctaves && step.notes.length <= 8 && h('div', { class: 'chips' }, step.notes.map((m) => noteChip(m))),
      h('div', { class: 'row' },
        bigButton(`🔊 ${T.listen}`, () => { speak(step.text); playNotes(); }, 'secondary'),
        bigButton(`${T.ready} ➜`, () => next(), 'primary'),
      ),
    ),
  );
  speak(step.text);
  signal.addEventListener('abort', () => next(), { once: true });
  await done;
  if (signal.aborted) throw new DOMException('aborted', 'AbortError');
  kb.highlight([]);
  return 0;
}

export async function find(stage, kb, step, signal) {
  const judge = createJudge(signal);
  let mistakes = 0;
  let prev;
  const rounds = step.rounds || 6;
  for (let r = 0; r < rounds; r++) {
    let raw;
    do raw = pick(step.pool); while (step.pool.length > 1 && raw === prev);
    prev = raw;
    const t = target(raw);
    const card = h('div', { class: 'card prompt', style: { '--c': t.color } },
      h('div', { class: 'big-emoji' }, t.emoji),
      h('p', { class: 'say' }, 'Toca ', h('b', { class: 'note-word' }, t.label)),
      h('div', { class: 'dots' }, Array.from({ length: rounds }, (_, i) => h('span', { class: i < r ? 'done' : i === r ? 'now' : '' }))),
    );
    stage.replaceChildren(card);
    speak(T.play(t.say));
    const exact = t.exact && t.notes.every(kb.has); // the screen piano may not reach that key
    const allOctaves = !t.single && !exact;
    kb.highlight(step.hint ? t.notes : [], { allOctaves });
    let firstTry = true;
    for (;;) {
      const { midi, ok } = await judge.next(() => t.notes, { exact });
      if (ok) {
        kb.flash(midi, "ok");
        if (t.single && firstTry && !step.hint) {
          prog.practice(pc(t.notes[0]), true);
          kb.refreshLabels();
        }
        successSound();
        feedback(stage, pick(PRAISE), "good");
        kb.highlight([]);
        await sleep(1000, signal);
        break;
      }
      mistakes++;
      kb.flash(midi, 'bad');
      oopsSound();
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      feedback(stage, t.single ? `${playedText(midi)}, busca ${t.label}` : pick(TRY_AGAIN), "bad");
      if (t.single) {
        if (firstTry) prog.practice(pc(t.notes[0]), false);
        kb.refreshLabels();
        // landmark hint: where the note lives relative to the black keys
        card.querySelector(".hint-line")?.remove();
        card.append(h("p", { class: "hint-line" }, "💡 " + hint(t.notes[0])));
        if (firstTry) speak(hint(t.notes[0]));
      }
      firstTry = false;
      kb.highlight(t.notes, { allOctaves });
    }
  }
  return mistakes;
}

export async function simon(stage, kb, step, signal) {
  const judge = createJudge(signal);
  let mistakes = 0;
  const seq = [];
  let len = step.start || 2;
  while (len <= step.max) {
    while (seq.length < len) seq.push(pick(step.pool));
    seq.length = len;
    const title = h('p', { class: 'say' }, `🧠 ${T.listenFirst}`);
    const row = h('div', { class: 'chips' }, seq.map(() => h('span', { class: 'chip hidden' }, '?')));
    stage.replaceChildren(h('div', { class: 'card simon' }, h('div', { class: 'big-emoji' }, '🦜'), title, row));
    await sleep(600, signal);
    for (const m of seq) {
      kb.highlight([m]);
      playNote(m, 0.6);
      await sleep(650, signal);
      kb.highlight([]);
      await sleep(150, signal);
    }
    title.textContent = `👉 ${T.yourTurn}`;
    speak(T.yourTurn);
    let allRight = true;
    for (let i = 0; i < seq.length; i++) {
      const { midi, ok } = await judge.next(() => [seq[i]]);
      if (ok) {
        kb.flash(midi, 'ok');
        row.children[i].replaceWith(noteChip(seq[i], 'pop'));
      } else {
        mistakes++;
        allRight = false;
        kb.flash(midi, 'bad');
        oopsSound();
        feedback(stage, '¡Casi! Escucha otra vez', 'bad');
        await sleep(1200, signal);
        break;
      }
    }
    if (allRight) {
      successSound();
      feedback(stage, pick(PRAISE), 'good');
      await sleep(1100, signal);
      len++;
    }
  }
  return mistakes;
}

export async function song(stage, kb, step, signal) {
  return playSong(stage, kb, songById(step.song), step, signal);
}

export const STEPS = { intro, find, simon, song };
