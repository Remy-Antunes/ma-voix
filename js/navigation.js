/*
 * Passe d'un écran à l'autre, lit les choix, gère le repos et le défilement « un seul geste ».
 */
import { $, now } from './base.js';
import { S } from './stockage.js';
import { current, duo, state } from './etat.js';
import { Voice } from './voix.js';
import { homeFrame, markScan, render, scanTarget, scanTargets, setView, zoneCount } from './ecran.js';
import { onGrid } from './favoris.js';

export function armIdle() {
  clearTimeout(state.idleTimer);
  if (state.view !== 'menu' || !duo() || current().quiet) return; // cérémonie : l'écran attend ; en mode « un seul geste », le défilement gère la fin
  if (current().after) state.idleTimer = setTimeout(goHome, current().guiding ? 180000 : 20000);
  else if (S.rest) state.idleTimer = setTimeout(rest, S.rest * 1000);
}

const spoken = group => group.map(x => x.spoken || x.label).join(', ');

/* Lit les choix ; en mode « un seul geste », lit la partie allumée puis passe à la suivante. */
export function readChoices() {
  if (state.view !== 'menu') return;
  let text, next = armIdle;
  if (duo()) {
    text = onGrid() ? state.halves.map((h, i) => (h.length ? `${i ? 'Droite' : 'Gauche'} : ${spoken(h)}.` : '')).join(' ')
      : state.halves[1].length ? `Gauche : ${spoken(state.halves[0])}. Droite : ${spoken(state.halves[1])}.` : spoken(state.halves[0]);
  } else {
    text = state.scanPos < zoneCount() ? spoken(state.halves[state.scanPos]) : scanTarget() === $('stop') ? 'Arrêter' : state.bottom.pair ? state.bottom.pair[state.scanPos - zoneCount()].label : state.bottom.label;
    next = () => { state.stepTimer = setTimeout(scanNext, S.scan); };
  }
  if (S.read && text && !current().quiet) Voice.speak(text, { quiet: true, then: next });
  else next();
}

export function show(silent) {
  render();
  if (!silent || !duo()) readChoices();
}

export function push(f) { state.stack.push({ trail: [], ...f }); state.scanLoops = 0; show(); }

export function goBack() {
  if (state.stack.length > 1) state.stack.pop();
  current().trail = [];
  state.scanLoops = 0;
  show();
}

export function goHome() {
  state.scanLoops = 0;
  state.stack = [homeFrame()];
  if (!duo()) return rest();
  show(true); // en silence, pour ne pas couvrir la conversation
}

function scanNext() {
  state.scanPos++;
  if (state.scanPos >= scanTargets().length) {
    state.scanPos = 0;
    if (++state.scanLoops >= (current().guiding ? 10 : current().after ? 1 : 2)) return goHome();
  }
  markScan();
  readChoices();
}

export function rest() {
  Voice.stop();
  setView('rest');
  updateClock();
  $('wakehint').textContent = S.camera && state.camState === 'on'
    ? 'Toucher l’écran, ou tourner la tête puis revenir'
    : 'Toucher l’écran pour parler';
}

/* Demandé par lui : silence et écran noir, jusqu'au prochain geste. */
export function stopNow() {
  rest();
  Voice.speak('Pause.', { quiet: true });
}

export function wake() {
  state.stack = [homeFrame()];
  state.scanLoops = 0;
  state.lockUntil = now() + 900;
  show();
}

function updateClock() {
  const d = new Date();
  $('clock').textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  $('date').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function startClock() {
  setInterval(() => { if (state.view === 'rest') updateClock(); }, 5000);
}
