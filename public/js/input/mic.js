// Listens to the real piano through the microphone and detects which note is playing (YIN pitch detection).
import { ac, siteIsMakingSound } from '../audio.js';
import { freqToMidi } from '../notes.js';
import { settings } from '../settings.js';
import { isSpeaking } from '../voice.js';

const FRAME = 2048;
const STABLE_FRAMES = 3; // same note this many frames in a row before it counts
const MIN_HZ = 60;
const MAX_HZ = 1600;

let stream, source, analyser, timer, buf;
let onNoteCb;
const frameListeners = new Set();

// For the mic test screen: called every frame with { rms, hz, midi }.
export function onMicFrame(fn) {
  frameListeners.add(fn);
  return () => frameListeners.delete(fn);
}

export const micActive = () => !!stream;

export async function startMic(onNote) {
  onNoteCb = onNote;
  if (stream) return;
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const c = ac();
  source = c.createMediaStreamSource(stream);
  analyser = c.createAnalyser();
  analyser.fftSize = FRAME;
  source.connect(analyser);
  buf = new Float32Array(FRAME);
  resetState();
  timer = setInterval(tick, 30);
}

export function stopMic() {
  clearInterval(timer);
  stream?.getTracks().forEach((t) => t.stop());
  source?.disconnect();
  stream = source = analyser = null;
}

let candidate = null; // note seen in recent frames
let count = 0;
let lastEmitted = null; // note already reported (still ringing)
let minRmsSinceEmit = 0;

function resetState() {
  candidate = null;
  count = 0;
  lastEmitted = null;
  minRmsSinceEmit = 0;
}

export function threshold() {
  const s = settings.get().micSensitivity; // 0..1, higher = more sensitive
  return 0.04 * (1 - s) + 0.004 * s;
}

function tick() {
  if (!analyser) return;
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < FRAME; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / FRAME);

  const speaking = isSpeaking();
  if (siteIsMakingSound() || speaking) {
    resetState();
    frameListeners.forEach((fn) => fn({ rms, hz: 0, midi: null, muted: true }));
    return;
  }

  let hz = 0;
  let midi = null;
  if (rms >= threshold()) {
    hz = yin(buf, analyser.context.sampleRate);
    if (hz > 0) {
      const exact = freqToMidi(hz);
      const rounded = Math.round(exact);
      if (Math.abs(exact - rounded) < 0.35) midi = rounded; // within ~35 cents
    }
  }
  frameListeners.forEach((fn) => fn({ rms, hz, midi }));

  if (midi === null) {
    count = 0;
    candidate = null;
    if (rms < threshold()) lastEmitted = null; // silence: the note is over
    else minRmsSinceEmit = Math.min(minRmsSinceEmit, rms);
    return;
  }
  if (midi === candidate) count++;
  else {
    candidate = midi;
    count = 1;
  }
  if (lastEmitted !== null) minRmsSinceEmit = Math.min(minRmsSinceEmit, rms);

  if (count === STABLE_FRAMES) {
    // Same note pressed again while the previous one still rings: needs a new loud attack.
    const reattack = midi === lastEmitted && rms > Math.max(threshold(), minRmsSinceEmit * 2.2);
    if (midi !== lastEmitted || reattack) {
      lastEmitted = midi;
      minRmsSinceEmit = rms;
      onNoteCb?.(midi);
    }
  }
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
