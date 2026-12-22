/* Écrans, voix, sélection et réglages. */
'use strict';

const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const now = () => performance.now();

/* Crée un élément ; le texte n'est jamais interprété comme du HTML. */
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.filter(x => x != null));
  return e;
}

/* ---------- Données gardées dans la tablette ---------- */

const Store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
  set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(key) { try { localStorage.removeItem(key); } catch (e) { /* stockage indisponible */ } },
};

const DEFAULTS = {
  mode: 'duo',      // duo = gauche / droite ; scan = un seul geste
  camera: true,     // choisir avec la tête
  touch: true,      // choisir avec la main
  direct: false,    // au toucher : la ligne touchée, au lieu de la moitié de l'écran
  sensi: 1,         // multiplie les seuils de mouvement
  dwell: 900,       // durée à tenir la tête (ms)
  touchHold: 0,     // durée minimale du toucher (ms)
  images: true,     // montrer les dessins à côté des mots
  sound: true,      // son coupé : seules les phrases urgentes s'entendent
  read: true,       // lire les choix à voix basse
  rate: 0.95,
  scan: 3000,       // pause entre deux choix en mode « un seul geste »
  rest: 60,         // secondes avant le repos, 0 = jamais
  calib: null,
};
const S = { ...DEFAULTS, ...(Store.get('reglages') || {}) };
const saveSettings = () => Store.set('reglages', S);
let menu = loadMenu();

/* Menu de la tablette ; après une mise à jour, nouveau menu + phrases ajoutées par la famille. */
function loadMenu() {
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

/* ---------- Voix et sons ---------- */

/* Texte à prononcer : sans les smileys, sauf s'il n'y a qu'eux. */
const SMILEY = new RegExp(Object.keys(SMILEYS).join('|'), 'gu');
function aloud(text) {
  const words = text.replace(SMILEY, ' ').replace(/\s+/g, ' ').trim();
  return /[\p{L}\p{N}]/u.test(words) ? words : [...new Set(text.match(SMILEY) || [])].map(x => SMILEYS[x]).join(' ') || text;
}

const Voice = {
  id: 0, done: null, timer: 0, keep: null, loud: false,

  /* loud : s'entend même quand le son est coupé */
  speak(text, { quiet = false, loud = false, then = null } = {}) {
    this.stop();
    text = aloud(text);
    const id = this.id;
    this.done = then;
    this.loud = loud;
    if (!S.sound && !loud) {
      // Muet : l'écran reste le temps de lire la phrase.
      this.timer = setTimeout(() => this.finish(id), quiet ? 400 : 1200 + text.length * 60);
      return;
    }
    // Certains navigateurs oublient de signaler la fin : délai de secours.
    this.timer = setTimeout(() => this.finish(id), 2500 + text.length * 130);
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const fr = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang));
    // Une voix locale continue de marcher sans wifi.
    const voice = fr.find(v => v.localService && /FR/i.test(v.lang)) || fr.find(v => v.localService) || fr[0];
    if (voice) u.voice = voice;
    u.rate = quiet ? Math.min(1.3, S.rate * 1.1) : S.rate;
    u.volume = quiet ? 0.55 : 1;
    u.onend = () => this.finish(id);
    this.keep = u;
    speechSynthesis.speak(u);
  },

  finish(id) {
    if (id !== this.id) return;
    clearTimeout(this.timer);
    const f = this.done;
    this.done = null;
    if (f) f();
  },

  stop() {
    this.id++;
    this.done = null;
    clearTimeout(this.timer);
    if (window.speechSynthesis) speechSynthesis.cancel();
  },
};

let audio = null;
function beep(times) {
  try {
    audio = audio || new AudioContext();
    audio.resume();
    for (let i = 0; i < times; i++) {
      const t = audio.currentTime + i * 0.35, o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = i % 2 ? 660 : 880;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.6, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.32);
    }
  } catch (e) { /* pas de son : la voix suffit */ }
}

/* ---------- Navigation ---------- */

/*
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
const MAX = 8;
let view = 'start';          // start | rest | menu | answer | panel
let stack = [];              // écrans ouverts ; le dernier est affiché
let halves = [[], []];       // choix visibles à gauche et à droite
let bottom = null;           // choix du bas
let busy = false;            // un choix vient d'être fait
let lockUntil = 0;           // anti-rebond après un choix
let idleTimer = 0, stepTimer = 0;
let scanPos = 0, scanLoops = 0;
let spell = { text: '', word: '' };

const current = () => stack[stack.length - 1];
const duo = () => S.mode === 'duo';
// En bas de l'accueil, deux boutons côte à côte ; la tête, qui n'a qu'un geste pour le bas, choisit ensuite.
const HOME_LOW = {
  label: 'Favoris ou souvent', icon: 'favori', act: () => push({ items: () => HOME_LOW.pair }),
  pair: [{ label: 'Favoris', icon: 'favori', act: () => push(favFrame()) }, { label: 'Souvent', icon: 'souvent', act: openUsual }],
};
// L'accueil d'origine a 8 choix : 3 fréquents à gauche, 5 thèmes à droite. Avec un choix de plus : 4 et 5.
const homeFrame = () => ({ items: () => menu, cut: { [MAX]: 3, [MAX + 1]: 4 }[menu.length] || 0, trail: [], bottom: HOME_LOW });

function setView(v) {
  view = v;
  for (const id of ['menu', 'answer', 'rest']) $(id).hidden = id !== v;
  document.body.classList.toggle('resting', v === 'rest');
  tracker.resting = v === 'rest';
  clearTimeout(idleTimer);
  clearTimeout(stepTimer);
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

const typo = s => s.replace(/'/g, '’');

/* Dessin en SVG : n'est jamais lu ni touchable, le mot reste l'information principale. */
function pic(x) {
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

function render() {
  setView('menu');
  busy = false;
  const f = current();
  halves = f.keys ? [[], []] : f.grid ? favHalves(f) : split(screenItems(f), f.cut);
  for (const side of f.trail) halves = split(halves[side]);
  bottom = bottomItem(f);
  scanPos = 0;

  const header = f.header ? f.header() : '';
  $('message').replaceChildren(...[f.said && pic(f.said), el('span', {}, typo(header)), f.said && starButton(f.said)].filter(Boolean));
  $('message').hidden = !header;
  $('menu').classList.toggle('has-message', !!header);
  $('menu').classList.toggle('scanning', !duo());
  $('menu').classList.toggle('direct', S.direct && S.touch && duo());
  $('zones').replaceChildren(...f.keys ? [keyboard(f)] : onGrid() ? [0, 1].map(i => gridZone(i, f)) : halves.filter(g => g.length).map((g, i) => zone(g, i, header, Math.max(halves[0].length, halves[1].length))));
  if (f.heads && !f.trail.length) [...$('zones').children].forEach((z, i) => z.prepend(el('b', { className: 'head' }, f.heads[i])));
  for (const [e, x] of [[$('other'), bottom], [$('stop'), { label: 'Arrêter', icon: 'dormir' }]]) {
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

function armIdle() {
  clearTimeout(idleTimer);
  if (view !== 'menu' || !duo() || current().quiet) return; // cérémonie : l'écran attend ; en mode « un seul geste », le défilement gère la fin
  if (current().after) idleTimer = setTimeout(goHome, current().guiding ? 180000 : 20000);
  else if (S.rest) idleTimer = setTimeout(rest, S.rest * 1000);
}

const spoken = group => group.map(x => x.spoken || x.label).join(', ');

/* Lit les choix ; en mode « un seul geste », lit la partie allumée puis passe à la suivante. */
function readChoices() {
  if (view !== 'menu') return;
  let text, next = armIdle;
  if (duo()) {
    text = onGrid() ? halves.map((h, i) => (h.length ? `${i ? 'Droite' : 'Gauche'} : ${spoken(h)}.` : '')).join(' ')
      : halves[1].length ? `Gauche : ${spoken(halves[0])}. Droite : ${spoken(halves[1])}.` : spoken(halves[0]);
  } else {
    text = scanPos < zoneCount() ? spoken(halves[scanPos]) : scanTarget() === $('stop') ? 'Arrêter' : bottom.pair ? bottom.pair[scanPos - zoneCount()].label : bottom.label;
    next = () => { stepTimer = setTimeout(scanNext, S.scan); };
  }
  if (S.read && text && !current().quiet) Voice.speak(text, { quiet: true, then: next });
  else next();
}

function show(silent) {
  render();
  if (!silent || !duo()) readChoices();
}

function push(f) { stack.push({ trail: [], ...f }); scanLoops = 0; show(); }
function goBack() {
  if (stack.length > 1) stack.pop();
  current().trail = [];
  scanLoops = 0;
  show();
}

function goHome() {
  scanLoops = 0;
  stack = [homeFrame()];
  if (!duo()) return rest();
  show(true); // en silence, pour ne pas couvrir la conversation
}

/* ---------- Un seul geste : gauche, droite, retour, arrêter, à tour de rôle ---------- */

const zoneCount = () => $('zones').children.length;
const lowHalves = () => [...$('other').querySelectorAll('.half')];
const scanTargets = () => [...$('zones').children, ...(bottom && bottom.pair ? lowHalves() : [$('other')]), $('stop')];
const scanTarget = () => scanTargets()[scanPos];

function markScan() {
  for (const e of scanTargets()) e.classList.toggle('scan', !duo() && e === scanTarget());
}

function scanNext() {
  scanPos++;
  if (scanPos >= scanTargets().length) {
    scanPos = 0;
    if (++scanLoops >= (current().guiding ? 10 : current().after ? 1 : 2)) return goHome();
  }
  markScan();
  readChoices();
}

/* ---------- Repos ---------- */

function rest() {
  Voice.stop();
  setView('rest');
  updateClock();
  $('wakehint').textContent = S.camera && camState === 'on'
    ? 'Toucher l’écran, ou tourner la tête puis revenir'
    : 'Toucher l’écran pour parler';
}

/* Demandé par lui : silence et écran noir, jusqu'au prochain geste. */
function stopNow() {
  rest();
  Voice.speak('Pause.', { quiet: true });
}

function wake() {
  stack = [homeFrame()];
  scanLoops = 0;
  lockUntil = now() + 900;
  show();
}

function updateClock() {
  const d = new Date();
  $('clock').textContent = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  $('date').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
setInterval(() => { if (view === 'rest') updateClock(); }, 5000);

/* ---------- Choisir ---------- */

/* dir : left | right | bottom | stop ; row : ligne touchée (« Direct »), ou bouton touché s'il y en a deux en bas */
function gesture(dir, row = -1) {
  if (view === 'rest') return wake();
  if (view !== 'menu' || busy || now() < lockUntil) return;
  if (!duo()) {
    dir = ['left', 'right'].slice(0, zoneCount())[scanPos] || (scanTarget() === $('stop') ? 'stop' : 'bottom');
    row = dir === 'bottom' && bottom.pair ? scanPos - zoneCount() : -1;
  }
  // La tête ne peut pas viser une touche : elle passe à l'épellation par moitié, le texte est gardé ; « Retour » rouvre le clavier.
  if (current().keys && (dir === 'left' || dir === 'right')) { lockUntil = now() + 1000; return spellByHalves(); }
  const side = dir === 'right' && (halves[1].length || onGrid()) ? 1 : 0;
  const two = dir === 'bottom' && row >= 0 && bottom.pair;
  const group = row >= 0 && !two ? [halves[side][row]] : halves[side];
  const low = { bottom: two ? lowHalves()[row] : $('other'), stop: $('stop') }[dir];
  if (!low && !group.length) return;

  const zoneEl = $('zones').children[side], lowItem = two ? bottom.pair[row] : bottom;
  confirmPick(low || (row >= 0 && zoneEl.querySelectorAll('.row-item')[row]) || zoneEl, f => {
    if (dir === 'stop') stopNow();
    else if (dir === 'bottom') act(lowItem);
    else if (group.length === 1) act(group[0]);
    else { f.trail.push(side); show(); }
  });
}

/* Le choix s'allume un instant, puis s'exécute. */
function confirmPick(target, run) {
  busy = true;
  lockUntil = now() + 1000;
  Voice.stop();
  clearTimeout(idleTimer);
  clearTimeout(stepTimer);
  scanLoops = 0;
  target.classList.add('picked');
  const f = current();
  setTimeout(() => {
    if (view === 'menu' && f === current()) run(f); // sinon l'aidant a changé d'écran entre-temps
  }, 300);
}

function act(item) {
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

function sayItem(item) {
  if (item.stay) {
    setView('answer');
    $('answer').replaceChildren(...[pic(item), el('p', {}, typo(item.say))].filter(Boolean));
    Voice.speak(item.say, { then: () => {
      stepTimer = setTimeout(() => {
        // Prêt pour la question suivante ; avec un seul geste, on attend l'aidant.
        if (item.vows) weddingPhrases();
        else if (duo()) { current().trail = []; show(true); } else rest();
      }, item.stay === true ? 2500 : item.stay);
    } });
    return;
  }
  countUse(item, current().after && current().said === item);
  if (current().after) stack.pop();
  // « J'ai mal » est dit tout de suite ; l'endroit se précise ensuite, si l'on veut.
  const follow = item.children && item.children.length
    ? nextChoices(item)
    : FOLLOW[item.follow || (item.pain && 'pain')];
  const wrong = item.secret ? { label: 'Une autre', icon: 'suivant', act: goBack } : { label: "Ce n'est pas ça", icon: 'non', act: notThat };
  stack.push({
    after: true, trail: [], guiding: ['care', 'mucus'].includes(item.follow), header: () => item.say, said: item,
    items: () => (follow || [{ label: 'Répéter', icon: 'repeter', act: () => sayItem(item) }, wrong]),
    bottom: follow ? wrong : { label: 'Terminé', icon: 'oui', act: goHome },
  });
  scanLoops = 0;
  render();
  const after = () => { if (follow || !duo()) readChoices(); else armIdle(); };
  if (item.alert) {
    beep(3);
    stepTimer = setTimeout(() => Voice.speak(item.say, { loud: true, then: () => Voice.speak(item.say, { loud: true, then: after }) }), 1100);
  } else {
    Voice.speak(item.say, { then: after });
  }
}

function notThat() {
  forgetUse(current().said);
  stack.pop();
  current().trail = [];
  render();
  Voice.speak("Non, ce n'est pas ça.", { then: readChoices });
}

/* ---------- Favoris : ses phrases à lui, sans refaire tout le parcours ---------- */

// Une page de 18 cases : 3 lignes de 6, soit 9 cases dans chaque moitié de l'écran.
const MAX_FAVS = 18, COLS = 6;
const GONE = ["Je voudrais parler de la suite, et de ce que je souhaite."]; // retirée du menu : ne revient pas par les favoris ou « Souvent »
const kept = list => (Array.isArray(list) ? list.filter(x => x && x.say && x.label && !GONE.includes(x.say)) : []);
let favs = placeFavs(kept(Store.get('favoris')));

/* Chaque favori garde sa case (slot) ; sans case valable, il prend la première libre. */
function placeFavs(list) {
  const taken = new Set(), ok = s => Number.isInteger(s) && s >= 0 && s < MAX_FAVS && !taken.has(s);
  const placed = list.slice(0, MAX_FAVS).map(f => (ok(f.slot) ? (taken.add(f.slot), f) : { ...f, slot: -1 }));
  for (const f of placed) if (f.slot < 0) { f.slot = 0; while (taken.has(f.slot)) f.slot++; taken.add(f.slot); }
  return placed.sort((a, b) => a.slot - b.slot);
}
const saveFavs = () => Store.set('favoris', favs);
const followUps = new Set(Object.values(FOLLOW).flat());
const canFav = x => !!x.say && !x.stay && !x.secret && !followUps.has(x);
const isFav = x => favs.some(f => f.say === x.say);

const allPhrases = list => list.flatMap(x => [x, ...(x.children ? allPhrases(x.children) : [])]);
/* La phrase telle qu'elle est aujourd'hui dans le menu, avec sa suite ; sinon la copie gardée (mot épelé). */
const asInMenu = list => {
  const all = allPhrases(menu);
  return list.map(f => ({ ...(all.find(x => x.say === f.say) || f), often: false, slot: f.slot }));
};
const favItems = () => asInMenu(favs);

function favCopy(x) {
  const name = x.label || x.say;
  const copy = { label: name.length > 24 ? name.slice(0, 23).trimEnd() + '…' : name, icon: x.icon || 'discuter', say: x.say };
  for (const k of ['alert', 'follow', 'pain']) if (x[k]) copy[k] = x[k];
  return copy;
}
function addFav(x, slot = -1) {
  if (isFav(x)) return true;
  if (favs.length >= MAX_FAVS) return false;
  favs = placeFavs([...favs, { ...favCopy(x), slot }]);
  saveFavs();
  return true;
}
function removeFav(x) { favs = favs.filter(f => f.say !== x.say); saveFavs(); }

/* Étoile à côté de la phrase qu'il vient de dire. */
function starButton(x) {
  if (!canFav(x) || !duo() || !S.touch) return null;
  const b = el('button', { id: 'star', type: 'button' });
  const paint = full => {
    b.setAttribute('aria-pressed', String(isFav(x)));
    b.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${PICS.favori}</svg>`;
    b.append(el('span', {}, full ? `Déjà ${MAX_FAVS} favoris` : isFav(x) ? 'En favori' : 'Ajouter'));
  };
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', () => {
    if (busy || now() < lockUntil) return;
    const full = !isFav(x) && !addFav(x);
    if (!full && b.getAttribute('aria-pressed') === 'true') removeFav(x);
    paint(full);
    if (!Voice.done) armIdle();
  });
  paint();
  return b;
}

const favFrame = () => ({ title: 'Favoris', grid: true, edit: false, trail: [] });
/* Les 18 cases sont affichées ; après un choix par moitié, les favoris restants passent en liste. */
const onGrid = () => !!current().grid && !current().trail.length;
const slotSide = slot => (slot % COLS < COLS / 2 ? 0 : 1);

let freeSlot = -1; // case touchée, où ira la phrase choisie
const addItem = slot => ({ label: 'Ajouter', icon: 'plus', act: () => { freeSlot = slot; chooseFavorite(); } });
const favChoice = (x, edit) => (edit ? { label: x.label, icon: x.icon, act: () => dropFav(x) } : x);

/* Par moitié : les favoris de chaque côté ; un côté vide propose d'en ajouter un. */
function favHalves(f) {
  const all = favItems();
  return [0, 1].map(side => {
    const mine = all.filter(x => slotSide(x.slot) === side).map(x => favChoice(x, f.edit));
    return mine.length || f.edit ? mine : [addItem(side * COLS / 2)];
  });
}

function favLow(f) {
  if (!favs.length) return null;
  const edit = { label: f.edit ? 'Terminé' : 'Modifier', icon: f.edit ? 'oui' : 'autre', act: () => setEdit(!f.edit) };
  // La tête n'a qu'un geste pour le bas : elle choisit ensuite.
  const then = x => ({ ...x, act: () => { stack.pop(); x.act(); } });
  return {
    label: 'Retour ou modifier', icon: 'retour', pair: [{ label: 'Retour', icon: 'retour', act: goBack }, edit],
    act: () => push({ title: 'Favoris', items: () => [
      { label: 'Accueil', icon: 'retour', often: true, act: goHome }, then(edit),
      ...(f.edit || favs.length >= MAX_FAVS ? [] : [then(addItem(-1))]),
    ] }),
  };
}

function setEdit(on) {
  const f = current();
  Object.assign(f, { edit: on, title: on ? 'Retirer un favori' : 'Favoris', trail: [] });
  render();
  Voice.speak(on ? 'Quelle phrase retirer ?' : 'Terminé.', { quiet: true, then: readChoices });
}

function dropFav(x) {
  removeFav(x);
  const f = current();
  f.trail = [];
  if (!favs.length) Object.assign(f, { edit: false, title: 'Favoris' });
  render();
  Voice.speak('Retiré des favoris.', { quiet: true, then: readChoices });
}

const SIGN = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
function gridZone(side, f) {
  const cells = el('div', { className: 'cells' }), all = favItems();
  for (let slot = 0; slot < MAX_FAVS; slot++) {
    if (slotSide(slot) !== side) continue;
    const x = all.find(y => y.slot === slot);
    const sign = el('i', { className: 'sign' });
    sign.innerHTML = x ? SIGN('M6 12h12') : SIGN('M12 4v16M4 12h16');
    const name = x && el('span', { className: x.label.split(/[\s-]/).some(m => m.length > 11) ? 'label long' : 'label' }, typo(x.label));
    cells.append(x ? el('div', { className: 'cell' }, pic(x), name, f.edit ? sign : null) : el('div', { className: 'cell free' }, f.edit ? null : sign));
  }
  return el('div', { className: 'zone grid' + (side ? ' r' : '') }, el('i', { className: 'fill' }), cells);
}

/* « + » et « − » répondent toujours à la case touchée. Un favori aussi en « Direct » ; « Par moitié », on garde son côté. */
function tapCell(x, y) {
  const side = x < innerWidth / 2 ? 0 : 1;
  const box = $('zones').children[side].querySelector('.cells'), r = box.getBoundingClientRect();
  const at = v => Math.max(0, Math.min(2, Math.floor(v * 3)));
  const col = at((x - r.left) / r.width), row = at((y - r.top) / r.height), slot = row * COLS + side * COLS / 2 + col;
  const f = current(), fav = favItems().find(z => z.slot === slot);
  if (fav && !f.edit && !S.direct) return gesture(side ? 'right' : 'left');
  if (busy || now() < lockUntil || (!fav && f.edit)) return;
  confirmPick(box.children[row * 3 + col], () => act(fav ? favChoice(fav, f.edit) : addItem(slot)));
}

/* Même menu que d'habitude, mais la phrase choisie est ajoutée au lieu d'être dite. */
function chooseFavorite(from) {
  const list = from ? [...(from.say ? [{ ...from, children: null }] : []), ...from.children] : menu;
  push({
    picking: true, cut: from ? 0 : homeFrame().cut,
    header: () => 'Quelle phrase ajouter aux favoris ?',
    items: () => list.filter(x => x.children || canFav(x)),
  });
}
function pickFavorite(item) {
  if (item.children) return chooseFavorite(item);
  const had = isFav(item);
  favoritesDone(had ? 'Déjà dans les favoris.' : addFav(item, freeSlot) ? 'Ajouté aux favoris.' : `Il y a déjà ${MAX_FAVS} favoris.`);
}
function favoritesDone(text) {
  stack = [homeFrame(), favFrame()];
  scanLoops = 0;
  render();
  Voice.speak(text, { quiet: true, then: readChoices });
}

/* ---------- Souvent : à gauche ses dernières demandes, à droite les plus utilisées sur 24 heures ---------- */

const DAY = 86400000;
let usage = kept(Store.get('usage')).filter(x => x.t); // la plus récente en tête ; times : heures des dernières 24 h
let lastUse = null; // pour annuler si « Ce n'est pas ça »
const saveUsage = () => Store.set('usage', usage);
const today = u => (u.times || [u.t]).filter(t => Math.abs(Date.now() - t) < DAY);

function countUse(item, again) {
  if (again) return; // « Répéter » n'est pas une nouvelle demande
  lastUse = null;
  if (!canFav(item)) return;
  lastUse = { say: item.say, before: usage };
  const old = usage.find(u => u.say === item.say), t = Date.now();
  usage = [{ ...favCopy(item), t, times: [...(old ? today(old) : []), t] }, ...usage.filter(u => u !== old)].slice(0, 60);
  saveUsage();
}
function forgetUse(item) {
  if (!lastUse || !item || lastUse.say !== item.say) return;
  usage = lastUse.before;
  lastUse = null;
  saveUsage();
}

function openUsual() {
  if (!usage.length) {
    return push({ title: 'Souvent', header: () => 'Ses demandes habituelles apparaîtront ici.', items: () => [{ label: 'Compris', icon: 'oui', act: goHome }] });
  }
  const side = MAX / 2, last = asInMenu(usage.slice(0, side));
  // À nombre égal, la plus récente d'abord (l'ordre de départ est conservé).
  const most = asInMenu(usage.filter(u => today(u).length).sort((a, b) => today(b).length - today(a).length).slice(0, side));
  for (const list of [last, most]) if (list.length) list[0].often = true;
  push({ title: 'Souvent', heads: ['Dernières demandes', 'Les plus utilisées sur 24 h'], cut: last.length, items: () => [...last, ...most] });
}

/* Phrase modifiée ou supprimée par la famille : favoris et habitudes suivent. */
function relinkPhrase(say, x) {
  const swap = list => list.flatMap(f => (f.say !== say ? [f] : x ? [{ ...f, ...favCopy(x) }] : []));
  favs = swap(favs);
  usage = swap(usage);
  lastUse = null;
  saveFavs();
  saveUsage();
}

/* ---------- Épeler ---------- */

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();

function predictions() {
  if (!spell.word) return [];
  const w = plain(spell.word);
  return WORDS.filter(x => plain(x).startsWith(w) && x !== spell.word.replace(/'/g, '’')).slice(0, 2);
}

/* À la main, un clavier ; à la tête ou en « un seul geste », les lettres par moitié. */
const openSpelling = () => (S.touch && duo() ? push({ keys: true, page: 'abc', title: 'Écrire', items: () => [] }) : spellByHalves());

const spelled = () => spell.text + spell.word;
/* Le mot en cours est ce qui suit la dernière espace. */
function setSpelled(all) {
  const i = all.lastIndexOf(' ') + 1;
  spell = { text: all.slice(0, i), word: all.slice(i) };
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

function keyboard(f) {
  const key = (text, act, size = 1, cls = '', name = '') => {
    const e = el('div', { className: 'key ' + cls }, text);
    if (name) e.setAttribute('aria-label', name);
    e.style.setProperty('--w', size);
    e.press = act;
    e.name = name || text;
    return e;
  };
  const all = spelled(), box = el('div', { className: 'written' + (all ? '' : ' empty') }, el('span', {}, all ? typo(all.toUpperCase()) : 'Écrire ici'), el('u'));
  const words = predictions().map(w => key(w, () => setSpelled(spell.text + w + ' '), 1, 'word', w));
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
function tapKey(x, y) {
  if (busy || now() < lockUntil) return;
  let best = null, least = Infinity;
  for (const e of $('zones').querySelectorAll('.key')) {
    const r = e.getBoundingClientRect(), far = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (far < least) { least = far; best = e; }
  }
  if (!best || least > 40) return;
  const f = current(), index = [...$('zones').querySelectorAll('.keys:not(.top) .key')].indexOf(best);
  lockUntil = now() + 250; // un doigt qui tremble n'écrit pas deux fois la lettre
  best.press();
  if (current() !== f) return; // « Dire »
  render();
  const lit = $('zones').querySelectorAll('.keys:not(.top) .key')[index];
  if (lit) { lit.classList.add('picked'); setTimeout(() => lit.classList.remove('picked'), 220); }
  if (S.read) Voice.speak(best.name, { quiet: true, then: armIdle });
}

/* À gauche les lettres fréquentes, à droite les mots proposés, les commandes et les lettres rares. */
function spellByHalves() {
  const letters = g => ({
    label: g.split('').join(' '), spoken: g.split('').join(', '),
    act: () => push({ items: () => g.split('').map(l => ({ label: l, act: () => addLetter(l) })) }),
  });
  const addWord = w => { spell.text += w + ' '; spell.word = ''; restartSpelling(); };
  push({
    spelling: true,
    title: 'Épeler',
    cut: LETTER_GROUPS.length,
    header: () => (spell.text + spell.word).toUpperCase() + '…',
    items: () => [
      ...LETTER_GROUPS.map(letters),
      ...predictions().map(w => ({ label: w, act: () => addWord(w) })),
      ...(spell.word ? [{ label: 'Mot fini', icon: 'oui', act: () => addWord(spell.word) }] : []),
      ...(spell.text || spell.word ? [
        { label: 'Dire', icon: 'discuter', act: saySpelled },
        { label: 'Effacer', icon: 'effacer', act: eraseSpelled },
      ] : []),
      letters(RARE_LETTERS),
    ],
  });
}

function restartSpelling() {
  while (!current().spelling) stack.pop();
  current().trail = [];
  scanLoops = 0;
  show();
}
function addLetter(l) { spell.word += l.toLowerCase(); restartSpelling(); }
function eraseSpelled() {
  if (spell.word) spell.word = spell.word.slice(0, -1);
  else spell.text = spell.text.trimEnd().split(' ').slice(0, -1).map(w => w + ' ').join('');
  restartSpelling();
}
function saySpelled() {
  const text = (spell.text + spell.word).trim();
  spell = { text: '', word: '' };
  stack = [homeFrame()];
  sayItem({ say: text });
}

/* ---------- Toucher grossier ---------- */

const touches = new Map();   // contacts en cours
let contactTimer = 0;

function commitTouch() {
  clearTimeout(contactTimer);
  contactTimer = 0;
  const pts = [...touches.values()].filter(p => !p.spent);
  if (!pts.length) return;
  pts.forEach(p => { p.spent = true; });
  // Paume ou plusieurs doigts : on prend le centre du contact.
  const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const y = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const low = $('low').getBoundingClientRect();
  // « Tête » seulement : une main posée ne choisit rien, tant que la caméra marche.
  if (!S.touch && camState === 'on' && view === 'menu') return;
  const isLow = low.height && y >= low.top - 4;
  if (isLow) gesture(x < innerWidth / 2 ? 'bottom' : 'stop', view === 'menu' && bottom.pair && x < innerWidth / 2 ? (x < innerWidth / 4 ? 0 : 1) : -1);
  else if (view === 'menu' && current().keys) tapKey(x, y);
  else if (view === 'menu' && duo() && onGrid()) tapCell(x, y);
  else {
    const side = x < innerWidth / 2 ? 0 : 1;
    gesture(side ? 'right' : 'left', S.direct && duo() && view === 'menu' ? rowAt(side, y) : -1);
  }
}

/* Ligne la plus proche du contact ; -1 s'il n'y a qu'un choix dans la moitié. */
function rowAt(side, y) {
  const zoneEl = $('zones').children[side];
  if (!zoneEl) return -1;
  const far = [...zoneEl.querySelectorAll('.row-item')].map(e => {
    const r = e.getBoundingClientRect();
    return Math.abs(y - (r.top + r.bottom) / 2);
  });
  return far.indexOf(Math.min(...far));
}

$('stage').addEventListener('pointerdown', e => {
  e.preventDefault();
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY, spent: false });
  if (!contactTimer) contactTimer = setTimeout(commitTouch, S.touchHold || 120);
});
addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId);
  if (p) { p.x = e.clientX; p.y = e.clientY; }
});
function endTouch(e) {
  if (!touches.has(e.pointerId)) return;
  // Réglage « immédiat » : même un effleurement compte.
  if (!S.touchHold && contactTimer) commitTouch();
  touches.delete(e.pointerId);
  if (![...touches.values()].some(p => !p.spent)) { clearTimeout(contactTimer); contactTimer = 0; }
}
addEventListener('pointerup', endTouch);
addEventListener('pointercancel', endTouch);
addEventListener('contextmenu', e => e.preventDefault());

/* Clavier ou contacteur adapté branché en USB / Bluetooth. */
addEventListener('keydown', e => {
  if (view === 'panel' || view === 'start' || e.repeat) return;
  const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'bottom', ArrowUp: 'stop', ' ': 'left', Enter: 'left' }[e.key];
  if (dir) { e.preventDefault(); gesture(dir); }
});

/* ---------- Tête ---------- */

function setProgress(dir, p) {
  const z = $('zones').children;
  const target = !dir ? null : !duo() ? (scanTarget().closest('#other') || scanTarget())
    : dir === 'vert' ? $('other') : z[dir === 'right' && z.length > 1 ? 1 : 0];
  for (const e of [...z, $('other'), $('stop')]) e.style.setProperty('--p', e === target ? p : 0);
}

let wakePending = false;
const tracker = new HeadTracker({
  onGesture(dir) {
    if (calibrating || !S.camera) return;
    // Réveil : tourner la tête PUIS revenir. Un simple glissement en dormant ne suffit pas.
    if (view === 'rest') { wakePending = dir !== 'vert'; return; }
    if (view === 'menu') gesture(dir === 'vert' ? 'bottom' : dir);
  },
  onCenter(away) {
    if (view === 'rest' && wakePending && away < 4000) wake();
    wakePending = false;
  },
  onHold(p) {
    if (!duo() || calibrating || !['menu', 'answer'].includes(view)) return;
    $('stop').style.setProperty('--p', p);
    if (p >= 1) stopNow();
  },
  onProgress(dir, p) { if (view === 'menu' && !busy) setProgress(dir, p); },
});

function applyTracker() {
  const c = S.calib || { sign: 1, left: 14, right: 14, vert: 11 };
  tracker.cfg = {
    sign: c.sign, left: c.left * S.sensi, right: c.right * S.sensi, vert: c.vert * S.sensi, dwell: S.dwell, hold: 2500,
  };
}

let camState = 'off', faceSeen = 0, calibrating = null;
Camera.onPose = (t, yaw, pitch) => {
  faceSeen = t;
  if (calibrating) calibrating(yaw, pitch);
  else if (view !== 'panel') tracker.pose(t, yaw, pitch);
};
Camera.onLost = t => tracker.lost(t);
Camera.onState = s => { camState = s; showCamera(); };

function showCamera() {
  const seen = now() - faceSeen < 1200;
  const [text, cls] = {
    off: ['', ''],
    loading: ['Caméra…', ''],
    on: seen ? ['Visage vu', 'on'] : ['Visage non vu', 'off'],
    denied: ['Caméra refusée', 'bad'],
    unavailable: ['Caméra impossible', 'bad'],
    error: ['Caméra en panne', 'bad'],
  }[camState];
  $('cam').textContent = text;
  $('cam').className = cls;
}
setInterval(showCamera, 700);

/* Bandeau : la tête, la main ou les deux. */
const inputMode = () => (S.camera && S.touch ? 'both' : S.camera ? 'head' : 'hand');
function showInput() {
  for (const b of $('input').children) b.setAttribute('aria-pressed', String(b.value === inputMode()));
  for (const b of $('pick').children) b.setAttribute('aria-pressed', String((b.value === 'direct') === S.direct));
  $('pick').classList.toggle('idle', !S.touch);
  $('menu').classList.toggle('direct', S.direct && S.touch && duo());
}
function setInput(mode) {
  S.camera = mode !== 'hand';
  S.touch = mode !== 'head';
  saveSettings();
  showInput();
  setProgress(null, 0);
  if (view === 'start') return;
  if (S.camera && camState !== 'on' && camState !== 'loading') Camera.start();
  if (!S.camera) Camera.stop();
  showCamera();
}
$('input').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setInput(b.value); });
$('pick').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  S.direct = b.value === 'direct';
  if (S.direct && !S.touch) S.touch = true; // « Direct » n'a de sens qu'avec la main
  saveSettings();
  showInput();
});
showInput();

/* Bandeau : le son. */
function showSound() {
  $('sound').setAttribute('aria-pressed', String(S.sound));
  $('sound').querySelector('span').textContent = S.sound ? 'Son' : 'Muet';
}
$('sound').addEventListener('click', () => {
  S.sound = !S.sound;
  saveSettings();
  showSound();
  // On coupe la phrase en cours sans perdre la suite ; une urgence continue.
  if (!S.sound && !Voice.loud && window.speechSynthesis) speechSynthesis.cancel();
  if (S.sound && !Voice.done) Voice.speak('Son activé.', { quiet: true });
});
showSound();

/* ---------- Prénoms de la famille, reçus par un lien privé ---------- */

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
  const all = allPhrases(menu), has = say => all.some(x => x.say === say);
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

function offerFamily() {
  const family = readFamilyLink();
  if (!family) return;
  const before = view;
  const leave = () => {
    history.replaceState(null, '', location.pathname + location.search);
    if (before !== 'start') return closePanel();
    $('panel').hidden = true;
    view = 'start';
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
addEventListener('hashchange', offerFamily);

/* ---------- Démarrage ---------- */

let wakeLock = null;
async function keepAwake() {
  try { if (navigator.wakeLock && !document.hidden) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* facultatif */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && view !== 'start') keepAwake(); });

$('start').addEventListener('click', () => {
  // Ce premier toucher autorise la voix, le plein écran et la caméra.
  $('start').hidden = true;
  const full = document.documentElement.requestFullscreen && !matchMedia('(display-mode: fullscreen)').matches;
  if (full) document.documentElement.requestFullscreen().catch(() => {});
  keepAwake();
  applyTracker();
  if (S.camera) Camera.start();
  wake();
});

/* Dossier privé : ouvert par l'aidant depuis les réglages, puis il choisit comme d'habitude. */
function openSecret() {
  const known = allPhrases(menu).find(x => x.was === NAMED.p && x.label !== 'Ma copine');
  const name = known ? known.label : 'Ma chérie';
  const items = SECRET.items.map(x => ({ ...x, say: x.say.replace('{elle}', name), secret: true }));
  closePanel();
  push({ title: SECRET.label, items: () => items });
}

function openYesNo() {
  push({ yesno: true, items: () => YES_NO, bottom: DONT_KNOW });
}

/* Bouton « Mariage » : la question, puis les autres phrases (aussi ouvertes après le « oui »), puis l'accueil. */
function weddingPhrases() {
  const find = list => list.reduce((r, x) => r || (x.label === 'Mariage' && x.children) || (x.children && find(x.children)), null);
  const list = (find(menu) || []).filter(x => x.say !== WEDDING[0].say);
  if (!list.length) return goHome();
  stack = [homeFrame()];
  push({ quiet: true, title: 'Mariage', items: () => list });
}

$('wedding').addEventListener('click', () => {
  if (['start', 'panel'].includes(view)) return;
  const f = view === 'menu' ? current() : {};
  Voice.stop();
  if (f.ceremony) return weddingPhrases();
  stack = [homeFrame()];
  if (f.quiet) return goHome();
  lockUntil = now() + 900;
  push({ quiet: true, ceremony: true, items: () => WEDDING, bottom: WAIT });
});

$('yesno').addEventListener('click', () => {
  Voice.stop();
  const open = view === 'menu' && current().yesno;
  stack = [homeFrame()];
  if (open) return show(true);
  openYesNo();
});

$('start').querySelector('.scene').innerHTML = [PICS.parole1, PICS.parole2].map(d => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet">${d}</svg>`).join('');

let gearTimer = 0;
$('gear').addEventListener('pointerdown', () => {
  $('gear').classList.add('hold');
  gearTimer = setTimeout(() => { $('gear').classList.remove('hold'); openSettings(); }, 1500);
});
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) {
  $('gear').addEventListener(ev, () => { clearTimeout(gearTimer); $('gear').classList.remove('hold'); });
}

/* ---------- Réglages (aidant) ---------- */

function panel(...kids) {
  Voice.stop();
  setView('panel');
  $('panel').hidden = false;
  $('panel').replaceChildren(...kids.filter(Boolean));
  $('panel').scrollTop = 0;
}
function closePanel() {
  $('panel').hidden = true;
  touches.clear();
  tracker.reset();
  applyTracker();
  wake();
}
const button = (text, onclick, className = '') => el('button', { type: 'button', className, onclick }, text);
const head = (title, back, text) => el('div', { className: 'top' }, el('h1', {}, title), button(text, back, 'main'));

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

function openSettings() {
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
    el('div', { className: 'row' }, el('span', {}, `Ses favoris : ${favs.length} sur ${MAX_FAVS}`),
      button('Modifier les favoris', editFavs)),
    el('div', { className: 'row' }, el('span', {}, 'Bouton « Souvent » : ses demandes sont comptées dans cette tablette. À effacer après vos essais.'),
      button(usage.length ? 'Effacer le compte' : 'Rien à effacer', e => { usage = []; lastUse = null; saveUsage(); e.currentTarget.textContent = 'Effacé'; })),
    el('div', { className: 'row' }, el('span', {}, SECRET.label), button('Ouvrir', openSecret)),
  );
}

/* ---------- Adapter aux mouvements ---------- */

async function calibrate() {
  if (camState !== 'on') {
    setInput(S.touch ? 'both' : 'head');
  }
  let cancelled = false;
  const big = el('p', { className: 'big' }, 'Préparation…');
  const bar = el('progress', { max: 1, value: 0 });
  const leave = f => () => { cancelled = true; calibrating = null; f(); };
  panel(el('div', { className: 'calib' }, big, bar, button('Annuler', leave(openSettings))));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const say = text => new Promise(r => { big.textContent = text; Voice.speak(text, { then: r }); });

  for (let i = 0; i < 120 && camState === 'loading' && !cancelled; i++) await wait(500);
  if (cancelled) return;
  const fail = text => panel(el('div', { className: 'calib' }, el('p', { className: 'big' }, text),
    button('Recommencer', calibrate, 'main'), button('Retour aux réglages', openSettings)));
  if (camState !== 'on') return fail('La caméra ne répond pas.');

  async function record(ms) {
    const data = [], t0 = now();
    calibrating = (yaw, pitch) => data.push({ yaw, pitch });
    while (now() - t0 < ms && !cancelled) { bar.value = (now() - t0) / ms; await wait(60); }
    calibrating = null;
    bar.value = 0;
    return data;
  }
  const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  // Amplitude tenue, sans se laisser tromper par un sursaut : 75e centile.
  const reach = a => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.75)];

  async function step(text, ms) {
    if (cancelled) return null;
    await say(text);
    if (cancelled) return null;
    const d = await record(ms);
    return d.length < 8 ? null : d;
  }
  const steps = [];
  for (const text of ['Reste tranquille', 'Tourne la tête à gauche', 'Reviens au repos', 'Tourne la tête à droite', 'Reviens au repos', 'Baisse la tête']) {
    const d = await step(text, text.startsWith('Re') ? 2500 : 4000);
    if (cancelled) return;
    if (!d) return fail('Je ne vois pas bien le visage. Rapprochez la tablette ou ajoutez de la lumière.');
    steps.push(d);
  }
  const base = i => ({ yaw: median(steps[i].map(d => d.yaw)), pitch: median(steps[i].map(d => d.pitch)) });
  const b0 = base(0), b1 = base(2), b2 = base(4);
  const sign = median(steps[1].map(d => d.yaw)) >= b0.yaw ? 1 : -1;
  const left = reach(steps[1].map(d => sign * (d.yaw - b0.yaw)));
  const right = reach(steps[3].map(d => -sign * (d.yaw - b1.yaw)));
  const vert = reach(steps[5].map(d => Math.abs(d.pitch - b2.pitch)));

  // Seuil à 55 % de ce qu'il arrive à faire, pour ne jamais demander un effort maximal.
  const limit = v => Math.round(Math.min(20, Math.max(4, v * 0.55)));
  S.calib = { sign, left: limit(left), right: limit(right), vert: limit(vert) };
  saveSettings();
  const weak = [[left, 'à gauche'], [right, 'à droite'], [vert, 'vers le bas']].filter(([v]) => v < 6).map(x => x[1]);
  const text = !weak.length ? 'C’est réglé !' : weak.length === 3 ? 'Mouvements trop petits pour la caméra' : `Mouvement faible ${weak.join(' et ')}`;
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, text),
    weak.length ? el('p', {}, 'Pour ces mouvements, utilisez plutôt la main, ou le mode « Un seul geste ».') : null,
    button('Essayer', closePanel, 'main'),
    button('Recommencer', calibrate),
    button('Retour aux réglages', openSettings)));
  Voice.speak(text);
}

/* ---------- Modifier les phrases ---------- */

const listAt = path => path.reduce((l, i) => l[i].children, menu);
const saveMenu = () => Store.set('phrasesVersion', MENU_VERSION) && Store.set('phrases2', menu);

function editList(path) {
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
function editFavs() {
  const top = $('panel').scrollTop;
  const redo = () => { saveFavs(); editFavs(); $('panel').scrollTop = top; };
  const line = (x, ...more) => el('div', { className: 'entry' }, ...more, pic(x),
    el('span', { className: 'txt' }, x.label, el('small', {}, x.say)),
    button(isFav(x) ? 'Retirer' : 'Ajouter', () => { if (isFav(x)) removeFav(x); else addFav(x); redo(); }, isFav(x) ? '' : 'main'));
  const others = allPhrases(menu).filter(x => canFav(x) && !isFav(x));
  panel(
    head('Favoris', openSettings, 'Retour'),
    el('p', {}, `${favs.length} sur ${MAX_FAVS}. Même ordre que sur la page des favoris, de gauche à droite.`),
    ...favItems().map((x, i) => line(x, button('▲', () => { if (i) { [favs[i - 1].slot, favs[i].slot] = [favs[i].slot, favs[i - 1].slot]; favs = placeFavs(favs); } redo(); }))),
    el('h2', {}, favs.length < MAX_FAVS ? 'Ajouter' : `Déjà ${MAX_FAVS} favoris : retirez-en un pour en ajouter`),
    ...(favs.length < MAX_FAVS ? others.map(x => line(x)) : []),
  );
}

function confirmReset() {
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, 'Effacer vos modifications ?'),
    el('p', {}, 'Toutes les phrases ajoutées ou changées seront perdues.'),
    button('Garder mes phrases', () => editList([]), 'main'),
    button('Tout effacer', () => { Store.del('phrases'); Store.del('phrases2'); menu = clone(DEFAULT_MENU); editList([]); }, 'danger')));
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

offerFamily();

if (navigator.serviceWorker && window.isSecureContext) {
  // Nouvelle version prête alors que personne ne parle encore : on la prend tout de suite.
  const updating = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating && view === 'start') location.reload(); });
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode hors connexion indisponible', e));
}
