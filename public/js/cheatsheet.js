// Printable A4 sheet with every song, so he can practice without the screen.
import { h, topbar } from './ui.js';
import { SONGS } from './lessons/data.js';
import { T } from './i18n.js';
import { isBlack, noteName, color, char } from './notes.js';
import { flatten } from './modes/song.js';

const LOW = 55; // Sol grave (Cumpleaños feliz starts there)
const HIGH = 72; // Do agudo

// A small keyboard from Sol grave to Do agudo with each key's color, name and character.
function keyMap() {
  const notes = [];
  for (let m = LOW; m <= HIGH; m++) notes.push(m);
  const whites = notes.filter((m) => !isBlack(m));
  const w = 100 / whites.length;
  let wi = 0;
  const keys = [];
  for (const m of notes) {
    if (isBlack(m)) {
      keys.push(h('div', { class: 'pk black', style: { left: `${wi * w - w * 0.3}%`, width: `${w * 0.6}%` } }));
    } else {
      keys.push(h('div', { class: `pk white${m === 60 ? ' middle' : ''}${m < 60 ? ' low' : ''}`, style: { left: `${wi * w}%`, width: `${w}%`, '--c': color(m) } },
        h('span', { class: 'pk-emoji' }, char(m).emoji),
        h('b', null, noteName(m)),
        m === 60 && h('small', null, 'central'),
        m < 60 && h('small', null, 'grave'),
        m === 72 && h('small', null, 'agudo')));
      wi++;
    }
  }
  return h('div', { class: 'pkb' }, keys);
}

function chip(m, beats) {
  const len = beats >= 2 ? ' long' : beats < 1 ? ' short' : '';
  return h('span', { class: `pchip${len}`, style: { '--c': color(m) } },
    h('span', { class: 'pchip-emoji' }, char(m).emoji),
    h('b', null, noteName(m), m < 60 && h('sup', null, '↓')));
}

function songBlock(song) {
  const notes = flatten(song);
  return h('section', { class: 'psong' },
    h('h2', null, h('span', null, song.emoji), ' ', song.title, h('small', null, '⭐'.repeat(song.level))),
    song.phrases.map((p, pi) =>
      h('div', { class: 'pphrase' },
        h('p', null, p.lyric),
        h('div', { class: 'pchips' }, notes.filter((n) => n.phrase === pi).map((n) => chip(n.m, n.beats))))),
  );
}

export function cheatsheet(root) {
  root.append(
    h('div', { class: 'screen list print-screen' },
      h('div', { class: 'no-print' }, topbar(`🖨️ Hoja de canciones`, '#/canciones')),
      h('div', { class: 'no-print print-bar' },
        h('button', { class: 'btn primary', onClick: () => window.print() }, '🖨️ Imprimir'),
        h('p', { class: 'hint' }, 'Hoja A4. En la ventana de impresión elige "A4" y activa "Gráficos de fondo" para ver los colores.')),
      h('article', { class: 'sheet' },
        h('header', { class: 'sheet-head' },
          h('h1', null, `🎹 ${T.appName}: mis canciones`),
          h('p', null, 'Busca cada nota en tu piano usando las teclas negras: ',
            h('b', null, 'Do'), ' está a la izquierda de las dos negras, ',
            h('b', null, 'Fa'), ' a la izquierda de las tres negras.')),
        keyMap(),
        h('p', { class: 'legend' },
          h('span', { class: 'pchip long', style: { '--c': '#bbb' } }, h('b', null, 'larga')), ' = mantén la tecla más tiempo   ',
          h('span', { class: 'pchip short', style: { '--c': '#bbb' } }, h('b', null, 'corta')), ' = rápido   ',
          h('b', null, '↓'), ' = la nota grave, a la izquierda del Do central'),
        SONGS.map(songBlock),
      ),
    ),
  );
}
