/*
 * Toucher grossier : une paume ou plusieurs doigts valent un seul contact.
 */
import { $ } from './base.js';
import { S } from './stockage.js';
import { current, duo, state } from './etat.js';
import { gesture } from './choisir.js';
import { onGrid, tapCell } from './favoris.js';
import { tapKey } from './epeler.js';

export const touches = new Map();   // contacts en cours
let contactTimer = 0;

function commitTouch() {
  clearTimeout(contactTimer);
  contactTimer = 0;
  const pts = [...touches.values()].filter(p => !p.spent);
  if (!pts.length) return;
  pts.forEach(p => { p.spent = true; });
  // Paume ou plusieurs doigts : on prend le centre du contact.
  const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const y = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const low = $('low').getBoundingClientRect();
  // « Tête » seulement : une main posée ne choisit rien, tant que la caméra marche.
  if (!S.touch && state.camState === 'on' && state.view === 'menu') return;
  const isLow = low.height && y >= low.top - 4;
  if (isLow) gesture(x < innerWidth / 2 ? 'bottom' : 'stop', state.view === 'menu' && state.bottom.pair && x < innerWidth / 2 ? (x < innerWidth / 4 ? 0 : 1) : -1);
  else if (state.view === 'menu' && current().keys) tapKey(x, y);
  else if (state.view === 'menu' && duo() && onGrid()) tapCell(x, y);
  else {
    const side = x < innerWidth / 2 ? 0 : 1;
    gesture(side ? 'right' : 'left', S.direct && duo() && state.view === 'menu' ? rowAt(side, y) : -1);
  }
}

/* Ligne la plus proche du contact ; -1 s'il n'y a qu'un choix dans la moitié. */
function rowAt(side, y) {
  const zoneEl = $('zones').children[side];
  if (!zoneEl) return -1;
  const far = [...zoneEl.querySelectorAll('.row-item')].map(e => {
    const r = e.getBoundingClientRect();
    return Math.abs(y - (r.top + r.bottom) / 2);
  });
  return far.indexOf(Math.min(...far));
}

function endTouch(e) {
  if (!touches.has(e.pointerId)) return;
  // Réglage « immédiat » : même un effleurement compte.
  if (!S.touchHold && contactTimer) commitTouch();
  touches.delete(e.pointerId);
  if (![...touches.values()].some(p => !p.spent)) { clearTimeout(contactTimer); contactTimer = 0; }
}

export function listenTouch() {
  $('stage').addEventListener('pointerdown', e => {
    e.preventDefault();
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, spent: false });
    if (!contactTimer) contactTimer = setTimeout(commitTouch, S.touchHold || 120);
  });
  addEventListener('pointermove', e => {
    const p = touches.get(e.pointerId);
    if (p) { p.x = e.clientX; p.y = e.clientY; }
  });
  addEventListener('pointerup', endTouch);
  addEventListener('pointercancel', endTouch);
  addEventListener('contextmenu', e => e.preventDefault());
  /* Clavier ou contacteur adapté branché en USB / Bluetooth. */
  addEventListener('keydown', e => {
    if (state.view === 'panel' || state.view === 'start' || e.repeat) return;
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'bottom', ArrowUp: 'stop', ' ': 'left', Enter: 'left' }[e.key];
    if (dir) { e.preventDefault(); gesture(dir); }
  });
}
