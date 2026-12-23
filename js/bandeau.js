/*
 * Le bandeau du haut, pour l'aidant : question, mariage, tête ou main, son.
 */
import { $, now } from './base.js';
import { S, saveSettings } from './stockage.js';
import { current, duo, state } from './etat.js';
import { DONT_KNOW, WAIT, WEDDING, YES_NO } from './phrases.js';
import { Camera } from './camera.js';
import { Voice } from './voix.js';
import { homeFrame, setProgress } from './ecran.js';
import { goHome, push, show } from './navigation.js';
import { showCamera } from './mouvements.js';

/* Bandeau : la tête, la main ou les deux. */
const inputMode = () => (S.camera && S.touch ? 'both' : S.camera ? 'head' : 'hand');

function showInput() {
  for (const b of $('input').children) b.setAttribute('aria-pressed', String(b.value === inputMode()));
  for (const b of $('pick').children) b.setAttribute('aria-pressed', String((b.value === 'direct') === S.direct));
  $('pick').classList.toggle('idle', !S.touch);
  $('menu').classList.toggle('direct', S.direct && S.touch && duo());
}

export function setInput(mode) {
  S.camera = mode !== 'hand';
  S.touch = mode !== 'head';
  saveSettings();
  showInput();
  setProgress(null, 0);
  if (state.view === 'start') return;
  if (S.camera && state.camState !== 'on' && state.camState !== 'loading') Camera.start();
  if (!S.camera) Camera.stop();
  showCamera();
}

/* Bandeau : le son. */
function showSound() {
  $('sound').setAttribute('aria-pressed', String(S.sound));
  $('sound').querySelector('span').textContent = S.sound ? 'Son' : 'Muet';
}

export function openYesNo() {
  push({ yesno: true, items: () => YES_NO, bottom: DONT_KNOW });
}

/* Bouton « Mariage » : la question, puis les autres phrases (aussi ouvertes après le « oui »), puis l'accueil. */
export function weddingPhrases() {
  const find = list => list.reduce((r, x) => r || (x.label === 'Mariage' && x.children) || (x.children && find(x.children)), null);
  const list = (find(state.menu) || []).filter(x => x.say !== WEDDING[0].say);
  if (!list.length) return goHome();
  state.stack = [homeFrame()];
  push({ quiet: true, title: 'Mariage', items: () => list });
}

export function listenBar() {
  $('input').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setInput(b.value); });
  $('pick').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    S.direct = b.value === 'direct';
    if (S.direct && !S.touch) S.touch = true; // « Direct » n'a de sens qu'avec la main
    saveSettings();
    showInput();
  });
  showInput();
  $('sound').addEventListener('click', () => {
    S.sound = !S.sound;
    saveSettings();
    showSound();
    // On coupe la phrase en cours sans perdre la suite ; une urgence continue.
    if (!S.sound && !Voice.loud && window.speechSynthesis) speechSynthesis.cancel();
    if (S.sound && !Voice.done) Voice.speak('Son activé.', { quiet: true });
  });
  showSound();
  $('wedding').addEventListener('click', () => {
    if (['start', 'panel'].includes(state.view)) return;
    const f = state.view === 'menu' ? current() : {};
    Voice.stop();
    if (f.ceremony) return weddingPhrases();
    state.stack = [homeFrame()];
    if (f.quiet) return goHome();
    state.lockUntil = now() + 900;
    push({ quiet: true, ceremony: true, items: () => WEDDING, bottom: WAIT });
  });
  $('yesno').addEventListener('click', () => {
    Voice.stop();
    const open = state.view === 'menu' && current().yesno;
    state.stack = [homeFrame()];
    if (open) return show(true);
    openYesNo();
  });
}
