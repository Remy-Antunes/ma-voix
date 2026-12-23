/*
 * Le menu enregistré dans la tablette, y compris les phrases ajoutées par la famille.
 */
import { clone } from './base.js';
import { Store } from './stockage.js';
import { state } from './etat.js';
import { DEFAULT_MENU, MENU_VERSION, RETIRED } from './phrases.js';
import { PICS } from './images.js';

/* Menu de la tablette ; après une mise à jour, nouveau menu + phrases ajoutées par la famille. */
export function loadMenu() {
  const saved = Store.get('phrases2') || Store.get('phrases');
  if (!Array.isArray(saved)) return clone(DEFAULT_MENU);
  if (Store.get('phrases2') && Store.get('phrasesVersion') === MENU_VERSION) return saved;
  const fresh = clone(DEFAULT_MENU), known = new Set(RETIRED), lists = new Map();
  const walk = (list, name, f) => list.forEach(x => (x.children ? walk(x.children, x.label, f) : f(x, name)));
  const index = list => list.forEach(x => { if (x.children) { lists.set(x.label, x.children); index(x.children); } });
  index(fresh);
  const bySay = new Map();
  walk(fresh, '', x => { known.add(x.say); bySay.set(x.say, x); });
  let added = 0;
  walk(saved, '', (x, name) => {
    // Phrase d'origine modifiée par la famille : elle garde sa place et sa nouvelle formulation.
    const origin = x.was && bySay.get(x.was);
    if (origin) { for (const k of ['label', 'say', 'was']) origin[k] = x[k]; if (PICS[x.icon]) origin.icon = x.icon; added++; return; }
    if (!x.say || known.has(x.say)) return;
    (lists.get(name) || lists.get(name === 'Famille' ? 'Voir quelqu’un' : 'Autre chose')).push(x);
    added++;
  });
  if (added) { Store.set('phrases2', fresh); Store.set('phrasesVersion', MENU_VERSION); }
  return fresh;
}

export const allPhrases = list => list.flatMap(x => [x, ...(x.children ? allPhrases(x.children) : [])]);
export const listAt = path => path.reduce((l, i) => l[i].children, state.menu);
export const saveMenu = () => Store.set('phrasesVersion', MENU_VERSION) && Store.set('phrases2', state.menu);
