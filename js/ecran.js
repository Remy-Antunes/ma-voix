/*
 * Dessine l'écran courant. Rien ici ne parle ni ne choisit.
 *
 * Un écran = une liste de 8 choix au plus, coupée en deux moitiés.
 * Chaque geste garde une moitié (8, 4, 2) jusqu'à ce qu'il reste un seul choix.
 *   items  : choix de l'écran
 *   trail  : moitiés déjà choisies (0 = gauche, 1 = droite)
 *   cut    : place de la première coupure si ce n'est pas le milieu
 *   bottom : choix du bas ; « Retour » si absent
 *   heads  : titres des deux moitiés
 *   keys   : clavier AZERTY, à la main ; page : lettres, chiffres, ponctuation ou smileys
 *   grid   : page des favoris, 18 cases ; edit : les signes « − » sont affichés
 */
import { $, el, typo } from './base.js';
import { S } from './stockage.js';
import { current, duo, state } from './etat.js';
import { picture } from './images.js';
import { armIdle, goBack, push, show } from './navigation.js';
import { favFrame, favHalves, favLow, gridZone, onGrid, starButton } from './favoris.js';
import { openUsual } from './souvent.js';
import { keyboard } from './epeler.js';
import { tracker } from './mouvements.js';

export const MAX = 8;

// En bas de l'accueil, deux boutons côte à côte ; la tête, qui n'a qu'un geste pour le bas, choisit ensuite.
const HOME_LOW = {
  label: 'Favoris ou souvent', icon: 'favori', act: () => push({ items: () => HOME_LOW.pair }),
  pair: [{ label: 'Favoris', icon: 'favori', act: () => push(favFrame()) }, { label: 'Souvent', icon: 'souvent', act: openUsual }],
};

// L'accueil d'origine a 9 choix : 4 fréquents à gauche, 5 thèmes à droite.
export const homeFrame = () => ({ items: () => state.menu, cut: { [MAX]: 4, [MAX + 1]: 4, [MAX + 2]: 5 }[state.menu.length] || 0, trail: [], bottom: HOME_LOW });

export function setView(v) {
  state.view = v;
  for (const id of ['menu', 'answer', 'rest']) $(id).hidden = id !== v;
  document.body.classList.toggle('resting', v === 'rest');
  tracker.resting = v === 'rest';
  clearTimeout(state.idleTimer);
  clearTimeout(state.stepTimer);
}

/*
 * Coupe là où les deux côtés seront utilisés aussi souvent l'un que l'autre :
 * un choix fréquent s'atteint alors en moins de gestes. Jamais plus de 4 lignes
 * par côté pour un écran de 8 choix.
 */
const weight = list => list.reduce((s, x) => s + (x.often ? 2.5 : 1), 0);

function split(list, cut) {
  let c = cut;
  if (!c) {
    c = Math.ceil(list.length / 2);
    const most = Math.max(MAX / 2, c), gap = n => Math.abs(weight(list.slice(0, n)) - weight(list.slice(n)));
    for (let n = 1; n < list.length; n++) if (n <= most && list.length - n <= most && gap(n) < gap(c)) c = n;
  }
  return [list.slice(0, c), list.slice(c)];
}

/* Au-delà de 8 choix, la dernière case ouvre la suite. */
function screenItems(f) {
  const all = f.items();
  if (f.cut || all.length <= MAX) return all;
  const from = f.from || 0, next = from + MAX - 1;
  const more = { label: 'Autres', icon: 'suivant', act: () => { f.from = next < all.length ? next : 0; f.trail = []; show(); } };
  return [...all.slice(from, next), more];
}

function bottomItem(f) {
  const back = act => ({ label: 'Retour', icon: 'retour', act });
  if (f.trail.length) return back(() => { f.trail.pop(); show(); });
  return (f.grid ? favLow(f) : f.bottom) || back(goBack);
}

/* Dessin en SVG : n'est jamais lu ni touchable, le mot reste l'information principale. */
export function pic(x) {
  const art = S.images && picture(x);
  if (!art) return null;
  const p = el('span', { className: 'pic', 'aria-hidden': 'true' });
  p.innerHTML = `<svg viewBox="0 0 100 100">${art}</svg>`;
  return p;
}

function zone(group, i, header, rows) {
  const cls = 'zone' + (i ? ' r' : '');
  // Un mot très long ne se coupe pas : il est écrit plus petit.
  const long = x => x.label.split(/[\s-]/).some(m => m.length > 12);
  const label = x => el('span', { className: long(x) ? 'label long' : 'label' }, typo(x.label));
  const fill = el('i', { className: 'fill' });
  if (group.length === 1) {
    const x = group[0];
    const say = x.say && !header && x.say.length > x.label.length + 2 ? el('span', { className: 'say' }, typo(x.say)) : null;
    return el('div', { className: cls }, fill, pic(x), label(x), say);
  }
  const z = el('div', { className: cls + ' many' }, fill, ...group.map(x => el('div', { className: 'row-item' }, pic(x), label(x))));
  z.style.setProperty('--n', rows);
  return z;
}

export function render() {
  setView('menu');
  state.busy = false;
  const f = current();
  state.halves = f.keys ? [[], []] : f.grid ? favHalves(f) : split(screenItems(f), f.cut);
  for (const side of f.trail) state.halves = split(state.halves[side]);
  state.bottom = bottomItem(f);
  state.scanPos = 0;

  const header = f.header ? f.header() : '';
  $('message').replaceChildren(...[f.said && pic(f.said), el('span', {}, typo(header)), f.said && starButton(f.said)].filter(Boolean));
  $('message').hidden = !header;
  $('menu').classList.toggle('has-message', !!header);
  $('menu').classList.toggle('scanning', !duo());
  $('menu').classList.toggle('direct', S.direct && S.touch && duo());
  $('zones').replaceChildren(...f.keys ? [keyboard(f)] : onGrid() ? [0, 1].map(i => gridZone(i, f)) : state.halves.filter(g => g.length).map((g, i) => zone(g, i, header, Math.max(state.halves[0].length, state.halves[1].length))));
  if (f.heads && !f.trail.length) [...$('zones').children].forEach((z, i) => z.prepend(el('b', { className: 'head' }, f.heads[i])));
  for (const [e, x] of [[$('other'), state.bottom], [$('stop'), { label: 'Arrêter', icon: 'dormir' }]]) {
    const inside = y => [pic(y), el('span', {}, typo(y.label))].filter(Boolean);
    e.replaceChildren(el('i', { className: 'fill' }), ...(x.pair ? x.pair.map(y => el('div', { className: 'half' }, ...inside(y))) : inside(x)));
    e.classList.toggle('pair', !!x.pair);
  }
  $('where').textContent = f.title || '';
  $('other').classList.remove('picked');
  $('stop').classList.remove('picked');
  setProgress(null, 0);
  markScan();
  armIdle();
}

export const zoneCount = () => $('zones').children.length;
export const lowHalves = () => [...$('other').querySelectorAll('.half')];
export const scanTargets = () => [...$('zones').children, ...(state.bottom && state.bottom.pair ? lowHalves() : [$('other')]), $('stop')];
export const scanTarget = () => scanTargets()[state.scanPos];

export function markScan() {
  for (const e of scanTargets()) e.classList.toggle('scan', !duo() && e === scanTarget());
}

export function setProgress(dir, p) {
  const z = $('zones').children;
  const target = !dir ? null : !duo() ? (scanTarget().closest('#other') || scanTarget())
    : dir === 'vert' ? $('other') : z[dir === 'right' && z.length > 1 ? 1 : 0];
  for (const e of [...z, $('other'), $('stop')]) e.style.setProperty('--p', e === target ? p : 0);
}
