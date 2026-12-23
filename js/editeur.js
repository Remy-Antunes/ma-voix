/*
 * Modifier les phrases et les favoris.
 */
import { $, button, clone, el } from './base.js';
import { Store } from './stockage.js';
import { state } from './etat.js';
import { DEFAULT_MENU } from './phrases.js';
import { PICS, PICTURE_NAMES } from './images.js';
import { Voice } from './voix.js';
import { allPhrases, listAt, saveMenu } from './menu.js';
import { pic } from './ecran.js';
import { addFav, canFav, favItems, isFav, MAX_FAVS, placeFavs, removeFav, saveFavs } from './favoris.js';
import { relinkPhrase } from './souvent.js';
import { head, openSettings, panel } from './reglages.js';

export function editList(path) {
  const list = listAt(path);
  const parent = path.length ? listAt(path.slice(0, -1))[path[path.length - 1]] : null;
  const refresh = () => { saveMenu(); editList(path); };
  panel(
    head(parent ? parent.label : 'Phrases', () => (path.length ? editList(path.slice(0, -1)) : openSettings()), 'Retour'),
    el('p', {}, '8 choix au plus par écran, dans l’ordre de cette liste : le début à gauche, la fin à droite. Au-delà de 8, une case « Autres » donne la suite.'),
    ...list.map((it, i) => el('div', { className: 'entry' },
      button('▲', () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; refresh(); }),
      pic(it),
      el('button', { type: 'button', className: 'txt', onclick: () => (it.children ? editList([...path, i]) : editItem(path, i)) },
        it.label, el('small', {}, it.children ? `Ouvrir (${it.children.length} choix)` : it.say || '')),
      it.children ? button('Renommer', () => editItem(path, i)) : null)),
    el('div', { className: 'row' },
      button('Ajouter une phrase', () => editItem(path, -1), 'main'),
      button('Ajouter une catégorie', () => editItem(path, -1, true)),
      path.length ? null : button('Remettre les phrases d’origine', confirmReset, 'danger')),
  );
  const first = $('panel').querySelector('.entry button');
  if (first) first.disabled = true;
}

/* Toutes les phrases, à cocher ; les favoris d'abord, dans l'ordre où il les voit. */
export function editFavs() {
  const top = $('panel').scrollTop;
  const redo = () => { saveFavs(); editFavs(); $('panel').scrollTop = top; };
  const line = (x, ...more) => el('div', { className: 'entry' }, ...more, pic(x),
    el('span', { className: 'txt' }, x.label, el('small', {}, x.say)),
    button(isFav(x) ? 'Retirer' : 'Ajouter', () => { if (isFav(x)) removeFav(x); else addFav(x); redo(); }, isFav(x) ? '' : 'main'));
  const others = allPhrases(state.menu).filter(x => canFav(x) && !isFav(x));
  panel(
    head('Favoris', openSettings, 'Retour'),
    el('p', {}, `${state.favs.length} sur ${MAX_FAVS}. Même ordre que sur la page des favoris, de gauche à droite.`),
    ...favItems().map((x, i) => line(x, button('▲', () => { if (i) { [state.favs[i - 1].slot, state.favs[i].slot] = [state.favs[i].slot, state.favs[i - 1].slot]; state.favs = placeFavs(state.favs); } redo(); }))),
    el('h2', {}, state.favs.length < MAX_FAVS ? 'Ajouter' : `Déjà ${MAX_FAVS} favoris : retirez-en un pour en ajouter`),
    ...(state.favs.length < MAX_FAVS ? others.map(x => line(x)) : []),
  );
}

function confirmReset() {
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, 'Effacer vos modifications ?'),
    el('p', {}, 'Toutes les phrases ajoutées ou changées seront perdues.'),
    button('Garder mes phrases', () => editList([]), 'main'),
    button('Tout effacer', () => { Store.del('phrases'); Store.del('phrases2'); state.menu = clone(DEFAULT_MENU); editList([]); }, 'danger')));
}

function editItem(path, i, folder = false) {
  const list = listAt(path);
  const it = i < 0 ? (folder ? { label: '', icon: 'bulle', children: [] } : { label: '', icon: 'bulle', say: '' }) : list[i];
  const label = el('input', { value: it.label, maxLength: 24, id: 'f-label' });
  let icon = PICS[it.icon] ? it.icon : 'bulle';
  const pick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    icon = b.value;
    for (const x of b.parentElement.children) x.setAttribute('aria-pressed', String(x === b));
  };
  const pictures = el('div', { className: 'pictures', onclick: pick }, ...PICTURE_NAMES.map(k => {
    const b = el('button', { type: 'button', value: k, 'aria-pressed': String(k === icon), 'aria-label': 'Image ' + k.replace(/_/g, ' ') });
    b.innerHTML = `<svg viewBox="0 0 100 100">${PICS[k]}</svg>`;
    return b;
  }));
  const say = el('textarea', { value: it.say || '', rows: 3, id: 'f-say' });
  const hasSay = !!it.say || (!it.children && !it.spell && !it.yesno);
  let often = !!it.often;
  const note = el('p', { role: 'alert' });
  const save = () => {
    if (!label.value.trim() || (hasSay && !say.value.trim())) { note.textContent = 'Il manque un texte.'; return; }
    if (i >= 0 && it.say && !it.was) it.was = it.say;
    const before = it.say;
    it.label = label.value.trim();
    it.icon = icon;
    if (hasSay) it.say = say.value.trim();
    if (often) it.often = true; else delete it.often;
    if (i < 0) list.push(it);
    if (i >= 0 && before) relinkPhrase(before, it);
    note.textContent = saveMenu() ? '' : 'Impossible d’enregistrer dans la tablette.';
    if (!note.textContent) editList(path);
  };
  panel(
    head(i < 0 ? (folder ? 'Nouvelle catégorie' : 'Nouvelle phrase') : 'Modifier', () => editList(path), 'Annuler'),
    el('label', {}, 'Texte court affiché en grand', label),
    hasSay ? el('label', {}, 'Phrase prononcée', say) : null,
    el('button', { type: 'button', 'aria-pressed': String(often), onclick: e => {
      often = !often;
      e.currentTarget.setAttribute('aria-pressed', String(often));
      e.currentTarget.textContent = often ? 'Souvent utilisé : oui' : 'Souvent utilisé : non';
    } }, often ? 'Souvent utilisé : oui' : 'Souvent utilisé : non'),
    el('p', {}, 'Un choix souvent utilisé demande moins de gestes. À réserver à deux ou trois par écran.'),
    note,
    el('div', { className: 'row' },
      button('Enregistrer', save, 'main'),
      hasSay ? button('Écouter', () => Voice.speak(say.value, { loud: true })) : null,
      i < 0 ? null : button(it.children ? 'Supprimer la catégorie et son contenu' : 'Supprimer', e => {
        if (e.currentTarget.dataset.sure) { if (it.say) relinkPhrase(it.say, null); list.splice(i, 1); saveMenu(); editList(path); return; }
        e.currentTarget.dataset.sure = '1';
        e.currentTarget.textContent = 'Toucher encore pour supprimer';
      }, 'danger')),
    el('h2', {}, 'Image'),
    pictures,
  );
}
