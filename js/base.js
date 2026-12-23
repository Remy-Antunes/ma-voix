/*
 * Petits outils sans mémoire : éléments, texte, boutons.
 */

export const $ = id => document.getElementById(id);
export const clone = o => JSON.parse(JSON.stringify(o));
export const now = () => performance.now();

/* Crée un élément ; le texte n'est jamais interprété comme du HTML. */
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.filter(x => x != null));
  return e;
}

export const typo = s => s.replace(/'/g, '’');
export const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
export const button = (text, onclick, className = '') => el('button', { type: 'button', className, onclick }, text);
