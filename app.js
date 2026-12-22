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
  camera: true,
  sensi: 1,         // multiplie les seuils de mouvement
  dwell: 900,       // durée à tenir la tête (ms)
  touchHold: 0,     // durée minimale du toucher (ms)
  read: true,       // lire les choix à voix basse
  rate: 0.95,
  scan: 3000,       // pause entre deux choix en mode « un seul geste »
  rest: 60,         // secondes avant le repos, 0 = jamais
  calib: null,
};
const S = { ...DEFAULTS, ...(Store.get('reglages') || {}) };
const saveSettings = () => Store.set('reglages', S);
let menu = Store.get('phrases') || clone(DEFAULT_MENU);

/* ---------- Voix et sons ---------- */

const Voice = {
  id: 0, done: null, timer: 0, keep: null,

  speak(text, { quiet = false, then = null } = {}) {
    this.stop();
    const id = this.id;
    this.done = then;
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

let view = 'start';          // start | rest | menu | answer | alarm | panel
let stack = [];              // écrans ouverts ; le dernier est affiché
let shown = [];              // choix visibles
let busy = false;            // un choix vient d'être fait
let lockUntil = 0;           // anti-rebond après un choix
let idleTimer = 0, stepTimer = 0, scanLoops = 0;
let spell = { text: '', word: '' };

const current = () => stack[stack.length - 1];
const duo = () => S.mode === 'duo';
const homeFrame = () => ({ kind: 'home', items: () => menu, page: 0 });

function setView(v) {
  view = v;
  for (const id of ['menu', 'answer', 'alarm', 'rest']) $(id).hidden = id !== v;
  document.body.classList.toggle('resting', v === 'rest');
  tracker.resting = v === 'rest';
  clearTimeout(idleTimer);
  clearTimeout(stepTimer);
}

function frameItems(f) {
  const items = f.items();
  return f.kind === 'home' || f.kind === 'after' ? items : [...items, { label: 'Retour', icon: '↩️', act: goBack }];
}

function render() {
  setView('menu');
  busy = false;
  const f = current();
  const all = frameItems(f), size = duo() ? 2 : 1;
  f.pages = Math.max(1, Math.ceil(all.length / size));
  f.page %= f.pages;
  shown = all.slice(f.page * size, f.page * size + size);

  const header = f.header ? f.header() : '';
  $('message').textContent = header;
  $('message').hidden = !header;
  $('menu').classList.toggle('has-message', !!header);
  $('zones').replaceChildren(...shown.map((it, i) => el('div', { className: 'zone' + (i ? ' r' : '') },
    el('i', { className: 'fill' }),
    it.icon ? el('span', { className: 'icon' }, it.icon) : null,
    el('span', { className: 'label' }, it.label))));
  $('other').hidden = !duo() || (f.pages === 1 && stack.length === 1);
  $('other').classList.remove('picked');
  setProgress(null, 0);
  armIdle();
}

function armIdle() {
  clearTimeout(idleTimer);
  if (view !== 'menu' || !duo()) return; // en mode « un seul geste », le défilement gère la fin
  if (current().kind === 'after') idleTimer = setTimeout(goHome, 20000);
  else if (S.rest) idleTimer = setTimeout(rest, S.rest * 1000);
}

/* Lit les choix ; en mode « un seul geste », passe ensuite au suivant. */
function readChoices() {
  if (view !== 'menu') return;
  const text = !duo() || shown.length < 2
    ? shown.map(x => x.spoken || x.label).join('')
    : `Gauche : ${shown[0].spoken || shown[0].label}. Droite : ${shown[1].spoken || shown[1].label}.`;
  const next = () => {
    armIdle();
    if (!duo()) stepTimer = setTimeout(scanNext, S.scan);
  };
  if (S.read) Voice.speak(text, { quiet: true, then: next });
  else next();
}

function show(silent) {
  render();
  if (!silent || !duo()) readChoices();
}

function push(f) { stack.push({ page: 0, ...f }); scanLoops = 0; show(); }
function goBack() { if (stack.length > 1) stack.pop(); scanLoops = 0; show(); }

function goHome() {
  scanLoops = 0;
  stack = [homeFrame()];
  if (!duo()) return rest();
  show(true); // en silence, pour ne pas couvrir la conversation
}

function nextPage() {
  const f = current();
  if (f.pages === 1) { if (stack.length > 1) goBack(); return; }
  f.page++;
  show();
}

function scanNext() {
  const f = current();
  f.page++;
  if (f.page >= f.pages) {
    f.page = 0;
    if (++scanLoops >= (f.kind === 'after' ? 1 : 2)) return goHome();
  }
  show();
}

function rest() {
  Voice.stop();
  setView('rest');
  updateClock();
  $('wakehint').textContent = S.camera && camState === 'on'
    ? 'Toucher l’écran, ou tourner la tête puis revenir'
    : 'Toucher l’écran pour parler';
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

/* dir : left | right | next */
function gesture(dir) {
  if (view === 'rest') return wake();
  if (view === 'alarm') return stopAlarm();
  if (view !== 'menu' || busy || now() < lockUntil) return;
  if (!duo()) return choose(0);
  if (dir === 'next') {
    lockUntil = now() + 700;
    $('other').classList.add('picked');
    busy = true;
    Voice.stop();
    clearTimeout(idleTimer);
    return void setTimeout(nextPage, 180);
  }
  choose(dir === 'right' && shown.length > 1 ? 1 : 0);
}

function choose(i) {
  const item = shown[i];
  if (!item) return;
  busy = true;
  lockUntil = now() + 1000;
  Voice.stop();
  clearTimeout(idleTimer);
  clearTimeout(stepTimer);
  $('zones').children[i].classList.add('picked');
  setTimeout(() => act(item), 300);
}

function act(item) {
  if (item.act) return item.act();
  if (item.children) return push({ kind: 'list', items: () => item.children });
  if (item.spell) return openSpelling();
  if (item.call) return startAlarm(item.say);
  sayItem(item);
}

function sayItem(item) {
  if (item.stay) {
    setView('answer');
    $('answer').firstElementChild.textContent = item.say;
    Voice.speak(item.say, { then: () => {
      stepTimer = setTimeout(() => {
        // Prêt pour la question suivante ; un geste seul attend l'aidant.
        if (duo()) { current().page = 0; show(true); } else rest();
      }, 2500);
    } });
    return;
  }
  if (current().kind === 'after') stack.pop();
  stack.push({ kind: 'after', page: 0, header: () => item.say, items: () => [
    ...(item.pain ? PAIN_LEVELS : []),
    { label: 'Répéter', icon: '🔊', act: () => sayItem(item) },
    { label: "Ce n'est pas ça", icon: '❌', act: notThat },
  ] });
  scanLoops = 0;
  render();
  const after = () => { if (item.pain || !duo()) readChoices(); else armIdle(); };
  if (item.alert) {
    beep(3);
    stepTimer = setTimeout(() => Voice.speak(item.say, { then: () => Voice.speak(item.say, { then: after }) }), 1100);
  } else {
    Voice.speak(item.say, { then: after });
  }
}

function notThat() {
  stack.pop();
  render();
  Voice.speak("Non, ce n'est pas ça.", { then: readChoices });
}

/* ---------- Appel sonore ---------- */

let alarmEnd = 0;
function startAlarm(text) {
  setView('alarm');
  alarmEnd = now() + 180000;
  lockUntil = now() + 1500;
  const ring = () => {
    if (view !== 'alarm') return;
    if (now() > alarmEnd) return goHome();
    beep(4);
    stepTimer = setTimeout(() => Voice.speak(text, { then: () => { stepTimer = setTimeout(ring, 2500); } }), 1500);
  };
  ring();
}
function stopAlarm() {
  if (now() < lockUntil) return;
  Voice.stop();
  lockUntil = now() + 900;
  goHome();
}

/* ---------- Épeler ---------- */

const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();

function predictions() {
  if (!spell.word) return [];
  const w = plain(spell.word);
  return WORDS.filter(x => plain(x).startsWith(w) && plain(x) !== w).slice(0, 2);
}

function openSpelling() {
  push({
    kind: 'spell',
    header: () => (spell.text + spell.word).toUpperCase() + '…',
    items: () => {
      const has = !!(spell.text || spell.word);
      const say = { label: 'Dire le message', icon: '🔊', act: saySpelled };
      const del = { label: 'Effacer', icon: '⌫', act: eraseSpelled };
      const space = { label: 'Mot fini', icon: '␣', act: () => { spell.text += spell.word + ' '; spell.word = ''; restartSpelling(); } };
      const groups = LETTER_GROUPS.map(g => ({
        label: g.split('').join(' '), spoken: g.split('').join(', '),
        act: () => push({ kind: 'letters', items: () => g.split('').map(l => ({ label: l, act: () => addLetter(l) })) }),
      }));
      const guess = predictions().map(w => ({ label: w, act: () => { spell.text += w + ' '; spell.word = ''; restartSpelling(); } }));
      if (guess.length === 1) guess.push(say);
      const end = !has ? [] : spell.word ? [space, del, ...(guess.includes(say) ? [] : [say])] : [];
      return [...(has && !spell.word ? [say, del] : guess), ...groups, ...end];
    },
  });
}

function restartSpelling() {
  while (current().kind !== 'spell') stack.pop();
  current().page = 0;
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
  const other = $('other').getBoundingClientRect();
  if (!$('other').hidden && other.height && y >= other.top - 4) gesture('next');
  else gesture(x < innerWidth / 2 ? 'left' : 'right');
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
  const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'next', ' ': 'left', Enter: 'left' }[e.key];
  if (dir) { e.preventDefault(); gesture(dir); }
});

/* ---------- Tête ---------- */

function setProgress(dir, p) {
  const z = $('zones').children;
  const target = !dir ? null : !duo() || (dir !== 'vert' && z.length === 1) ? z[0]
    : dir === 'vert' ? $('other') : z[dir === 'left' ? 0 : 1];
  for (const e of [...z, $('other')]) e.style.setProperty('--p', e === target ? p : 0);
}

let wakePending = false;
const tracker = new HeadTracker({
  onGesture(dir) {
    if (calibrating) return;
    // Réveil : tourner la tête PUIS revenir. Un simple glissement en dormant ne suffit pas.
    if (view === 'rest') { wakePending = dir !== 'vert'; return; }
    if (view === 'menu') gesture(dir === 'vert' ? 'next' : dir);
  },
  onCenter(away) {
    if (view === 'rest' && wakePending && away < 4000) wake();
    wakePending = false;
  },
  onProgress(dir, p) { if (view === 'menu' && !busy) setProgress(dir, p); },
});

function applyTracker() {
  const c = S.calib || { sign: 1, left: 14, right: 14, vert: 11 };
  tracker.cfg = {
    sign: c.sign, left: c.left * S.sensi, right: c.right * S.sensi, vert: c.vert * S.sensi, dwell: S.dwell,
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
    loading: ['Caméra : préparation…', ''],
    on: seen ? ['● Visage vu', 'on'] : ['○ Visage non vu', ''],
    denied: ['Caméra refusée : toucher seulement', 'bad'],
    unavailable: ['Caméra impossible ici : toucher seulement', 'bad'],
    error: ['Caméra en panne : toucher seulement', 'bad'],
  }[camState];
  $('cam').textContent = text;
  $('cam').className = cls;
}
setInterval(showCamera, 700);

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

$('yesno').addEventListener('click', () => {
  Voice.stop();
  stack = [homeFrame()];
  push({ kind: 'list', items: () => YES_NO });
});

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
    el('p', {}, 'Un seul geste : les choix défilent et sont lus un par un. N’importe quel toucher ou mouvement choisit celui qui est affiché.'),
    choice('Défilement (un seul geste)', 'scan', [[2000, 'Rapide'], [3000, 'Moyen'], [5000, 'Lent']]),
    choice('Toucher à prendre en compte', 'touchHold', [[0, 'Immédiat'], [400, 'Main posée 0,4 s'], [800, 'Main posée 0,8 s']]),
    el('h2', {}, 'Mouvements de tête'),
    choice('Caméra', 'camera', [[true, 'Oui'], [false, 'Non']], () => { if (S.camera) Camera.start(); else Camera.stop(); }),
    el('div', { className: 'row' },
      el('span', {}, c ? `Adapté à ses mouvements (gauche ${c.left}°, droite ${c.right}°, vertical ${c.vert}°)` : 'Pas encore adapté à ses mouvements'),
      button('Adapter à ses mouvements', calibrate, 'main')),
    choice('Ampleur demandée', 'sensi', [[0.7, 'Petite'], [1, 'Normale'], [1.3, 'Grande']]),
    choice('Durée à tenir', 'dwell', [[600, '0,6 s'], [900, '0,9 s'], [1400, '1,4 s']]),
    el('h2', {}, 'Voix et repos'),
    choice('Lire les choix à voix haute', 'read', [[true, 'Oui'], [false, 'Non']]),
    choice('Vitesse de la voix', 'rate', [[0.8, 'Lente'], [0.95, 'Normale'], [1.15, 'Rapide']]),
    el('div', { className: 'row' }, el('span', {}, 'Vérifier le son'),
      button('Essayer la voix', () => Voice.speak('Bonjour, voici ma voix.'))),
    choice('Écran de repos après', 'rest', [[60, '1 min'], [180, '3 min'], [0, 'Jamais']]),
    el('h2', {}, 'Phrases'),
    el('div', { className: 'row' }, el('span', {}, 'Ajouter des prénoms, changer ou retirer des phrases'),
      button('Modifier les phrases', () => editList([]))),
  );
}

/* ---------- Adapter aux mouvements ---------- */

async function calibrate() {
  if (camState !== 'on') {
    S.camera = true;
    saveSettings();
    Camera.start();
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
const saveMenu = () => Store.set('phrases', menu);

function editList(path) {
  const list = listAt(path);
  const parent = path.length ? listAt(path.slice(0, -1))[path[path.length - 1]] : null;
  const refresh = () => { saveMenu(); editList(path); };
  panel(
    head(parent ? parent.label : 'Phrases', () => (path.length ? editList(path.slice(0, -1)) : openSettings()), 'Retour'),
    el('p', {}, 'Les choix s’affichent deux par deux. Mettez en haut ce qui sert le plus.'),
    ...list.map((it, i) => el('div', { className: 'entry' },
      button('▲', () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; refresh(); }),
      el('button', { type: 'button', className: 'txt', onclick: () => (it.children ? editList([...path, i]) : editItem(path, i)) },
        `${it.icon || ''} ${it.label}`, el('small', {}, it.children ? `Ouvrir (${it.children.length} choix)` : it.say || '')),
      it.children ? button('Renommer', () => editItem(path, i)) : null)),
    el('div', { className: 'row' },
      button('Ajouter une phrase', () => editItem(path, -1), 'main'),
      button('Ajouter une catégorie', () => editItem(path, -1, true)),
      path.length ? null : button('Remettre les phrases d’origine', confirmReset, 'danger')),
  );
  const first = $('panel').querySelector('.entry button');
  if (first) first.disabled = true;
}

function confirmReset() {
  panel(el('div', { className: 'calib' },
    el('p', { className: 'big' }, 'Effacer vos modifications ?'),
    el('p', {}, 'Toutes les phrases ajoutées ou changées seront perdues.'),
    button('Garder mes phrases', () => editList([]), 'main'),
    button('Tout effacer', () => { Store.del('phrases'); menu = clone(DEFAULT_MENU); editList([]); }, 'danger')));
}

function editItem(path, i, folder = false) {
  const list = listAt(path);
  const it = i < 0 ? (folder ? { label: '', icon: '📁', children: [] } : { label: '', icon: '💬', say: '' }) : list[i];
  const label = el('input', { value: it.label, maxLength: 24, id: 'f-label' });
  const icon = el('input', { value: it.icon || '', maxLength: 12, id: 'f-icon' });
  const say = el('textarea', { value: it.say || '', rows: 3, id: 'f-say' });
  const hasSay = !it.children && !it.spell;
  const note = el('p', { role: 'alert' });
  const save = () => {
    if (!label.value.trim() || (hasSay && !say.value.trim())) { note.textContent = 'Il manque un texte.'; return; }
    it.label = label.value.trim();
    it.icon = icon.value.trim();
    if (hasSay) it.say = say.value.trim();
    if (i < 0) list.push(it);
    note.textContent = saveMenu() ? '' : 'Impossible d’enregistrer dans la tablette.';
    if (!note.textContent) editList(path);
  };
  panel(
    head(i < 0 ? (folder ? 'Nouvelle catégorie' : 'Nouvelle phrase') : 'Modifier', () => editList(path), 'Annuler'),
    el('label', {}, 'Texte court affiché en grand', label),
    hasSay ? el('label', {}, 'Phrase prononcée', say) : null,
    el('label', {}, 'Image (un emoji)', icon),
    note,
    el('div', { className: 'row' },
      button('Enregistrer', save, 'main'),
      hasSay ? button('Écouter', () => Voice.speak(say.value)) : null,
      i < 0 ? null : button(it.children ? 'Supprimer la catégorie et son contenu' : 'Supprimer', e => {
        if (e.currentTarget.dataset.sure) { list.splice(i, 1); saveMenu(); editList(path); return; }
        e.currentTarget.dataset.sure = '1';
        e.currentTarget.textContent = 'Toucher encore pour supprimer';
      }, 'danger')),
  );
}

if (navigator.serviceWorker && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Mode hors connexion indisponible', e));
}
