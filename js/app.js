/*
 * Démarrage : charge ce qui est enregistré, branche les entrées, puis attend le premier toucher.
 */
import { $ } from './base.js';
import { S, Store } from './stockage.js';
import { state } from './etat.js';
import { PICS } from './images.js';
import { Camera } from './camera.js';
import { loadMenu } from './menu.js';
import { startClock, wake } from './navigation.js';
import { kept, placeFavs } from './favoris.js';
import { listenTouch } from './toucher.js';
import { applyTracker, listenCamera } from './mouvements.js';
import { listenBar } from './bandeau.js';
import { listenFamilyLink, offerFamily } from './famille.js';
import { openSettings } from './reglages.js';

let wakeLock = null; // gardé ici, sinon le navigateur peut le libérer
async function keepAwake() {
  try { if (navigator.wakeLock && !document.hidden) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* facultatif */ }
}

function begin() {
  // Ce premier toucher autorise la voix, le plein écran et la caméra.
  $('start').hidden = true;
  const full = document.documentElement.requestFullscreen && !matchMedia('(display-mode: fullscreen)').matches;
  if (full) document.documentElement.requestFullscreen().catch(() => {});
  keepAwake();
  applyTracker();
  if (S.camera) Camera.start();
  wake();
}

function installOffline() {
  if (!navigator.serviceWorker || !window.isSecureContext) return;
  // Nouvelle version prête alors que personne ne parle encore : on la prend tout de suite.
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && state.view === 'start') location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode hors connexion indisponible', e));
}

state.menu = loadMenu();
state.favs = placeFavs(kept(Store.get('favoris')));
state.usage = kept(Store.get('usage')).filter(x => x.t);

startClock();
listenTouch();
listenCamera();
listenBar();
listenFamilyLink();
document.addEventListener('visibilitychange', () => { if (!document.hidden && state.view !== 'start') keepAwake(); });

$('start').querySelector('.scene').innerHTML = [PICS.parole1, PICS.parole2].map(d => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet">${d}</svg>`).join('');
$('start').addEventListener('click', begin);
$('gear').addEventListener('click', () => { if (state.view !== 'start') openSettings(); });

offerFamily();
installOffline();
// Sans cela, une tablette presque pleine peut effacer ses phrases et ses favoris.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
