// Lessons and songs, as plain data. Notes are MIDI numbers (60 = Do central).
// source: the published score that the melody was compared with, note by note. Never write a melody from memory.
// Song notes: a number (1 beat) or [midi, beats].
// Song chords (for playing together): one text per phrase, 'chord:beats ...', '-' is silence.
// meter: beats in each bar (4 if missing). pulse: length of one beat light (1 if missing). pickup: beats before the first bar.
import { G3, A3, B3, C4, D4, E4, F4, G4, A4, B4, C5, D5, Ds5, E5, Gs4, WHITE_C4_C5 } from '../notes.js';

const WHITE = WHITE_C4_C5;
const BLACK_2 = [61, 63];
const BLACK_3 = [66, 68, 70];

export const SONGS = [
  {
    id: 'corderito', title: 'María tenía un corderito', emoji: '🐑', level: 1,
    source: 'https://abcnotation.com/tunePage?a=trillian.mit.edu/~jc/music/abc/mirror/musicaviva.com/england/mary-had-a-little-lamb-g/0000',
    chords: ['C:8', 'G:4 C:4', 'C:8', 'G:4 C:4'],
    phrases: [
      { lyric: 'María tenía un corderito', notes: [E4, D4, C4, D4, E4, E4, [E4, 2]] },
      { lyric: 'corderito, corderito', notes: [D4, D4, [D4, 2], E4, G4, [G4, 2]] },
      { lyric: 'María tenía un corderito', notes: [E4, D4, C4, D4, E4, E4, E4, E4] },
      { lyric: 'blanco como la nieve', notes: [D4, D4, E4, D4, [C4, 4]] },
    ],
  },
  {
    id: 'himno', title: 'Himno de la alegría', emoji: '😊', level: 2,
    // The first two lines of the melody, without the middle part.
    source: 'https://en.wikipedia.org/wiki/Ode_to_Joy',
    chords: ['C:4 G:4', 'C:6 G:2', 'C:4 G:4', 'C:4 G:2 C:2'],
    phrases: [
      { lyric: 'Escucha hermano la canción', notes: [E4, E4, F4, G4, G4, F4, E4, D4] },
      { lyric: 'de la alegría', notes: [C4, C4, D4, E4, [E4, 1.5], [D4, .5], [D4, 2]] },
      { lyric: 'el canto alegre del que espera', notes: [E4, E4, F4, G4, G4, F4, E4, D4] },
      { lyric: 'un nuevo día', notes: [C4, C4, D4, E4, [D4, 1.5], [C4, .5], [C4, 2]] },
    ],
  },
  {
    // Only Do, Mi, Fa, Sol and Re: a five-finger song.
    id: 'santos', title: 'Cuando los santos', emoji: '🎺', level: 2,
    // Two notes are split to fit the Spanish words ("yo también quiero ir con ellos").
    source: 'https://de.wikipedia.org/wiki/When_the_Saints_Go_Marching_In',
    pickup: 3, chords: ['-:3 C:5', '-:3 C:5', '-:3 C:8 G:5', '-:3 C:8 F:6', '-:2 C:6 G:2 C:4'],
    phrases: [
      { lyric: 'Cuando los santos', notes: [C4, E4, F4, [G4, 5]] },
      { lyric: 'vienen marchando', notes: [C4, E4, F4, [G4, 5]] },
      { lyric: 'cuando los santos vienen ya', notes: [C4, E4, F4, [G4, 2], [E4, 2], [C4, 2], [E4, 2], [D4, 5]] },
      { lyric: 'yo también quiero ir con ellos', notes: [E4, E4, D4, [C4, 3], C4, [E4, 2], G4, G4, G4, [F4, 5]] },
      { lyric: '¡cuando vienen ya!', notes: [E4, F4, [G4, 2], [E4, 2], [C4, 2], [D4, 2], [C4, 4]] },
    ],
  },
  {
    id: 'pollitos', title: 'Los pollitos dicen', emoji: '🐥', level: 2,
    // Sung differently from place to place; this is the version of that songbook.
    source: 'https://www.imageneseducativas.com/wp-content/uploads/2019/09/CANCIONERO-INFANTIL_Parte1.pdf',
    chords: ['C:4', 'F:2 C:2', 'F:2 C:2', 'G:2 C:2', 'C:4', 'F:2 C:2', 'F:2 C:2', 'G:2 C:2'],
    phrases: [
      { lyric: 'Los pollitos dicen', notes: [[C4, .5], [D4, .5], [E4, .5], [F4, .5], G4, G4] },
      { lyric: 'pío, pío, pío', notes: [[A4, .5], [A4, .5], [A4, .5], [A4, .5], G4, G4] },
      { lyric: 'cuando tienen hambre', notes: [[F4, .5], [F4, .5], [F4, .5], [F4, .5], E4, E4] },
      { lyric: 'cuando tienen frío', notes: [[D4, .5], [D4, .5], [D4, .5], [D4, .5], C4, C4] },
      { lyric: 'La gallina busca', notes: [[C4, .5], [D4, .5], [E4, .5], [F4, .5], G4, G4] },
      { lyric: 'el maíz y el trigo', notes: [[A4, .5], [A4, .5], [A4, .5], [A4, .5], G4, G4] },
      { lyric: 'les da la comida', notes: [[F4, .5], [F4, .5], [F4, .5], [F4, .5], E4, E4] },
      { lyric: 'y les presta abrigo', notes: [[D4, .5], [D4, .5], [D4, .5], [D4, .5], C4, C4] },
    ],
  },
  {
    id: 'estrellita', title: 'Estrellita, ¿dónde estás?', emoji: '⭐', level: 3,
    source: 'https://en.wikipedia.org/wiki/Twinkle,_Twinkle,_Little_Star',
    chords: ['C:4 F:2 C:2', 'F:2 C:2 G:2 C:2', 'C:2 F:2 C:2 G:2', 'C:2 F:2 C:2 G:2', 'C:4 F:2 C:2', 'F:2 C:2 G:2 C:2'],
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
    source: 'https://en.wikipedia.org/wiki/Fr%C3%A8re_Jacques',
    chords: ['C:8', 'C:8', 'C:4', 'C:4', 'C:1 G:1 C:2 C:1 G:1 C:2'],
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
    source: 'https://abcnotation.com/tunePage?a=pghardy.net/tunebooks/pgh_xmas_tunebook/0034',
    chords: ['C:8', 'C:8', 'F:4 C:4', 'G:8', 'C:8', 'C:8', 'F:4 C:4', 'G:4 C:4'],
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
    source: 'https://pianoandsynth.com/rudolph-the-red-nosed-reindeer-mastering-christmas-songs-on-the-piano-and-keyboard/',
    chords: ['C:8', 'C:4 G:4', 'G:8', 'G:4 C:4', 'C:8', 'C:4 G:4', 'G:8', 'G:4 C:4', 'F:4 C:3.5', 'F:4.5 C:4', 'G:8', 'G:8', 'C:8', 'C:4 G:4', 'G:8', 'G:4 C:4'],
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
    source: 'https://en.wikipedia.org/wiki/Happy_Birthday_to_You',
    meter: 3, pickup: 1, chords: ['-:1 C:3 G:2', '-:1 G:3 C:2', '-:1 C:3 F:3', '-:1 C:2 G:1 C:2', '-:1 C:3 G:2', '-:1 G:3 C:2', '-:1 C:3 F:3', '-:1 C:2 G:1 C:2'],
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
    // Main theme, right hand only.
    id: 'elisa', title: 'Para Elisa', emoji: '🌹', level: 5,
    source: 'https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly',
    meter: 3, pulse: .5, pickup: 1, chords: ['-:4 Am:1.5', 'Am:1.5 E:3 Am:2', '-:4 Am:1.5', 'Am:1.5 E:3 Am:3'],
    phrases: [
      { lyric: 'Una tecla negra y una blanca…', notes: [[E5, .5], [Ds5, .5], [E5, .5], [Ds5, .5], [E5, .5], [B4, .5], [D5, .5], [C5, .5], [A4, 1.5]] },
      { lyric: 'sube la escalera', notes: [[C4, .5], [E4, .5], [A4, .5], [B4, 1.5], [E4, .5], [Gs4, .5], [B4, .5], [C5, 1.5], [E4, .5]] },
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
//         exact: true means that very key, not the same note somewhere else (the mic can't tell, so it accepts both)
//  song:  { song: id, phrases?, hands? }  phrases: only the first ones. hands: 'left' or 'alternate'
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
      { kind: 'song', song: 'corderito', phrases: 1 }, // this part only has Do, Re and Mi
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
  {
    // A first, slow taste of the left hand: one hand at a time and any finger.
    id: 'manos', title: 'La otra mano', emoji: '🙌', sticker: '🙌',
    steps: [
      { kind: 'intro', emoji: '🙌', text: 'Hoy juegan tus dos manos, una después de la otra. Usa el dedo que quieras.' },
      { kind: 'intro', emoji: '👈', text: 'La mano izquierda toca las notas graves. Están a la izquierda del piano.', notes: [48, 50, 52] },
      { kind: 'find', rounds: 4, pool: [
        { label: 'Do con la mano izquierda', notes: [48], emoji: '👈', exact: true },
        { label: 'Do con la mano derecha', notes: [C4], emoji: '👉', exact: true },
      ] },
      { kind: 'find', rounds: 6, pool: [
        { label: 'Do con la mano izquierda', notes: [48], emoji: '👈', exact: true },
        { label: 'Mi con la mano izquierda', notes: [52], emoji: '👈', exact: true },
        { label: 'Do con la mano derecha', notes: [C4], emoji: '👉', exact: true },
        { label: 'Mi con la mano derecha', notes: [E4], emoji: '👉', exact: true },
      ] },
      { kind: 'intro', emoji: '🐑', text: 'Ahora toca el comienzo del corderito solo con la mano izquierda. Sigue la tecla que brilla.' },
      { kind: 'song', song: 'corderito', hands: 'left', phrases: 2 },
      { kind: 'intro', emoji: '🙌', text: '¡Muy bien! Ahora un pedacito con cada mano.' },
      { kind: 'song', song: 'corderito', hands: 'alternate' },
    ],
  },
  {
    id: 'negras', title: 'Las teclas negras', emoji: '🖤', sticker: '🖤',
    steps: [
      { kind: 'intro', emoji: '🖤', text: 'Las teclas negras también tienen nombre.', notes: [...BLACK_2, ...BLACK_3], allOctaves: true },
      { kind: 'intro', emoji: '✌️', text: 'La negra que está entre Re y Mi se llama Re sostenido.', notes: [Ds5] },
      { kind: 'find', rounds: 4, pool: [
        { label: 'Re', notes: [D5], emoji: '🎁' },
        { label: 'Re sostenido', notes: [Ds5], emoji: '🖤' },
        { label: 'Mi', notes: [E5], emoji: '🐒' },
      ] },
      { kind: 'intro', emoji: '🤟', text: 'La primera negra del grupo de tres se llama Fa sostenido. Está justo después de Fa.', notes: [66] },
      { kind: 'find', rounds: 5, pool: [
        { label: 'Fa', notes: [F4], emoji: '👻' },
        { label: 'Fa sostenido', notes: [66], emoji: '🖤' },
        { label: 'Re sostenido', notes: [Ds5], emoji: '🖤' },
      ] },
      { kind: 'intro', emoji: '🌹', text: 'Con una sola tecla negra ya puedes empezar Para Elisa.' },
      { kind: 'song', song: 'elisa', phrases: 1 },
    ],
  },
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id);
