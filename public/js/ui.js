// Small DOM helpers, voice, confetti and shared UI pieces.
import { settings } from './settings.js';
import { T } from './i18n.js';
import { color, char, noteName } from './notes.js';
import { inputStatus } from './input/index.js';

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv);
        else el.style[sk] = sv;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new DOMException('aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

// ---- voice (Spanish text-to-speech) ----
let voice;
function pickVoice() {
  if (voice !== undefined || !('speechSynthesis' in window)) return voice;
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return undefined;
  const pref = ['es-MX', 'es-US', 'es-419', 'es-CO', 'es-ES'];
  voice =
    pref.map((l) => voices.find((v) => v.lang.replace('_', '-') === l)).find(Boolean) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('es')) ||
    null;
  return voice;
}
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => ((voice = undefined), pickVoice());

export function speak(text) {
  if (!settings.get().voice || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s¿?¡!,.:-]/gu, ''));
  u.lang = 'es-MX';
  const v = pickVoice();
  if (v) u.voice = v;
  u.rate = 0.95;
  u.pitch = 1.1;
  speechSynthesis.speak(u);
}

// ---- confetti ----
export function confetti() {
  const layer = h('div', { class: 'confetti' });
  const bits = ['🎉', '⭐', '🎵', '✨', '🎶', '🌟'];
  for (let i = 0; i < 40; i++) {
    const piece = h('span', {
      style: {
        left: Math.random() * 100 + '%',
        animationDelay: Math.random() * 0.6 + 's',
        animationDuration: 1.6 + Math.random() * 1.4 + 's',
        fontSize: 18 + Math.random() * 22 + 'px',
      },
    }, bits[i % bits.length]);
    layer.append(piece);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3500);
}

// ---- shared pieces ----
export function topbar(title, backHref = '#/') {
  const mic = inputStatus.mic === 'ok' ? '🎤' : '';
  const midi = inputStatus.midi === 'ok' ? '🎹' : '';
  return h('header', { class: 'topbar' },
    h('a', { class: 'back', href: backHref, 'aria-label': T.back }, '⬅'),
    h('h1', null, title),
    h('span', { class: 'status', title: 'Entradas activas' }, mic, midi),
  );
}

export function noteChip(m, extra = '') {
  return h('span', { class: `chip ${extra}`, style: { '--c': color(m) } },
    h('span', { class: 'chip-emoji' }, char(m).emoji),
    h('span', { class: 'chip-name' }, noteName(m)),
  );
}

export function starsRow(n, max = 3) {
  return h('span', { class: 'stars', 'aria-label': `${n} de ${max} estrellas` },
    Array.from({ length: max }, (_, i) => h('span', { class: i < n ? 'on' : 'off' }, '★')));
}

export function bigButton(label, onClick, cls = '') {
  return h('button', { class: `btn ${cls}`, onClick }, label);
}

// Right-hand finger numbers, highlighting the ones in use.
export function hand(fingersOn = []) {
  const names = ['pulgar', 'índice', 'medio', 'anular', 'meñique'];
  return h('div', { class: 'hand' },
    names.map((n, i) => h('div', { class: `finger ${fingersOn.includes(i + 1) ? 'on' : ''}` },
      h('b', null, i + 1), h('small', null, n))));
}
