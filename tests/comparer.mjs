/*
 * Rejoue les mêmes usages sur deux versions et s'arrête à la première différence :
 *   node tests/comparer.mjs <dossier avant> <dossier après> [scénario…]
 */
import { serve, launch, open } from './outils.mjs';
import { SCENARIOS } from './scenarios.mjs';

const [before, after, ...only] = process.argv.slice(2);
const browser = await launch();
const sites = await Promise.all([serve(before), serve(after)]);
let bad = 0, total = 0;

async function trace(url, s) {
  const p = await open(browser, url, s);
  try { await s.run(p); } catch (e) { p.steps.push(['ARRÊT', String(e.message).split('\n')[0]]); }
  await p.close();
  return p;
}

/* La caméra simulée démarre à quelques millisecondes près : un écart ne compte que s'il se répète trois fois. */
async function compare([name, s], tries = s.store?.reglages?.camera ? 3 : 1) {
  const t0 = Date.now();
  const [a, b] = await Promise.all(sites.map(x => trace(x.url, s)));
  const at = a.steps.findIndex((x, i) => !b.steps[i] || x[0] !== b.steps[i][0] || x[1] !== b.steps[i][1]);
  const stopped = [a, b].map(x => x.steps.find(y => y[0] === 'ARRÊT'));
  const ok = at < 0 && a.steps.length === b.steps.length && !stopped[0] && !stopped[1] && !a.errors.length && !b.errors.length;
  if (!ok && tries > 1) return compare([name, s], tries - 1);
  total += a.steps.length;
  console.log(`${ok ? 'OK ' : 'NON'} ${name} : ${a.steps.length} écrans (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (ok) return;
  bad++;
  if (a.errors.length || b.errors.length) console.log('   erreurs avant :', a.errors.slice(0, 3), 'après :', b.errors.slice(0, 3));
  if (stopped[0] || stopped[1]) console.log('   arrêt avant :', stopped[0], 'après :', stopped[1]);
  if (at >= 0) {
    const [x, y] = [a.steps[at][1], (b.steps[at] || [])[1] || ''];
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    console.log(`   étape ${at} « ${a.steps[at][0]} »\n   avant : …${x.slice(Math.max(0, i - 80), i + 160)}\n   après : …${y.slice(Math.max(0, i - 80), i + 160)}`);
  }
}
const todo = Object.entries(SCENARIOS).filter(([name]) => !only.length || only.includes(name));
await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) await compare(todo.shift()); }));
console.log(bad ? `${bad} scénario(s) différent(s)` : `Identique sur ${total} écrans.`);
await browser.close();
sites.forEach(x => x.close());
process.exit(bad ? 1 : 0);
