// "Probar el micrófono": a step-by-step check that the tablet hears the real piano.
//  1. secure connection  2. mic permission  3. sound reaches the app (level meter)  4. notes are recognized
import { h, topbar, bigButton } from '../ui.js';
import { settings } from '../settings.js';
import { syncInputs, inputStatus, onNote } from '../input/index.js';
import { midiConnected } from '../input/midi.js';
import { onMicFrame, micActive, threshold } from '../input/mic.js';
import { ac } from '../audio.js';
import { mountKeyboard } from '../keyboard.js';
import { NAMES, octave, color, pc, isBlack, WHITE_C4_C5 } from '../notes.js';

const OK = '✅';
const BAD = '❌';
const WAIT = '⏳';

function step(n, title) {
  const icon = h('span', { class: 'check-icon' }, WAIT);
  const body = h('div', { class: 'check-body' });
  const el = h('section', { class: 'check' }, icon, h('div', null, h('h3', null, `${n}. ${title}`), body));
  return { el, icon, body, set: (i) => (icon.textContent = i) };
}

export function micTest(root, signal) {
  const stage = h('main', { class: 'stage mictest' });
  root.append(h('div', { class: 'screen game' }, topbar('🎤 Probar el micrófono', '#/ajustes'), stage));
  mountKeyboard(root.firstChild, signal);

  // 1. secure connection
  const s1 = step(1, 'Conexión segura');
  const secure = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  s1.set(secure ? OK : BAD);
  s1.body.append(secure ? 'Bien: el sitio se abrió con https://' : 'El micrófono solo funciona con https://. Abre https://saiberz.github.io/mi-piano/');

  // 2. permission
  const s2 = step(2, 'Permiso del micrófono');
  const s2text = h('p');
  const startBtn = bigButton('🎤 Activar micrófono', start, 'primary');
  s2.body.append(s2text, startBtn);

  // 3. sound level
  const s3 = step(3, '¿Llega el sonido?');
  const fill = h('div', { class: 'meter-fill' });
  const line = h('div', { class: 'meter-line' });
  const levelText = h('p', null, 'Habla o toca el piano: la barra verde debe moverse y pasar la línea.');
  const sens = h('input', {
    type: 'range', min: 0, max: 1, step: 0.05, value: settings.get().micSensitivity,
    onInput: (e) => settings.set({ micSensitivity: Number(e.target.value) }),
  });
  s3.body.append(levelText, h('div', { class: 'meter' }, fill, line),
    h('label', { class: 'opt col' }, 'Sensibilidad (si la barra no pasa la línea, súbela)', sens));

  // 4. notes
  const s4 = step(4, '¿Reconoce las notas?');
  const big = h('div', { class: 'mic-note' }, '…');
  const hz = h('div', { class: 'mic-hz' }, ' ');
  const targets = WHITE_C4_C5.slice(0, 7);
  const found = new Set();
  const chips = targets.map((m) => h('span', { class: 'test-chip', style: { '--c': color(m) } }, NAMES[pc(m)]));
  s4.body.append(
    h('p', null, 'Toca en el piano cada nota, una por una, sin prisa. Cada nota reconocida se pone de color.'),
    midiConnected() && h('p', { class: 'warn' }, 'Hay un piano conectado por USB: mientras siga conectado, los juegos usan el cable y no el micrófono.'),
    big, hz, h('div', { class: 'chips' }, chips));

  stage.replaceChildren(h('div', { class: 'card checks' }, s1.el, s2.el, s3.el, s4.el));

  function showPermission() {
    if (micActive()) {
      s2.set(OK);
      s2text.textContent = 'Bien: el micrófono está activado.';
      startBtn.hidden = true;
      return;
    }
    if (inputStatus.mic === 'denied') {
      s2.set(BAD);
      s2text.replaceChildren(
        'Chrome bloqueó el micrófono. Para permitirlo:', h('br'),
        '• En la tableta: toca el ícono a la izquierda de la dirección (arriba) → Permisos → Micrófono → Permitir.', h('br'),
        '• Si no deja cambiarlo: app Family Link → el perfil del niño → Controles → Google Chrome → Permisos de sitios → Micrófono → permitir.', h('br'),
        'Luego recarga la página y vuelve a probar.');
      startBtn.hidden = false;
      return;
    }
    if (inputStatus.mic === 'error') {
      s2.set(BAD);
      s2text.replaceChildren('No se pudo abrir el micrófono. ', h('small', null, inputStatus.micError || ''));
      startBtn.hidden = false;
      return;
    }
    s2.set(WAIT);
    s2text.textContent = 'Toca el botón y elige "Permitir" cuando Chrome pregunte.';
  }

  async function start() {
    ac();
    settings.set({ mic: true });
    s2text.textContent = 'Esperando permiso…';
    await syncInputs();
    showPermission();
  }

  showPermission();
  if (settings.get().mic && !micActive()) start();

  // live level + pitch
  let heardSound = false;
  let lastPitch = 0;
  const offFrame = onMicFrame(({ rms, hz: f, midi, muted }) => {
    const scale = (x) => Math.min(100, Math.sqrt(x / 0.15) * 100); // sqrt so quiet sounds are visible
    fill.style.width = scale(rms) + '%';
    line.style.left = scale(threshold()) + '%';
    fill.classList.toggle('muted', !!muted);
    fill.classList.toggle('loud', rms >= threshold());
    if (rms >= threshold() && !muted && !heardSound) {
      heardSound = true;
      s3.set(OK);
      levelText.textContent = 'Bien: el sonido llega al micrófono.';
    }
    if (midi != null) {
      big.textContent = isBlack(midi) ? 'negra' : `${NAMES[pc(midi)]}`;
      big.style.color = color(midi);
      hz.textContent = `${NAMES[pc(midi)]}${octave(midi)} · ${f.toFixed(1)} Hz`;
      lastPitch = performance.now();
    } else if (performance.now() - lastPitch > 1500) {
      big.textContent = '…';
      big.style.color = '';
      hz.textContent = ' ';
    }
  });

  // confirmed notes (the same detection the games use)
  const offNote = onNote(({ midi, source }) => {
    if (source !== 'mic' || isBlack(midi)) return;
    const i = targets.findIndex((m) => pc(m) === pc(midi));
    if (i < 0) return;
    found.add(i);
    chips[i].classList.add('on');
    s4.set(found.size === targets.length ? OK : found.size ? '🙂' : WAIT);
  });

  const onInputs = () => showPermission();
  window.addEventListener('inputs-changed', onInputs);
  signal.addEventListener('abort', () => {
    offFrame();
    offNote();
    window.removeEventListener('inputs-changed', onInputs);
  });
}
