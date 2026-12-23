// Measures the microphone note detector: recorded speech should give few false notes,
// and synthetic piano notes should all be heard once. Needs macOS (afconvert).
//   node scripts/mic-check.mjs
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Worker, isMainThread, workerData } from 'node:worker_threads';
import { createDetector, FRAME, TICK_MS, TUNING } from '../public/js/input/detector.js';
import { freq } from '../public/js/notes.js';

const RATE = 48000;
const THRESHOLD = 0.04 * 0.4 + 0.004 * 0.6; // default sensitivity
const VOICE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'voice');

function run(samples, tuning) {
  const det = createDetector(tuning);
  const out = [];
  const hop = Math.round((RATE * TICK_MS) / 1000);
  for (let i = 0; i + FRAME <= samples.length; i += hop) {
    const { note } = det.push(samples.subarray(i, i + FRAME), RATE, THRESHOLD);
    if (note !== null) out.push(note);
  }
  return out;
}

// Decode the clips once, several at a time.
async function decode(tmp) {
  const files = fs.readdirSync(VOICE).filter((f) => f.endsWith('.m4a'));
  const queue = [...files];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f = queue.pop(); f; f = queue.pop()) {
      await promisify(execFile)('afconvert', ['-f', 'WAVE', '-d', `LEF32@${RATE}`, '-c', '1', path.join(VOICE, f), path.join(tmp, `${f}.wav`)]);
    }
  }));
}

function loadClips(tmp) {
  return fs.readdirSync(tmp).map((f) => {
    const b = fs.readFileSync(path.join(tmp, f));
    const at = b.indexOf('data') + 8;
    return new Float32Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + Math.floor((b.length - at) / 4) * 4));
  });
}

// notes: [midi, start s, held s, loudness]
function piano(notes) {
  const end = Math.max(...notes.map(([, s, d]) => s + d)) + 0.6;
  const out = new Float32Array(Math.ceil(end * RATE));
  let seed = 1;
  for (let i = 0; i < out.length; i++) out[i] = (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 0.004;
  for (const [m, s, d, v] of notes) {
    for (let i = 0; i < (d + 0.3) * RATE; i++) {
      const t = i / RATE;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 1.8) * (t > d ? Math.exp(-(t - d) * 25) : 1);
      let x = 0;
      for (const [k, g] of [[1, 1], [2, 0.5], [3, 0.25], [4, 0.12]]) x += g * Math.sin(2 * Math.PI * freq(m) * k * t);
      const at = Math.floor(s * RATE) + i;
      if (at < out.length) out[at] += x * env * v;
    }
  }
  return out;
}

const seq = (ms, gap, held, v) => ms.map((m, i) => [m, 0.2 + i * gap, held, v]);
const scale = [55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72];
const cases = {
  'scale': seq(scale, 0.6, 0.5, 0.3),
  'scale, soft': seq(scale, 0.6, 0.5, 0.08),
  'scale, keys overlapping': seq(scale, 0.5, 0.65, 0.3),
  'scale, fast (0.25 s)': seq(scale, 0.25, 0.2, 0.3),
  'same key x6': seq([64, 64, 64, 64, 64, 64], 0.5, 0.42, 0.3),
  'same key x6, fast': seq([64, 64, 64, 64, 64, 64], 0.3, 0.22, 0.3),
  'one long note': [[60, 0.2, 2.5, 0.3]],
};

function checkSpeech(tmp, vol, tuning) {
  const clips = loadClips(tmp);
  const seconds = clips.reduce((a, c) => a + c.length, 0) / RATE;
  const n = clips.reduce((a, c) => a + run(c.map((x) => x * vol), tuning).length, 0);
  console.log(`speech x${vol}: ${n} false notes in ${seconds.toFixed(0)} s`);
}

function checkPiano(tuning) {
  for (const [name, notes] of Object.entries(cases)) {
    const want = notes.map((n) => n[0]).join(' ');
    const got = run(piano(notes), tuning).join(' ');
    console.log(`${got === want ? 'ok  ' : 'DIFF'} ${name}${got === want ? '' : `\n     want ${want}\n     got  ${got}`}`);
  }
}

// Each volume and the piano notes run in their own thread.
if (isMainThread) {
  const tuning = { ...TUNING, ...JSON.parse(process.argv[2] || '{}') };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'miccheck-'));
  await decode(tmp);
  await Promise.all([0.15, 0.4, 1, 'piano'].map((job) => new Promise((resolve, reject) => {
    new Worker(fileURLToPath(import.meta.url), { workerData: { tmp, job, tuning } }).on('error', reject).on('exit', resolve);
  })));
  fs.rmSync(tmp, { recursive: true, force: true });
} else {
  const { tmp, job, tuning } = workerData;
  if (job === 'piano') checkPiano(tuning);
  else checkSpeech(tmp, job, tuning);
}
