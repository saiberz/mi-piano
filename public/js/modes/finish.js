// End-of-activity screen: stars, sticker, confetti.
import { h, confetti, speak, starsRow, bigButton } from '../ui.js';
import { fanfare } from '../audio.js';
import { T, pick, PRAISE } from '../i18n.js';

export function finishScreen(stage, { stars, sticker, newSticker, buttons }) {
  fanfare();
  confetti();
  const praise = pick(PRAISE);
  const msg = `${praise} ${T.done}`;
  speak([praise, T.done, newSticker && T.newSticker]);
  stage.replaceChildren(
    h('div', { class: 'card finish' },
      h('p', { class: 'say' }, msg),
      stars != null && starsRow(stars),
      sticker && h('div', { class: 'sticker-won' }, h('span', { class: 'big-emoji' }, sticker), newSticker && h('p', null, T.newSticker)),
      h('div', { class: 'row' }, buttons.map(([label, fn, cls]) => bigButton(label, fn, cls))),
    ),
  );
}
