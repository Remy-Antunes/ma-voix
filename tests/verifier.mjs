/*
 * À lancer avant chaque mise en ligne : node tests/verifier.mjs
 * Rejoue tous les usages et vérifie ce qui ne doit jamais casser.
 */
import fs from 'node:fs';
import { serve, launch, open } from './outils.mjs';
import { SCENARIOS } from './scenarios.mjs';
import { DEFAULT_MENU, FOLLOW, WEDDING, YES_NO } from '../js/phrases.js';
import { PICS } from '../js/images.js';

const problems = [];
const check = (ok, text) => { console.log((ok ? 'OK  ' : 'NON ') + text); if (!ok) problems.push(text); };
const root = new URL('..', import.meta.url);

/* Un fichier oublié dans sw.js : l'application ne s'ouvre plus sans wifi. */
const listed = fs.readFileSync(new URL('sw.js', root), 'utf8').match(/const JS = \[([^\]]*)\]/)[1].match(/[\w-]+/g).sort();
const present = fs.readdirSync(new URL('js/', root)).map(f => f.replace('.js', '')).sort();
check(listed.join() === present.join(), 'tous les fichiers sont gardés hors connexion');

const items = [];
const collect = list => list.forEach(x => { items.push(x); if (x.children) collect(x.children); });
[DEFAULT_MENU, ...Object.values(FOLLOW), YES_NO, WEDDING].forEach(collect);
check(items.every(x => PICS[x.icon]), 'chaque choix a son dessin');

const site = await serve(new URL('.', root).pathname.replace(/^\/([A-Za-z]:)/, '$1').replace(/%20/g, ' '));
const browser = await launch();
const said = new Set(), todo = Object.entries(SCENARIOS);
await Promise.all(Array.from({ length: 6 }, async () => {
  while (todo.length) {
    const [name, s] = todo.shift(), p = await open(browser, site.url, s);
    let stop = '';
    try { await s.run(p); } catch (e) { stop = String(e.message).split('\n')[0]; }
    for (const [, x] of p.steps) for (const [text] of JSON.parse(x).said) said.add(text);
    check(!stop && !p.errors.length, `${name} (${p.steps.length} écrans) ${stop} ${p.errors.slice(0, 2).join(' ')}`);
    await p.close();
  }
}));
const silent = items.filter(x => x.say && !said.has(x.say)).map(x => x.say);
check(!silent.length, 'chaque phrase peut être atteinte et dite ' + silent.join(' | '));

/* Le dossier privé ne contient que le film de paf, et cette phrase ne laisse pas de trace. */
let q = await open(browser, site.url);
await q.click('Réglages'); await q.click('Ouvrir');
check((await q.page.locator('#zones .label').allInnerTexts()).join() === 'Un film de paf', '« Math et Dessins » : seulement le film de paf');
await q.key('ArrowLeft');
check(await q.text('#message') === 'Je veux voir un film de paf.' && !await q.shown('#star') && !await q.page.evaluate(() => localStorage.getItem('usage')), 'film de paf : dit, sans trace dans « Souvent » ni les favoris');
await q.close();

/* La caméra doit revenir toute seule. */
const camera = { store: { reglages: { camera: true } } };
const back = async p => { for (let i = 0; i < 40 && !/Visage vu/.test(await p.text('#cam')); i++) { await p.wait(500); await new Promise(r => setTimeout(r, 50)); } return /Visage vu/.test(await p.text('#cam')); };
let p = await open(browser, site.url, camera);
await p.cameraOn();
await p.page.evaluate(() => window.__stream.getVideoTracks()[0].dispatchEvent(new Event('ended')));
check(/panne/.test(await p.text('#cam')) && await back(p), 'caméra coupée par Android : elle repart');
await p.page.evaluate(() => { window.__broken = true; });
await p.wait(1900);
const down = /panne/.test(await p.text('#cam'));
await p.page.evaluate(() => { window.__broken = false; });
check(down && await back(p), 'suivi du visage en panne : il repart');
await p.home(); await p.head(20, 0, 1500);
check(await p.page.locator('#zones .label').count() === 4, 'après la panne, la tête choisit encore');
await p.click('Main'); await p.wait(60000);
check(await p.text('#cam') === '', '« Main » seulement : la caméra reste éteinte');
await p.close();

await browser.close();
site.close();
console.log(problems.length ? `\n${problems.length} problème(s) : ne pas mettre en ligne.` : '\nTout est bon.');
process.exit(problems.length ? 1 : 0);
