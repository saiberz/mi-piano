// Lesson screen: run the steps in order, then show stars.
import { h, topbar } from '../ui.js';
import { mountKeyboard } from '../keyboard.js';
import { STEPS } from './steps.js';
import { finishScreen } from './finish.js';
import { LESSONS, lessonById } from '../lessons/data.js';
import { prog, starsFor } from '../settings.js';
import { T } from '../i18n.js';
import { begin } from '../log.js';

const restart = () => window.dispatchEvent(new Event("hashchange"));

export function gameLayout(root, signal, title, back) {
  begin(title);
  const stage = h('main', { class: 'stage' });
  root.append(h('div', { class: 'screen game' }, topbar(title, back), stage));
  const kb = mountKeyboard(root.firstChild, signal);
  return { stage, kb };
}

export async function lessonScreen(root, signal, id) {
  const lesson = lessonById(id);
  if (!lesson) return (location.hash = '#/lecciones');
  const { stage, kb } = gameLayout(root, signal, `${lesson.emoji} ${lesson.title}`, '#/lecciones');
  let mistakes = 0;
  for (const step of lesson.steps) mistakes += await STEPS[step.kind](stage, kb, step, signal);
  const hadSticker = prog.stars('lessons', id) > 0;
  const stars = starsFor(mistakes);
  prog.setStars('lessons', id, stars);
  const idx = LESSONS.indexOf(lesson);
  const next = LESSONS[idx + 1];
  finishScreen(stage, {
    stars,
    sticker: lesson.sticker,
    newSticker: !hadSticker,
    buttons: [
      [`↺ ${T.again}`, restart, 'secondary'],
      next
        ? [`${T.next}: ${next.title} ➜`, () => (location.hash = `#/leccion/${next.id}`), 'primary']
        : [`🎵 ${T.songs}`, () => (location.hash = '#/canciones'), 'primary'],
    ],
  });
}
