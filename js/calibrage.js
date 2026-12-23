/*
 * Mesure ses mouvements, pour ne jamais lui demander un effort maximal.
 */
import { button, el, now } from './base.js';
import { S, saveSettings } from './stockage.js';
import { state } from './etat.js';
import { Voice } from './voix.js';
import { setInput } from './bandeau.js';
import { closePanel, openSettings, panel } from './reglages.js';

export async function calibrate() {
  if (state.camState !== 'on') {
    setInput(S.touch ? 'both' : 'head');
  }
  let cancelled = false;
  const big = el('p', { className: 'big' }, 'Préparation…');
  const bar = el('progress', { max: 1, value: 0 });
  const leave = f => () => { cancelled = true; state.calibrating = null; f(); };
  panel(el('div', { className: 'calib' }, big, bar, button('Annuler', leave(openSettings))));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const say = text => new Promise(r => { big.textContent = text; Voice.speak(text, { then: r }); });

  for (let i = 0; i < 120 && state.camState === 'loading' && !cancelled; i++) await wait(500);
  if (cancelled) return;
  const fail = text => panel(el('div', { className: 'calib' }, el('p', { className: 'big' }, text),
    button('Recommencer', calibrate, 'main'), button('Retour aux réglages', openSettings)));
  if (state.camState !== 'on') return fail('La caméra ne répond pas.');

  async function record(ms) {
    const data = [], t0 = now();
    state.calibrating = (yaw, pitch) => data.push({ yaw, pitch });
    while (now() - t0 < ms && !cancelled) { bar.value = (now() - t0) / ms; await wait(60); }
    state.calibrating = null;
    bar.value = 0;
    return data;
  }
  const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  // Amplitude tenue, sans se laisser tromper par un sursaut : 75e centile.
  const reach = a => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.75)];

  async function step(text, ms) {
    if (cancelled) return null;
    await say(text);
    if (cancelled) return null;
    const d = await record(ms);
    return d.length < 8 ? null : d;
  }
  const steps = [];
  for (const text of ['Reste tranquille', 'Tourne la tête à gauche', 'Reviens au repos', 'Tourne la tête à droite', 'Reviens au repos', 'Baisse la tête']) {
    const d = await step(text, text.startsWith('Re') ? 2500 : 4000);
    if (cancelled) return;
    if (!d) return fail('Je ne vois pas bien le visage. Rapprochez la tablette ou ajoutez de la lumière.');
    steps.push(d);
  }
  const base = i => ({ yaw: median(steps[i].map(d => d.yaw)), pitch: median(steps[i].map(d => d.pitch)) });
  const b0 = base(0), b1 = base(2), b2 = base(4);
  const sign = median(steps[1].map(d => d.yaw)) >= b0.yaw ? 1 : -1;
  const left = reach(steps[1].map(d => sign * (d.yaw - b0.yaw)));
  const right = reach(steps[3].map(d => -sign * (d.yaw - b1.yaw)));
  const vert = reach(steps[5].map(d => Math.abs(d.pitch - b2.pitch)));

  // Seuil à 55 % de ce qu'il arrive à faire, pour ne jamais demander un effort maximal.
  const limit = v => Math.round(Math.min(20, Math.max(4, v * 0.55)));
  S.calib = { sign, left: limit(left), right: limit(right), vert: limit(vert) };
  saveSettings();
  const weak = [[left, 'à gauche'], [right, 'à droite'], [vert, 'vers le bas']].filter(([v]) => v < 6).map(x => x[1]);
  const text = !weak.length ? 'C’est réglé !' : weak.length === 3 ? 'Mouvements trop petits pour la caméra' : `Mouvement faible ${weak.join(' et ')}`;
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, text),
    weak.length ? el('p', {}, 'Pour ces mouvements, utilisez plutôt la main, ou le mode « Un seul geste ».') : null,
    button('Essayer', closePanel, 'main'),
    button('Recommencer', calibrate),
    button('Retour aux réglages', openSettings)));
  Voice.speak(text);
}
