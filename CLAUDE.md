# Ma Voix : règles de travail

Application web utilisée sur une tablette Android. Deux personnes y travaillent, chacune avec son Claude : la copie locale n'est jamais supposée à jour.

## Récupérer avant de travailler
- `git pull --ff-only` part tout seul à l'ouverture de chaque session (`.claude/settings.json`). Le relancer avant chaque nouvelle demande et juste avant chaque envoi. S'il y a du nouveau, lire `git log` avant de modifier quoi que ce soit.
- Si la récupération échoue, ne rien écraser : ni `git reset --hard`, ni `git push --force`. Enregistrer le travail local dans un commit, puis `git pull --rebase`. En cas de conflit, garder les deux modifications ; dans le doute, demander.

## `main` est la tablette
Tout ce qui arrive sur `main` est publié aussitôt.
- **Phrases (`js/phrases.js`)** : directement sur `main`.
- **Tout le reste** : une branche et une pull request, fusionnée après un essai sur la vraie tablette.
- À chaque mise en ligne, augmenter `VERSION` dans `sw.js`, sinon la tablette garde l'ancienne version.
- Avant chaque envoi sur `main`, `npm test` doit finir par « Tout est bon. » (la première fois : `npm install`, puis `npx playwright install chromium`).
- Si `DEFAULT_MENU` change, augmenter `MENU_VERSION` ; une phrase supprimée va dans `RETIRED`.

## Ce dépôt est public
Ne jamais y mettre : prénoms, informations de santé, photos, vidéos, enregistrements de voix, clés d'API, fichier `.env`. Cela vaut aussi pour les messages de commit et les pull requests.

## Le code
- Un fichier par rôle dans `js/` ; le commentaire en tête dit lequel. Un nouveau fichier s'ajoute à la liste `JS` de `sw.js`, sinon l'application ne s'ouvre plus sans wifi.
- Tout ce qui change pendant l'usage est dans `js/etat.js`.
- Une nouvelle fonction s'accompagne d'un usage dans `tests/scenarios.mjs`. Pour un remaniement sans changement visible, `node tests/comparer.mjs <avant> <après>` compare les deux versions écran par écran.
