/*
 * Ouvre l'application dans un vrai Chromium, avec une horloge, une voix et une caméra simulées.
 * Tout passe par l'écran, le clavier et le stockage : ces outils ne connaissent rien du code interne.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

export function serve(root) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    let url = decodeURIComponent(req.url.split('?')[0]);
    if (url.endsWith('/')) url += 'index.html';
    const file = path.join(base, url);
    if (!file.startsWith(base) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok({ url: `http://localhost:${server.address().port}/`, close: () => server.close() })));
}

export const launch = () => chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });

/* Remplace le suivi du visage : la tête va où dit window.__pose. */
const FAKE_VISION = `
export const FilesetResolver = { forVisionTasks: async () => ({}) };
export const FaceLandmarker = { createFromOptions: async () => ({ detectForVideo() {
  if (window.__broken) throw new Error('panne simulée');
  const p = window.__pose, r = Math.PI / 180;
  if (!p) return { facialTransformationMatrixes: [] };
  const m = new Array(16).fill(0);
  m[8] = Math.sin(p.yaw * r); m[10] = Math.cos(p.yaw * r); m[9] = -Math.sin(p.pitch * r);
  return { facialTransformationMatrixes: [{ data: m }] };
} }) };`;

function mocks(store) {
  if (!localStorage.getItem('__pret')) {
    localStorage.setItem('__pret', '1');
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
  }
  window.__said = []; window.__beeps = 0; window.__pose = { yaw: 0, pitch: 0 };
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; this.volume = 1; this.rate = 1; } };
  let timer = 0;
  Object.defineProperty(window, 'speechSynthesis', { value: {
    getVoices: () => [{ name: 'Test', lang: 'fr-FR', localService: true }],
    speak(u) { window.__said.push([u.text, u.volume, Number(u.rate.toFixed(3))]); timer = setTimeout(() => u.onend && u.onend(), 200); },
    cancel() { clearTimeout(timer); },
  } });
  const node = { connect: x => x, frequency: {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() { window.__beeps++; }, stop() {} };
  window.AudioContext = class { currentTime = 0; destination = node; resume() {} createOscillator() { return { ...node }; } createGain() { return { ...node }; } };
  Element.prototype.requestFullscreen = async () => {};
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async c => (window.__stream = await real(c));
}

export async function open(browser, url, { store = {}, hash = '', viewport = { width: 1280, height: 800 }, start = true } = {}) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris', reducedMotion: 'reduce', permissions: ['camera'] });
  await context.route(u => u.hostname !== 'localhost', r => (r.request().url().endsWith('vision_bundle.mjs')
    ? r.fulfill({ contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: FAKE_VISION })
    : r.fulfill({ contentType: 'text/css', headers: { 'Access-Control-Allow-Origin': '*' }, body: '' })));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.clock.install({ time: new Date('2026-01-15T10:00:00+01:00') });
  await page.addInitScript(mocks, { reglages: { camera: false }, ...store });
  await page.goto(url + hash);
  await page.clock.pauseAt(new Date('2026-01-15T10:01:00+01:00')); // le temps n'avance plus que par wait()
  const steps = [];

  const p = {
    page, errors, steps,
    wait: ms => (ms > 300000 ? page.clock.fastForward(ms) : page.clock.runFor(ms)),
    async note(name) {
      steps.push([name, await page.evaluate(() => {
        const body = document.body.cloneNode(true);
        body.querySelectorAll('script').forEach(x => x.remove());
        const store = Object.fromEntries(Object.entries({ ...localStorage }).filter(([k]) => k !== '__pret').sort());
        return JSON.stringify({
          cls: document.body.className, html: body.innerHTML.replace(/\s*\n\s*/g, ''), store,
          values: [...document.querySelectorAll('input, textarea')].map(x => x.value),
          said: window.__said.splice(0), beeps: window.__beeps,
        }, null, 1);
      })]);
    },
    async key(k, ms = 1400) { await page.keyboard.press(k); await p.wait(ms); },
    async tap(x, y, ms = 1400) { await page.mouse.click(x * viewport.width, y * viewport.height); await p.wait(ms); },
    async click(name, ms = 1400) { await page.getByRole('button', { name, exact: true }).locator('visible=true').first().click(); await p.wait(ms); },
    async press(sel, ms = 400) { const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.wait(ms); },
    async head(yaw, pitch, ms) { await page.evaluate(v => { window.__pose = v; }, { yaw, pitch }); await p.wait(ms); },
    text: sel => page.locator(sel).first().innerText(),
    shown: sel => page.locator(sel).first().isVisible(),
    async home() {
      if (await p.shown('#answer')) await p.wait(9000);
      if (!await p.shown('#rest')) await p.key('ArrowUp');
      await p.key('ArrowLeft');
    },
    async cameraOn() {
      for (let i = 0; i < 60 && !/Visage vu/.test(await p.text('#cam')); i++) { await p.wait(500); await new Promise(r => setTimeout(r, 50)); }
      await p.home();
    },
    close: () => context.close(),
  };
  if (start) { await page.locator('#start').click(); await p.wait(1500); }
  return p;
}

/* Parcourt tout le menu avec deux gestes seulement, gauche et droite. visit(chemin) est appelé sur chaque écran différent. */
export async function walkMenu(p, visit) {
  const seen = new Set(), todo = [[]];
  while (todo.length) {
    const way = todo.pop();
    await p.home();
    for (const k of way) await p.key(k, 1700);
    if (await p.shown('#answer')) await p.wait(9000);
    const where = await p.text('#where');
    const id = await p.page.evaluate(() => ['message', 'zones', 'low'].map(x => document.getElementById(x).innerText).join('|'));
    if (seen.has(where + id)) continue;
    seen.add(where + id);
    await visit(way);
    if (!/Épeler|Écrire/.test(where)) todo.push([...way, 'ArrowRight'], [...way, 'ArrowLeft']);
  }
  return seen.size;
}
