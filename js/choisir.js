/*
 * Un geste devient un choix, et un choix devient une phrase.
 */
import { $, el, now, typo } from './base.js';
import { current, duo, state } from './etat.js';
import { FOLLOW } from './phrases.js';
import { beep, Voice } from './voix.js';
import { lowHalves, pic, render, scanTarget, setView, zoneCount } from './ecran.js';
import { armIdle, goBack, goHome, push, readChoices, rest, show, stopNow, wake } from './navigation.js';
import { onGrid, pickFavorite } from './favoris.js';
import { countUse, forgetUse } from './souvent.js';
import { openSpelling, spellByHalves } from './epeler.js';
import { openYesNo, weddingPhrases } from './bandeau.js';

/* dir : left | right | bottom | stop ; row : ligne touchée (« Direct »), ou bouton touché s'il y en a deux en bas */
export function gesture(dir, row = -1) {
  if (state.view === 'rest') return wake();
  if (state.view !== 'menu' || state.busy || now() < state.lockUntil) return;
  if (!duo()) {
    dir = ['left', 'right'].slice(0, zoneCount())[state.scanPos] || (scanTarget() === $('stop') ? 'stop' : 'bottom');
    row = dir === 'bottom' && state.bottom.pair ? state.scanPos - zoneCount() : -1;
  }
  // La tête ne peut pas viser une touche : elle passe à l'épellation par moitié, le texte est gardé ; « Retour » rouvre le clavier.
  if (current().keys && (dir === 'left' || dir === 'right')) { state.lockUntil = now() + 1000; return spellByHalves(); }
  const side = dir === 'right' && (state.halves[1].length || onGrid()) ? 1 : 0;
  const two = dir === 'bottom' && row >= 0 && state.bottom.pair;
  const group = row >= 0 && !two ? [state.halves[side][row]] : state.halves[side];
  const low = { bottom: two ? lowHalves()[row] : $('other'), stop: $('stop') }[dir];
  if (!low && !group.length) return;

  const zoneEl = $('zones').children[side], lowItem = two ? state.bottom.pair[row] : state.bottom;
  confirmPick(low || (row >= 0 && zoneEl.querySelectorAll('.row-item')[row]) || zoneEl, f => {
    if (dir === 'stop') stopNow();
    else if (dir === 'bottom') act(lowItem);
    else if (group.length === 1) act(group[0]);
    else { f.trail.push(side); show(); }
  });
}

/* Le choix s'allume un instant, puis s'exécute. */
export function confirmPick(target, run) {
  state.busy = true;
  state.lockUntil = now() + 1000;
  Voice.stop();
  clearTimeout(state.idleTimer);
  clearTimeout(state.stepTimer);
  state.scanLoops = 0;
  target.classList.add('picked');
  const f = current();
  setTimeout(() => {
    if (state.view === 'menu' && f === current()) run(f); // sinon l'aidant a changé d'écran entre-temps
  }, 300);
}

export function act(item) {
  if (item.act) return item.act();
  if (current().picking) return pickFavorite(item);
  if (item.children && !item.say) return push({ title: item.title || item.label, items: () => item.children });
  if (item.spell) return openSpelling();
  if (item.yesno) return openYesNo();
  sayItem(item);
}

/* Après une phrase qui a un sous-menu : la demande la plus utile, puis le reste. */
function nextChoices(item) {
  const first = item.children.find(x => x.first) || item.children[0];
  const rest = item.children.filter(x => x !== first);
  if (rest.length < 2) return [first, ...rest];
  return [first, { label: 'Montrer où', icon: 'montrer', title: item.label, children: rest }];
}

export function sayItem(item) {
  if (item.stay) {
    setView('answer');
    $('answer').replaceChildren(...[pic(item), el('p', {}, typo(item.say))].filter(Boolean));
    Voice.speak(item.say, { then: () => {
      state.stepTimer = setTimeout(() => {
        // Prêt pour la question suivante ; avec un seul geste, on attend l'aidant.
        if (item.vows) weddingPhrases();
        else if (duo()) { current().trail = []; show(true); } else rest();
      }, item.stay === true ? 2500 : item.stay);
    } });
    return;
  }
  countUse(item, current().after && current().said === item);
  if (current().after) state.stack.pop();
  // « J'ai mal » est dit tout de suite ; l'endroit se précise ensuite, si l'on veut.
  const follow = item.children && item.children.length
    ? nextChoices(item)
    : FOLLOW[item.follow || (item.pain && 'pain')];
  const wrong = item.secret ? { label: 'Une autre', icon: 'suivant', act: goBack } : { label: "Ce n'est pas ça", icon: 'non', act: notThat };
  state.stack.push({
    after: true, trail: [], guiding: ['care', 'mucus'].includes(item.follow), header: () => item.say, said: item,
    items: () => (follow || [{ label: 'Répéter', icon: 'repeter', act: () => sayItem(item) }, wrong]),
    bottom: follow ? wrong : { label: 'Terminé', icon: 'oui', act: goHome },
  });
  state.scanLoops = 0;
  render();
  const after = () => { if (follow || !duo()) readChoices(); else armIdle(); };
  if (item.alert) {
    beep(3);
    state.stepTimer = setTimeout(() => Voice.speak(item.say, { loud: true, then: () => Voice.speak(item.say, { loud: true, then: after }) }), 1100);
  } else {
    Voice.speak(item.say, { then: after });
  }
}

function notThat() {
  forgetUse(current().said);
  state.stack.pop();
  current().trail = [];
  render();
  Voice.speak("Non, ce n'est pas ça.", { then: readChoices });
}
