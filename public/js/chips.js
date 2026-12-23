// The notes of one phrase as a row of colored chips.
import { h, noteChip } from './ui.js';

export function createChips(items, { hidden = new Set() } = {}) {
  const el = h('div', { class: 'chips song-row' });
  let current = 0;
  let peeking = false;
  function render() {
    el.replaceChildren(...items.map(({ m }, k) => {
      const state = k < current ? 'done' : k === current ? 'current' : '';
      return hidden.has(k) && k >= current && !peeking ? h('span', { class: `chip hidden ${state}` }, '?') : noteChip(m, state);
    }));
  }
  render();
  return {
    el,
    setCurrent(k) { current = k; render(); },
    reveal() { peeking = true; render(); },
    shake(k) { el.children[k]?.classList.add('shake'); setTimeout(() => el.children[k]?.classList.remove('shake'), 450); },
  };
}
