// One "a note was played" event bus for every input: screen taps, microphone, USB MIDI.
import { pc } from '../notes.js';
import { settings } from '../settings.js';
import { startMic, stopMic, micActive } from './mic.js';
import { startMidi, stopMidi, midiActive } from './midi.js';

const listeners = new Set();

export function onNote(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function emit(midi, source) {
  for (const fn of [...listeners]) fn({ midi, source });
}

// Does the played note count as one of the targets?
export function matches(midi, targets) {
  if (settings.get().exactOctave) return targets.includes(midi);
  return targets.some((t) => pc(t) === pc(midi));
}

// Resolves with the next played note; rejects with AbortError when the screen changes.
export function nextNote(signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('aborted', 'AbortError'));
    const off = onNote((e) => {
      off();
      resolve(e);
    });
    signal.addEventListener(
      'abort',
      () => {
        off();
        reject(new DOMException('aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

export const inputStatus = { mic: '', midi: '' };

// Start or stop mic/MIDI according to settings. Call it from a tap (browsers need a gesture for audio).
export async function syncInputs() {
  const s = settings.get();
  if (s.mic && !micActive()) {
    try {
      await startMic((m) => emit(m, 'mic'));
      inputStatus.mic = 'ok';
    } catch (e) {
      console.warn('mic', e);
      inputStatus.mic = e.name === 'NotAllowedError' ? 'denied' : 'error';
      inputStatus.micError = `${e.name}: ${e.message}`;
    }
  } else if (!s.mic && micActive()) {
    stopMic();
    inputStatus.mic = '';
  }
  if (s.midi && !midiActive()) {
    try {
      await startMidi((m) => emit(m, 'midi'));
      inputStatus.midi = 'ok';
    } catch (e) {
      console.warn('midi', e);
      inputStatus.midi = 'error';
    }
  } else if (!s.midi && midiActive()) {
    stopMidi();
    inputStatus.midi = '';
  }
  window.dispatchEvent(new Event('inputs-changed'));
}
