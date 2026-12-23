/*
 * Prénoms de la famille, reçus par un lien privé.
 */
import { $, button, el } from './base.js';
import { state } from './etat.js';
import { PICS } from './images.js';
import { allPhrases, saveMenu } from './menu.js';
import { saveFavs } from './favoris.js';
import { relinkPhrase } from './souvent.js';
import { closePanel, panel } from './reglages.js';

/*
 * …/#famille=<texte codé>, par exemple « c=Prénom,Prénom;o=Prénom;p=Prénom ».
 * Ce qui suit le # n'est jamais envoyé au site : les prénoms restent dans la tablette.
 */
const KIN = { c: ['Cousins', 'cousin', ''], o: ['Tontons, tatas', 'tonton', 'tonton '], a: ['Tontons, tatas', 'tata', 'tata '] };

const NAMED = { p: 'Je voudrais voir ma copine.', f: 'Je voudrais voir mon frère.', m: 'Je voudrais voir mamie.' };

function readFamilyLink() {
  const code = (location.hash.match(/^#famille=([\w-]+)$/) || [])[1];
  if (!code) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const family = { add: [], name: [] };
    for (const part of new TextDecoder().decode(bytes).split(';')) {
      const [who, list = ''] = part.split('=');
      const names = list.split(',').map(x => x.trim().slice(0, 24)).filter(Boolean).slice(0, 20);
      if (KIN[who]) {
        const [group, icon, title] = KIN[who];
        names.forEach((x, i) => family.add.push({ group, label: x, icon: `${icon}_${i + 1}`, say: `Je voudrais voir ${title}${x}.` }));
      } else if (NAMED[who] && names[0]) family.name.push({ from: NAMED[who], label: names[0], say: `Je voudrais voir ${names[0]}.` });
    }
    return family.add.length + family.name.length ? family : null;
  } catch (e) { return null; }
}

function addFamily(family) {
  const all = allPhrases(state.menu), has = say => all.some(x => x.say === say);
  for (const { from, label, say } of family.name) {
    const x = all.find(y => y.say === from); // déjà changée par la famille : on n'y touche pas
    if (!x) continue;
    Object.assign(x, { was: x.was || from, label, say });
    relinkPhrase(from, x);
  }
  for (const { group, label, icon, say } of family.add) {
    const list = all.find(x => x.children && x.label === group);
    if (list && !has(say)) list.children.push({ label, icon: PICS[icon] ? icon : icon.replace(/\d+$/, '1'), say });
  }
  saveFavs();
  return saveMenu();
}

export function offerFamily() {
  const family = readFamilyLink();
  if (!family) return;
  const before = state.view;
  const leave = () => {
    history.replaceState(null, '', location.pathname + location.search);
    if (before !== 'start') return closePanel();
    $('panel').hidden = true;
    state.view = 'start';
  };
  const note = el('p', { role: 'alert' });
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, 'Ajouter ces prénoms ?'),
    ...[...new Set(family.add.map(x => x.group))].map(g => el('p', {}, `${g} : ${family.add.filter(x => x.group === g).map(x => x.label).join(', ')}`)),
    family.name.length ? el('p', {}, `Proches : ${family.name.map(x => x.label).join(', ')}`) : null,
    el('p', {}, 'Ils restent dans cette tablette et ne sont pas mis en ligne.'),
    note,
    button('Ajouter', () => { if (addFamily(family)) leave(); else note.textContent = 'Impossible d’enregistrer dans la tablette.'; }, 'main'),
    button('Annuler', leave)));
}

export function listenFamilyLink() {
  addEventListener('hashchange', offerFamily);
}
