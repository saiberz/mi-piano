// Decides which piano note is sounding, one short audio frame at a time. No browser APIs here,
// so it can be measured on recordings (scripts/mic-check.mjs).
import { freqToMidi } from '../notes.js';

export const FRAME = 2048;
export const TICK_MS = 30;
const MIN_HZ = 60;
const MAX_HZ = 1600;

export const TUNING = {
  stableFrames: 4, // same pitch this many frames in a row before it counts
  maxDrift: 0.2, // semitones the pitch may move in those frames: a voice slides, a piano doesn't
  settleFrames: 8, // a sound that hasn't settled by now isn't a piano key
  attack: 1.25, // how much louder than just before a new note must be
  reattack: 2.2, // same, for the same note pressed again while it still rings
  attackFrames: 5, // a key's own attack can keep growing this long: that isn't a second press
};

export function createDetector(tuning = TUNING) {
  let run; // recent frames on the same note: { midi, exact: [], peak, before }
  let levels; // loudness of the last frames
  let lastEmitted; // note already reported and still ringing
  let quietest; // lowest loudness since it was reported
  let sinceNote; // frames since it was reported
  let hearing;

  function reset() {
    run = null;
    levels = [];
    lastEmitted = null;
    quietest = 0;
    sinceNote = 0;
    hearing = null;
  }
  reset();

  // Returns { rms, hz, midi, note }. `note` is set only on the frame where a new key press is confirmed.
  function push(data, sampleRate, threshold) {
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    let hz = 0;
    let exact = 0;
    let midi = null;
    if (rms >= threshold) {
      hz = yin(data, sampleRate);
      if (hz > 0) {
        exact = freqToMidi(hz);
        const rounded = Math.round(exact);
        if (Math.abs(exact - rounded) < 0.35) midi = rounded; // within ~35 cents
      }
    }
    hearing = midi;
    sinceNote++;

    let note = null;
    if (midi === null) {
      run = null;
      if (rms < threshold) lastEmitted = null; // silence: the note is over
    } else {
      if (run?.midi !== midi) run = { midi, exact: [], peak: 0, before: levels.length ? Math.min(...levels) : 0 };
      run.exact.push(exact);
      run.peak = Math.max(run.peak, rms);
      if (midi === lastEmitted) {
        // the same key again: a clear jump in loudness
        if (sinceNote > tuning.attackFrames && rms > Math.max(threshold, quietest * tuning.reattack)) {
          note = midi;
        }
      } else if (run.exact.length >= tuning.stableFrames && run.exact.length <= tuning.settleFrames) {
        const last = run.exact.slice(-tuning.stableFrames);
        const drift = Math.max(...last) - Math.min(...last);
        if (drift <= tuning.maxDrift && run.peak >= run.before * tuning.attack) {
          note = midi;
          lastEmitted = midi;
        }
      }
    }
    if (note !== null) sinceNote = 0;
    quietest = sinceNote <= tuning.attackFrames ? rms : Math.min(quietest, rms);
    levels.push(rms);
    if (levels.length > 8) levels.shift();
    return { rms, hz, midi, note };
  }

  return { push, reset, hearing: () => hearing };
}

// YIN pitch detection: returns the frequency in Hz, or -1.
function yin(data, sampleRate, thresh = 0.15) {
  const minTau = Math.floor(sampleRate / MAX_HZ);
  const maxTau = Math.min(Math.floor(sampleRate / MIN_HZ), data.length >> 1);
  const half = data.length >> 1;
  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let s = 0;
    for (let i = 0; i < half; i++) {
      const diff = data[i] - data[i + tau];
      s += diff * diff;
    }
    d[tau] = s;
  }
  // cumulative mean normalized difference
  let running = 0;
  d[0] = 1;
  for (let tau = 1; tau <= maxTau; tau++) {
    running += d[tau];
    d[tau] = running ? (d[tau] * tau) / running : 1;
  }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (d[t] < thresh) {
      while (t + 1 <= maxTau && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) return -1;
  // parabolic interpolation for sub-sample accuracy
  const x0 = tau > 1 ? d[tau - 1] : d[tau];
  const x2 = tau < maxTau ? d[tau + 1] : d[tau];
  const denom = 2 * (2 * d[tau] - x2 - x0);
  const better = denom ? tau + (x2 - x0) / denom : tau;
  return sampleRate / better;
}
