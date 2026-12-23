// Guided song: the next key glows and the song waits until he plays the right note.
import { h, sleep, speak, noteChip, bigButton } from '../ui.js';
import { createJudge } from '../input/judge.js';
import { playNote, oopsSound, successSound } from '../audio.js';
import { T } from '../i18n.js';
import { noteName, playedText } from '../notes.js';

const BEAT = 0.5; // seconds per beat when the site plays the song

export function flatten(song) {
  const out = [];
  song.phrases.forEach((p, pi) =>
    p.notes.forEach((n) => {
      const [m, beats] = Array.isArray(n) ? n : [n, 1];
      out.push({ m, beats, phrase: pi });
    }));
  return out;
}

export async function playSong(stage, kb, song, signal) {
  const notes = flatten(song);
  const judge = createJudge(signal);
  let mistakes = 0;
  let demoing = false;
  let i = 0;

  const lyric = h('p', { class: 'lyric' });
  const row = h('div', { class: 'chips song-row' });
  const counter = h('span', { class: 'counter' });
  const tip = h('p', { class: 'song-tip' });

  async function demo() {
    if (demoing) return;
    demoing = true;
    listenBtn.disabled = true;
    try {
      let phrase = -1;
      for (const [k, n] of notes.entries()) {
        if (n.phrase !== phrase) {
          phrase = n.phrase;
          renderPhrase(phrase, k);
        }
        markCurrent(k);
        kb.highlight([n.m]);
        playNote(n.m, Math.max(0.4, n.beats * BEAT * 1.2));
        await sleep(n.beats * BEAT * 1000, signal);
      }
    } catch { /* screen changed */ }
    demoing = false;
    listenBtn.disabled = false;
    if (!signal.aborted) show();
  }

  const listenBtn = bigButton(`🔊 ${T.listen}`, demo, 'secondary small');
  const restartBtn = bigButton('↺ Empezar', () => { i = 0; show(); }, 'secondary small');

  stage.replaceChildren(
    h('div', { class: 'card song' },
      h('div', { class: 'song-head' }, h('span', { class: 'big-emoji small' }, song.emoji), h('b', null, song.title), counter),
      lyric,
      row,
      tip,
      h('div', { class: 'row' }, listenBtn, restartBtn),
    ),
  );

  function renderPhrase(pi, startIndex) {
    lyric.textContent = song.phrases[pi].lyric;
    row.replaceChildren(
      ...notes.map((n, k) => ({ n, k })).filter(({ n }) => n.phrase === pi).map(({ n, k }) => {
        const chip = noteChip(n.m, k < startIndex ? 'done' : '');
        chip.dataset.k = k;
        return chip;
      }),
    );
  }

  function markCurrent(k) {
    row.querySelectorAll('.chip').forEach((c) => {
      const ck = Number(c.dataset.k);
      c.classList.toggle('current', ck === k);
      c.classList.toggle('done', ck < k);
    });
  }

  function show() {
    const n = notes[i];
    renderPhrase(n.phrase, i);
    markCurrent(i);
    kb.highlight([n.m]);
    counter.textContent = `${i + 1} / ${notes.length}`;
  }

  show();
  speak(T.letsPlay(song.title));

  while (i < notes.length) {
    const { midi, ok } = await judge.next(() => [notes[i].m], { paused: () => demoing });
    const n = notes[i];
    if (ok) {
      kb.flash(midi, 'ok');
      tip.textContent = '';
      i++;
      if (i < notes.length) show();
    } else {
      mistakes++;
      kb.flash(midi, 'bad');
      oopsSound();
      tip.textContent = `${playedText(midi)}, ahora va ${noteName(n.m)}`;
      const cur = row.querySelector('.chip.current');
      cur?.classList.remove('shake');
      void cur?.offsetWidth;
      cur?.classList.add('shake');
    }
  }
  kb.highlight([]);
  markCurrent(notes.length);
  successSound();
  await sleep(900, signal);
  return mistakes;
}
