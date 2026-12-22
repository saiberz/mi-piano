// Menu, lists, stickers, parent settings and mic test.
import { h, topbar, starsRow, bigButton, speak } from './ui.js';
import { LESSONS, SONGS } from './lessons/data.js';
import { settings, prog } from './settings.js';
import { T } from './i18n.js';
import { NAMES, octave, noteName, color, isBlack } from './notes.js';
import { syncInputs, inputStatus } from './input/index.js';
import { onMicFrame } from './input/mic.js';
import { midiDeviceNames } from './input/midi.js';
import { mountKeyboard } from './keyboard.js';

export function menu(root) {
  const s = settings.get();
  const tile = (href, emoji, label, cls) =>
    h('a', { class: `tile ${cls}`, href }, h('span', { class: 'tile-emoji' }, emoji), h('span', null, label));
  root.append(
    h('div', { class: 'screen menu' },
      h('header', { class: 'menu-head' },
        h('h1', null, '🎹 ', T.appName),
        h('a', { class: 'gear', href: '#/ajustes', 'aria-label': T.settings }, '⚙️'),
      ),
      h('p', { class: 'greet' }, `${T.hello(s.name)} ${T.whatToday}`),
      h('nav', { class: 'tiles' },
        tile('#/lecciones', '📚', T.lessons, 't1'),
        tile('#/canciones', '🎵', T.songs, 't2'),
        tile('#/libre', '🎹', T.freePlay, 't3'),
        tile('#/simon', '🦜', T.simon, 't4'),
        tile('#/practica', '🧩', '¿Dónde está?', 't6'),
        tile('#/rana', '🐸', '¿Qué nota es?', 't7'),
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
  root.append(
    h('div', { class: 'screen list' },
      topbar(`🎵 ${T.songs}`),
      h('div', { class: 'cards' },
        SONGS.map((s) =>
          h('a', { class: 'item', href: `#/cancion/${s.id}` },
            h('span', { class: 'item-emoji' }, s.emoji),
            h('span', { class: 'item-title' }, s.title, h('small', null, '⭐'.repeat(s.level) + ' dificultad')),
            starsRow(prog.stars('songs', s.id)),
          )),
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
function parentGate(root) {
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
      topbar(`⚙️ ${T.settings}`),
      h('div', { class: 'card intro' },
        h('p', { class: 'say' }, 'Zona de adultos'),
        h('p', null, 'Mantén presionado el botón 3 segundos.'),
        h('button', { class: 'btn primary gate', onPointerdown: start, onPointerup: stop, onPointerleave: stop, onPointercancel: stop },
          '🔒 Mantener', bar),
      ),
    ),
  );
}

export function settingsScreen(root, signal) {
  if (!sessionStorage.getItem('mipiano.gate')) return parentGate(root);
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
    const midi = inputStatus.midi === 'ok' ? `🎹 USB: ${devs.length ? devs.join(', ') : 'conecta el teclado'}` : inputStatus.midi === 'error' ? '🎹 USB: este navegador no tiene MIDI' : '🎹 USB: apagado';
    status.replaceChildren(mic, h('br'), midi, !window.isSecureContext && h('div', { class: 'warn' }, '⚠️ Abre el sitio con https:// para usar el micrófono y el USB.'));
  };
  renderStatus();
  const onInputs = () => renderStatus();
  window.addEventListener('inputs-changed', onInputs);
  signal.addEventListener('abort', () => window.removeEventListener('inputs-changed', onInputs));

  root.append(
    h('div', { class: 'screen list settings' },
      topbar(`⚙️ ${T.settings}`),
      h('div', { class: 'card form' },
        h('label', { class: 'opt col' }, 'Nombre del niño',
          h('input', { type: 'text', value: s.name, maxlength: 20, onInput: (e) => set({ name: e.target.value.trim() }) })),

        h('h3', null, '¿Cómo escucha el sitio?'),
        h('p', { class: 'hint' }, 'Tocar la pantalla siempre funciona.'),
        check('mic', 'Escuchar el piano con el micrófono', syncInputs),
        check('midi', 'Teclado conectado por cable USB (MIDI)', syncInputs),
        status,
        h('a', { class: 'btn secondary small', href: '#/mic' }, '🎤 Probar el micrófono'),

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
        check('exactOctave', 'Exigir la octava exacta (si no, cualquier Do vale como Do)'),

        h('h3', null, 'Otros'),
        check('voice', 'Voz que lee las instrucciones'),
        h('label', { class: 'opt col' }, 'Sensibilidad del micrófono',
          h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: s.micSensitivity, onInput: (e) => set({ micSensitivity: Number(e.target.value) }) })),
        bigButton('🗑️ Borrar progreso y stickers', () => {
          if (confirm('¿Borrar todo el progreso?')) prog.reset();
        }, 'danger small'),
      ),
    ),
  );
}

export function micTest(root, signal) {
  const big = h('div', { class: 'mic-note' }, '…');
  const hz = h('div', { class: 'mic-hz' });
  const meter = h('div', { class: 'meter-fill' });
  const msg = h('p', { class: 'say' }, 'Toca una tecla del piano real');
  root.append(
    h('div', { class: 'screen game' },
      topbar('🎤 Probar el micrófono', '#/ajustes'),
      h('main', { class: 'stage' },
        h('div', { class: 'card intro' }, msg, big, hz, h('div', { class: 'meter' }, meter))),
    ),
  );
  mountKeyboard(root.firstChild, signal);
  if (!settings.get().mic) {
    msg.textContent = 'El micrófono está apagado. Actívalo en Ajustes.';
    return;
  }
  syncInputs();
  let last = 0;
  const off = onMicFrame(({ rms, hz: f, midi, muted }) => {
    meter.style.width = Math.min(100, rms * 600) + '%';
    meter.classList.toggle('muted', !!muted);
    if (midi != null) {
      big.textContent = `${NAMES[((midi % 12) + 12) % 12]}${octave(midi)}`;
      big.style.color = color(midi);
      hz.textContent = `${f.toFixed(1)} Hz`;
      last = performance.now();
    } else if (performance.now() - last > 1500) {
      big.textContent = '…';
      big.style.color = '';
      hz.textContent = '';
    }
  });
  signal.addEventListener('abort', off);
}
