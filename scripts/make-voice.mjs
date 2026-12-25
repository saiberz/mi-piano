// Records every sentence the app speaks with a macOS voice (default "Paulina (Enhanced)", Mexican Spanish)
// into public/voice/*.m4a, plus public/voice/index.json (sentence -> file).
// Run after changing any spoken text:  npm run voice
// Options: VOICE="Juan (Enhanced)" RATE=160 npm run voice
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { LESSONS, SONGS } from '../public/js/lessons/data.js';
import { T, PRAISE } from '../public/js/i18n.js';
import { HINTS, noteName, WHITE_C4_C5 } from '../public/js/notes.js';

const VOICE = process.env.VOICE || 'Paulina (Enhanced)';
const RATE = process.env.RATE || '160';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voice');
const key = (t) => t.replace(/\s+/g, ' ').trim(); // must match voiceKey() in public/js/voice.js

// ---- every sentence the app can say ----
const phrases = new Set();
const add = (t) => t && phrases.add(key(t));

for (const lesson of LESSONS) {
  for (const step of lesson.steps) {
    if (step.kind === 'intro') add(step.text);
    if (step.kind === 'find') for (const p of step.pool) add(T.play(typeof p === 'number' ? noteName(p) : p.label));
  }
}
for (const m of WHITE_C4_C5) add(T.play(noteName(m))); // "¿Dónde está?" practice
for (const m of WHITE_C4_C5) add(T.itIs(noteName(m))); // frog game answers
for (const s of SONGS) add(T.letsPlay(s.title));
Object.values(HINTS).forEach(add);
PRAISE.forEach(add);
[T.yourTurn, T.locked, T.done, T.newSticker, T.parrot, T.record, T.goodTry, T.frogQ, T.levelUp,
  T.stepLocked, T.songListen, T.songParts, T.songRead, T.songMagic, T.readGame,
  T.todayIntro, T.todayGo, T.todayDone, T.drumIntro, T.drumAgain, T.earHighLow, T.earNotes, T.earLow, T.earHigh,
  T.hardPart, T.hardDone, T.songDuet, T.duetCable, T.songRhythm, T.rhythmFast, T.rhythmSlow, T.fingersTip].forEach(add);

// ---- record ----
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mipiano-voice-'));
const index = {};
let made = 0;
for (const text of phrases) {
  const id = crypto.createHash('sha1').update(`${VOICE}|${RATE}|${text}`).digest('hex').slice(0, 12);
  const file = `${id}.m4a`;
  index[text] = file;
  if (fs.existsSync(path.join(OUT, file))) continue;
  const aiff = path.join(tmp, `${id}.aiff`);
  execFileSync('say', ['-v', VOICE, '-r', RATE, '-o', aiff, text]);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', '-c', '1', aiff, path.join(OUT, file)]);
  made++;
}
// remove clips that are no longer used
for (const f of fs.readdirSync(OUT)) {
  if (f.endsWith('.m4a') && !Object.values(index).includes(f)) fs.rmSync(path.join(OUT, f));
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${phrases.size} phrases, ${made} newly recorded with ${VOICE}`);
