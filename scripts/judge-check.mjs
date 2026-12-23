// Checks how accidental key presses are judged.   node scripts/judge-check.mjs
import assert from 'node:assert/strict';
import { emit } from '../public/js/input/index.js';
import { createJudge } from '../public/js/input/judge.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [DO, RE, MI, FA] = [60, 62, 64, 65];

// Plays `presses` ([time ms, midi]) against `song`; returns the mistakes and how far he got.
async function play(song, presses, source = 'midi') {
  const ctrl = new AbortController();
  const judge = createJudge(ctrl.signal);
  let i = 0;
  let mistakes = 0;
  const listening = (async () => {
    while (i < song.length) (await judge.next(() => [song[i]])).ok ? i++ : mistakes++;
  })().catch(() => {});
  let now = 0;
  for (const [t, m] of presses) {
    await wait(t - now);
    now = t;
    emit(m, source);
  }
  await wait(250);
  ctrl.abort();
  await listening;
  return `${i} right, ${mistakes} wrong`;
}

// Run one after another: they share one note bus.
const cases = [
  ['right + neighbor together', [MI, RE], [[0, MI], [30, FA], [600, RE]], '2 right, 0 wrong'],
  ['neighbor + right together', [MI, RE], [[0, FA], [30, MI], [600, RE]], '2 right, 0 wrong'],
  ['two wrong keys together', [MI], [[0, FA], [30, RE], [600, MI]], '1 right, 1 wrong'],
  ['right note doubled', [MI, RE], [[0, MI], [250, MI], [700, RE]], '2 right, 0 wrong'],
  ['wrong note doubled', [MI], [[0, FA], [250, FA], [700, MI]], '1 right, 1 wrong'],
  ['song repeats a note, fast', [MI, MI, MI], [[0, MI], [250, MI], [500, MI]], '3 right, 0 wrong'],
  ['one press of a repeated note', [MI, MI], [[0, MI]], '1 right, 0 wrong'],
  ['one wrong note', [MI], [[0, DO], [600, MI]], '1 right, 1 wrong'],
  ['mic: wrong note that vanishes', [MI], [[0, FA], [600, MI]], '1 right, 0 wrong', 'mic'],
];
for (const [name, song, presses, want, source] of cases) {
  assert.equal(await play(song, presses, source), want, name);
  console.log('ok  ', name);
}
