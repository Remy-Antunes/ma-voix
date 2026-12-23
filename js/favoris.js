/*
 * Ses phrases à lui, sur une page de 18 cases.
 */
import { $, el, now, typo } from './base.js';
import { S, Store } from './stockage.js';
import { current, duo, state } from './etat.js';
import { FOLLOW } from './phrases.js';
import { PICS } from './images.js';
import { Voice } from './voix.js';
import { allPhrases } from './menu.js';
import { homeFrame, pic, render } from './ecran.js';
import { armIdle, goBack, goHome, push, readChoices } from './navigation.js';
import { act, confirmPick, gesture } from './choisir.js';

// Une page de 18 cases : 3 lignes de 6, soit 9 cases dans chaque moitié de l'écran.
export const MAX_FAVS = 18, COLS = 6;

const GONE = ["Je voudrais parler de la suite, et de ce que je souhaite.", "Je voudrais qu'on me tourne sur le côté."]; // retirées du menu : ne reviennent pas par les favoris ou « Souvent »
export const kept = list => (Array.isArray(list) ? list.filter(x => x && x.say && x.label && !GONE.includes(x.say)) : []);

/* Chaque favori garde sa case (slot) ; sans case valable, il prend la première libre. */
export function placeFavs(list) {
  const taken = new Set(), ok = s => Number.isInteger(s) && s >= 0 && s < MAX_FAVS && !taken.has(s);
  const placed = list.slice(0, MAX_FAVS).map(f => (ok(f.slot) ? (taken.add(f.slot), f) : { ...f, slot: -1 }));
  for (const f of placed) if (f.slot < 0) { f.slot = 0; while (taken.has(f.slot)) f.slot++; taken.add(f.slot); }
  return placed.sort((a, b) => a.slot - b.slot);
}

export const saveFavs = () => Store.set('favoris', state.favs);
const followUps = new Set(Object.values(FOLLOW).flat());
export const canFav = x => !!x.say && !x.stay && !x.secret && !followUps.has(x);
export const isFav = x => state.favs.some(f => f.say === x.say);

/* La phrase telle qu'elle est aujourd'hui dans le menu, avec sa suite ; sinon la copie gardée (mot épelé). */
export const asInMenu = list => {
  const all = allPhrases(state.menu);
  return list.map(f => ({ ...(all.find(x => x.say === f.say) || f), often: false, slot: f.slot }));
};

export const favItems = () => asInMenu(state.favs);

export function favCopy(x) {
  const name = x.label || x.say;
  const copy = { label: name.length > 24 ? name.slice(0, 23).trimEnd() + '…' : name, icon: x.icon || 'discuter', say: x.say };
  for (const k of ['alert', 'follow', 'pain']) if (x[k]) copy[k] = x[k];
  return copy;
}

export function addFav(x, slot = -1) {
  if (isFav(x)) return true;
  if (state.favs.length >= MAX_FAVS) return false;
  state.favs = placeFavs([...state.favs, { ...favCopy(x), slot }]);
  saveFavs();
  return true;
}

export function removeFav(x) { state.favs = state.favs.filter(f => f.say !== x.say); saveFavs(); }

/* Étoile à côté de la phrase qu'il vient de dire. */
export function starButton(x) {
  if (!canFav(x) || !duo() || !S.touch) return null;
  const b = el('button', { id: 'star', type: 'button' });
  const paint = full => {
    b.setAttribute('aria-pressed', String(isFav(x)));
    b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${PICS.favori}</svg>`;
    b.append(el('span', {}, full ? `Déjà ${MAX_FAVS} favoris` : isFav(x) ? 'En favori' : 'Ajouter'));
  };
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', () => {
    if (state.busy || now() < state.lockUntil) return;
    const full = !isFav(x) && !addFav(x);
    if (!full && b.getAttribute('aria-pressed') === 'true') removeFav(x);
    paint(full);
    if (!Voice.done) armIdle();
  });
  paint();
  return b;
}

export const favFrame = () => ({ title: 'Favoris', grid: true, edit: false, trail: [] });

/* Les 18 cases sont affichées ; après un choix par moitié, les favoris restants passent en liste. */
export const onGrid = () => !!current().grid && !current().trail.length;

const slotSide = slot => (slot % COLS < COLS / 2 ? 0 : 1);
const addItem = slot => ({ label: 'Ajouter', icon: 'plus', act: () => { state.freeSlot = slot; chooseFavorite(); } });
const favChoice = (x, edit) => (edit ? { label: x.label, icon: x.icon, act: () => dropFav(x) } : x);

/* Par moitié : les favoris de chaque côté ; un côté vide propose d'en ajouter un. */
export function favHalves(f) {
  const all = favItems();
  return [0, 1].map(side => {
    const mine = all.filter(x => slotSide(x.slot) === side).map(x => favChoice(x, f.edit));
    return mine.length || f.edit ? mine : [addItem(side * COLS / 2)];
  });
}

export function favLow(f) {
  if (!state.favs.length) return null;
  const edit = { label: f.edit ? 'Terminé' : 'Modifier', icon: f.edit ? 'oui' : 'autre', act: () => setEdit(!f.edit) };
  // La tête n'a qu'un geste pour le bas : elle choisit ensuite.
  const then = x => ({ ...x, act: () => { state.stack.pop(); x.act(); } });
  return {
    label: 'Retour ou modifier', icon: 'retour', pair: [{ label: 'Retour', icon: 'retour', act: goBack }, edit],
    act: () => push({ title: 'Favoris', items: () => [
      { label: 'Accueil', icon: 'retour', often: true, act: goHome }, then(edit),
      ...(f.edit || state.favs.length >= MAX_FAVS ? [] : [then(addItem(-1))]),
    ] }),
  };
}

function setEdit(on) {
  const f = current();
  Object.assign(f, { edit: on, title: on ? 'Retirer un favori' : 'Favoris', trail: [] });
  render();
  Voice.speak(on ? 'Quelle phrase retirer ?' : 'Terminé.', { quiet: true, then: readChoices });
}

function dropFav(x) {
  removeFav(x);
  const f = current();
  f.trail = [];
  if (!state.favs.length) Object.assign(f, { edit: false, title: 'Favoris' });
  render();
  Voice.speak('Retiré des favoris.', { quiet: true, then: readChoices });
}

const SIGN = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;

export function gridZone(side, f) {
  const cells = el('div', { className: 'cells' }), all = favItems();
  for (let slot = 0; slot < MAX_FAVS; slot++) {
    if (slotSide(slot) !== side) continue;
    const x = all.find(y => y.slot === slot);
    const sign = el('i', { className: 'sign' });
    sign.innerHTML = x ? SIGN('M6 12h12') : SIGN('M12 4v16M4 12h16');
    const name = x && el('span', { className: x.label.split(/[\s-]/).some(m => m.length > 11) ? 'label long' : 'label' }, typo(x.label));
    cells.append(x ? el('div', { className: 'cell' }, pic(x), name, f.edit ? sign : null) : el('div', { className: 'cell free' }, f.edit ? null : sign));
  }
  return el('div', { className: 'zone grid' + (side ? ' r' : '') }, el('i', { className: 'fill' }), cells);
}

/* « + » et « − » répondent toujours à la case touchée. Un favori aussi en « Direct » ; « Par moitié », on garde son côté. */
export function tapCell(x, y) {
  const side = x < innerWidth / 2 ? 0 : 1;
  const box = $('zones').children[side].querySelector('.cells'), r = box.getBoundingClientRect();
  const at = v => Math.max(0, Math.min(2, Math.floor(v * 3)));
  const col = at((x - r.left) / r.width), row = at((y - r.top) / r.height), slot = row * COLS + side * COLS / 2 + col;
  const f = current(), fav = favItems().find(z => z.slot === slot);
  if (fav && !f.edit && !S.direct) return gesture(side ? 'right' : 'left');
  if (state.busy || now() < state.lockUntil || (!fav && f.edit)) return;
  confirmPick(box.children[row * 3 + col], () => act(fav ? favChoice(fav, f.edit) : addItem(slot)));
}

/* Même menu que d'habitude, mais la phrase choisie est ajoutée au lieu d'être dite. */
function chooseFavorite(from) {
  const list = from ? [...(from.say ? [{ ...from, children: null }] : []), ...from.children] : state.menu;
  push({
    picking: true, cut: from ? 0 : homeFrame().cut,
    header: () => 'Quelle phrase ajouter aux favoris ?',
    items: () => list.filter(x => x.children || canFav(x)),
  });
}

export function pickFavorite(item) {
  if (item.children) return chooseFavorite(item);
  const had = isFav(item);
  favoritesDone(had ? 'Déjà dans les favoris.' : addFav(item, state.freeSlot) ? 'Ajouté aux favoris.' : `Il y a déjà ${MAX_FAVS} favoris.`);
}

function favoritesDone(text) {
  state.stack = [homeFrame(), favFrame()];
  state.scanLoops = 0;
  render();
  Voice.speak(text, { quiet: true, then: readChoices });
}
