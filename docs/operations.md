# Exploitation

> Tout ce qu'il faut pour faire tourner, déployer et dépanner l'application.

## Mise en place

> Suivie par Claude avec le skill `new-app` (« démarre une nouvelle app », « on reprend la mise en place »). Cochée au fur et à mesure.

- [ ] 1. Cadrage : fiche projet validée (à quoi sert l'app, utilisateurs, rôles, données, connexions prévues)
- [ ] 2. Projet renommé
- [ ] 3. Base de données Supabase **dev** créée et reliée, authentification configurée (URL, inscription publique, modèles d'email)
- [ ] 4. Clés locales (`.env`) remplies, app lancée en local, premier compte créé
- [ ] 5. Rôles et droits définis, premier administrateur nommé (dev)
- [ ] 6. Console Anthropic : plafond de dépense et clés (si l'app utilise l'IA)
- [ ] 7. Cloudflare : sous-domaine `workers.dev`, jeton API et Account ID enregistrés dans GitHub
- [ ] 8. Base Supabase **prod** (authentification + envoi d'emails SMTP), environnements GitHub `production` (et `preview`)
- [ ] 9. Première mise en ligne, variables et secrets du Worker, administrateur nommé en prod

## Environnements

| Environnement | URL | Base de données | Déploiement |
|---|---|---|---|
| Local | http://localhost:3000 | Supabase **dev** | `npm run dev` |
| Preview | `https://pr-<numéro>-<worker>.<sous-domaine>.workers.dev`, lien posté en commentaire de la PR | Supabase **dev** | automatique à chaque push sur une PR (`preview.yml`), supprimée à la fermeture de la PR |
| Production | _à compléter_ | Supabase **prod** | automatique après un merge sur `main`, une fois la CI verte (`deploy.yml`) |

## Variables d'environnement et secrets

Les noms sont listés dans `.env.example`. Les valeurs ne sont **jamais** dans le code ni dans la doc.

| Où | Contient |
|---|---|
| `.env` (PC local, rempli à la main) | valeurs du projet Supabase **dev** et clé API Claude de dev |
| Cloudflare : réglages du Worker (Settings → Variables and Secrets) | variable `NUXT_PUBLIC_SITE_URL` (adresse publique de l'app : les liens des emails d'invitation et de mot de passe pointent dessus) ; secrets `NUXT_SUPABASE_SECRET_KEY` (contourne la RLS, réservé au serveur : tâches planifiées et gestion des comptes), `NUXT_ANTHROPIC_API_KEY`. Conservés à chaque mise en ligne (`keep_vars`). |
| GitHub : secrets du repo | `CLOUDFLARE_API_TOKEN` (jeton de **compte** Cloudflare, modèle « Edit Cloudflare Workers », nommé `<app>-github`), `CLOUDFLARE_ACCOUNT_ID` |
| GitHub : variables de l'environnement `production` | `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` (valeurs **prod**, publiques par conception : la RLS protège les données ; lues à la construction de l'app) |
| GitHub : environnement `preview` (facultatif) | variables `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` avec les valeurs **dev** ; secret `NUXT_SUPABASE_SECRET_KEY` de **dev** si l'on veut tester les invitations ou les tâches planifiées sur une preview ; secrets `SUPABASE_ACCESS_TOKEN` (jeton d'accès Supabase du compte qui possède la base de test) et `SUPABASE_DEV_PROJECT_REF` (sa référence) : chaque preview y applique d'abord les migrations de sa PR (ADR 0007) |
| Supabase → Authentication → SMTP (prod) | identifiants du fournisseur d'emails (Resend, Brevo…), saisis dans le tableau de bord Supabase |
| GitHub : secrets de l'environnement `production` | `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROD_PROJECT_REF`, `SUPABASE_PROD_DB_PASSWORD` (migrations appliquées par `deploy.yml`) |

## Tâches planifiées

| Tâche | Horaire (heure de Paris) | Cron (UTC) | Rôle |
|---|---|---|---|
| `notes:daily-digest` (exemple, à supprimer) | 6h l'hiver / 7h l'été | `0 5 * * *` | Résumé quotidien des notes |

Un cron se déclare à **deux endroits**, qui doivent rester identiques : `nuxt.config.ts` (`nitro.scheduledTasks`) et `wrangler.jsonc` (`triggers.crons`). Les horaires sont en UTC. En local, une tâche se lance à la main : `http://localhost:3000/_nitro/tasks/<nom>`.

## Procédures

### Mettre en production
Merger la PR sur `main` (skill `release`). La CI repasse sur `main` ; si elle est verte, le workflow **Deploy (production)** construit l'app, applique les migrations sur la base prod, puis met le Worker en ligne (ADR 0006). Si la CI est rouge, rien ne part en production.

Suivre une mise en ligne : GitHub → onglet **Actions** → **Deploy (production)** (durée et journal de chaque étape). Relancer une mise en ligne sans nouveau merge : même page → **Run workflow** → branche `main`.

### Récupérer les améliorations du modèle
Le repo `app-template` de l'organisation évolue (règles, recettes, garde-fous, CI). Pour les récupérer dans cette app : dire à Claude « mets à jour le harness » (skill `sync-harness`). Seul le harness est mis à jour, jamais le code métier, et tout passe par une PR. Le modèle d'origine et le dernier commit synchronisé sont notés dans `.claude/template.json`.

### Supprimer ou renommer une colonne (en deux temps)
La base prod est mise à jour quelques minutes **avant** le nouveau code : pendant ce temps, l'ancienne version de l'app tourne sur la nouvelle base. Supprimer d'un coup une colonne qu'elle lit encore afficherait des erreurs. Claude fait donc deux PR (ADR 0007) :
1. l'app arrête d'utiliser la colonne → mise en ligne, vérification ;
2. la migration qui la supprime, seule → mise en ligne.

Un seul OK suffit pour les deux : Claude ne merge la seconde que si la première est en ligne et sans erreur. La CI refuse une suppression mélangée à du code (`npm run check:migrations`).

### La base de test partagée
Les previews utilisent une seule base de test (variables et secrets de l'environnement GitHub `preview`). Avant chaque preview, le robot y applique les migrations de la PR qui manquent (`scripts/apply-dev-migrations.mjs`), qu'elles aient été appliquées avant par Claude (MCP) ou par la CLI. Une PR abandonnée y laisse ses ajouts : sans gravité, ils sont additifs.

### Revenir en arrière
- **App** : Cloudflare → Workers & Pages → le Worker → **Deployments** → « ⋯ » à droite de la version précédente → **Rollback**. La prochaine mise en ligne depuis `main` remplacera cette version : y inclure la correction.
- **Base de données** : jamais de modification à la main en prod. Écrire une migration corrective et la déployer.

### Un incident
1. Consulter les logs du Worker (Cloudflare, ou via le MCP Cloudflare).
2. Chercher la référence d'erreur affichée à l'utilisateur dans les logs.
3. Corriger sur une branche, PR, merge.

## Comptes et authentification

Les comptes, mots de passe, sessions et emails de connexion sont gérés par **Supabase Auth** (ADR 0005). L'application ne stocke aucun mot de passe et n'envoie aucun email d'authentification elle-même.

| Parcours | Page | Ce qui se passe |
|---|---|---|
| Invitation (mode par défaut) | `/admin/utilisateurs` → bouton « Inviter » | Supabase crée le compte et envoie l'email ; l'invité clique et choisit son mot de passe sur `/nouveau-mot-de-passe` |
| Connexion | `/login` | Email + mot de passe |
| Mot de passe oublié | `/mot-de-passe-oublie` | Supabase envoie un lien vers `/nouveau-mot-de-passe` ; même message que le compte existe ou non |
| Changer les rôles | `/admin/utilisateurs` → « Modifier les rôles » | Réservé aux administrateurs ; un administrateur ne peut pas se retirer à lui-même la gestion des rôles |

### Réglages Supabase (à faire sur **chaque** projet : dev, puis prod)

Ces réglages ne sont pas dans le code : ils se font à la main dans le tableau de bord Supabase.

1. **Authentication → URL Configuration**
   - **Site URL** : `http://localhost:3000` sur dev ; l'adresse de production sur prod.
   - **Redirect URLs** : ajouter `<adresse>/confirm` et `<adresse>/nouveau-mot-de-passe` pour chaque adresse utilisée avec ce projet. Dev : `http://localhost:3000/**`. Prod : l'adresse de production. Sans cela, les liens des emails renvoient vers la page d'accueil et ne fonctionnent pas.
2. **Authentication → Sign In / Providers → Email** : laisser « Confirm email » activé ; mot de passe de 8 caractères minimum (comme l'application).
3. **Authentication → Sign In / Providers** : **désactiver « Allow new users to sign up »** (mode invitation). Les invitations envoyées par un administrateur continuent de fonctionner.
4. **Authentication → Emails → Templates** : remplacer le lien des modèles suivants (le texte autour peut être personnalisé, en français) :
   - **Invite user** : `<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=invite">Choisir mon mot de passe</a>`
   - **Reset password** : `<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>`

   Les liens pointent toujours vers `NUXT_PUBLIC_SITE_URL` : sur une preview Cloudflare, tester l'invitation et le mot de passe oublié en local plutôt que sur la preview.

   Pourquoi : une invitation part du serveur, elle ne peut pas utiliser le lien par défaut ; et un lien vérifié par la page n'est pas consommé par les antivirus de messagerie qui ouvrent les liens avant l'utilisateur.
5. **Production uniquement — Authentication → Emails → SMTP Settings** : activer un SMTP personnalisé (Resend, Brevo, Postmark…), avec une adresse d'expédition du domaine de l'entreprise (`no-reply@entreprise.fr`) et les enregistrements DNS (SPF, DKIM) demandés par le fournisseur. Le service d'email intégré de Supabase est réservé aux essais : à ce jour, il n'envoie qu'aux membres de l'équipe du projet Supabase, environ 2 emails par heure, sans garantie (limites susceptibles de changer, voir la documentation Supabase « Custom SMTP »).

### Option : inscription publique
Désactivée par défaut. Pour une application ouverte au public :
- **Inscription libre** : réactiver « Allow new users to sign up » (étape 3 ci-dessus) et demander à Claude d'ajouter une page d'inscription qui utilise `signUp` de Supabase (confirmation par email via `/confirm`). Chaque nouveau compte reçoit le rôle `member`.
- **Inscription + validation par un administrateur** : demander à Claude de la construire **sur Supabase Auth** (`signUp` dans le navigateur, table `profiles` avec une colonne `status` « en attente / validé », droits ouverts seulement une fois validé). Jamais de système de comptes parallèle.

## Rôles des utilisateurs

Un compte créé reçoit automatiquement le rôle `member`. Ensuite, les administrateurs choisissent le rôle à l'invitation et le modifient depuis `/admin/utilisateurs`.

### Créer le premier compte et nommer le premier administrateur
L'inscription publique étant désactivée, le tout premier compte se crée dans Supabase :
1. Supabase → **Authentication → Users → Add user → Create new user** : son email, un mot de passe, cocher « Auto Confirm User ». (Ou « Send invitation » si les emails fonctionnent déjà ; sur un projet sans SMTP, seuls les membres de l'équipe Supabase reçoivent l'email.)
2. Dans Supabase → **SQL Editor**, sur le bon projet (dev ou prod), exécuter en remplaçant l'email :

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'prenom.nom@entreprise.fr'
on conflict do nothing;
```

3. Il se connecte sur `/login` : le lien « Utilisateurs » apparaît, il peut inviter les suivants.

En **production**, c'est la seule manipulation directe autorisée dans la base, et elle se fait par une personne dans le tableau de bord Supabase, jamais par Claude.

### Retirer un rôle ou un accès
- **Rôle** : `/admin/utilisateurs` → « Modifier les rôles ».
- **Accès complet** (départ d'un salarié) : Supabase → Authentication → Users → l'utilisateur → **Delete user** (ses rôles sont supprimés avec lui).

## Plafonds et alertes
- Plafond de dépense configuré dans la console Anthropic : _à compléter_.
- Alertes de facturation Cloudflare : _à compléter_.
