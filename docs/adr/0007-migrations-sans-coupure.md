# 0007 — Changements de base sans coupure : suppressions en deux temps, base de test partagée à jour

- **Date** : 2026-12-04
- **Statut** : acceptée

## Contexte
Depuis l'ADR 0006, une mise en ligne applique d'abord les migrations sur la base prod, puis met le nouveau code en ligne, quelques minutes plus tard. Pendant ces minutes, **l'ancien code tourne sur la nouvelle base**. Tant qu'une migration ajoute (une table, une colonne facultative), rien ne casse. Si elle **supprime, renomme ou change le type** d'une colonne que l'ancien code lit encore, la production est en erreur jusqu'à la fin de la mise en ligne, ou plus longtemps si elle échoue. C'est arrivé dans CAELIA (« comptes sur invitation » : `profiles.status` supprimée alors que l'ancien code la lisait).

La règle « ajouter avant de retirer » existait dans le skill `db-migration`, mais rien ne l'imposait. Les personnes qui construisent ces applications ne sont pas développeurs : elles ne peuvent pas repérer ce risque elles-mêmes.

Deuxième problème, apparu avec les previews (ADR 0006) : elles utilisent une base de test **partagée**. Une PR qui ajoute une migration donnait une preview cassée tant que quelqu'un n'appliquait pas la migration à la main sur cette base. Et les migrations appliquées par Claude via le MCP Supabase sont enregistrées avec la date d'application, pas celle du fichier : la CLI Supabase ne les reconnaît pas.

## Décision
1. **Une suppression se fait en deux PR.**
   - PR 1 : le code arrête d'utiliser ce qui va disparaître, avec éventuellement une migration additive (nouvelle colonne, copie des données). Elle est mise en ligne et vérifiée.
   - PR 2 : la migration qui supprime, **seule** : migrations, types générés et documentation, aucun autre fichier.
   - « Destructif » = supprimer ou renommer une table ou une colonne, changer le type d'une colonne, la rendre obligatoire (`not null`), supprimer un type.
2. **C'est imposé par la CI** : `scripts/check-migrations.mjs` (`npm run check:migrations`, aussi dans `npm run check`) refuse une PR qui ajoute une migration destructive **et** modifie autre chose que les migrations, les types générés ou la documentation. Exception ponctuelle (par exemple une table créée par une fonctionnalité jamais mise en ligne) : un commentaire `-- destructive-ok: <raison>` juste avant l'instruction, **avec l'accord explicite de l'utilisateur**. Le typecheck complète le contrôle : une fois les types régénérés, tout code qui lit encore la colonne supprimée ne compile plus.
3. **Un seul OK pour les deux temps.** Claude explique la situation simplement, prépare les deux PR et demande un seul OK. Ensuite, il merge la PR 1, suit sa mise en ligne, teste la production et lit les logs. Il ne merge la PR 2 que si tout est vert, sinon il s'arrête et explique. C'est la seule exception à « son OK explicite avant chaque merge », et elle ne couvre que la PR 2 annoncée dans ce même OK.
4. **La base de test partagée est mise à jour par le robot de preview.** Avant de publier une preview, `scripts/apply-dev-migrations.mjs` applique sur la base dev les migrations de la PR qui y manquent. Il passe par l'API de gestion Supabase (endpoint `database/query`), et reconnaît les migrations déjà appliquées par le MCP (nom du fichier) comme par la CLI (préfixe du fichier).
5. **Ordre des migrations en production** : `db push --include-all`. Une migration créée avant la dernière appliquée (deux PR en parallèle, mergées dans l'autre ordre) passe au lieu de faire échouer la mise en ligne.

## Alternatives envisagées
- **Laisser la règle dans le skill seulement** : c'est ce qui n'a pas marché ; un contrôle automatique ne dépend pas de l'attention de Claude ni de la session (Paul ou Alexandre).
- **Contrôle par recherche du nom de colonne dans le code** : trop de faux positifs (`status`, `name`…). La règle « migration seule » plus le typecheck suffisent.
- **Une base de test par PR (Supabase Branching)** : isolation totale, mais plan payant, coût par heure et par base ouverte, et une base vide à remplir de données de test. À reconsidérer s'il y a plus de développeurs ou des conflits de schéma fréquents.
- **`supabase db push` sur la base de test** : il ne reconnaît pas les migrations appliquées par le MCP et voudrait toutes les rejouer.
- **Endpoint « Apply a database migration » de l'API Supabase** : réservé à certains clients selon la documentation (décembre 2026).

## Conséquences
- Supprimer une colonne prend deux mises en ligne, soit une vingtaine de minutes de plus. En échange, la production ne casse plus pendant une mise en ligne.
- La session Claude doit rester ouverte entre les deux merges (environ 20 minutes), ou reprendre la suite plus tard (« on reprend la suppression en deux temps »).
- La base de test partagée reçoit les migrations des PR **avant** leur relecture. Une PR abandonnée y laisse ses ajouts (sans gravité : ils sont additifs). Une migration modifiée après coup n'est pas réappliquée : c'est déjà interdit (on ne modifie jamais une migration, on en écrit une nouvelle).
- Deux PR qui poussent en même temps une migration sur la base de test peuvent se gêner : relancer le run « Preview » suffit.
- Le jeton d'accès Supabase utilisé par les previews donne accès à **tous** les projets du compte qui l'a créé, prod comprise s'il y a accès. Il est rangé dans l'environnement GitHub `preview`, et le script n'agit que sur le projet `SUPABASE_DEV_PROJECT_REF`.

## Mise en œuvre dans une application existante
Après « mets à jour le harness » :
1. Reporter dans `package.json` le script `check:migrations` et l'ajouter à `check` (hors du harness synchronisé).
2. GitHub → Settings → Environments → `preview` → secrets `SUPABASE_ACCESS_TOKEN` (jeton d'accès Supabase du compte qui possède la base de test) et `SUPABASE_DEV_PROJECT_REF` (identifiant de la base de test partagée).
3. Décider quelle base de dev sert de base de test partagée, et que les variables `preview` pointent dessus.
