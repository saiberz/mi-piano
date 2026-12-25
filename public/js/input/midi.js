// USB keyboard (Web MIDI). On Android: USB-OTG cable from the tablet to the keyboard.
let access;
let onNoteCb;

const BOUNCE_MS = 60; // worn contacts can send one press twice
const lastPress = new Map();

export const midiActive = () => !!access;

export function midiDeviceNames() {
  return access ? [...access.inputs.values()].map((i) => i.name) : [];
}

// Real USB pianos plugged in. (Some systems list virtual ports that aren't one.)
export function pianoNames() {
  return access ? [...access.inputs.values()].filter((i) => i.state === 'connected' && !/through|virtual|iac/i.test(i.name || '')).map((i) => i.name || 'Piano USB') : [];
}
export const midiConnected = () => pianoNames().length > 0;

function attach() {
  for (const input of access.inputs.values()) {
    input.onmidimessage = (e) => {
      const [status, note, velocity] = e.data;
      if ((status & 0xf0) !== 0x90 || velocity === 0) return;
      const now = performance.now();
      const bounce = now - (lastPress.get(note) ?? -Infinity) < BOUNCE_MS;
      lastPress.set(note, now);
      if (!bounce) onNoteCb?.(note);
    };
  }
}

export async function startMidi(onNote) {
  onNoteCb = onNote;
  if (access) return;
  if (!navigator.requestMIDIAccess) throw new Error('Este navegador no tiene MIDI');
  access = await navigator.requestMIDIAccess();
  attach();
  access.onstatechange = () => {
    attach();
    window.dispatchEvent(new Event('inputs-changed'));
  };
}

export function stopMidi() {
  if (!access) return;
  for (const input of access.inputs.values()) input.onmidimessage = null;
  access.onstatechange = null;
  access = null;
}
