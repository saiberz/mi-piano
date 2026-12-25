// The notes of one phrase on a treble staff. Names and colors fade as he learns to read each note.
import { h } from './ui.js';
import { color, isBlack, noteName, octave, pc } from './notes.js';
import { settings, prog } from './settings.js';

const NS = 'http://www.w3.org/2000/svg';
const GAP = 16; // between staff lines
const BOTTOM = 112; // y of the lowest line (Mi)
const LEFT = 74; // room for the clef
const HEIGHT = 196;
const NAME_Y = 188;
const INK = '#2b2240';
const DIATONIC = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };

function s(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.append(...kids);
  return el;
}

// Steps above the lowest line: Mi4 = 0, Fa4 = 1, Do central = -2. A sharp sits where its white note does.
const staffStep = (m) => octave(m) * 7 + DIATONIC[pc(isBlack(m) ? m - 1 : m)] - 30;
const yOf = (step) => BOTTOM - (step * GAP) / 2;

function clef() {
  // drawn, because many Android fonts have no clef character
  return s('path', {
    d: 'M31 101 C24 100 23 90 32 87 C43 84 51 93 48 103 C45 114 28 116 20 106 C11 94 19 80 31 69 C42 59 46 46 41 35 C38 29 32 33 30 43 C28 56 33 80 38 108 C40 122 39 133 30 133 C23 133 20 126 25 122',
    fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  });
}

// Drawn like the clef, to the left of the note head.
function sharp(y) {
  return s('path', {
    d: `M-24 ${y - 12} v26 M-18 ${y - 14} v26 M-28 ${y - 3} l14 -4 M-28 ${y + 7} l14 -4`,
    fill: 'none', stroke: INK, 'stroke-width': 2.5,
  });
}

function noteShape(m, beats, fill) {
  const g = s('g', {});
  const step = staffStep(m);
  const y = yOf(step);
  for (let l = -2; l >= step; l -= 2) g.append(s('line', { x1: -19, x2: 19, y1: yOf(l), y2: yOf(l), stroke: INK, 'stroke-width': 2.5 }));
  if (isBlack(m)) g.append(sharp(y));
  const open = beats >= 2;
  if (beats < 4) {
    const up = step < 4;
    const x = up ? 10 : -10;
    const end = up ? y - 50 : y + 50;
    g.append(s('line', { x1: x, x2: x, y1: y, y2: end, stroke: INK, 'stroke-width': 3 }));
    const flags = beats < 0.5 ? 2 : beats < 1 ? 1 : 0;
    for (let f = 0; f < flags; f++) {
      const fy = end + (up ? 12 : -12) * f;
      const d = up ? 1 : -1;
      g.append(s('path', { d: `M${x} ${fy} q 3 ${10 * d} 11 ${14 * d} q 4 ${6 * d} 0 ${14 * d}`, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round' }));
    }
  }
  const head = { cx: 0, cy: y, transform: `rotate(-18 0 ${y})` };
  g.append(s('ellipse', { ...head, rx: 11.5, ry: 8.5, fill: open ? '#fff' : fill, stroke: INK, 'stroke-width': 2 }));
  if (open) g.append(s('ellipse', { ...head, rx: 8.5, ry: 5.5, fill: '#fff', stroke: fill, 'stroke-width': 4 }));
  if ([0.75, 1.5, 3].includes(beats)) g.append(s('circle', { cx: 19, cy: step % 2 ? y : y - GAP / 2, r: 3, fill: INK }));
  return g;
}

// items: [{ m, beats }]. hidden: positions shown as "?" until played or revealed.
// fingerOf: note => finger number to show above it.
export function createStaff(items, { hidden = new Set(), fingerOf } = {}) {
  let x = LEFT + 16;
  const xs = items.map(({ m, beats }) => {
    if (isBlack(m)) x += 12; // room for the sharp
    const w = 38 + Math.min(beats, 4) * 14; // longer notes get more space
    const at = x + 19;
    x += w;
    return at;
  });
  const width = Math.max(x + 6, 380);
  const svg = s('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, class: 'staff', role: 'img', 'aria-label': 'Notas en el pentagrama' });
  for (let l = 0; l < 5; l++) svg.append(s('line', { x1: 6, x2: width - 6, y1: yOf(l * 2), y2: yOf(l * 2), stroke: '#8d86a0', 'stroke-width': 2 }));
  svg.append(clef());

  const cursor = s('rect', { y: 6, width: 42, height: HEIGHT - 8, rx: 14, class: 'staff-cursor' });
  svg.prepend(cursor); // behind the staff lines
  const groups = items.map((_, k) => {
    // position on the outer group, so animations can move the inner one
    const inner = s('g', {});
    svg.append(s('g', { transform: `translate(${xs[k]} 0)` }, inner));
    return inner;
  });

  let current = 0;
  let peeking = false;
  const helped = new Set(); // positions whose name is shown because he got stuck

  function render() {
    const always = settings.get().notation === 'color';
    items.forEach(({ m, beats }, k) => {
      const g = groups[k];
      g.setAttribute('class', `staff-note${k < current ? ' done' : ''}`);
      if (hidden.has(k) && k >= current && !peeking && !helped.has(k)) {
        g.replaceChildren(
          s('rect', { x: -17, y: yOf(4) - 24, width: 34, height: 48, rx: 10, fill: '#ede9fe', stroke: '#8b5cf6', 'stroke-width': 2 }),
          s('text', { y: yOf(4) + 10, class: 'staff-q' }, '?'));
        return;
      }
      const level = always || helped.has(k) ? 0 : prog.readLevel(m);
      g.replaceChildren(noteShape(m, beats, level < 2 ? color(m) : INK));
      if (fingerOf) g.append(s('circle', { cy: 22, r: 13, fill: '#ede9fe' }), s('text', { y: 28, class: 'staff-finger' }, fingerOf(m)));
      if (level < 1) g.append(s('text', { y: NAME_Y, class: 'staff-name' }, noteName(m)));
    });
    cursor.style.display = current < items.length ? '' : 'none';
    if (current < items.length) cursor.setAttribute('x', xs[current] - 21);
  }
  render();

  return {
    el: h('div', { class: 'staff-wrap' }, svg),
    setCurrent(k) { current = k; render(); },
    reveal() { peeking = true; render(); },
    showName(k) { helped.add(k); render(); },
    isHidden: (k) => hidden.has(k) && !peeking,
    shake(k) {
      const g = groups[k];
      g.classList.add('shake');
      setTimeout(() => g.classList.remove('shake'), 450);
    },
  };
}
