// Spoken instructions: pre-recorded clips (Paulina voice, made on the Mac by scripts/make-voice.mjs).
// voice/index.json maps each sentence to its audio file. Sentences without a clip are silent:
// the tablet's built-in robotic voice is never used.

let index = null;
const loading = fetch('voice/index.json')
  .then((r) => (r.ok ? r.json() : {}))
  .then((j) => (index = j))
  .catch(() => (index = {}));

export const voiceKey = (text) => text.replace(/\s+/g, ' ').trim();

let current = null; // HTMLAudioElement playing now
let queue = [];
let token = 0;

export const isSpeaking = () => !!current;

export function stopVoice() {
  token++;
  queue = [];
  if (current) {
    current.pause();
    current = null;
  }
}

// Speak one sentence or a list of sentences, one after another.
export async function say(texts) {
  stopVoice();
  const my = token;
  await loading;
  if (my !== token) return;
  queue = [texts].flat().filter(Boolean).map(voiceKey);
  playNext(my);
}

function playNext(my) {
  if (my !== token) return;
  const text = queue.shift();
  if (text === undefined) {
    current = null;
    return;
  }
  const file = index?.[text];
  if (!file) {
    console.warn('No voice clip for:', text);
    return playNext(my);
  }
  const audio = new Audio(`voice/${file}`);
  current = audio;
  const next = () => {
    if (current === audio) current = null;
    setTimeout(() => playNext(my), 120);
  };
  audio.onended = next;
  audio.onerror = next;
  audio.play().catch(next);
}
