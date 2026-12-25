// Menu, lists, stickers, parent settings and mic test.
import { h, topbar, starsRow, bigButton, speak } from './ui.js';
import { LESSONS, SONGS, songById } from './lessons/data.js';
import { settings, prog, lyricOf } from './settings.js';
import { T } from './i18n.js';
import { octave, noteName, isBlack } from './notes.js';
import { syncInputs, inputStatus } from './input/index.js';
import { midiDeviceNames } from './input/midi.js';
import { VERSION } from './version.js';
import { today } from './today.js';

export function menu(root) {
  const s = settings.get();
  const { items, done } = today();
  const tile = (href, emoji, label, cls) =>
    h('a', { class: `tile ${cls}`, href }, h('span', { class: 'tile-emoji' }, emoji), h('span', null, label));
  root.append(
    h('div', { class: 'screen menu' },
      h('header', { class: 'menu-head' },
        h('h1', null, '🎹 ', T.appName),
        h('span', null,
          h('a', { class: 'gear', href: '#/mic', 'aria-label': 'Probar el micrófono' }, '🎤'),
          h('a', { class: 'gear', href: '#/ajustes', 'aria-label': T.settings }, '⚙️')),
      ),
      h('p', { class: 'greet' }, `${T.hello(s.name)} ${T.whatToday}`),
      h('a', { class: 'today-tile', href: '#/hoy' },
        h('span', { class: 'today-play' }, '▶'),
        h('b', null, T.today),
        h('span', { class: 'dots' }, items.map((_, i) => h('span', { class: i < done ? 'done' : i === done ? 'now' : '' })))),
      h('nav', { class: 'tiles' },
        tile('#/lecciones', '📚', T.lessons, 't1'),
        tile('#/canciones', '🎵', T.songs, 't2'),
        tile('#/libre', '🎹', T.freePlay, 't3'),
        tile('#/simon', '🦜', T.simon, 't4'),
        tile('#/practica', '🧩', '¿Dónde está?', 't6'),
        tile('#/rana', '🐸', '¿Qué nota es?', 't7'),
        tile('#/leer', '📖', T.readTitle, 't8'),
        tile('#/tambor', '🥁', T.drumTitle, 't9'),
        tile('#/oido', '👂', T.earTitle, 't10'),
        tile('#/stickers', '⭐', T.stickers, 't5'),
      ),
    ),
  );
}

const lessonUnlocked = (i) => i === 0 || prog.stars('lessons', LESSONS[i - 1].id) > 0;

export function lessonsList(root) {
  root.append(
    h('div', { class: 'screen list' },
      topbar(`📚 ${T.lessons}`),
      h('div', { class: 'cards' },
        LESSONS.map((l, i) => {
          const open = lessonUnlocked(i);
          return h('a', {
            class: `item ${open ? '' : 'locked'}`,
            href: open ? `#/leccion/${l.id}` : null,
            onClick: open ? null : () => speak(T.locked),
          },
            h('span', { class: 'num' }, i + 1),
            h('span', { class: 'item-emoji' }, open ? l.emoji : '🔒'),
            h('span', { class: 'item-title' }, l.title),
            starsRow(prog.stars('lessons', l.id)),
          );
        }),
      ),
    ),
  );
}

export function songsList(root) {
  const due = songById(prog.dueSong());
  root.append(
    h('div', { class: 'screen list' },
      topbar(`🎵 ${T.songs}`),
      h('div', { class: 'cards' },
        due && h('a', { class: 'item review', href: `#/cancion/${due.id}/3` },
          h('span', { class: 'item-emoji' }, due.emoji),
          h('span', { class: 'item-title' }, T.remember, h('small', null, due.title)),
          h('span', { class: 'item-emoji' }, '💭')),
        SONGS.map((s) =>
          h('a', { class: 'item', href: `#/cancion/${s.id}` },
            h('span', { class: 'item-emoji' }, s.emoji),
            h('span', { class: 'item-title' }, s.title, h('small', null, '⭐'.repeat(s.level) + ' dificultad')),
            starsRow(prog.stars('songs', s.id)),
          )),
        h('a', { class: 'item print-link', href: '#/hoja' },
          h('span', { class: 'item-emoji' }, '🖨️'),
          h('span', { class: 'item-title' }, 'Imprimir canciones', h('small', null, 'Una hoja A4 por canción para tocar sin pantalla'))),
      ),
    ),
  );
}

export function stickers(root) {
  const all = [
    ...LESSONS.map((l) => ({ emoji: l.sticker, label: l.title, got: prog.stars('lessons', l.id) > 0 })),
    ...SONGS.map((s) => ({ emoji: s.emoji, label: s.title, got: prog.stars('songs', s.id) > 0 })),
  ];
  const n = all.filter((x) => x.got).length;
  root.append(
    h('div', { class: 'screen list' },
      topbar(`⭐ ${T.stickers}`),
      h('p', { class: 'greet' }, `Tienes ${n} de ${all.length} stickers`),
      h('div', { class: 'sticker-grid' },
        all.map((x) => h('div', { class: `sticker ${x.got ? 'got' : ''}` },
          h('span', { class: 'big-emoji' }, x.got ? x.emoji : '❓'),
          h('small', null, x.label)))),
    ),
  );
}

// ---- Parent area ----
const versionLine = () => h('p', { class: 'hint version' }, `Versión: ${VERSION}`);

// A screen only for adults: hold the button first.
export const adultsOnly = (title, screen) => (root, signal) =>
  (sessionStorage.getItem('mipiano.gate') ? screen(root, signal) : parentGate(root, title));

function parentGate(root, title) {
  let timer;
  const bar = h('div', { class: 'gate-bar' });
  const start = (e) => {
    e.preventDefault();
    bar.style.transition = 'width 3s linear';
    bar.style.width = '100%';
    timer = setTimeout(() => {
      sessionStorage.setItem('mipiano.gate', '1');
      window.dispatchEvent(new Event('hashchange'));
    }, 3000);
  };
  const stop = () => {
    clearTimeout(timer);
    bar.style.transition = 'none';
    bar.style.width = '0';
  };
  root.append(
    h('div', { class: 'screen list' },
      topbar(`🔒 ${title}`),
      h('div', { class: 'card intro' },
        h('p', { class: 'say' }, 'Zona de adultos'),
        h('p', null, 'Mantén presionado el botón 3 segundos.'),
        h('button', { class: 'btn primary gate', onPointerdown: start, onPointerup: stop, onPointerleave: stop, onPointercancel: stop },
          '🔒 Mantener', bar),
        versionLine(),
      ),
    ),
  );
}

export function settingsScreen(root, signal) {
  const s = settings.get();
  const set = (patch) => settings.set(patch);

  const check = (key, label, after) =>
    h('label', { class: 'opt' },
      h('input', { type: 'checkbox', checked: s[key], onChange: async (e) => { set({ [key]: e.target.checked }); await after?.(); } }),
      h('span', null, label));

  const whiteOptions = [];
  for (let m = 36; m <= 60; m++) if (!isBlack(m)) whiteOptions.push(m);
  const status = h('p', { class: 'status-line' });
  const renderStatus = () => {
    const mic = { ok: '🎤 Micrófono: escuchando', denied: '🎤 Micrófono: permiso denegado (actívalo en los ajustes de Chrome)', error: '🎤 Micrófono: no disponible', '': '🎤 Micrófono: apagado' }[inputStatus.mic];
    const devs = midiDeviceNames();
    const midi = inputStatus.midi === 'ok' ? `🎹 USB: ${devs.length ? devs.join(', ') : 'conecta el teclado'}` : inputStatus.midi === 'denied' ? '🎹 USB: permiso denegado (toca "Probar el cable")' : inputStatus.midi === 'error' ? '🎹 USB: este navegador no tiene MIDI' : '🎹 USB: apagado';
    status.replaceChildren(mic, h('br'), midi, window.isSecureContext ? '' : h('div', { class: 'warn' }, '⚠️ Abre el sitio con https:// para usar el micrófono y el USB.'));
  };
  renderStatus();
  const onInputs = () => renderStatus();
  window.addEventListener('inputs-changed', onInputs);
  signal.addEventListener('abort', () => window.removeEventListener('inputs-changed', onInputs));

  root.append(
    h('div', { class: 'screen list settings' },
      topbar(`⚙️ ${T.settings}`),
      h('div', { class: 'card form' },
        h('a', { class: 'btn primary small', href: '#/avance' }, '📊 Ver su avance'),
        h('label', { class: 'opt col' }, 'Nombre del niño',
          h('input', { type: 'text', value: s.name, maxlength: 20, onInput: (e) => set({ name: e.target.value.trim() }) })),

        h('h3', null, '¿Cómo escucha el sitio?'),
        h('p', { class: 'hint' }, 'Tocar la pantalla siempre funciona.'),
        check('mic', 'Escuchar el piano con el micrófono', syncInputs),
        check('midi', 'Teclado conectado por cable USB (MIDI)', syncInputs),
        status,
        h('div', { class: 'row' },
          h('a', { class: 'btn secondary small', href: '#/cable' }, '🎹 Probar el cable'),
          h('a', { class: 'btn secondary small', href: '#/mic' }, '🎤 Probar el micrófono')),

        h('h3', null, 'El teclado'),
        h('label', { class: 'opt col' }, 'Primera tecla (la más grave) del piano real',
          h('select', { onChange: (e) => set({ lowNote: Number(e.target.value) }) },
            whiteOptions.map((m) => h('option', { value: m, selected: m === s.lowNote }, `${noteName(m)}${octave(m)}`)))),
        h('label', { class: 'opt col' }, 'Número de teclas',
          h('select', { onChange: (e) => set({ keyCount: Number(e.target.value) }) },
            [25, 32, 35, 36, 37, 44, 49, 54, 61].map((n) => h('option', { value: n, selected: n === s.keyCount }, n)))),
        h('label', { class: 'opt col' }, 'Nombres de las notas en las teclas de la pantalla',
          h('select', { onChange: (e) => set({ labels: e.target.value }) },
            [['auto', 'Se esconden cuando aprende cada nota (recomendado)'], ['always', 'Siempre visibles'], ['never', 'Nunca']]
              .map(([v, l]) => h('option', { value: v, selected: v === s.labels }, l)))),
        h('label', { class: 'opt col' }, 'Notas de las canciones en el pentagrama',
          h('select', { onChange: (e) => set({ notation: e.target.value }) },
            [['auto', 'Pierden el nombre y el color cuando aprende a leerlas (recomendado)'], ['color', 'Siempre con color y nombre']]
              .map(([v, l]) => h('option', { value: v, selected: v === s.notation }, l)))),
        check('fingers', 'Mostrar qué dedo usar en las canciones fáciles que ya sabe (nunca se corrige)'),
        check('exactOctave', 'Exigir la octava exacta (si no, cualquier Do vale como Do)'),

        h('h3', null, 'Letra de las canciones'),
        h('p', { class: 'hint' }, 'Escribe cada parte en su renglón. Se guarda solo en este aparato. Para volver al texto original, borra todo.'),
        SONGS.filter((x) => x.ownWords).map((x) =>
          h('label', { class: 'opt col' }, `${x.emoji} ${x.title} (${x.phrases.length} renglones)`,
            h('textarea', { rows: x.phrases.length, wrap: 'off', onInput: (e) => set({ words: { ...settings.get().words, [x.id]: e.target.value.trim() ? e.target.value : '' } }) },
              x.phrases.map((_, i) => lyricOf(x, i)).join('\n')))),

        h('h3', null, 'Otros'),
        check('voice', 'Voz que lee las instrucciones'),
        h('label', { class: 'opt col' }, 'Sensibilidad del micrófono',
          h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.micSensitivity, onInput: (e) => set({ micSensitivity: Number(e.target.value) }) })),
        h('div', { class: 'row' }, h('a', { class: 'btn secondary small', href: '#/copia' }, '💾 Copia de su progreso')),
        bigButton('🗑️ Borrar progreso y stickers', () => {
          if (confirm('¿Borrar todo el progreso?')) prog.reset();
        }, 'danger small'),
        versionLine(),
      ),
    ),
  );
}
