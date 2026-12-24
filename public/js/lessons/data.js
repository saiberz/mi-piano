// Lessons and songs, as plain data. Notes are MIDI numbers (60 = Do central).
// Song notes: a number (1 beat) or [midi, beats].
import { G3, A3, B3, C4, D4, E4, F4, G4, A4, B4, C5, D5, Ds5, E5, WHITE_C4_C5 } from '../notes.js';

const WHITE = WHITE_C4_C5;
const BLACK_2 = [61, 63];
const BLACK_3 = [66, 68, 70];

export const SONGS = [
  {
    id: 'bollitos', title: 'Bollitos calientes', emoji: '🥐', level: 1,
    phrases: [
      { lyric: 'Bollitos calientes', notes: [E4, D4, [C4, 2]] },
      { lyric: 'bollitos calientes', notes: [E4, D4, [C4, 2]] },
      { lyric: 'uno, dos, tres, cuatro… ¡y cinco, seis, siete, ocho!', notes: [[C4, .5], [C4, .5], [C4, .5], [C4, .5], [D4, .5], [D4, .5], [D4, .5], [D4, .5]] },
      { lyric: '¡bollitos calientes!', notes: [E4, D4, [C4, 2]] },
    ],
  },
  {
    id: 'himno', title: 'Himno de la alegría', emoji: '😊', level: 2,
    phrases: [
      { lyric: 'Escucha hermano la canción', notes: [E4, E4, F4, G4, G4, F4, E4, D4] },
      { lyric: 'de la alegría', notes: [C4, C4, D4, E4, [E4, 1.5], [D4, .5], [D4, 2]] },
      { lyric: 'el canto alegre del que espera', notes: [E4, E4, F4, G4, G4, F4, E4, D4] },
      { lyric: 'un nuevo día', notes: [C4, C4, D4, E4, [D4, 1.5], [C4, .5], [C4, 2]] },
    ],
  },
  {
    id: 'estrellita', title: 'Estrellita, ¿dónde estás?', emoji: '⭐', level: 3,
    phrases: [
      { lyric: 'Estrellita, ¿dónde estás?', notes: [C4, C4, G4, G4, A4, A4, [G4, 2]] },
      { lyric: 'Me pregunto qué serás', notes: [F4, F4, E4, E4, D4, D4, [C4, 2]] },
      { lyric: 'En el cielo y en el mar', notes: [G4, G4, F4, F4, E4, E4, [D4, 2]] },
      { lyric: 'un diamante de verdad', notes: [G4, G4, F4, F4, E4, E4, [D4, 2]] },
      { lyric: 'Estrellita, ¿dónde estás?', notes: [C4, C4, G4, G4, A4, A4, [G4, 2]] },
      { lyric: 'Me pregunto qué serás', notes: [F4, F4, E4, E4, D4, D4, [C4, 2]] },
    ],
  },
  {
    id: 'martinillo', title: 'Martinillo', emoji: '🔔', level: 3,
    phrases: [
      { lyric: 'Martinillo, Martinillo', notes: [C4, D4, E4, C4, C4, D4, E4, C4] },
      { lyric: '¿dónde estás? ¿dónde estás?', notes: [E4, F4, [G4, 2], E4, F4, [G4, 2]] },
      { lyric: 'Toca la campana', notes: [[G4, .5], [A4, .5], [G4, .5], [F4, .5], E4, C4] },
      { lyric: 'toca la campana', notes: [[G4, .5], [A4, .5], [G4, .5], [F4, .5], E4, C4] },
      { lyric: 'din, don, dan. Din, don, dan.', notes: [C4, G3, [C4, 2], C4, G3, [C4, 2]] },
    ],
  },
  {
    id: 'navidad', title: 'Navidad, Navidad', emoji: '🎄', level: 3,
    phrases: [
      { lyric: 'Navidad, Navidad', notes: [E4, E4, [E4, 2], E4, E4, [E4, 2]] },
      { lyric: 'hoy es Navidad', notes: [E4, G4, [C4, 1.5], [D4, .5], [E4, 4]] },
      { lyric: 'con campanas este día', notes: [F4, F4, [F4, 1.5], [F4, .5], F4, E4, E4, [E4, .5], [E4, .5]] },
      { lyric: 'hemos de festejar', notes: [E4, D4, D4, E4, [D4, 2], [G4, 2]] },
      { lyric: 'Navidad, Navidad', notes: [E4, E4, [E4, 2], E4, E4, [E4, 2]] },
      { lyric: 'hoy es Navidad', notes: [E4, G4, [C4, 1.5], [D4, .5], [E4, 4]] },
      { lyric: 'con campanas este día', notes: [F4, F4, [F4, 1.5], [F4, .5], F4, E4, E4, [E4, .5], [E4, .5]] },
      { lyric: 'hemos de festejar', notes: [G4, G4, F4, D4, [C4, 4]] },
    ],
  },
  {
    // Two verses, bridge and verse, as sung in Peru. The lyrics are under copyright, so two verses
    // have no words here; the family can write them in Ajustes. One syllable per note.
    id: 'rodolfo', title: 'Rodolfo el reno', emoji: '🦌', level: 4, ownWords: true,
    phrases: [
      { lyric: 'Era Rodolfo un reno 🦌', notes: [[G4, .5], A4, [G4, .5], E4, C5, A4, [G4, 3]] },
      { lyric: 'que tenía la nariz', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, C5, [B4, 4]] },
      { lyric: 'roja como un tomate 🍅', notes: [[F4, .5], G4, [F4, .5], D4, B4, A4, [G4, 3]] },
      { lyric: 'y de brillo singular ✨', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, A4, [E4, 4]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], A4, [G4, .5], E4, C5, A4, [G4, 3]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, C5, [B4, 4]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[F4, .5], G4, [F4, .5], D4, B4, A4, [G4, 3]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, D5, [C5, 4]] },
      { lyric: 'Pero Navidad llegó 🎄', notes: [A4, A4, C5, A4, G4, E4, [G4, 1.5]] },
      { lyric: 'y Santa Claus bajó 🎅', notes: [[F4, .5], F4, A4, G4, F4, [E4, 4]] },
      { lyric: 'y a Rodolfo lo eligió', notes: [D4, E4, G4, A4, B4, B4, [B4, 2]] },
      { lyric: 'por su singular nariz 🔴', notes: [C5, C5, B4, A4, G4, F4, [D4, 2]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], A4, [G4, .5], E4, C5, A4, [G4, 3]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, C5, [B4, 4]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[F4, .5], G4, [F4, .5], D4, B4, A4, [G4, 3]] },
      { lyric: '🎵 ¡Canta tú!', notes: [[G4, .5], [A4, .5], [G4, .5], [A4, .5], G4, D5, [C5, 4]] },
    ],
  },
  {
    // As sung in Peru: first in English, then in Spanish.
    id: 'cumple', title: 'Cumpleaños feliz', emoji: '🎂', level: 4,
    phrases: [
      { lyric: 'Happy birthday to you', notes: [[G3, .75], [G3, .25], A3, G3, C4, [B3, 2]] },
      { lyric: 'happy birthday to you', notes: [[G3, .75], [G3, .25], A3, G3, D4, [C4, 2]] },
      { lyric: 'happy birthday, dear… (nombre)', notes: [[G3, .75], [G3, .25], G4, E4, C4, B3, [A3, 2]] },
      { lyric: 'happy birthday to you', notes: [[F4, .75], [F4, .25], E4, C4, D4, [C4, 2]] },
      { lyric: 'Cumpleaños feliz', notes: [[G3, .75], [G3, .25], A3, G3, C4, [B3, 2]] },
      { lyric: 'te deseamos a ti', notes: [[G3, .75], [G3, .25], A3, G3, D4, [C4, 2]] },
      { lyric: 'cumpleaños querido', notes: [[G3, .75], [G3, .25], G4, E4, C4, B3, [A3, 2]] },
      { lyric: '¡que los cumplas feliz!', notes: [[F4, .75], [F4, .25], E4, C4, D4, [C4, 2]] },
    ],
  },
  {
    // Main theme, right hand only. Beethoven's Sol♯ is left out, so Re♯ is the only black key.
    id: 'elisa', title: 'Para Elisa', emoji: '🌹', level: 5,
    phrases: [
      { lyric: 'Una tecla negra y una blanca…', notes: [[E5, .5], [Ds5, .5], [E5, .5], [Ds5, .5], [E5, .5], [B4, .5], [D5, .5], [C5, .5], [A4, 1.5]] },
      { lyric: 'sube la escalera', notes: [[C4, .5], [E4, .5], [A4, .5], [B4, 1.5], E4, [B4, .5], [C5, 2]] },
      { lyric: '¡Otra vez!', notes: [[E5, .5], [Ds5, .5], [E5, .5], [Ds5, .5], [E5, .5], [B4, .5], [D5, .5], [C5, .5], [A4, 1.5]] },
      { lyric: 'y termina suave', notes: [[C4, .5], [E4, .5], [A4, .5], [B4, 1.5], [E4, .5], [C5, .5], [B4, .5], [A4, 3]] },
    ],
  },
];

export const songById = (id) => SONGS.find((s) => s.id === id);

// Lesson steps:
//  intro: { text, emoji, notes?, allOctaves?, fingers? }
//  find:  { pool: [midi | {label, notes, emoji}], rounds, hint? }
//  simon: { pool, start, max }
//  song:  { song: id }
export const LESSONS = [
  {
    id: 'conoce', title: 'Conoce tu piano', emoji: '🎹', sticker: '🎹',
    steps: [
      { kind: 'intro', emoji: '🎹', text: '¡Hola! Este es tu piano. Tiene teclas blancas y teclas negras.' },
      { kind: 'intro', emoji: '✌️', text: 'Mira las teclas negras. Algunas van juntas en grupos de dos.', notes: BLACK_2, allOctaves: true },
      { kind: 'intro', emoji: '🤟', text: 'Y otras van en grupos de tres.', notes: BLACK_3, allOctaves: true },
      { kind: 'find', rounds: 4, pool: [
        { label: 'una tecla blanca', notes: WHITE, emoji: '⬜' },
        { label: 'una tecla negra', notes: [...BLACK_2, ...BLACK_3], emoji: '⬛' },
      ] },
      { kind: 'find', rounds: 4, pool: [
        { label: 'una negra del grupo de 2', notes: BLACK_2, emoji: '✌️' },
        { label: 'una negra del grupo de 3', notes: BLACK_3, emoji: '🤟' },
      ] },
    ],
  },
  {
    id: 'do', title: '¡Encuentra el Do!', emoji: '🍩', sticker: '🍩',
    steps: [
      { kind: 'intro', emoji: '🍩', text: 'Esta es Dona. Ella vive en la tecla Do.', notes: [C4] },
      { kind: 'intro', emoji: '🔎', text: 'Busca un grupo de dos teclas negras. ¡El Do está justo a su izquierda! Hay un Do en cada grupo.', notes: [C4], allOctaves: true },
      { kind: 'find', rounds: 5, pool: [C4] },
      { kind: 'find', rounds: 4, pool: [C4, { label: 'una negra del grupo de 2', notes: BLACK_2, emoji: '✌️' }] },
    ],
  },
  {
    id: 'doremi', title: 'Do, Re, Mi', emoji: '🐒', sticker: '🐒',
    steps: [
      { kind: 'intro', emoji: '🎁', text: 'Al lado del Do vive Regalo, en la tecla Re.', notes: [D4] },
      { kind: 'intro', emoji: '🐒', text: 'Y después vive Mico, en la tecla Mi.', notes: [E4] },
      { kind: 'intro', emoji: '🖐️', text: 'Usa tu mano derecha. Dedo uno, el pulgar, en Do. Dedo dos en Re. Dedo tres en Mi.', notes: [C4, D4, E4], fingers: [1, 2, 3] },
      { kind: 'find', rounds: 8, pool: [C4, D4, E4] },
      { kind: 'simon', pool: [C4, D4, E4], start: 2, max: 3 },
      { kind: 'song', song: 'bollitos' },
    ],
  },
  {
    id: 'fasol', title: 'Fa y Sol', emoji: '☀️', sticker: '👻',
    steps: [
      { kind: 'intro', emoji: '👻', text: 'Conoce a Fantasma. Vive en la tecla Fa, a la izquierda del grupo de tres negras.', notes: [F4] },
      { kind: 'intro', emoji: '☀️', text: 'Y aquí brilla el Sol, en la tecla Sol.', notes: [G4] },
      { kind: 'intro', emoji: '🖐️', text: 'Ahora usa los cinco dedos: Do, Re, Mi, Fa, Sol.', notes: [C4, D4, E4, F4, G4], fingers: [1, 2, 3, 4, 5] },
      { kind: 'find', rounds: 4, pool: [F4, G4] },
      { kind: 'find', rounds: 6, pool: [C4, D4, E4, F4, G4] },
      { kind: 'simon', pool: [C4, D4, E4, F4, G4], start: 2, max: 4 },
      { kind: 'song', song: 'himno' },
    ],
  },
  {
    id: 'lasi', title: 'La, Si y Do agudo', emoji: '🧜‍♀️', sticker: '🧜‍♀️',
    steps: [
      { kind: 'intro', emoji: '🦎', text: 'Después del Sol vive Lagartija, en la tecla La.', notes: [A4] },
      { kind: 'intro', emoji: '🧜‍♀️', text: 'Y luego Sirena, en la tecla Si.', notes: [B4] },
      { kind: 'intro', emoji: '🍩', text: '¡Y después otra vez Do! Este es el Do agudo. Ya conoces todas las notas: Do, Re, Mi, Fa, Sol, La, Si, Do.', notes: WHITE },
      { kind: 'find', rounds: 5, pool: [A4, B4, C5] },
      { kind: 'find', rounds: 8, pool: WHITE },
      { kind: 'song', song: 'estrellita' },
    ],
  },
  {
    id: 'concierto', title: '¡Gran concierto!', emoji: '🏆', sticker: '🏆',
    steps: [
      { kind: 'intro', emoji: '🏆', text: '¡Ya eres pianista! Vamos a tocar un concierto.' },
      { kind: 'simon', pool: [C4, D4, E4, F4, G4], start: 3, max: 5 },
      { kind: 'song', song: 'martinillo' },
      { kind: 'song', song: 'navidad' },
    ],
  },
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
