// "Su avance": page for adults. How much he practised, which notes are hard, and what he played.
import { h, topbar } from '../ui.js';
import { SONGS } from '../lessons/data.js';
import { practiceLog, dayKey } from '../log.js';
import { prog } from '../settings.js';
import { noteName, octave, color } from '../notes.js';

const DAYS = 14;
const MIN_TRIES = 5; // fewer tries say nothing about a note

const minutes = (ms) => (ms > 0 ? Math.max(1, Math.round(ms / 60000)) : 0);
const name = (m) => `${noteName(m)}${octave(m)}`;

function daysChart(days) {
  const last = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (DAYS - 1 - i));
    return { d, min: minutes(days[dayKey(d)]?.ms || 0) };
  });
  const top = Math.max(10, ...last.map((x) => x.min));
  return h('div', { class: 'days' }, last.map(({ d, min }) =>
    h('div', { class: 'day' },
      h('small', null, min || ''),
      h('span', { class: 'day-bar', style: { height: `${(min / top) * 90}px` } }),
      h('small', null, 'DLMMJVS'[d.getDay()], h('br'), d.getDate()))));
}

function hardNotes(notes) {
  const hard = Object.entries(notes)
    .map(([m, n]) => ({ m: Number(m), ...n, share: n.wrong / n.tries }))
    .filter((n) => n.tries >= MIN_TRIES && n.share >= 0.15)
    .sort((a, b) => b.share - a.share)
    .slice(0, 5);
  if (!hard.length) return h('p', null, 'Ninguna por ahora. Aparecen aquí cuando falla una nota varias veces.');
  return h('ul', { class: 'hard' }, hard.map((n) => {
    const [instead] = Object.entries(n.as).sort((a, b) => b[1] - a[1])[0];
    return h('li', null,
      h('b', { style: { color: color(n.m) } }, name(n.m)),
      ` falla ${Math.round(n.share * 100)} % de las veces. Lo que más toca en su lugar: ${name(Number(instead))}.`);
  }));
}

function songRow(song) {
  const steps = Math.min(4, prog.songSteps(song.id));
  const extras = [5, 6].filter((n) => prog.extraDone(song.id, n)).map((n) => (n === 5 ? '🤝' : '🥁')).join(' ');
  return h('li', null, `${song.emoji} ${song.title}: paso ${steps} de 4 `, '★'.repeat(prog.stars('songs', song.id)), ` ${extras}`);
}

// Expected notes in a row; a wrong one shows what he played under it.
function sessionRow(s) {
  const when = new Date(s.t).toLocaleString('es', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  if (s.tries) {
    const { right, wrong } = s.tries;
    return h('p', { class: 'session' }, when, ' · ', h('b', null, s.title), ` · ${right} ${right === 1 ? 'acierto' : 'aciertos'}, ${wrong} ${wrong === 1 ? 'error' : 'errores'}`);
  }
  const wrong = s.notes.filter((n) => !n[2]).length;
  return h('details', { class: 'session' },
    h('summary', null,
      when,
      ' · ', h('b', null, s.title), ` · ${s.notes.length} notas, ${wrong} ${wrong === 1 ? 'error' : 'errores'}`),
    h('div', { class: 'heard' }, s.notes.map(([want, played, ok]) =>
      h('span', { class: `heard-note ${ok ? '' : 'miss'}` },
        h('b', null, want === null ? '•' : name(want)),
        !ok && h('small', null, played === null ? 'no tocó' : `tocó ${name(played)}`)))));
}

export function progressScreen(root) {
  const { days, notes, sessions } = practiceLog();
  root.append(h('div', { class: 'screen list settings' },
    topbar('📊 Su avance', '#/ajustes'),
    h('div', { class: 'card form' },
      h('h3', null, `Minutos de práctica (últimos ${DAYS} días)`),
      daysChart(days),
      h('h3', null, 'Notas que le cuestan'),
      hardNotes(notes),
      h('h3', null, 'Canciones'),
      h('ul', { class: 'hard' }, SONGS.filter((s) => prog.songSteps(s.id) > 0).map(songRow)),
      !SONGS.some((s) => prog.songSteps(s.id) > 0) && h('p', null, 'Todavía no empieza ninguna.'),
      h('h3', null, 'Lo que tocó'),
      h('p', { class: 'hint' }, 'Arriba, la nota que tocaba. En naranja, los errores y lo que tocó en su lugar.'),
      sessions.length ? [...sessions].reverse().map(sessionRow) : h('p', null, 'Todavía no hay nada.'),
      h('p', { class: 'hint version' }, 'Todo esto se guarda solo en este aparato.'))));
}
