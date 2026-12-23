/*
 * Ce que l'application sait à cet instant. Un seul objet, partagé par tous les fichiers :
 * tout ce qui change pendant l'usage est ici, et nulle part ailleurs.
 */
import { S } from './stockage.js';

export const state = {
  // Enregistré dans la tablette, chargé au démarrage
  menu: [],               // toutes les phrases
  favs: [],               // ses favoris ; chacun garde sa case (slot)
  usage: [],              // ses demandes, la plus récente en tête ; times : heures des dernières 24 h

  // Écran
  view: 'start',          // start | rest | menu | answer | panel
  stack: [],              // écrans ouverts ; le dernier est affiché
  halves: [[], []],       // choix visibles à gauche et à droite
  bottom: null,           // choix du bas
  busy: false,            // un choix vient d'être fait
  lockUntil: 0,           // anti-rebond après un choix
  idleTimer: 0,
  stepTimer: 0,
  scanPos: 0,             // « un seul geste » : partie allumée
  scanLoops: 0,

  // Actions en cours
  spell: { text: '', word: '' },
  freeSlot: -1,           // case touchée, où ira le favori choisi
  lastUse: null,          // pour annuler si « Ce n'est pas ça »

  // Caméra
  camState: 'off',        // off | loading | on | denied | unavailable | error
  faceSeen: 0,
  calibrating: null,      // reçoit les mesures pendant « Adapter à ses mouvements »
};

export const current = () => state.stack[state.stack.length - 1];
export const duo = () => S.mode === 'duo';
