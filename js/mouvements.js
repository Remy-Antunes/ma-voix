/*
 * Relie la caméra et les gestes de la tête aux écrans.
 */
import { $, now } from './base.js';
import { S } from './stockage.js';
import { duo, state } from './etat.js';
import { HeadTracker } from './tete.js';
import { Camera } from './camera.js';
import { setProgress } from './ecran.js';
import { stopNow, wake } from './navigation.js';
import { gesture } from './choisir.js';

let wakePending = false;

export const tracker = new HeadTracker({
  onGesture(dir) {
    if (state.calibrating || !S.camera) return;
    // Réveil : tourner la tête PUIS revenir. Un simple glissement en dormant ne suffit pas.
    if (state.view === 'rest') { wakePending = dir !== 'vert'; return; }
    if (state.view === 'menu') gesture(dir === 'vert' ? 'bottom' : dir);
  },
  onCenter(away) {
    if (state.view === 'rest' && wakePending && away < 4000) wake();
    wakePending = false;
  },
  onHold(p) {
    if (!duo() || state.calibrating || !['menu', 'answer'].includes(state.view)) return;
    $('stop').style.setProperty('--p', p);
    if (p >= 1) stopNow();
  },
  onProgress(dir, p) { if (state.view === 'menu' && !state.busy) setProgress(dir, p); },
});

export function applyTracker() {
  const c = S.calib || { sign: 1, left: 14, right: 14, vert: 11 };
  tracker.cfg = {
    sign: c.sign, left: c.left * S.sensi, right: c.right * S.sensi, vert: c.vert * S.sensi, dwell: S.dwell, hold: 2500,
  };
}

export function showCamera() {
  const seen = now() - state.faceSeen < 1200;
  const [text, cls] = {
    off: ['', ''],
    loading: ['Caméra…', ''],
    on: seen ? ['Visage vu', 'on'] : ['Visage non vu', 'off'],
    denied: ['Caméra refusée', 'bad'],
    unavailable: ['Caméra impossible', 'bad'],
    error: ['Caméra en panne', 'bad'],
  }[state.camState];
  $('cam').textContent = text;
  $('cam').className = cls;
}

/* Android peut couper la caméra (veille, autre application) : elle repart seule, après 2 s puis de moins en moins souvent. */
let retryTimer = 0, retries = 0;
function retryCamera(wait = Math.min(30000, 2000 * 2 ** retries++)) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { if (S.camera && state.camState === 'error') Camera.start(); }, wait);
}

export function listenCamera() {
  Camera.onPose = (t, yaw, pitch) => {
    state.faceSeen = t;
    if (state.calibrating) state.calibrating(yaw, pitch);
    else if (state.view !== 'panel') tracker.pose(t, yaw, pitch);
  };
  Camera.onLost = t => tracker.lost(t);
  Camera.onState = s => {
    state.camState = s;
    showCamera();
    if (s === 'on') retries = 0;
    if (s === 'error') retryCamera();
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.camState === 'error') retryCamera(0); });
  setInterval(showCamera, 700);
}
