// Decides whether what he played is the right note, forgiving accidents:
//  - two keys pressed together count as right if one of them is right
//  - playing the same note twice by accident is ignored, unless that note comes next anyway
import { onNote, matches } from './index.js';
import { micHearing } from './mic.js';
import { pc } from '../notes.js';
import { expect, record } from '../log.js';

const TOGETHER_MS = 120; // keys this close in time were pressed together
const MIC_WRONG_MS = 180; // the mic must still hear a wrong note after this long
const DOUBLE_MS = 400; // the same note again this soon is an accident

// One judge per activity. next() waits for an answer and gives { midi, ok }.
export function createJudge(signal) {
  let last = null; // previous answer: { midi, ok, t }

  // getTargets: () => accepted notes, asked on every key press. paused: () => true while playing doesn't count.
  // exact: that very key, except for the mic, which often hears another octave.
  function next(getTargets, { paused, exact = false } = {}) {
    return new Promise((resolve, reject) => {
      let pending = null; // a wrong note, waiting in case the right one was pressed with it
      expect(getTargets);
      const stop = () => {
        expect(null);
        off();
        clearTimeout(pending);
        signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        stop();
        reject(new DOMException('aborted', 'AbortError'));
      };
      const answer = (midi, ok, t) => {
        record(getTargets(), midi, ok);
        stop();
        last = { midi, ok, t };
        resolve({ midi, ok });
      };
      const off = onNote(({ midi, source }) => {
        if (paused?.()) return;
        const t = performance.now();
        const since = last ? t - last.t : Infinity;
        if (last?.ok && since < TOGETHER_MS) return;
        if (matches(midi, getTargets(), exact && source !== 'mic')) return answer(midi, true, t);
        if (last && pc(midi) === pc(last.midi) && since < DOUBLE_MS) return;
        if (pending) return;
        pending = setTimeout(() => {
          pending = null;
          if (paused?.() || (source === 'mic' && !micHearing(midi))) return;
          answer(midi, false, t);
        }, source === 'mic' ? MIC_WRONG_MS : TOGETHER_MS);
      });
      signal.addEventListener('abort', onAbort);
      if (signal.aborted) onAbort();
    });
  }

  return { next };
}
