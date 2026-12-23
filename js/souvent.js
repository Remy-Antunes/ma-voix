/*
 * À gauche ses dernières demandes, à droite les plus utilisées sur 24 heures.
 */
import { Store } from './stockage.js';
import { state } from './etat.js';
import { MAX } from './ecran.js';
import { goHome, push } from './navigation.js';
import { asInMenu, canFav, favCopy, saveFavs } from './favoris.js';

const DAY = 86400000;
export const saveUsage = () => Store.set('usage', state.usage);
const today = u => (u.times || [u.t]).filter(t => Math.abs(Date.now() - t) < DAY);

export function countUse(item, again) {
  if (again) return; // « Répéter » n'est pas une nouvelle demande
  state.lastUse = null;
  if (!canFav(item)) return;
  state.lastUse = { say: item.say, before: state.usage };
  const old = state.usage.find(u => u.say === item.say), t = Date.now();
  state.usage = [{ ...favCopy(item), t, times: [...(old ? today(old) : []), t] }, ...state.usage.filter(u => u !== old)].slice(0, 60);
  saveUsage();
}

export function forgetUse(item) {
  if (!state.lastUse || !item || state.lastUse.say !== item.say) return;
  state.usage = state.lastUse.before;
  state.lastUse = null;
  saveUsage();
}

export function openUsual() {
  if (!state.usage.length) {
    return push({ title: 'Souvent', header: () => 'Ses demandes habituelles apparaîtront ici.', items: () => [{ label: 'Compris', icon: 'oui', act: goHome }] });
  }
  const side = MAX / 2, last = asInMenu(state.usage.slice(0, side));
  // À nombre égal, la plus récente d'abord (l'ordre de départ est conservé).
  const most = asInMenu(state.usage.filter(u => today(u).length).sort((a, b) => today(b).length - today(a).length).slice(0, side));
  for (const list of [last, most]) if (list.length) list[0].often = true;
  push({ title: 'Souvent', heads: ['Dernières demandes', 'Les plus utilisées sur 24 h'], cut: last.length, items: () => [...last, ...most] });
}

/* Phrase modifiée ou supprimée par la famille : favoris et habitudes suivent. */
export function relinkPhrase(say, x) {
  const swap = list => list.flatMap(f => (f.say !== say ? [f] : x ? [{ ...f, ...favCopy(x) }] : []));
  state.favs = swap(state.favs);
  state.usage = swap(state.usage);
  state.lastUse = null;
  saveFavs();
  saveUsage();
}
