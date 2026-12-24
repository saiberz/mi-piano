// Printable song sheets: one A4 page per song, so new songs just add pages.
// Print all of them, or only one with its own button.
import { h, topbar } from './ui.js';
import { SONGS } from './lessons/data.js';
import { isBlack, noteName, color, char } from './notes.js';
import { flatten } from './modes/song.js';
import { lyricOf } from './settings.js';

const C4 = 60;

// Key map from the song's lowest to highest note (at least Do central to Do agudo).
// Keys the song uses are colored; the rest stay plain.
function keyMap(used) {
  const lo = Math.min(C4, ...used);
  const hi = Math.max(C4 + 12, ...used);
  const notes = [];
  for (let m = lo; m <= hi; m++) notes.push(m);
  const whites = notes.filter((m) => !isBlack(m));
  const w = 100 / whites.length;
  let wi = 0;
  const keys = [];
  for (const m of notes) {
    if (isBlack(m)) {
      if (wi > 0) keys.push(h('div', { class: `pk black${used.has(m) ? ' on' : ''}`, style: { left: `${wi * w - w * 0.3}%`, width: `${w * 0.6}%` } },
        used.has(m) && h('b', null, noteName(m))));
      continue;
    }
    const on = used.has(m);
    keys.push(h('div', { class: `pk white${on ? ' on' : ''}${m === C4 ? ' middle' : ''}`, style: { left: `${wi * w}%`, width: `${w}%`, '--c': color(m) } },
      on && h('span', { class: 'pk-emoji' }, char(m).emoji),
      h('b', null, noteName(m)),
      m === C4 && h('small', null, 'central'),
      m < C4 && h('small', null, 'grave'),
      m > C4 + 11 && h('small', null, 'agudo')));
    wi++;
  }
  return h('div', { class: 'pkb' }, keys);
}

function chip(m, beats) {
  const len = beats >= 2 ? ' long' : beats < 1 ? ' short' : '';
  return h('span', { class: `pchip${len}`, style: { '--c': color(m) } },
    h('span', { class: 'pchip-emoji' }, char(m).emoji),
    h('b', null, noteName(m), m < C4 && h('sup', null, '↓'), m >= C4 + 12 && h('sup', null, '↑')));
}

function printOnly(sheet) {
  sheet.classList.add('print-me');
  document.body.classList.add('print-one');
  window.addEventListener('afterprint', () => {
    sheet.classList.remove('print-me');
    document.body.classList.remove('print-one');
  }, { once: true });
  window.print();
}

function songSheet(song) {
  const notes = flatten(song);
  const used = new Set(notes.map((n) => n.m));
  const hasLow = [...used].some((m) => m < C4);
  const hasHigh = [...used].some((m) => m >= C4 + 12);
  const sheet = h('article', { class: `sheet${song.phrases.length > 8 ? ' many' : ''}` },
    h('header', { class: 'sheet-head' },
      h('h1', null, h('span', null, song.emoji), ' ', song.title),
      h('span', { class: 'sheet-level' }, '⭐'.repeat(song.level))),
    keyMap(used),
    h('p', { class: 'legend' },
      h('span', { class: 'pchip long', style: { '--c': '#bbb' } }, h('b', null, 'larga')), ' mantén la tecla   ',
      h('span', { class: 'pchip short', style: { '--c': '#bbb' } }, h('b', null, 'corta')), ' rápido',
      hasLow && h('span', null, '   ', h('b', null, '↓'), ' nota grave, a la izquierda del Do central'),
      hasHigh && h('span', null, '   ', h('b', null, '↑'), ' nota aguda, desde el Do agudo')),
    h('div', { class: 'pphrases' },
      song.phrases.map((_, pi) =>
        h('div', { class: 'pphrase' },
          h('p', null, lyricOf(song, pi)),
          h('div', { class: 'pchips' }, notes.filter((n) => n.phrase === pi).map((n) => chip(n.m, n.beats)))))),
    h('footer', { class: 'sheet-foot' }, 'Do está a la izquierda de las dos teclas negras · Fa está a la izquierda de las tres teclas negras'),
  );
  return h('div', { class: 'sheet-wrap' },
    h('button', { class: 'btn secondary small no-print', onClick: () => printOnly(sheet) }, `🖨️ Imprimir solo “${song.title}”`),
    sheet);
}

// Shrink a sheet's note boxes until its song fits one A4 page (297 / 210 tall).
function fit(sheet) {
  sheet.classList.add('measuring');
  for (let chip = 17; chip >= 9; chip -= 0.5) {
    sheet.style.setProperty('--chip', `${chip}mm`);
    sheet.style.setProperty('--chip-font', `${(chip * 1.12).toFixed(1)}px`);
    if (sheet.scrollHeight <= sheet.offsetWidth * (295 / 210)) break;
  }
  sheet.classList.remove('measuring');
}

// On screens narrower than A4, show the sheets smaller (printing is unaffected).
function zoomToScreen(root) {
  const wraps = root.querySelectorAll('.sheet-wrap');
  const sheet = root.querySelector('.sheet');
  if (!sheet) return;
  wraps.forEach((w) => { w.style.zoom = ''; });
  const z = Math.min(1, (root.clientWidth - 24) / sheet.offsetWidth);
  wraps.forEach((w) => { w.style.zoom = z; });
}

export function cheatsheet(root, signal) {
  root.append(
    h('div', { class: 'screen list print-screen' },
      h('div', { class: 'no-print' }, topbar('🖨️ Hojas de canciones', '#/canciones')),
      h('div', { class: 'no-print print-bar' },
        h('button', { class: 'btn primary', onClick: () => window.print() }, `🖨️ Imprimir todas (${SONGS.length} hojas)`),
        h('p', { class: 'hint' }, 'Una canción por hoja A4. En la ventana de impresión elige "A4" y activa "Gráficos de fondo" para ver los colores.')),
      SONGS.map(songSheet),
    ),
  );
  root.querySelectorAll('.sheet').forEach(fit);
  zoomToScreen(root);
  const onResize = () => zoomToScreen(root);
  window.addEventListener('resize', onResize);
  signal.addEventListener('abort', () => window.removeEventListener('resize', onResize));
}
