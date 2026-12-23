/* Usages réels, rejoués à l'identique sur deux versions du code (voir comparer.mjs). */
import { walkMenu } from './outils.mjs';

const phrase = (label, say) => ({ label, say, icon: 'discuter' });
const FAVS = Array.from({ length: 18 }, (_, i) => ({ ...phrase('Phrase ' + i, `Ceci est la phrase ${i}.`), slot: i }));
const link = text => '#famille=' + Buffer.from(text).toString('base64url');

export const SCENARIOS = {
  menu: { async run(p) { await walkMenu(p, way => p.note(way.join(' ') || 'accueil')); } },

  'suites et retours': { async run(p) {
    for (const way of ['ArrowLeft ArrowLeft ArrowLeft', 'ArrowLeft ArrowRight ArrowLeft', 'ArrowRight ArrowLeft ArrowLeft ArrowLeft']) {
      for (const end of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp']) {
        await p.home();
        for (const k of [...way.split(' '), end]) { await p.key(k); await p.note(way + ' > ' + k); }
        await p.key('ArrowDown'); await p.note('bas');
        await p.wait(200000); await p.note('longtemps après');
      }
    }
  } },

  'toucher par moitié': { async run(p) {
    for (const [x, y] of [[.2, .4], [.8, .5], [.2, .3], [.1, .95], [.4, .95], [.1, .95], [.8, .3], [.8, .6], [.2, .5], [.9, .95], [.5, .5], [.49, .2]]) { await p.tap(x, y); await p.note(x + ',' + y); }
  } },

  'toucher direct': { store: { reglages: { camera: false, direct: true } }, async run(p) {
    for (let side = 0; side < 2; side++) for (let row = 0; row < 5; row++) {
      await p.home();
      await p.tap(side ? .8 : .2, .13 + row * .15); await p.note('ligne ' + side + row);
      await p.tap(.8, .3); await p.note('puis droite');
      await p.tap(.2, .7); await p.note('puis gauche');
      await p.tap(.1, .95); await p.note('puis bas');
    }
  } },

  portrait: { viewport: { width: 800, height: 1280 }, async run(p) {
    for (const [x, y] of [[.2, .4], [.8, .5], [.2, .3], [.1, .95], [.4, .95], [.9, .95]]) { await p.tap(x, y); await p.note(x + ',' + y); }
  } },

  'main posée': { store: { reglages: { camera: false, touchHold: 800 } }, async run(p) {
    await p.tap(.2, .4); await p.note('trop court');
    await p.page.mouse.move(300, 300); await p.page.mouse.down(); await p.wait(900); await p.page.mouse.up(); await p.wait(1400); await p.note('assez long');
  } },

  clavier: { async run(p) {
    const openKeys = async () => { await p.home(); for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight']) if (!await p.shown('.keyboard')) await p.key(k); };
    await openKeys(); await p.note('ouvert');
    const keys = sel => p.page.locator(sel);
    for (const page of [null, 'Chiffres', 'Ponctuation', 'Smileys']) {
      const total = page === null ? 30 : page === 'Ponctuation' ? 15 : 20;
      for (let i = 0; i < total; i++) {
        if (page && !await keys(`.key.on`).count()) await p.press(`.key[aria-label="${page}"]`);
        const all = keys('.keys:not(.top):not(:last-child) .key');
        if (i >= await all.count()) break;
        const b = await all.nth(i).boundingBox();
        await p.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.wait(400);
        await p.note(`${page} ${i}`);
      }
      if (await keys('.key.on').count()) await p.press('.key.on');
    }
    for (let i = 0; i < 12; i++) { await p.press('.key:text-is("Effacer")'); await p.note('effacer ' + i); }
    await p.press('.key:text-is("Dire")', 3000); await p.note('dit');
    await p.press('#star', 1500); await p.note('en favori');
    await openKeys();
    for (const l of 'BONJ') await p.press(`.key:text-is("${l}")`);
    await p.note('mot proposé');
    await p.press('.key.word'); await p.press('.key:text-is("Espace")'); await p.note('mot choisi');
    await p.key('ArrowLeft'); await p.note('épeler par moitié');
    await p.key('ArrowDown'); await p.note('retour au clavier');
    await p.press('.key:text-is("Dire")', 3000); await p.note('bonjour');
  } },

  'épeler par moitié': { store: { reglages: { camera: false, touch: false } }, async run(p) {
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight']) await p.key(k);
    await p.note('ouvert');
    for (const k of 'LLLL LRLR RLLL LLRR RRLL RRRR LLLL RLRL RRLR DLLR RDDL'.replace(/ /g, '')) { await p.key({ L: 'ArrowLeft', R: 'ArrowRight', D: 'ArrowDown' }[k]); await p.note(k); }
  } },

  'tête seulement': { store: { reglages: { camera: true, touch: false } }, async run(p) {
    await p.cameraOn(); await p.tap(.2, .4); await p.note('main ignorée');
    for (const k of 'LRRR LLLL LLLL RRRR'.replace(/ /g, '')) await p.key(k === 'L' ? 'ArrowLeft' : 'ArrowRight');
    await p.note('deux lettres'); await p.click('Direct'); await p.note('main de nouveau permise');
  } },

  'effacer par moitié': { store: { reglages: { camera: false, touch: false } }, async run(p) {
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowRight']) await p.key(k);
    const pick = async label => { for (let i = 0; i < 8; i++) { const side = await p.page.evaluate(l => [...document.getElementById('zones').children].findIndex(z => [...z.querySelectorAll('.label')].some(x => x.textContent === l)), label); if (side < 0) return; await p.key(side ? 'ArrowRight' : 'ArrowLeft'); } };
    for (const way of [['E A I S', 'E'], ['N T R U', 'T'], ['Mot fini'], ['E A I S', 'A'], ['Effacer'], ['Effacer'], ['G B F H J X Y Z K W', 'G'], ['Dire']]) { for (const l of way) await pick(l); await p.note(way.join(' > ')); }
  } },

  'tablette de la famille': { store: { phrasesVersion: 1, phrases2: [{ label: 'Ma bouche', icon: 'bouche', children: [{ label: 'Aspirer', icon: 'glaires', say: 'Il faut aspirer.', was: "J'ai des glaires. Il faut me les enlever." }] }] }, async run(p) {
    await p.key('ArrowLeft'); await p.key('ArrowLeft'); await p.note('reformulée'); await p.click('Réglages'); await p.click('Modifier les phrases'); await p.note('liste');
  } },

  favoris: { async run(p) {
    await p.key('ArrowDown'); await p.note('favoris ou souvent');
    await p.key('ArrowLeft'); await p.note('vide');
    await p.tap(.06, .2); await p.note('ajouter');
    for (let i = 0; i < 6 && !await p.shown('.cells'); i++) await p.key('ArrowLeft');
    await p.note('ajouté');
    await p.tap(.95, .7); await p.key('ArrowRight'); await p.key('ArrowLeft');
    for (let i = 0; i < 6 && !await p.shown('.cells'); i++) await p.key('ArrowLeft');
    await p.note('deuxième');
    await p.tap(.06, .2); await p.note('utilisé'); await p.home();
    await p.tap(.1, .95); await p.note('page'); await p.tap(.4, .95); await p.note('modifier');
    await p.tap(.06, .2); await p.note('retiré'); await p.tap(.4, .95); await p.note('terminé');
  } },

  'favoris pleins': { store: { favoris: FAVS }, async run(p) {
    for (const direct of [false, true]) {
      if (direct) await p.click('Direct');
      await p.home(); await p.tap(.1, .95); await p.note('page');
      await p.tap(.3, .5); await p.note('choix'); await p.key('ArrowLeft'); await p.key('ArrowRight'); await p.note('fin');
    }
    await p.home(); await p.key('ArrowDown'); await p.key('ArrowLeft'); await p.key('ArrowDown'); await p.note('bas à la tête');
    await p.key('ArrowRight'); await p.note('modifier');
    await p.home(); for (let i = 0; i < 3; i++) await p.key('ArrowLeft');
    await p.press('#star', 1500); await p.note('étoile, déjà plein');
  } },

  souvent: { async run(p) {
    for (const way of ['LLL', 'LLL', 'LRL', 'RRRL', 'RLRL']) { await p.home(); for (const k of way) await p.key(k === 'L' ? 'ArrowLeft' : 'ArrowRight'); }
    await p.key('ArrowDown'); await p.note("ce n'est pas ça");
    await p.home(); await p.tap(.4, .95); await p.note('souvent');
    await p.key('ArrowLeft'); await p.note('gauche'); await p.key('ArrowRight'); await p.note('droite');
    await p.wait(90000000); await p.home(); await p.tap(.4, .95); await p.note('le lendemain');
  } },

  'un seul geste': { store: { reglages: { camera: false, mode: 'scan' } }, async run(p) {
    for (let i = 0; i < 14; i++) { await p.wait(3300); await p.note('défile ' + i); }
    for (const pause of [100, 3400, 6900, 3400, 100, 13600, 100]) { await p.wait(pause); await p.key(' ', 1500); await p.note('après ' + pause); }
    await p.wait(400000); await p.note('repos');
  } },

  'oui non, mariage': { async run(p) {
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) { await p.click('Question oui / non'); await p.note('question'); await p.key(k, 700); await p.note(k); await p.wait(4000); await p.note('prêt'); await p.click('Question oui / non'); await p.note('fermé'); }
    for (const k of ['ArrowDown', 'ArrowRight', 'ArrowLeft']) { await p.click('Mariage'); await p.note('mariage'); await p.key(k, 700); await p.note(k); await p.wait(11000); await p.note('ensuite'); await p.key('ArrowLeft'); await p.key('ArrowLeft'); await p.key('ArrowLeft'); await p.note('phrase'); await p.home(); }
    await p.click('Mariage'); await p.click('Mariage'); await p.note('phrases'); await p.click('Mariage'); await p.note('accueil');
  } },

  'son et bandeau': { async run(p) {
    await p.click('Son'); await p.note('muet');
    for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft']) await p.key(k, 3000);
    await p.note('phrase muette'); await p.home();
    for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) await p.key(k, 3000);
    await p.note('urgence, son coupé'); await p.click('Son'); await p.note('son');
    await p.click('Direct'); await p.note('direct'); await p.click('Par moitié'); await p.note('moitié');
  } },

  repos: { async run(p) {
    await p.wait(61000); await p.note('repos'); await p.wait(3600000); await p.note('une heure');
    await p.tap(.5, .5); await p.note('réveil'); await p.key('ArrowUp'); await p.note('arrêter');
  } },

  réglages: { async run(p) {
    await p.click('Réglages'); await p.note('réglages');
    const total = await p.page.locator('#panel .seg button').count();
    for (let i = 0; i < total; i++) { await p.page.locator('#panel .seg button').nth(i).click(); await p.wait(300); await p.note('choix ' + i); }
    await p.click('Essayer la voix'); await p.note('voix');
    await p.click('Terminé'); await p.note('fermé');
    await p.click('Réglages'); await p.click('Rien à effacer'); await p.note('effacé');
    await p.click('Ouvrir'); await p.note('dossier privé'); await p.key('ArrowLeft'); await p.key('ArrowLeft'); await p.key('ArrowLeft'); await p.note('phrase privée');
  } },

  'modifier les phrases': { async run(p) {
    const fill = (id, v) => p.page.fill(id, v);
    await p.click('Réglages'); await p.click('Modifier les phrases'); await p.note('liste');
    await p.page.locator('#panel .entry button:has-text("▲")').nth(2).click(); await p.wait(300); await p.note('monté');
    await p.click('Ajouter une phrase'); await p.click('Enregistrer'); await p.note('vide refusé');
    await fill('#f-label', 'Bonjour'); await fill('#f-say', 'Bonjour à tous.'); await p.click('Écouter'); await p.click('Souvent utilisé : non'); await p.page.locator('.pictures button').nth(5).click(); await p.click('Enregistrer'); await p.note('phrase ajoutée');
    await p.click('Ajouter une catégorie'); await fill('#f-label', 'Mes jeux'); await p.click('Enregistrer'); await p.note('catégorie ajoutée');
    await p.page.locator('#panel .txt', { hasText: 'Mes jeux' }).click(); await p.wait(300); await p.click('Ajouter une phrase'); await fill('#f-label', 'Cartes'); await fill('#f-say', 'On joue aux cartes ?'); await p.click('Enregistrer'); await p.note('dans la catégorie');
    await p.click('Retour'); await p.page.locator('#panel .txt', { hasText: 'Ma bouche' }).click(); await p.wait(300); await p.note('ma bouche');
    await p.page.locator('#panel .txt', { hasText: 'Glaires' }).click(); await p.wait(300); await fill('#f-say', 'Il faut aspirer.'); await p.click('Enregistrer'); await p.note('phrase changée');
    await p.page.locator('#panel .txt', { hasText: 'papier' }).click(); await p.wait(300); await p.click('Supprimer'); await p.note('confirmer'); await p.click('Toucher encore pour supprimer'); await p.note('supprimée');
    await p.click('Retour'); await p.click('Retour'); await p.click('Modifier les favoris'); await p.note('favoris');
    for (let i = 0; i < 3; i++) await p.page.locator('#panel .entry button:text-is("Ajouter")').first().click();
    await p.page.locator('#panel .entry button:text-is("▲")').nth(2).click(); await p.wait(300); await p.note('trois favoris');
    await p.page.locator('#panel .entry button:text-is("Retirer")').first().click(); await p.wait(300); await p.note('deux favoris');
    await p.click('Retour'); await p.click('Terminé'); await p.note('accueil');
    await p.click('Réglages'); await p.click('Modifier les phrases'); await p.click('Remettre les phrases d’origine'); await p.note('confirmer'); await p.click('Tout effacer'); await p.note('origine');
  } },

  'ancienne tablette': { store: { phrases: [{ label: 'Famille', icon: 'famille', children: [phrase('Léo', 'Je voudrais voir Léo.')] }, phrase('Ancienne', "J'ai soif."), phrase('À nous', 'Phrase de la famille.')], usage: [{ ...phrase('Vieille', 'Vieille demande.'), t: 1 }], favoris: [phrase('Sans case', 'Sans case.'), { ...phrase('Case 3', 'Case trois.'), slot: 3 }] }, async run(p) {
    await p.note('accueil'); await walkMenu(p, () => {}); await p.note('après'); await p.home(); await p.tap(.1, .95); await p.note('favoris');
  } },

  'prénoms par lien': { hash: link('c=Zoé,Tom;o=Marc;a=Anne;p=Lou;f=Max'), start: false, async run(p) {
    await p.note('proposé'); await p.click('Ajouter'); await p.note('ajouté');
    await p.page.locator('#start').click(); await p.wait(1500); await p.note('accueil');
    await p.click('Réglages'); await p.click('Modifier les phrases'); await p.note('phrases avec les prénoms');
  } },

  tête: { store: { reglages: { camera: true } }, async run(p) {
    await p.cameraOn(); await p.note('prête');
    for (const [yaw, pitch, ms] of [[20, 0, 1500], [0, 0, 1500], [-20, 0, 1500], [0, 0, 1500], [8, 0, 3000], [0, 0, 1500], [0, 15, 1500], [0, 0, 1500], [20, 0, 1500], [0, 0, 1500], [0, -15, 4500], [0, 0, 1000], [20, 0, 1500], [0, 0, 1500]]) { await p.head(yaw, pitch, ms); await p.note([yaw, pitch, ms].join()); }
    await p.click('Main'); await p.note('main'); await p.click('Les deux'); await p.cameraOn(); await p.note('les deux');
  } },

  'adapter les mouvements': { store: { reglages: { camera: true } }, async run(p) {
    await p.cameraOn(); await p.click('Réglages'); await p.click('Adapter à ses mouvements', 100);
    for (const [text, yaw, pitch] of [['Reste', 0, 0], ['gauche', -12, 0], ['Reviens', 0, 0], ['droite', 15, 0], ['Reviens', 0, 0], ['Baisse', 0, 9]]) {
      for (let i = 0; i < 80 && !(await p.text('.calib .big')).includes(text); i++) await p.wait(100);
      await p.head(yaw, pitch, 2000);
    }
    await p.wait(6000); await p.note('réglé'); await p.click('Essayer'); await p.note('accueil');
    await p.head(-10, 0, 1500); await p.note('geste adapté');
  } },
};
