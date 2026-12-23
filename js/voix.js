/*
 * La voix et le signal sonore.
 */
import { S } from './stockage.js';
import { SMILEYS } from './phrases.js';

/* Texte à prononcer : sans les smileys, sauf s'il n'y a qu'eux. */
const SMILEY = new RegExp(Object.keys(SMILEYS).join('|'), 'gu');

function aloud(text) {
  const words = text.replace(SMILEY, ' ').replace(/\s+/g, ' ').trim();
  return /[\p{L}\p{N}]/u.test(words) ? words : [...new Set(text.match(SMILEY) || [])].map(x => SMILEYS[x]).join(' ') || text;
}

export const Voice = {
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

export function beep(times) {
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
