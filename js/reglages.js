/*
 * Les réglages, pour l'aidant.
 */
import { $, button, el } from './base.js';
import { S, saveSettings } from './stockage.js';
import { state } from './etat.js';
import { SECRET } from './phrases.js';
import { Voice } from './voix.js';
import { setView } from './ecran.js';
import { push, wake } from './navigation.js';
import { MAX_FAVS } from './favoris.js';
import { saveUsage } from './souvent.js';
import { touches } from './toucher.js';
import { applyTracker, tracker } from './mouvements.js';
import { calibrate } from './calibrage.js';
import { editFavs, editList } from './editeur.js';

/* Dossier privé : ouvert par l'aidant depuis les réglages, puis il choisit comme d'habitude. */
function openSecret() {
  closePanel();
  push({ title: SECRET.label, items: () => SECRET.items });
}

export function panel(...kids) {
  Voice.stop();
  setView('panel');
  $('panel').hidden = false;
  $('panel').replaceChildren(...kids.filter(Boolean));
  $('panel').scrollTop = 0;
}

export function closePanel() {
  $('panel').hidden = true;
  touches.clear();
  tracker.reset();
  applyTracker();
  wake();
}

export const head = (title, back, text) => el('div', { className: 'top' }, el('h1', {}, title), button(text, back, 'main'));

function choice(title, key, options, after) {
  return el('div', { className: 'row' }, el('span', {}, title), el('div', { className: 'seg' },
    ...options.map(([v, t]) => el('button', {
      type: 'button', 'aria-pressed': String(S[key] === v),
      onclick: e => {
        S[key] = v;
        saveSettings();
        for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        if (after) after();
      },
    }, t))));
}

export function openSettings() {
  const c = S.calib;
  panel(
    head('Réglages', closePanel, 'Terminé'),
    el('h2', {}, 'Façon de choisir'),
    choice('Mode', 'mode', [['duo', 'Gauche / droite'], ['scan', 'Un seul geste']]),
    el('p', {}, 'Un seul geste : la gauche, la droite, « Retour » puis « Arrêter » s’allument et sont lus à tour de rôle. N’importe quel toucher ou mouvement choisit la partie allumée.'),
    choice('Défilement (un seul geste)', 'scan', [[2000, 'Rapide'], [3000, 'Moyen'], [5000, 'Lent']]),
    choice('Toucher à prendre en compte', 'touchHold', [[0, 'Immédiat'], [400, 'Main posée 0,4 s'], [800, 'Main posée 0,8 s']]),
    el('h2', {}, 'Mouvements de tête'),
    el('p', {}, 'Tête, main ou les deux : à choisir dans le bandeau, en haut de l’écran. « Direct » concerne seulement la main : la tête choisit toujours par moitié.'),
    el('div', { className: 'row' },
      el('span', {}, c ? `Adapté à ses mouvements (gauche ${c.left}°, droite ${c.right}°, vertical ${c.vert}°)` : 'Pas encore adapté à ses mouvements'),
      button('Adapter à ses mouvements', calibrate, 'main')),
    choice('Ampleur demandée', 'sensi', [[0.7, 'Petite'], [1, 'Normale'], [1.3, 'Grande']]),
    choice('Durée à tenir', 'dwell', [[600, '0,6 s'], [900, '0,9 s'], [1400, '1,4 s']]),
    el('h2', {}, 'Affichage, voix et repos'),
    choice('Images à côté des mots', 'images', [[true, 'Oui'], [false, 'Non']]),
    choice('Lire les choix à voix haute', 'read', [[true, 'Oui'], [false, 'Non']]),
    choice('Vitesse de la voix', 'rate', [[0.8, 'Lente'], [0.95, 'Normale'], [1.15, 'Rapide']]),
    el('div', { className: 'row' }, el('span', {}, 'Vérifier le son'),
      button('Essayer la voix', () => Voice.speak('Bonjour, voici ma voix.', { loud: true }))),
    choice('Écran de repos après', 'rest', [[60, '1 min'], [180, '3 min'], [0, 'Jamais']]),
    el('h2', {}, 'Phrases'),
    el('div', { className: 'row' }, el('span', {}, 'Ajouter des prénoms, changer ou retirer des phrases'),
      button('Modifier les phrases', () => editList([]))),
    el('div', { className: 'row' }, el('span', {}, `Ses favoris : ${state.favs.length} sur ${MAX_FAVS}`),
      button('Modifier les favoris', editFavs)),
    el('div', { className: 'row' }, el('span', {}, 'Bouton « Souvent » : ses demandes sont comptées dans cette tablette. À effacer après vos essais.'),
      button(state.usage.length ? 'Effacer le compte' : 'Rien à effacer', e => { state.usage = []; state.lastUse = null; saveUsage(); e.currentTarget.textContent = 'Effacé'; })),
    el('div', { className: 'row' }, el('span', {}, SECRET.label), button('Ouvrir', openSecret)),
  );
}
