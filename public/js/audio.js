// Sound: a small piano-like synthesizer plus "well done" and "try again" sounds (Web Audio).
import { freq } from './notes.js';

let ctx;
let master;
// Until when (performance.now() ms) the site itself makes sound; the mic ignores that time
// so it doesn't mistake the site's own notes for the child's.
let soundUntil = 0;

export function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export const siteIsMakingSound = () => performance.now() < soundUntil;

function markSound(seconds) {
  soundUntil = Math.max(soundUntil, performance.now() + seconds * 1000 + 150);
}

export function playNote(midi, dur = 0.9, delay = 0, volume = 0.35) {
  const c = ac();
  const t = c.currentTime + delay;
  const f = freq(midi);
  const out = c.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(volume, t + 0.008);
  out.gain.exponentialRampToValueAtTime(volume * 0.4, t + 0.25);
  out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(8000, f * 8), t);
  lp.frequency.exponentialRampToValueAtTime(Math.min(4000, f * 3), t + dur);
  lp.connect(out).connect(master);
  [
    ['triangle', 1, 1],
    ['sine', 2, 0.35],
    ['sine', 3, 0.12],
  ].forEach(([type, mult, g]) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    const og = c.createGain();
    og.gain.value = g;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
  markSound(delay + dur);
}

// One beat of the metronome.
export function tick(strong) {
  playNote(strong ? 96 : 91, 0.06, 0, 0.2);
}

export function successSound() {
  [72, 76, 79, 84].forEach((m, i) => playNote(m, 0.35, i * 0.08, 0.18));
}

export function oopsSound() {
  const c = ac();
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(330, t);
  o.frequency.exponentialRampToValueAtTime(200, t + 0.3);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.4);
  markSound(0.4);
}

export function fanfare() {
  [60, 64, 67, 72, 67, 72].forEach((m, i) => playNote(m, i === 5 ? 1.2 : 0.3, i * 0.15, 0.22));
}
