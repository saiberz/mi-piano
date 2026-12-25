// Checks the songs and lessons: chords last as long as the notes, and every note is one the site knows.
//   node scripts/data-check.mjs
import assert from 'node:assert/strict';
import { LESSONS, SONGS, songById } from '../public/js/lessons/data.js';
import { ORDER } from '../public/js/today.js';

const beatsOf = (n) => (Array.isArray(n) ? n[1] : 1);
for (const song of SONGS) {
  assert.equal(song.chords?.length, song.phrases.length, `${song.id}: one chord line per phrase`);
  song.phrases.forEach((p, i) => {
    const notes = p.notes.reduce((a, n) => a + beatsOf(n), 0);
    const chords = song.chords[i].split(' ').reduce((a, c) => a + Number(c.split(':')[1]), 0);
    assert.equal(chords, notes, `${song.id}, phrase ${i + 1}: chords last ${chords} beats, notes ${notes}`);
    assert.ok(song.chords[i].split(' ').every((c) => /^(-|C|F|G|Am|E):[\d.]+$/.test(c)), `${song.id}, phrase ${i + 1}: unknown chord`);
    for (const n of p.notes) assert.ok((Array.isArray(n) ? n[0] : n) > 0, `${song.id}, phrase ${i + 1}: unknown note`);
  });
}
for (const l of LESSONS) for (const s of l.steps) if (s.kind === 'song') assert.ok(songById(s.song), `${l.id}: song ${s.song}`);
assert.deepEqual([...ORDER].sort(), [...LESSONS, ...SONGS].map((x) => x.id).sort(), 'today.js ORDER has every lesson and song once');
console.log(`ok   ${SONGS.length} songs, ${LESSONS.length} lessons`);
process.exit(0);
