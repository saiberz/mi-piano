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
  levelUp: '¡Subiste de nivel!',
};

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
