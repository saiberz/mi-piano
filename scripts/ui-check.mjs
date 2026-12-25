// Opens every screen in Chrome and plays every activity to the end, much faster than real time.
// Fails on any error, frozen activity or sentence without a voice clip.
//   node scripts/ui-check.mjs            everything
//   node scripts/ui-check.mjs elisa      only checks whose name contains "elisa"
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { LESSONS, SONGS } from '../public/js/lessons/data.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const SPEED = 20;
const TABS = 5;
const LIMIT_MS = 90000; // real time for one activity
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.m4a': 'audio/mp4' };

// Like GitHub Pages: static files, with byte ranges for audio.
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  const file = path.join(ROOT, path.normalize(name));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) return res.writeHead(404).end();
  const body = fs.readFileSync(file);
  const type = { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' };
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  if (!range) return res.writeHead(200, type).end(body);
  const to = range[2] ? Number(range[2]) : body.length - 1;
  res.writeHead(206, { ...type, 'Content-Range': `bytes ${range[1]}-${to}/${body.length}` }).end(body.subarray(Number(range[1]), to + 1));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}/`;

// Everything open, as if he had finished it all.
const DONE = {
  lessons: Object.fromEntries(LESSONS.map((l) => [l.id, 1])),
  songs: Object.fromEntries(SONGS.map((s) => [s.id, 1])),
  songPath: Object.fromEntries(SONGS.map((s) => [s.id, 4])),
};

// Chrome if it's installed (GitHub has it), or Playwright's own Chromium: npx playwright-core install chromium
const args = ['--autoplay-policy=no-user-gesture-required', '--mute-audio'];
const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args }));

async function open(hash, { progress = DONE, speed = SPEED, sw = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: sw ? 'allow' : 'block' });
  await context.addInitScript(({ progress, speed }) => {
    if (!localStorage.getItem('mipiano.progress')) localStorage.setItem('mipiano.progress', JSON.stringify(progress));
    sessionStorage.setItem('mipiano.gate', '1');
    if (speed === 1) return;
    const { setTimeout: st, setInterval: si } = window;
    const now = performance.now.bind(performance);
    window.setTimeout = (f, ms = 0, ...a) => st(f, ms / speed, ...a);
    window.setInterval = (f, ms = 0, ...a) => si(f, ms / speed, ...a);
    performance.now = () => now() * speed;
  }, { progress, speed });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => (m.type() === 'error' || /No voice clip/.test(m.text())) && errors.push(m.text()));
  await page.goto(URL_ + hash);
  return { page, errors, close: () => context.close() };
}

// Plays like a child who gets some notes wrong. Resolves at the end screen.
// The drum game is played by reading its blocks; evenDrum: always even hits, so most rhythms are wrong.
// clumsy: words of a phrase where he misses the first try of every note. perfect: no mistakes at all.
function playToTheEnd(page, { clumsy, perfect, evenDrum } = {}) {
  return page.evaluate(async ({ limit, clumsy, perfect, evenDrum }) => {
    const { emit } = await import('./js/input/index.js');
    const { expecting } = await import('./js/log.js');
    const timing = /\/6$/.test(location.hash);
    const wait = (ms) => new Promise((r) => { const c = new MessageChannel(); const t = Date.now() + ms; const go = () => (Date.now() >= t ? r() : c.port2.postMessage(0)); c.port1.onmessage = go; go(); });
    const deadline = Date.now() + limit;
    let last = 0;
    let count = 0;
    while (Date.now() < deadline) {
      if (document.querySelector('.card.finish')) return count;
      const drum = document.querySelector('.drum[data-turn]');
      if (drum) {
        // a pretend clock, so a busy computer doesn't change the rhythm
        const { now } = performance;
        let at = performance.now();
        performance.now = () => at;
        for (const b of drum.querySelectorAll('.drum-block')) {
          emit(60, 'midi');
          count++;
          at += (evenDrum ? 1 : Number(b.dataset.beats)) * 800;
        }
        performance.now = now;
        while (document.querySelector('.drum[data-turn]')) await wait(1);
      }
      const now = expecting();
      if (now && now.id !== last) {
        last = now.id;
        const [note] = now.notes;
        count++;
        if (!timing) await wait(15);
        const slips = clumsy ? document.querySelector('.lyric')?.textContent === clumsy : count % 7 === 0;
        if (slips && !perfect && !timing) {
          emit(note + 1, 'midi');
          await wait(25);
          if (!expecting()) continue;
          last = expecting().id;
        }
        emit(note, 'midi');
      } else if (!now) document.querySelector('.stage .btn.primary:not(:disabled)')?.click();
      await wait(timing ? 1 : 5);
    }
    throw new Error(`frozen after ${count} notes: ${document.querySelector('.stage')?.innerText.slice(0, 120)}`);
  }, { limit: LIMIT_MS, clumsy, perfect, evenDrum });
}

const checks = [];
const check = (name, run) => checks.push({ name, run });
const activity = (hash, options) => check(hash, async () => {
  const { page, errors, close } = await open(hash, options);
  try {
    const notes = await playToTheEnd(page);
    if (errors.length) throw new Error(errors.join('\n'));
    return `${notes} notes`;
  } catch (e) {
    throw new Error([e.message.split('\n')[0], ...errors].join('\n     '));
  } finally {
    await close();
  }
});

for (const s of SONGS) for (const n of [2, 3, 4, 5, 6]) activity(`#/cancion/${s.id}/${n}`);
for (const s of SONGS) activity(`#/cancion/${s.id}/1`);
for (const l of LESSONS) activity(`#/leccion/${l.id}`);
for (const g of ['practica', 'leer', 'rana', 'simon', 'tambor', 'oido']) activity(`#/${g}`);

check('screens', async () => {
  for (const progress of [DONE, {}]) {
    for (const hash of ['', '#/hoy', '#/lecciones', '#/canciones', '#/cancion/corderito', '#/hoja', '#/libre', '#/stickers', '#/ajustes', '#/avance', '#/mic', '#/cable', '#/copia']) {
      const { page, errors, close } = await open(hash, { progress });
      await page.waitForTimeout(150);
      const text = await page.locator('#app').innerText();
      await close();
      if (errors.length || text.length < 20) throw new Error(`${hash}: ${errors.join('\n') || 'empty screen'}`);
    }
  }
});

// He had played a song that was removed: nothing gets stuck and his other progress is still there.
check('progress with a removed song', async () => {
  const { page, errors, close } = await open('', { progress: { lessons: { conoce: 3, do: 3, doremi: 3 }, songs: { bollitos: 3, himno: 2 }, songPath: { bollitos: 4, himno: 4 } } });
  try {
    await page.evaluate(() => {
      const d = new Date();
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      localStorage.setItem('mipiano.today', JSON.stringify({ date, done: 0, items: [{ kind: 'x', href: '#/cancion/bollitos/3', emoji: '🥐', title: 'Bollitos calientes' }] }));
    });
    for (const hash of ['#/hoy', '#/canciones', '#/stickers', '#/avance', '#/copia', '#/cancion/bollitos']) {
      await page.evaluate((x) => (location.hash = x), hash);
      await page.waitForTimeout(100);
      if (/bollitos/i.test(await page.locator('#app').innerText())) throw new Error(`still in ${hash}`);
    }
    await page.evaluate(() => (location.hash = '#/hoy'));
    const steps = await page.locator('.today-step').allInnerTexts();
    if (!steps[0].includes('Himno')) throw new Error(`nothing to remember: ${steps}`);
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await close();
  }
});

check('today, from the first day', async () => {
  const { page, errors, close } = await open('#/hoy', { progress: {} });
  let steps = 0;
  while (await page.locator('.today-go').count()) {
    await page.locator('.today-go').click();
    await playToTheEnd(page);
    await page.locator('.card.finish .btn.primary').click();
    await page.waitForFunction(() => location.hash === '#/hoy' && document.querySelector('.today'));
    if (++steps > 4) throw new Error('the session never ends');
  }
  const log = await page.evaluate(async () => (await import('./js/log.js')).practiceLog());
  await close();
  if (errors.length) throw new Error(errors.join('\n'));
  if (steps < 2 || log.sessions.length < 2) throw new Error(`${steps} steps, ${log.sessions.length} logged`);
  return `${steps} steps`;
});

check('drum: right and wrong rhythms', async () => {
  const play = async (level, options) => {
    const { page, errors, close } = await open('#/tambor', { progress: { drumLevel: level } });
    try {
      await playToTheEnd(page, options);
      const stars = await page.locator('.card.finish .stars .on').count();
      if (errors.length) throw new Error(errors.join('\n'));
      await page.evaluate(() => (location.hash = '#/avance'));
      if (!(await page.locator('.session').innerText()).includes('El tambor')) throw new Error('not in the log');
      return stars;
    } finally {
      await close();
    }
  };
  const stars = await Promise.all([play(0), play(2), play(2, { evenDrum: true })]);
  if (stars.join() !== '3,3,1') throw new Error(`stars: ${stars}`);
});

check('ear: every level', async () => {
  for (const earLevel of [0, 1, 2]) {
    const { page, errors, close } = await open('#/oido', { progress: { earLevel } });
    await playToTheEnd(page, { perfect: true });
    const stars = await page.locator('.card.finish .stars .on').count();
    const now = await page.evaluate(() => JSON.parse(localStorage.getItem('mipiano.progress')).earLevel);
    await close();
    if (errors.length || stars !== 3 || now !== Math.min(2, earLevel + 1)) throw new Error(`level ${earLevel}: ${stars} stars, then level ${now}\n${errors.join('\n')}`);
  }
});

check('hard part of a song', async () => {
  const { page, errors, close } = await open('#/cancion/himno/3');
  const words = 'de la alegría';
  const hard = page.locator('.btn.gold');
  const start = async (options) => {
    await page.waitForFunction(() => !document.querySelector('.card.finish'));
    return playToTheEnd(page, options);
  };
  try {
    await start({ clumsy: words });
    if (!(await hard.innerText()).includes(words)) throw new Error(`offered ${await hard.innerText()}`);
    await hard.click();
    const played = await start({ perfect: true });
    if (played !== 7 || await hard.count()) throw new Error(`practised ${played} notes instead of 7`);
    if (!(await page.locator('.card.finish').innerText()).includes('ya te sale')) throw new Error('no praise');
    // keeps failing: it ends anyway, after 3 rounds
    await page.locator('.card.finish .btn.secondary').click();
    await start({ clumsy: words });
    await hard.click();
    const tries = await start({ clumsy: words });
    if (tries !== 7 * 3) throw new Error(`${tries} notes instead of 21`);
    // no mistakes: nothing to offer
    await page.locator('.card.finish .btn.secondary').click();
    await start({ perfect: true });
    if (await hard.count()) throw new Error('offered without mistakes');
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await close();
  }
});

// A pretend USB piano: the browser's MIDI replaced by one that this check plays.
check('piano by cable', async () => {
  const { page, errors, close } = await open('', { speed: 1 });
  try {
    await page.addInitScript(() => {
      const piano = { name: 'Digital Keyboard', state: 'connected', onmidimessage: null };
      window.press = (...data) => piano.onmidimessage({ data });
      navigator.requestMIDIAccess = async () => ({ inputs: new Map([['1', piano]]), onstatechange: null });
    });
    await page.goto(`${URL_}?cable#/ajustes`);
    await page.getByLabel('Teclado conectado por cable').check();
    await page.getByText('Digital Keyboard').waitFor({ timeout: 3000 });
    await page.evaluate(() => (location.hash = '#/libre'));
    await page.locator('.free-note').waitFor();
    await page.evaluate(() => {
      press(0xf8); // clock
      press(0x90, 64, 80); // Mi
      press(0x80, 64, 0); // released
      press(0x90, 67, 80); // Sol
      press(0x90, 67, 0); // released, the other way of saying it
    });
    const heard = await page.locator('.trail .chip-name').allInnerTexts();
    if (heard.join(' ') !== 'Mi Sol') throw new Error(`heard: ${heard.join(' ')}`);
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await close();
  }
});

check('cable test, from no permission to notes', async () => {
  const { page, errors, close } = await open('', { speed: 1 });
  const step = (n) => page.locator('.check').nth(n - 1);
  const expect = (n, icon, text) => step(n).filter({ hasText: icon }).filter({ hasText: text }).waitFor({ timeout: 3000 });
  try {
    await page.addInitScript(() => {
      const piano = { name: 'Digital Keyboard', state: 'connected', onmidimessage: null };
      const access = { inputs: new Map([['0', { name: 'Midi Through Port-0', state: 'connected' }]]), onstatechange: null };
      let asked = 0;
      navigator.requestMIDIAccess = async () => {
        if (!asked++) throw new DOMException('no', 'NotAllowedError');
        return access;
      };
      window.plug = () => { access.inputs.set('1', piano); access.onstatechange(); };
      window.press = (note) => piano.onmidimessage({ data: [0x90, note, 80] });
    });
    await page.goto(`${URL_}?cabletest#/cable`);
    await expect(1, '✅', 'Bien');
    await page.getByRole('button', { name: 'Activar el cable' }).click();
    await expect(2, '❌', 'no dio permiso');
    await page.getByRole('button', { name: 'Activar el cable' }).click();
    await expect(2, '✅', 'activado');
    if (await page.getByRole('button', { name: 'Activar el cable' }).count()) throw new Error('the button stays');
    await expect(3, '❌', 'USB TO HOST'); // a virtual port isn't a piano
    await page.evaluate(() => plug());
    await expect(3, '✅', 'Digital Keyboard');
    await page.evaluate(() => press(61));
    await expect(4, '🙂', 'negra');
    await page.evaluate(() => [36, 50, 52, 53, 55, 57, 95].forEach(press));
    await expect(4, '✅', '¡Listo!');
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await close();
  }
});

check('copy of his progress: save, lose, bring back, undo', async () => {
  const { page, errors, close } = await open('#/cancion/corderito/3', { speed: 20 });
  const stored = () => page.evaluate(() => ['progress', 'log', 'settings'].map((k) => localStorage.getItem(`mipiano.${k}`)));
  const file = page.locator('input[type=file]');
  try {
    await playToTheEnd(page);
    await page.evaluate(async () => (await import('./js/settings.js')).settings.set({ name: 'Prueba', midi: false }));
    await page.evaluate(() => (location.hash = '#/copia'));
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByText('Guardar en este aparato').click()]);
    const copy = fs.readFileSync(await download.path());
    if (!/^mi-piano-\d{4}-\d\d-\d\d\.txt$/.test(download.suggestedFilename())) throw new Error(download.suggestedFilename());
    await page.waitForTimeout(200); // the log is saved a moment later
    const before = await stored();

    // everything lost: another browser
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mipiano.progress', '{}'); });
    await page.reload();
    const empty = JSON.stringify(await page.evaluate(async () => (await import('./js/settings.js')).prog.get()));
    const upload = (text) => file.setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
    for (const bad of ['hola', '{}', 'null', '{"app":"mipiano","format":1,"date":1,"progress":{"songs":5},"settings":{},"log":{"days":{},"notes":{},"sessions":[]}}']) {
      await upload(bad);
      await page.getByText('no es una copia').waitFor({ timeout: 3000 });
      await page.evaluate(() => document.querySelector('.backup-result').replaceChildren());
    }
    await upload(copy);
    await page.getByText('reemplaza todo').waitFor({ timeout: 3000 });
    if (JSON.stringify(JSON.parse((await stored())[0])) !== '{}') throw new Error('changed before asking');
    await page.getByText('Usar esta copia').click();
    const after = await stored();
    const same = (a, b) => JSON.stringify(Object.entries(JSON.parse(a)).sort()) === JSON.stringify(Object.entries(JSON.parse(b)).sort());
    if (!before.every((x, i) => same(x, after[i]))) throw new Error(`not the same:\n${before}\n${after}`);
    await page.reload(); // still there next time
    if (!same((await stored())[0], before[0]) || !same((await stored())[1], before[1])) throw new Error('lost after reloading');

    await page.evaluate(async () => (await import('./js/settings.js')).prog.reset());
    await upload(copy);
    await page.getByText('Usar esta copia').click();
    await page.getByText('Deshacer').click();
    if (!same((await stored())[0], empty)) throw new Error('undo did not work');
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await close();
  }
});

check('offline: site and voices', async () => {
  const { page, errors, close } = await open('', { sw: true, speed: 1 });
  const clips = fs.readdirSync(path.join(ROOT, 'voice')).filter((f) => f.endsWith('.m4a'));
  const saved = () => page.evaluate(async () => (await (await caches.open('mipiano-v1')).keys()).filter((r) => r.url.endsWith('.m4a')).length);
  for (let tries = 0; (await saved()) < clips.length; tries++) {
    if (tries > 100) throw new Error(`only ${await saved()} of ${clips.length} clips saved`);
    await page.waitForTimeout(200);
  }
  await page.context().setOffline(true);
  await page.reload();
  await page.locator('.tiles').waitFor({ timeout: 5000 });
  const file = fs.readFileSync(path.join(ROOT, 'voice', clips[0]));
  const result = await page.evaluate(async (f) => {
    const res = await fetch(`voice/${f}`, { headers: { Range: 'bytes=100-' } });
    const size = (await res.arrayBuffer()).byteLength;
    const a = new Audio(`voice/${f}`);
    if (!a.canPlayType('audio/mp4; codecs="mp4a.40.2"')) return { status: res.status, size, played: 'this browser has no AAC sound' };
    const played = await new Promise((resolve) => {
      a.onended = () => resolve('played');
      a.onerror = () => resolve('error');
      a.play();
    });
    return { status: res.status, size, played };
  }, clips[0]);
  await close();
  if (errors.length || result.status !== 206 || result.size !== file.length - 100 || result.played === 'error') throw new Error([JSON.stringify(result), ...errors].join('\n'));
  return `${clips.length} clips, ${result.played}`;
});

// Several tabs at once.
const only = process.argv[2] || '';
const queue = checks.filter((c) => c.name.includes(only));
const total = queue.length;
let failed = 0;
const started = Date.now();
await Promise.all(Array.from({ length: TABS }, async () => {
  for (let c = queue.shift(); c; c = queue.shift()) {
    try {
      const note = await c.run();
      console.log(`ok   ${c.name}${note ? ` (${note})` : ''}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${c.name}\n     ${e.message}`);
    }
  }
}));
await browser.close();
server.close();
console.log(`${total - failed} of ${total} checks passed in ${Math.round((Date.now() - started) / 1000)} s`);
process.exit(failed || !total ? 1 : 0);
