// "Copia de su progreso": page for adults. Saves the progress to a file and brings it back.
import { h, topbar, bigButton } from '../ui.js';
import { prog } from '../settings.js';
import { dayKey } from '../log.js';
import { makeBackup, readBackup, restoreBackup, summary } from '../backup.js';

const LAST = 'mipiano.lastBackup';
const when = (t) => new Date(t).toLocaleString('es', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
// .txt: Android only lets a website share some kinds of file, and .json isn't one of them
const makeFile = () => new File([makeBackup()], `mi-piano-${dayKey()}.txt`, { type: 'text/plain' });

export function backupScreen(root) {
  const now = h('p', { class: 'status-line' });
  const result = h('div', { class: 'backup-result' });

  function showNow() {
    const last = Number(localStorage.getItem(LAST));
    now.replaceChildren('En este aparato: ', h('b', null, summary(prog.get())), h('br'), last ? `Última copia: ${when(last)}` : 'Todavía no hay ninguna copia.');
  }
  function saved() {
    localStorage.setItem(LAST, Date.now());
    showNow();
  }

  function download() {
    const file = makeFile();
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    saved();
  }
  async function send() {
    try {
      await navigator.share({ files: [makeFile()] });
      saved();
    } catch (e) {
      if (e.name !== 'AbortError') result.replaceChildren(h('p', { class: 'warn' }, 'No se pudo enviar. Usa "Guardar en este aparato".'));
    }
  }

  async function choose(e) {
    const [file] = e.target.files;
    e.target.value = ''; // so the same file can be chosen again
    if (!file) return;
    const copy = readBackup(await file.text());
    if (!copy) return result.replaceChildren(h('p', { class: 'warn' }, 'Ese archivo no es una copia de Mi Piano. No cambió nada.'));
    result.replaceChildren(
      h('p', null, 'Copia del ', h('b', null, when(copy.date)), ': ', summary(copy.progress)),
      h('p', null, 'En este aparato ahora: ', summary(prog.get())),
      h('p', { class: 'warn' }, 'La copia reemplaza todo lo que hay ahora en este aparato.'),
      h('div', { class: 'row' },
        bigButton('Cancelar', () => result.replaceChildren(), 'secondary small'),
        bigButton('Usar esta copia', () => restore(copy), 'danger small')));
  }
  function restore(copy) {
    const before = readBackup(makeBackup());
    restoreBackup(copy);
    showNow();
    result.replaceChildren(
      h('p', null, h('b', null, 'Listo: su progreso volvió.')),
      bigButton('↩️ Deshacer', () => {
        restoreBackup(before);
        showNow();
        result.replaceChildren(h('p', null, 'Todo quedó como estaba antes.'));
      }, 'secondary small'));
  }

  const canSend = !!navigator.canShare?.({ files: [makeFile()] });
  showNow();
  root.append(h('div', { class: 'screen list settings' },
    topbar('💾 Copia de su progreso', '#/ajustes'),
    h('div', { class: 'card form' },
      now,
      h('h3', null, 'Guardar una copia'),
      h('p', { class: 'hint' }, 'Incluye estrellas, stickers, práctica y ajustes. Lo mejor es tenerla fuera de la tableta: en Drive, WhatsApp o correo.'),
      h('div', { class: 'row' },
        canSend && bigButton('📤 Enviar la copia', send, 'primary small'),
        bigButton('💾 Guardar en este aparato', download, `${canSend ? 'secondary' : 'primary'} small`)),
      h('h3', null, 'Recuperar una copia'),
      h('p', { class: 'hint' }, 'Elige el archivo mi-piano-….txt. Antes de cambiar algo, verás qué contiene.'),
      h('label', { class: 'opt col' }, 'Archivo de la copia', h('input', { type: 'file', accept: '.txt,text/plain', onChange: choose })),
      result)));
}
