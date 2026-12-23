// Listens to the real piano through the microphone and detects which note is playing (YIN pitch detection).
import { ac, siteIsMakingSound } from '../audio.js';
import { settings } from '../settings.js';
import { isSpeaking } from '../voice.js';
import { createDetector, FRAME, TICK_MS } from './detector.js';

const detector = createDetector();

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
  detector.reset();
  timer = setInterval(tick, TICK_MS);
}

export function stopMic() {
  clearInterval(timer);
  stream?.getTracks().forEach((t) => t.stop());
  source?.disconnect();
  stream = source = analyser = null;
  detector.reset();
}

// Is the piano still sounding this note right now?
export const micHearing = (midi) => detector.hearing() === midi;

export function threshold() {
  const s = settings.get().micSensitivity; // 0..1, higher = more sensitive
  return 0.04 * (1 - s) + 0.004 * s;
}

function tick() {
  if (!analyser) return;
  analyser.getFloatTimeDomainData(buf);
  if (siteIsMakingSound() || isSpeaking()) {
    detector.reset();
    let sum = 0;
    for (const x of buf) sum += x * x;
    frameListeners.forEach((fn) => fn({ rms: Math.sqrt(sum / FRAME), hz: 0, midi: null, muted: true }));
    return;
  }
  const { rms, hz, midi, note } = detector.push(buf, analyser.context.sampleRate, threshold());
  frameListeners.forEach((fn) => fn({ rms, hz, midi }));
  if (note !== null) onNoteCb?.(note);
}
