// Playing a song, or part of it. The site waits until he plays the right note.
import { h, sleep, speak, bigButton } from '../ui.js';
import { createJudge } from '../input/judge.js';
import { playNote, oopsSound, successSound } from '../audio.js';
import { stopVoice } from '../voice.js';
import { T } from '../i18n.js';
import { noteName, playedText, hint } from '../notes.js';
import { prog, lyricOf } from '../settings.js';
import { createStaff } from '../staff.js';

export const BEAT = 0.5; // seconds per beat when the site plays the song
const HINT_MS = 5000; // stuck this long: say where the note lives
const GLOW_MS = 10000; // still stuck: light up the key

export function flatten(song) {
  const out = [];
  song.phrases.forEach((p, pi) =>
    p.notes.forEach((n) => {
      const [m, beats] = Array.isArray(n) ? n : [n, 1];
      out.push({ m, beats, phrase: pi });
    }));
  return out;
}

// Finger for each note, for songs that fit under one still hand (Do to Sol). null for the others.
export function fingerOf(song) {
  const FINGERS = { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 };
  return flatten(song).every((n) => FINGERS[n.m]) ? (m) => FINGERS[m] : null;
}

// The song's card: title, words and the notes of one phrase at a time.
export function songCard(stage, song, notes, { subtitle, hidden = new Set(), fingerOf, handOf }) {
  const lyric = h('p', { class: 'lyric' });
  const holder = h('div', { class: 'notation' });
  const counter = h('span', { class: 'counter' });
  const tip = h('p', { class: 'song-tip' });
  const buttons = h('div', { class: 'row' });
  let phrase = -1;
  let first = 0; // index of the phrase's first note
  let view;

  stage.replaceChildren(h('div', { class: 'card song' },
    h('div', { class: 'song-head' }, h('span', { class: 'big-emoji small' }, song.emoji), h('b', null, subtitle || song.title), counter),
    lyric, holder, tip, buttons));

  return {
    tip,
    buttons,
    counter,
    view: () => view,
    local: (k) => k - first,
    show(k) {
      if (notes[k].phrase !== phrase) {
        phrase = notes[k].phrase;
        first = notes.findIndex((n) => n.phrase === phrase);
        const items = notes.filter((n) => n.phrase === phrase);
        lyric.textContent = `${handOf ? `${handOf(phrase)} ` : ''}${lyricOf(song, phrase)}`;
        view = createStaff(items, { hidden: new Set(items.map((_, j) => j).filter((j) => hidden.has(first + j))), fingerOf });
        holder.replaceChildren(view.el);
      }
      view.setCurrent(k - first);
    },
  };
}

// The site plays notes from..to while they light up.
async function demo(card, kb, notes, from, to, signal, beat = BEAT) {
  stopVoice();
  for (let k = from; k < to; k++) {
    card.show(k);
    kb.highlight([notes[k].m]);
    playNote(notes[k].m, Math.max(0.4, notes[k].beats * beat * 1.2));
    await sleep(notes[k].beats * beat * 1000 * 0.85, signal);
    kb.highlight([]); // a gap, so repeated notes are seen as separate
    await sleep(notes[k].beats * beat * 1000 * 0.15, signal);
  }
}

export async function demoPassage(stage, kb, song, { from = 0, to, subtitle, beat } = {}, signal) {
  const notes = flatten(song);
  const card = songCard(stage, song, notes, { subtitle });
  await demo(card, kb, notes, from, to ?? notes.length, signal, beat);
  await sleep(300, signal);
}

// He plays notes from..to. Resolves with the number of mistakes.
//  help: 'glow' the next key always glows | 'hint' help only comes when he is stuck
//  hidden: indexes of notes shown as "?"
//  listen: offer to hear it first
//  fingers: show which finger to use (never checked)
//  hands: 'left' plays it an octave lower; 'alternate' changes hands every phrase
//  onRight: (index, beats) => called for each right note
//  onMistake: (index) => called for each mistake, with the note that was expected
export async function playPassage(stage, kb, song, { from = 0, to, help = 'hint', hidden = new Set(), listen = true, subtitle, fingers = false, hands, onRight, onMistake } = {}, signal) {
  const notes = flatten(song);
  const isLeft = (phrase) => hands === 'left' || (hands === 'alternate' && phrase % 2 === 0);
  const keyOf = (n) => (isLeft(n.phrase) ? n.m - 12 : n.m);
  const end = to ?? notes.length;
  const judge = createJudge(signal);
  const card = songCard(stage, song, notes, { subtitle, hidden, fingerOf: fingers && fingerOf(song), handOf: hands && ((p) => (isLeft(p) ? '👈' : '👉')) });
  let mistakes = 0;
  let misses = 0; // on the current note
  let helped = false; // he got a hint for the current note
  let demoing = false;
  let i = from;
  let timers = [];

  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  signal.addEventListener('abort', clearTimers, { once: true });

  const showHint = () => {
    helped = true;
    card.tip.textContent = `💡 ${hint(notes[i].m)}`;
    card.view().showName(card.local(i));
  };
  const showKey = () => kb.highlight([keyOf(notes[i])]);

  function show() {
    clearTimers();
    misses = 0;
    helped = false;
    card.tip.textContent = '';
    card.counter.textContent = `${i - from + 1} / ${end - from}`;
    card.show(i);
    kb.highlight([]);
    if (help === 'glow') return showKey();
    timers = [
      setTimeout(() => { showHint(); speak(hint(notes[i].m)); }, HINT_MS),
      setTimeout(showKey, GLOW_MS),
    ];
  }

  const listenBtn = listen && bigButton(`🔊 ${T.listen}`, async () => {
    if (demoing) return;
    demoing = true;
    listenBtn.disabled = true;
    clearTimers();
    card.tip.textContent = '';
    try {
      await demo(card, kb, notes, from, end, signal);
    } catch {
      return; // screen changed
    }
    demoing = false;
    listenBtn.disabled = false;
    show();
  }, 'secondary small');
  const restartBtn = bigButton('↺ Empezar', () => {
    if (demoing) return;
    i = from;
    show();
  }, 'secondary small');
  const peekBtn = hidden.size > 0 && bigButton(`👀 ${T.peek}`, () => card.view().reveal(), 'secondary small');
  card.buttons.append(...[listenBtn, peekBtn, restartBtn].filter(Boolean));

  show();
  while (i < end) {
    const { midi, ok } = await judge.next(() => [keyOf(notes[Math.min(i, end - 1)])], { paused: () => demoing });
    const n = notes[i];
    // reading practice: only first tries on notes he could see, without help.
    // Repeating the previous note isn't reading.
    const sameNote = i > from && notes[i - 1].m === n.m;
    if (help === 'hint' && !helped && !(ok && sameNote) && !card.view().isHidden(card.local(i))) prog.practiceReading(n.m, ok);
    if (ok) {
      kb.flash(midi, 'ok');
      stopVoice();
      onRight?.(i, n.beats);
      i++;
      if (i < end) show();
      continue;
    }
    mistakes++;
    misses++;
    onMistake?.(i);
    kb.flash(midi, 'bad');
    oopsSound();
    card.view().shake(card.local(i));
    if (help === 'glow') card.tip.textContent = `${playedText(midi)}, ahora va ${noteName(n.m)}`;
    else {
      showHint();
      if (misses >= 2) showKey();
    }
  }
  clearTimers();
  card.tip.textContent = '';
  kb.highlight([]);
  card.view().setCurrent(card.local(end));
  successSound();
  await sleep(900, signal);
  return mistakes;
}

// Whole song, or its first phrases, with the next key always glowing (used inside lessons).
export function playSong(stage, kb, song, { phrases, hands } = {}, signal) {
  if (!hands) speak(T.letsPlay(song.title)); // with hands, the step before explains it
  const to = phrases && flatten(song).findLastIndex((n) => n.phrase < phrases) + 1;
  return playPassage(stage, kb, song, { help: 'glow', to, hands, listen: !hands }, signal);
}
