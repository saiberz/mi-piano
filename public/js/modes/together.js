// Playing with the tablet: "A dúo" (it follows him) and "Con ritmo" (a steady beat he follows).
import { h, speak, bigButton } from '../ui.js';
import { onNote, matches } from '../input/index.js';
import { micActive } from '../input/mic.js';
import { midiConnected } from '../input/midi.js';
import { playNote, tick } from '../audio.js';
import { expect, record } from '../log.js';
import { T } from '../i18n.js';
import { BEAT, flatten, playPassage, songCard } from './song.js';

const CHORDS = { C: [48, 52, 55], F: [48, 53, 57], G: [47, 50, 55], Am: [45, 48, 52], E: [47, 52, 56] };
const CHORD_VOLUME = 0.13;
const MIC_DELAY_MS = 130; // the mic needs this long to recognize a note

// The song's chords: [{ at, beats, notes }], in beats from the start.
export function chordList(song) {
  let at = 0;
  return song.chords.flatMap((line) => line.split(' ').map((part) => {
    const [name, beats] = part.split(':');
    const chord = { at, beats: Number(beats), notes: name === '-' ? [] : CHORDS[name] };
    at += chord.beats;
    return chord;
  }));
}

// Beats from the start of the song to each note.
function startsOf(notes) {
  let at = 0;
  return notes.map((n) => (at += n.beats) - n.beats);
}

function playChord(chord, secondsPerBeat, delay = 0) {
  for (const m of chord.notes) playNote(m, Math.min(3, chord.beats * secondsPerBeat * 1.1), delay, CHORD_VOLUME);
}

// Only the mic listens to the piano: the tablet must be quiet, or it would hear itself.
const mustBeQuiet = () => micActive() && !midiConnected();

export async function duetStep(stage, kb, song, signal, startCard, onMistake) {
  await startCard(stage, '🤝', mustBeQuiet() ? T.duetCable : T.songDuet, signal);
  const starts = startsOf(flatten(song));
  const chords = chordList(song);
  return playPassage(stage, kb, song, {
    listen: false,
    onMistake,
    onRight(k, beats) {
      for (const c of chords) if (c.at >= starts[k] && c.at < starts[k] + beats) playChord(c, BEAT, (c.at - starts[k]) * BEAT);
    },
  }, signal);
}

const SPEEDS = [
  { label: '🐢 Despacio', beatMs: 1000, glow: true },
  { label: '🐇 Normal', beatMs: 700, glow: false },
];

function chooseSpeed(stage, signal) {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true });
    stage.replaceChildren(h('div', { class: 'card intro' },
      h('div', { class: 'big-emoji' }, '🥁'),
      h('p', { class: 'say' }, T.songRhythm),
      h('div', { class: 'row' }, SPEEDS.map((s, i) => bigButton(s.label, () => resolve(s), i ? 'secondary' : 'primary')))));
    speak(T.songRhythm);
  });
}

// The song doesn't wait for him. Resolves with { stars, text }.
export async function rhythmStep(stage, kb, song, signal) {
  const { beatMs, glow } = await chooseSpeed(stage, signal);
  const notes = flatten(song);
  const starts = startsOf(notes);
  const length = starts.at(-1) + notes.at(-1).beats;
  const { meter = 4, pulse = 1, pickup = 0 } = song;
  const chords = chordList(song);
  const quiet = mustBeQuiet();
  const offsets = notes.map(() => null); // how late (or early, if negative) he played each note, in beats
  const window = Math.min(0.6, 500 / beatMs);

  const card = songCard(stage, song, notes, {});
  const lights = h('div', { class: 'beat-lights' }, Array.from({ length: meter }, () => h('span')));
  card.buttons.append(lights);
  card.tip.textContent = `🥁 ${T.listenFirst}`;
  card.show(0);

  const t0 = performance.now() + 400 + meter * pulse * beatMs; // one bar to get ready
  const beatNow = () => (performance.now() - t0) / beatMs;

  // Which note is it time for? The mark moves to the next one a little early, so he can get ready.
  let shown = -1;
  let expected = -1;
  let nextPulse = -meter;
  let nextChord = 0;

  const off = onNote(({ midi, source }) => {
    const at = beatNow() - (source === 'mic' ? MIC_DELAY_MS / beatMs : 0);
    if (at < -window) return; // still getting ready
    let best = -1;
    notes.forEach((n, k) => {
      const away = Math.abs(at - starts[k]);
      if (offsets[k] === null && away <= window && matches(midi, [n.m]) && (best < 0 || away < Math.abs(at - starts[best]))) best = k;
    });
    if (best >= 0) {
      offsets[best] = at - starts[best];
      kb.flash(midi, 'ok');
      record([notes[best].m], midi, true);
    } else {
      kb.flash(midi, 'bad'); // no sound and no stop: the song goes on
      record([notes[Math.max(0, expected)].m], midi, false);
    }
  });

  await new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      const now = beatNow();
      while (now >= nextPulse * pulse) {
        const light = ((((nextPulse - pickup / pulse) % meter) + meter) % meter);
        [...lights.children].forEach((el, i) => el.classList.toggle('on', i === light));
        if (nextPulse < 0 || !quiet) tick(light === 0);
        if (nextPulse === 0) card.tip.textContent = '';
        nextPulse++;
      }
      if (!quiet) {
        while (nextChord < chords.length && now >= chords[nextChord].at) playChord(chords[nextChord++], beatMs / 1000);
      }
      const early = (k) => Math.min(0.4, k ? notes[k - 1].beats * 0.4 : 0.4);
      while (shown + 1 < notes.length && now >= starts[shown + 1] - early(shown + 1)) {
        shown++;
        card.show(shown);
        if (glow) kb.highlight([notes[shown].m]);
      }
      while (expected + 1 < notes.length && now >= starts[expected + 1]) {
        const { m } = notes[++expected];
        expect(() => [m]);
      }
      if (now > length) finish(resolve);
    }, 20);
    const finish = (then) => {
      clearInterval(timer);
      off();
      expect(null);
      kb.highlight([]);
      then();
    };
    signal.addEventListener('abort', () => finish(() => reject(new DOMException('aborted', 'AbortError'))), { once: true });
    if (signal.aborted) finish(() => reject(new DOMException('aborted', 'AbortError')));
  });

  notes.forEach((n, k) => offsets[k] === null && record([n.m], null, false));
  const played = offsets.filter((x) => x !== null);
  const share = played.length / notes.length;
  const mean = played.reduce((a, x) => a + x, 0) / (played.length || 1);
  const advice = played.length < 4 ? '' : mean < -0.18 ? T.rhythmFast : mean > 0.18 ? T.rhythmSlow : '';
  return {
    stars: share >= 0.8 ? 3 : share >= 0.5 ? 2 : 1,
    text: `Tocaste ${played.length} de ${notes.length} notas con el ritmo.`,
    advice,
  };
}
