// "Hoy": today's short session, one big button at a time.
import { h, speak, topbar, bigButton, confetti } from '../ui.js';
import { today, anotherRound } from '../today.js';
import { T } from '../i18n.js';

export function todayScreen(root) {
  const { items, done } = today();
  const next = items[done];
  if (!next) confetti();
  speak(!next ? T.todayDone : done ? T.todayGo : T.todayIntro);
  root.append(h('div', { class: 'screen list' },
    topbar(`▶ ${T.today}`),
    h('main', { class: 'stage' }, h('div', { class: 'card today' },
      h('p', { class: 'say' }, !next ? T.todayDone : done ? T.todayGo : T.todayIntro),
      h('div', { class: 'today-steps' }, items.map((x, i) =>
        h('div', { class: `today-step ${i < done ? 'done' : i === done ? 'now' : ''}` },
          h('small', null, x.kind),
          h('span', { class: 'big-emoji' }, i < done ? '✅' : x.emoji),
          h('b', null, x.title)))),
      h('div', { class: 'row' }, next
        ? h('a', { class: 'btn primary today-go', href: next.href }, `▶ ${next.title}`)
        : [
          bigButton('🎵 Canciones', () => (location.hash = '#/canciones'), 'primary'),
          bigButton('🎹 Juego libre', () => (location.hash = '#/libre'), 'secondary'),
          bigButton('↺ Otra ronda', () => { anotherRound(); window.dispatchEvent(new Event('hashchange')); }, 'secondary'),
        ])))));
}
