// Shared Spanish text.

export const PRAISE = ['¡Muy bien!', '¡Excelente!', '¡Genial!', '¡Así se hace!', '¡Bravo!', '¡Súper!', '¡Lo lograste!'];
export const TRY_AGAIN = ['¡Casi! Intenta otra vez', '¡Uy! Busca la tecla que brilla', '¡Tú puedes! Otra vez'];

export const T = {
  appName: 'Mi Piano',
  hello: (name) => (name ? `¡Hola, ${name}!` : '¡Hola!'),
  whatToday: '¿Qué quieres hacer hoy?',
  lessons: 'Lecciones',
  songs: 'Canciones',
  freePlay: 'Juego libre',
  simon: 'Simón dice',
  stickers: 'Mis stickers',
  settings: 'Ajustes',
  back: 'Volver',
  listen: 'Escuchar',
  ready: '¡Listo!',
  play: (what) => `Toca ${what}`,
  yourTurn: '¡Ahora tú!',
  listenFirst: 'Escucha…',
  again: 'Otra vez',
  next: 'Siguiente',
  menu: 'Menú',
  locked: 'Termina la lección anterior para abrir esta',
  done: '¡Terminaste!',
  newSticker: '¡Ganaste un sticker!',
  letsPlay: (title) => `Vamos a tocar ${title}. Toca la tecla que brilla.`,
  parrot: 'El loro toca notas. ¡Repítelas!',
  record: '¡Nuevo récord!',
  goodTry: '¡Buen intento!',
  frogQ: '¿En qué nota está la rana?',
  itIs: (n) => `¡Sí! Es ${n}`,
  peek: 'Ver notas',
  stepLocked: 'Termina el paso anterior para abrir este',
  songListen: 'Escucha la canción y mira las notas',
  songParts: 'Primero toca el loro. Después tocas tú',
  songRead: 'Mira las notas y toca la canción. Si te pierdes, yo te ayudo',
  songMagic: 'Algunas notas se esconden. ¡Tócalas de memoria! Si no te acuerdas, toca los ojos',
  readTitle: 'Lee y toca',
  readGame: 'Lee las notas y tócalas en tu piano',
  remember: '¿Te acuerdas de esta canción?',
  levelUp: '¡Subiste de nivel!',
};

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
