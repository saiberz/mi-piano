// USB keyboard (Web MIDI). On Android: USB-OTG cable from the tablet to the keyboard.
let access;
let onNoteCb;

export const midiActive = () => !!access;

export function midiDeviceNames() {
  return access ? [...access.inputs.values()].map((i) => i.name) : [];
}

function attach() {
  for (const input of access.inputs.values()) {
    input.onmidimessage = (e) => {
      const [status, note, velocity] = e.data;
      if ((status & 0xf0) === 0x90 && velocity > 0) onNoteCb?.(note);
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
