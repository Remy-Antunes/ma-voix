/*
 * Ce qui reste dans la tablette, et les réglages.
 */

export const Store = {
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

export const S = { ...DEFAULTS, ...(Store.get('reglages') || {}) };
export const saveSettings = () => Store.set('reglages', S);
