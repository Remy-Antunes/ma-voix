# Ma Voix : règles de travail

Application web utilisée sur une tablette Android. Deux personnes y travaillent, chacune avec son Claude : la copie locale n'est jamais supposée à jour.

## Récupérer avant de travailler
- `git pull --ff-only` part tout seul à l'ouverture de chaque session (`.claude/settings.json`). Le relancer avant chaque nouvelle demande et juste avant chaque envoi. S'il y a du nouveau, lire `git log` avant de modifier quoi que ce soit.
- Si la récupération échoue, ne rien écraser : ni `git reset --hard`, ni `git push --force`. Enregistrer le travail local dans un commit, puis `git pull --rebase`. En cas de conflit, garder les deux modifications ; dans le doute, demander.

## `main` est la tablette
Tout ce qui arrive sur `main` est publié aussitôt.
- **Phrases (`phrases.js`)** : directement sur `main`.
- **Tout le reste** : une branche et une pull request, fusionnée après un essai sur la vraie tablette.
- À chaque mise en ligne, augmenter `VERSION` dans `sw.js`, sinon la tablette garde l'ancienne version.
- Si `DEFAULT_MENU` change, augmenter `MENU_VERSION` ; une phrase supprimée va dans `RETIRED`.

## Ce dépôt est public
Ne jamais y mettre : prénoms, informations de santé, photos, vidéos, enregistrements de voix, clés d'API, fichier `.env`. Cela vaut aussi pour les messages de commit et les pull requests.

## En ce moment
La pull request n° 1 (branche `systeme`) découpe `app.js` en petits fichiers dans `js/`. Tant qu'elle n'est pas fusionnée :
- ne pas modifier `app.js`, `camera.js`, `tete.js`, `images.js` ni `index.html` sur `main` ;
- pour changer le code, partir de la branche `systeme` ;
- `phrases.js` et `style.css` restent modifiables sur `main`.
