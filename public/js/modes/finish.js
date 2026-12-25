// End-of-activity screen: stars, sticker, confetti.
import { h, confetti, speak, starsRow, bigButton } from '../ui.js';
import { fanfare } from '../audio.js';
import { T, pick, PRAISE } from '../i18n.js';
import { finishButtons } from '../today.js';

// hard: { lyric, start } offers to practise the part he missed most.
export function finishScreen(stage, { stars, sticker, newSticker, text, advice, hard, message = T.done, buttons }) {
  fanfare();
  confetti();
  const praise = pick(PRAISE);
  const msg = `${praise} ${message}`;
  speak([praise, message, newSticker && T.newSticker, advice, hard && T.hardPart]);
  stage.replaceChildren(
    h('div', { class: 'card finish' },
      h('p', { class: 'say' }, msg),
      stars != null && starsRow(stars),
      text && h('p', null, text),
      advice && h('p', { class: 'hint-line' }, `💡 ${advice}`),
      sticker && h('div', { class: 'sticker-won' }, h('span', { class: 'big-emoji' }, sticker), newSticker && h('p', null, T.newSticker)),
      hard && h('div', { class: 'hard-part' },
        h('p', null, T.hardPart),
        bigButton(`🐢 ${hard.lyric}`, hard.start, 'gold')),
      h('div', { class: 'row' }, finishButtons(buttons).map(([label, fn, cls]) => bigButton(label, fn, cls))),
    ),
  );
}
