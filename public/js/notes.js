// Notes: MIDI numbers <-> solfège names (Do Re Mi...), colors and characters.
// Middle C (Do central) = MIDI 60.

export const NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const BLACK = new Set([1, 3, 6, 8, 10]);

export const pc = (m) => ((m % 12) + 12) % 12;
export const isBlack = (m) => BLACK.has(pc(m));
export const noteName = (m) => NAMES[pc(m)];
export const octave = (m) => Math.floor(m / 12) - 1;
export const freq = (m) => 440 * 2 ** ((m - 69) / 12);
export const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);

// One color per white note (same as the stickers you can print for the real keys).
export const COLORS = {
  0: '#ff4d4d', // Do: rojo
  2: '#ff9f1c', // Re: naranja
  4: '#ffd60a', // Mi: amarillo
  5: '#3cc85a', // Fa: verde
  7: '#25b9e8', // Sol: celeste
  9: '#4361ee', // La: azul
  11: '#a259ff', // Si: morado
};

// One friendly character per note: its name starts with the note's sound.
export const CHARS = {
  0: { emoji: '🍩', name: 'Dona' },
  2: { emoji: '🎁', name: 'Regalo' },
  4: { emoji: '🐒', name: 'Mico' },
  5: { emoji: '👻', name: 'Fantasma' },
  7: { emoji: '☀️', name: 'Sol' },
  9: { emoji: '🦎', name: 'Lagartija' },
  11: { emoji: '🧜‍♀️', name: 'Sirena' },
};

export const color = (m) => (isBlack(m) ? '#2b2b3a' : COLORS[pc(m)]);
export const char = (m) => CHARS[pc(m)] || { emoji: '⬛', name: noteName(m) };

// Handy constants
export const G3 = 55, A3 = 57, B3 = 59;
export const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, Gs4 = 68, A4 = 69, B4 = 71, C5 = 72, D5 = 74, Ds5 = 75, E5 = 76;
export const WHITE_C4_C5 = [C4, D4, E4, F4, G4, A4, B4, C5];

// Where each note lives, using the black-key groups as landmarks (no stickers needed).
// Black keys: only the ones used in songs.
export const HINTS = {
  0: 'Do está a la izquierda de las dos teclas negras',
  2: 'Re está entre las dos teclas negras',
  3: 'Re sostenido es la tecla negra que está entre Re y Mi',
  4: 'Mi está a la derecha de las dos teclas negras',
  5: 'Fa está a la izquierda de las tres teclas negras',
  7: 'Sol está entre la primera y la segunda negra del grupo de tres',
  9: 'La está entre la segunda y la tercera negra del grupo de tres',
  11: 'Si está a la derecha de las tres teclas negras',
};
export const hint = (m) => HINTS[pc(m)];

// Names shown to the child: sharps (♯) come later, so a black key is just "negra".
export const kidName = (m) => (isBlack(m) ? 'negra' : noteName(m));
export const playedText = (m) => (isBlack(m) ? 'Tocaste una tecla negra' : `Tocaste ${noteName(m)}`);
