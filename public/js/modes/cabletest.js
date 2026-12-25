// "Probar el cable": a step-by-step check that the tablet hears the piano through USB.
//  1. the browser can do it  2. permission  3. the piano is found  4. notes arrive
import { h, topbar, bigButton, checkStep } from '../ui.js';
import { settings } from '../settings.js';
import { syncInputs, inputStatus, onNote } from '../input/index.js';
import { midiDeviceNames, pianoNames } from '../input/midi.js';
import { mountKeyboard } from '../keyboard.js';
import { NAMES, octave, color, pc, isBlack, WHITE_C4_C5 } from '../notes.js';
import { VERSION } from '../version.js';

const OK = '✅';
const BAD = '❌';
const WAIT = '⏳';

const list = (...items) => h('ul', null, items.map((x) => h('li', null, x)));

export function cableTest(root, signal) {
  const stage = h('main', { class: 'stage checks-stage' });
  root.append(h('div', { class: 'screen game' }, topbar('🎹 Probar el cable', '#/ajustes'), stage));
  mountKeyboard(root.firstChild, signal);

  const s1 = checkStep(1, 'Navegador');
  const canDoIt = window.isSecureContext && !!navigator.requestMIDIAccess;
  s1.set(canDoIt ? OK : BAD);
  s1.body.append(canDoIt ? 'Bien: este navegador puede escuchar el piano por el cable.'
    : !window.isSecureContext ? 'El cable solo funciona con https://. Abre https://saiberz.github.io/mi-piano/'
      : 'Este navegador no puede usar el cable. Abre el sitio con Chrome.');

  const s2 = checkStep(2, 'Permiso');
  const s2text = h('div');
  const startBtn = bigButton('🎹 Activar el cable', start, 'primary');
  s2.body.append(s2text, startBtn);

  const s3 = checkStep(3, '¿Encuentra el piano?');
  const s4 = checkStep(4, '¿Llegan las notas?');
  const big = h('div', { class: 'mic-note' }, '…');
  const targets = WHITE_C4_C5.slice(0, 7);
  const chips = targets.map((m) => h('span', { class: 'test-chip', style: { '--c': color(m) } }, NAMES[pc(m)]));
  const s4text = h('div');
  s4.body.append(s4text, big, h('div', { class: 'chips' }, chips));

  const details = h('p', { class: 'hint' });
  stage.replaceChildren(h('div', { class: 'card checks' }, s1.el, s2.el, s3.el, s4.el, details));

  let asking = false;
  let notes = 0;
  const found = new Set();

  function show() {
    const status = inputStatus.midi;
    const allowed = status === 'ok';
    const pianos = pianoNames();

    s2.set(allowed ? OK : status ? BAD : WAIT);
    startBtn.hidden = allowed || !canDoIt;
    startBtn.disabled = asking;
    if (asking) s2text.replaceChildren('Esperando permiso… Si Chrome pregunta, elige "Permitir".');
    else if (allowed) s2text.replaceChildren('Bien: el cable está activado.');
    else if (status === 'denied') {
      s2text.replaceChildren('Chrome no dio permiso. Para permitirlo:', list(
        'Toca el ícono a la izquierda de la dirección (arriba) → Permisos → dispositivos MIDI → Permitir.',
        'Si no deja cambiarlo, revisa los permisos de sitios de Chrome en la app Family Link.',
        'Luego recarga la página y vuelve a probar.'));
    } else if (status === 'error') s2text.replaceChildren('No se pudo activar. ', h('small', null, inputStatus.midiError || ''));
    else s2text.replaceChildren(canDoIt ? 'Toca el botón y elige "Permitir" si Chrome pregunta.' : 'Primero hay que resolver el paso 1.');

    s3.set(pianos.length ? OK : allowed ? BAD : WAIT);
    if (pianos.length) s3.body.replaceChildren(`Bien: ${pianos.join(', ')}`);
    else if (!allowed) s3.body.replaceChildren('Primero hay que activar el cable.');
    else {
      s3.body.replaceChildren('Todavía no aparece. Esta página lo muestra sola cuando lo encuentra. Revisa:', list(
        'El piano está prendido.',
        'El cable sale de la entrada USB TO HOST del piano (la cuadrada), no de USB TO DEVICE.',
        'El adaptador de la tableta es OTG (para conectar aparatos), no solo para cargar.',
        'Desconecta el cable y conéctalo otra vez con el piano prendido.',
        'Cierra otras apps de música que puedan estar usando el piano.',
        'Prueba otro cable: de menos de 3 metros y que no sea USB 3.0.'));
    }

    s4.set(found.size === targets.length ? OK : notes ? '🙂' : WAIT);
    if (found.size === targets.length) s4text.replaceChildren(h('b', null, '¡Listo! El sitio ya escucha el piano por el cable.'));
    else if (notes) s4text.replaceChildren('¡Sí llegan! Toca las que faltan: cada una se pone de color.');
    else if (!pianos.length) s4text.replaceChildren('Primero hay que encontrar el piano.');
    else s4text.replaceChildren('Toca en el piano las notas de Do a Si. Si no pasa nada, busca "Keyboard Out" en las funciones del piano (botón FUNCTION): debe estar en ON.');

    const browser = /(Edg|OPR|SamsungBrowser|Firefox|Chrome)\/\d+/.exec(navigator.userAgent)?.[0] || 'otro';
    const system = /Android \d+|CrOS|iPad|iPhone|Mac OS X|Windows|Linux/.exec(navigator.userAgent)?.[0] || 'otro';
    details.textContent = `Si algo falla, manda una foto de esta línea: ${VERSION} · ${system} · ${browser} · permiso: ${status || 'sin pedir'} · conectados: ${midiDeviceNames().join(', ') || 'ninguno'} · notas: ${notes}`;
  }

  async function start() {
    asking = true;
    settings.set({ midi: true });
    show();
    await syncInputs();
    asking = false;
    show();
  }

  show();

  const off = onNote(({ midi, source }) => {
    if (source !== 'midi') return;
    notes++;
    big.textContent = isBlack(midi) ? 'negra' : `${NAMES[pc(midi)]}${octave(midi)}`;
    big.style.color = isBlack(midi) ? '' : color(midi);
    const i = targets.findIndex((m) => pc(m) === pc(midi));
    if (i >= 0) {
      found.add(i);
      chips[i].classList.add('on');
    }
    show();
  });
  window.addEventListener('inputs-changed', show);
  signal.addEventListener('abort', () => {
    off();
    window.removeEventListener('inputs-changed', show);
  });
}
