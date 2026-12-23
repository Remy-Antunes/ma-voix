/*
 * Écrire : au clavier avec la main, par moitié avec la tête.
 */
import { $, el, now, plain, typo } from './base.js';
import { S } from './stockage.js';
import { current, duo, state } from './etat.js';
import { KEY_PAGES, KEYS, LETTER_GROUPS, RARE_LETTERS, WORDS } from './phrases.js';
import { Voice } from './voix.js';
import { homeFrame, render } from './ecran.js';
import { armIdle, push, show } from './navigation.js';
import { sayItem } from './choisir.js';

function predictions() {
  if (!state.spell.word) return [];
  const w = plain(state.spell.word);
  return WORDS.filter(x => plain(x).startsWith(w) && x !== state.spell.word.replace(/'/g, '’')).slice(0, 2);
}

/* À la main, un clavier ; à la tête ou en « un seul geste », les lettres par moitié. */
export const openSpelling = () => (S.touch && duo() ? push({ keys: true, page: 'abc', title: 'Écrire', items: () => [] }) : spellByHalves());

const spelled = () => state.spell.text + state.spell.word;

/* Le mot en cours est ce qui suit la dernière espace. */
function setSpelled(all) {
  const i = all.lastIndexOf(' ') + 1;
  state.spell = { text: all.slice(0, i), word: all.slice(i) };
}

function typeKey(k, page) {
  const all = spelled(), gap = all && !all.endsWith(' ') ? ' ' : '';
  if (page === 'smi') return setSpelled(all + gap + k + ' ');
  if (page === 'pun' && '?!:;'.includes(k)) {
    const joined = /[?!]\s*$/.test(all) && '?!'.includes(k); // « ?! » reste collé
    return setSpelled((joined ? all.trimEnd() : all + (all ? gap : '')) + k + ' ');
  }
  if (page === 'pun' && ',.…'.includes(k)) return setSpelled(all.trimEnd() + k + (k === '.' && /\.$/.test(all.trimEnd()) ? '' : ' '));
  if (page === 'pun' && '(&'.includes(k)) return setSpelled(all + gap + k + (k === '&' ? ' ' : ''));
  setSpelled(all + (page === 'abc' ? k.toLowerCase() : k));
}

/* Efface un signe ; l'espace mise toute seule après une ponctuation ou un smiley part avec lui. */
function eraseKey() {
  let all = [...spelled()];
  if (all.pop() === ' ' && all.length && !/[\p{L}\p{N}]/u.test(all[all.length - 1])) all.pop();
  setSpelled(all.join(''));
}

export function keyboard(f) {
  const key = (text, act, size = 1, cls = '', name = '') => {
    const e = el('div', { className: 'key ' + cls }, text);
    if (name) e.setAttribute('aria-label', name);
    e.style.setProperty('--w', size);
    e.press = act;
    e.name = name || text;
    return e;
  };
  const all = spelled(), box = el('div', { className: 'written' + (all ? '' : ' empty') }, el('span', {}, all ? typo(all.toUpperCase()) : 'Écrire ici'), el('u'));
  const words = predictions().map(w => key(w, () => setSpelled(state.spell.text + w + ' '), 1, 'word', w));
  const rows = KEYS[f.page].map(r => el('div', { className: 'keys' }, ...r.split(' ').map(k => key(typo(k), () => {
    typeKey(k, f.page);
    if (f.page === 'pun') f.page = 'abc';
  }, 1, f.page === 'smi' ? 'smi' : ''))));
  const pages = KEY_PAGES.map(([id, sign, name]) => (f.page === id
    ? key('ABC', () => { f.page = 'abc'; }, 1.2, 'cmd on', 'Lettres') : key(sign, () => { f.page = id; }, 1.2, 'cmd', name)));
  return el('div', { className: 'zone keyboard' },
    el('div', { className: 'keys top' }, box, ...words),
    ...rows,
    el('div', { className: 'keys' }, ...pages,
      key('Espace', () => { if (all && !all.endsWith(' ')) setSpelled(all + ' '); }, 2.4, 'cmd'),
      key('Effacer', eraseKey, 2, 'cmd' + (all ? '' : ' off')),
      key('Dire', () => { if (all.trim()) saySpelled(); }, 2, 'say' + (all.trim() ? '' : ' off'))));
}

/* La touche la plus proche du contact : entre deux touches, rien n'est perdu. */
export function tapKey(x, y) {
  if (state.busy || now() < state.lockUntil) return;
  let best = null, least = Infinity;
  for (const e of $('zones').querySelectorAll('.key')) {
    const r = e.getBoundingClientRect(), far = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (far < least) { least = far; best = e; }
  }
  if (!best || least > 40) return;
  const f = current(), index = [...$('zones').querySelectorAll('.keys:not(.top) .key')].indexOf(best);
  state.lockUntil = now() + 250; // un doigt qui tremble n'écrit pas deux fois la lettre
  best.press();
  if (current() !== f) return; // « Dire »
  render();
  const lit = $('zones').querySelectorAll('.keys:not(.top) .key')[index];
  if (lit) { lit.classList.add('picked'); setTimeout(() => lit.classList.remove('picked'), 220); }
  if (S.read) Voice.speak(best.name, { quiet: true, then: armIdle });
}

/* À gauche les lettres fréquentes, à droite les mots proposés, les commandes et les lettres rares. */
export function spellByHalves() {
  const letters = g => ({
    label: g.split('').join(' '), spoken: g.split('').join(', '),
    act: () => push({ items: () => g.split('').map(l => ({ label: l, act: () => addLetter(l) })) }),
  });
  const addWord = w => { state.spell.text += w + ' '; state.spell.word = ''; restartSpelling(); };
  push({
    spelling: true,
    title: 'Épeler',
    cut: LETTER_GROUPS.length,
    header: () => (state.spell.text + state.spell.word).toUpperCase() + '…',
    items: () => [
      ...LETTER_GROUPS.map(letters),
      ...predictions().map(w => ({ label: w, act: () => addWord(w) })),
      ...(state.spell.word ? [{ label: 'Mot fini', icon: 'oui', act: () => addWord(state.spell.word) }] : []),
      ...(state.spell.text || state.spell.word ? [
        { label: 'Dire', icon: 'discuter', act: saySpelled },
        { label: 'Effacer', icon: 'effacer', act: eraseSpelled },
      ] : []),
      letters(RARE_LETTERS),
    ],
  });
}

function restartSpelling() {
  while (!current().spelling) state.stack.pop();
  current().trail = [];
  state.scanLoops = 0;
  show();
}

function addLetter(l) { state.spell.word += l.toLowerCase(); restartSpelling(); }

function eraseSpelled() {
  if (state.spell.word) state.spell.word = state.spell.word.slice(0, -1);
  else state.spell.text = state.spell.text.trimEnd().split(' ').slice(0, -1).map(w => w + ' ').join('');
  restartSpelling();
}

function saySpelled() {
  const text = (state.spell.text + state.spell.word).trim();
  state.spell = { text: '', word: '' };
  state.stack = [homeFrame()];
  sayItem({ say: text });
}
