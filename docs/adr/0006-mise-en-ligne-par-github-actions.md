# 0006 — Mise en ligne par GitHub Actions, après la CI, et une preview par PR

- **Date** : 2026-12-04
- **Statut** : acceptée

## Contexte
Jusqu'ici, deux mécanismes partaient en parallèle à chaque merge sur `main`, sans s'attendre :
- **Cloudflare Workers Builds** (le repo GitHub relié au Worker dans le tableau de bord Cloudflare) compilait et mettait l'application en ligne en 1 à 2 minutes ;
- **GitHub Actions** lançait la CI (`ci.yml`) et, si `supabase/migrations/` changeait, appliquait les migrations sur la base prod (`db-migrate.yml`).

Conséquences constatées sur la première application en production (CAELIA, 4 décembre 2026) :
1. **La CI ne bloquait pas la mise en ligne.** L'application était en ligne avant même que la CI démarre sur `main`. Une CI rouge après le merge n'empêchait rien.
2. **Course entre le code et la base.** Le nouveau code pouvait être en ligne avant la migration dont il a besoin, ou l'inverse : quelques minutes d'erreurs en production.
3. **Previews inutilisables telles quelles.** Les previews de Workers Builds (« Version URLs ») tournent avec les variables et secrets de **production**. Une branche non relue aurait parlé à la base prod avec la clé secrète. Elles ont donc été désactivées.
4. **Rien de visible dans GitHub** : pas de durée, pas de journal, juste une coche posée à la fin.

## Décision
- **Un seul workflow de mise en ligne, `deploy.yml`**, déclenché quand la CI est **verte** sur `main` (`workflow_run`). Il construit l'application, applique les migrations sur la base prod, puis déploie le Worker (`wrangler deploy`). Il remplace `db-migrate.yml`.
  - Construire d'abord : un build cassé s'arrête avant de toucher la base.
  - Migrer avant de déployer : le nouveau code trouve toujours la base à jour. Les migrations doivent donc rester compatibles avec le code encore en ligne pendant quelques secondes (ajouter avant de retirer : la règle « expand/contract » du skill `db-migration`).
  - Un bouton « Run workflow » (sur `main` uniquement) permet de relancer une mise en ligne sans nouveau merge.
- **Workers Builds est déconnecté** du Worker dans Cloudflare. GitHub Actions est le seul à mettre en ligne.
- **Une preview par pull request, `preview.yml`**, avec les **Worker Previews** de Cloudflare (`wrangler preview`, en bêta ouverte depuis 2026) : une copie en ligne nommée `pr-<numéro>`, construite avec les valeurs de la base **dev**, dont le lien est posté en commentaire de la PR, supprimée à la fermeture de la PR. Une Worker Preview n'hérite **jamais** des réglages de production (variables, secrets, crons). Facultatif : sans configuration, le workflow ne fait rien.
- **Où vivent les valeurs** :
  - secrets du repo GitHub : `CLOUDFLARE_API_TOKEN` (jeton de compte Cloudflare, modèle « Edit Cloudflare Workers »), `CLOUDFLARE_ACCOUNT_ID` ;
  - environnement GitHub `production` : secrets de migration (inchangés) et variables publiques de build `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` (valeurs prod) ;
  - environnement GitHub `preview` : les mêmes variables avec les valeurs **dev**, et facultativement le secret `NUXT_SUPABASE_SECRET_KEY` de dev ;
  - réglages du Worker dans Cloudflare : variables et secrets d'exécution de prod (`NUXT_PUBLIC_SITE_URL`, `NUXT_SUPABASE_SECRET_KEY`, `NUXT_ANTHROPIC_API_KEY`), conservés à chaque déploiement grâce à `keep_vars` dans `wrangler.jsonc`.

## Alternatives envisagées
- **Garder Workers Builds et ajouter un contrôle** : aucune option Cloudflare ne fait attendre la CI GitHub. Le contournement officiel (commande de déploiement remplacée par `wrangler versions upload`, puis promotion par GitHub Actions) garde deux builds pour un seul déploiement et deux endroits à comprendre.
- **Tout mettre dans `ci.yml`** (jobs de déploiement après les tests) : un seul workflow, mais `ci.yml` annule les exécutions en cours à chaque nouveau push (`cancel-in-progress`), ce qui pourrait couper une migration en plein milieu. Un workflow séparé, jamais annulé, est plus sûr et plus lisible dans l'onglet Actions.
- **Previews par Workers Builds** (« Enable Preview Builds ») : automatiques, mais pour un Worker relié avant 2026, elles utilisent les réglages de production. Le passage aux Worker Previews dans Workers Builds est irréversible, et il garderait Workers Builds connecté.
- **Previews par `wrangler versions upload --preview-alias`** : Cloudflare les déconseille pour tester une branche, car elles utilisent les ressources et secrets de production.

## Conséquences
- La mise en ligne arrive **après** la CI complète (tests e2e compris) : quelques minutes de plus qu'avant. En échange, une CI rouge sur `main` bloque la production, et la base est migrée avant le code.
- GitHub montre chaque mise en ligne : onglet **Actions → Deploy (production)**, avec durée et journal, et l'onglet **Deployments** du repo.
- Un jeton Cloudflare vit dans GitHub. Il donne le droit de modifier les Workers du compte : jeton de compte (pas personnel), limité à ce compte, à remplacer en cas de doute.
- Les previews exécutent le code d'une branche avec le jeton Cloudflare et, si configurée, la clé secrète **dev**. Acceptable pour un repo privé où seuls des collaborateurs de confiance poussent ; les PR venant de forks n'ont pas de preview.
- Les Worker Previews sont en bêta : si `wrangler preview` change ou échoue, la mise en ligne de production n'est pas touchée (workflow séparé).
- Sur une preview, les liens des emails d'invitation et de mot de passe oublié pointent vers `NUXT_PUBLIC_SITE_URL` (par défaut `http://localhost:3000`) : tester ces parcours en local.
- Les minutes GitHub Actions augmentent un peu (un build de plus par push de PR et par merge). L'offre gratuite d'une organisation inclut environ 2 000 minutes Linux par mois pour les repos privés.

## Mise en œuvre dans une application existante
Après « mets à jour le harness » (skill `sync-harness`), qui apporte les workflows, il reste à faire, dans cet ordre (détail pas à pas dans le skill `new-app`, étapes 7 à 9) :
1. Ajouter `keep_vars` et le bloc `previews` dans `wrangler.jsonc` (hors du harness synchronisé : à reporter à la main).
2. Cloudflare : créer le jeton de compte, noter l'Account ID.
3. GitHub : secrets du repo `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` ; variables de l'environnement `production` (valeurs des **Build variables** actuelles de Workers Builds).
4. Cloudflare : **déconnecter** Workers Builds du Worker (Settings → Build → Disconnect). Ne rien supprimer d'autre.
5. Merger la PR : la CI passe sur `main`, puis **Deploy (production)** met en ligne. Vérifier le run et l'application.
6. Facultatif : environnement GitHub `preview` et URL des previews dans les Redirect URLs du projet Supabase dev.
