// On-screen piano matching the real keyboard's range (35 keys by default).
import { h } from './ui.js';
import { isBlack, noteName, kidName, color, pc } from './notes.js';
import { settings, prog, MASTERED } from "./settings.js";
import { playNote } from './audio.js';
import { emit, onNote } from './input/index.js';

export function createKeyboard({ low, count, labels = "auto", onPress }) {
  const root = h('div', { class: 'kb', role: 'group', 'aria-label': 'Piano' });
  const keys = new Map();
  const notes = Array.from({ length: count }, (_, i) => low + i);
  const whiteCount = notes.filter((m) => !isBlack(m)).length;
  const w = 100 / whiteCount;
  let wi = 0;
  for (const m of notes) {
    const black = isBlack(m);
    const el = h('div', {
      class: `key ${black ? 'black' : 'white'}${m === 60 ? ' middle' : ''}`,
      'data-midi': m,
      style: black
        ? { left: `${wi * w - w * 0.31}%`, width: `${w * 0.62}%` }
        : { left: `${wi * w}%`, width: `${w}%`, '--c': color(m) },
    });
    if (!black) {
      if (labels !== "never") el.append(h("span", { class: "lbl" }, noteName(m)));
      wi++;
    }
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      press(m);
      onPress?.(m);
    });
    keys.set(m, el);
    root.append(el);
  }
  // "auto": a note's name fades, then hides, as he masters it; it comes back after mistakes.
  function refreshLabels() {
    for (const [m, el] of keys) {
      if (isBlack(m)) continue;
      const n = labels === "auto" ? prog.mastery(pc(m)) : 0;
      el.classList.toggle("lbl-fade", n >= MASTERED / 2 && n < MASTERED);
      el.classList.toggle("lbl-hide", n >= MASTERED);
    }
  }
  refreshLabels();

  root.addEventListener('contextmenu', (e) => e.preventDefault());

  function press(m) {
    const el = keys.get(m);
    if (!el) return;
    el.classList.add('down');
    setTimeout(() => el.classList.remove('down'), 220);
  }

  // A note heard from the real piano (mic/USB): the key lights up in its color and a name bubble pops out.
  function showPlayed(m) {
    const el = keys.get(m);
    if (!el) return;
    el.querySelector('.played')?.remove();
    el.classList.remove('heard');
    void el.offsetWidth;
    el.classList.add('heard');
    el.style.setProperty('--hc', isBlack(m) ? '#8b5cf6' : color(m));
    const bubble = h('span', { class: 'played', style: { '--hc': isBlack(m) ? '#6c3ce0' : color(m) } }, kidName(m));
    el.append(bubble);
    setTimeout(() => { bubble.remove(); el.classList.remove('heard'); }, 2500);
  }

  function flash(m, cls) {
    const el = keys.get(m);
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth; // restart the animation
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 600);
  }

  // Make target keys glow. allOctaves: every key with the same note name glows.
  function highlight(targets = [], { allOctaves = false } = {}) {
    const set = new Set(targets);
    const pcs = new Set(targets.map(pc));
    let any = false;
    for (const [m, el] of keys) {
      const on = allOctaves ? pcs.has(pc(m)) : set.has(m);
      el.classList.toggle('target', on);
      if (on) el.style.setProperty('--glow', color(m));
      any ||= on;
    }
    // Target outside this keyboard's range: show the same note in another octave instead.
    if (!any && targets.length && !allOctaves) highlight(targets, { allOctaves: true });
  }

  return { el: root, press, flash, highlight, refreshLabels, showPlayed, has: (m) => keys.has(m) };
}

// Keyboard wired to sound + the input bus. Shows presses coming from mic/MIDI too.
export function mountKeyboard(container, signal, { big = false } = {}) {
  const s = settings.get();
  const kb = createKeyboard({
    low: s.lowNote,
    count: s.keyCount,
    labels: s.labels,
    onPress: (m) => {
      playNote(m);
      emit(m, 'touch');
    },
  });
  const wrap = h('div', { class: `kb-wrap${big ? ' big' : ''}` }, kb.el);
  container.append(wrap);
  const off = onNote((e) => {
    if (e.source === 'touch') return;
    if (kb.has(e.midi)) kb.showPlayed(e.midi);
    else {
      // real keyboard octave differs: light the same note name on screen
      for (let m = e.midi % 12; m < 128; m += 12) if (kb.has(m)) { kb.showPlayed(m); break; }
    }
  });
  signal.addEventListener('abort', off);
  return kb;
}
