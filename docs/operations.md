# Exploitation

> Tout ce qu'il faut pour faire tourner, déployer et dépanner l'application.

## Mise en place

> Suivie par Claude avec le skill `new-app` (« démarre une nouvelle app », « on reprend la mise en place »). Cochée au fur et à mesure.

- [ ] 1. Cadrage : fiche projet validée (à quoi sert l'app, utilisateurs, rôles, données, connexions prévues)
- [ ] 2. Projet renommé
- [ ] 3. Base de données Supabase **dev** créée et reliée
- [ ] 4. Clés locales (`.env`) remplies, app lancée en local, compte créé
- [ ] 5. Rôles et droits définis, premier administrateur nommé (dev)
- [ ] 6. Console Anthropic : plafond de dépense et clés (si l'app utilise l'IA)
- [ ] 7. Cloudflare relié au repo, variables et secrets de prod
- [ ] 8. Base Supabase **prod** et secrets GitHub
- [ ] 9. Première mise en ligne, administrateur nommé en prod

## Environnements

| Environnement | URL | Base de données | Déploiement |
|---|---|---|---|
| Local | http://localhost:3000 | Supabase **dev** | `npm run dev` |
| Preview | URL Cloudflare générée par branche | Supabase **dev** | automatique à chaque push sur une branche |
| Production | _à compléter_ | Supabase **prod** | automatique au merge sur `main` |

## Variables d'environnement et secrets

Les noms sont listés dans `.env.example`. Les valeurs ne sont **jamais** dans le code ni dans la doc.

| Où | Contient |
|---|---|
| `.env` (PC local, rempli à la main) | valeurs du projet Supabase **dev** et clé API Claude de dev |
| Cloudflare : variables de build + runtime | `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` (valeurs **prod**, publiques par conception : la RLS protège les données) |
| Cloudflare : secrets | `NUXT_SUPABASE_SECRET_KEY` (contourne la RLS, réservé aux tâches serveur), `NUXT_ANTHROPIC_API_KEY` |
| GitHub : secrets de l'environnement `production` | `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROD_PROJECT_REF`, `SUPABASE_PROD_DB_PASSWORD` (migrations appliquées par `db-migrate.yml`) |

## Tâches planifiées

| Tâche | Horaire (heure de Paris) | Cron (UTC) | Rôle |
|---|---|---|---|
| `notes:daily-digest` (exemple, à supprimer) | 6h l'hiver / 7h l'été | `0 5 * * *` | Résumé quotidien des notes |

Un cron se déclare à **deux endroits**, qui doivent rester identiques : `nuxt.config.ts` (`nitro.scheduledTasks`) et `wrangler.jsonc` (`triggers.crons`). Les horaires sont en UTC. En local, une tâche se lance à la main : `http://localhost:3000/_nitro/tasks/<nom>`.

## Procédures

### Mettre en production
Merger la PR sur `main` (skill `ship`). Cloudflare déploie l'app, la CI applique les migrations sur la base prod.

### Récupérer les améliorations du modèle
Le repo `app-template` de l'organisation évolue (règles, recettes, garde-fous, CI). Pour les récupérer dans cette app : dire à Claude « mets à jour le harness » (skill `sync-harness`). Seul le harness est mis à jour, jamais le code métier, et tout passe par une PR. Le modèle d'origine et le dernier commit synchronisé sont notés dans `.claude/template.json`.

### Revenir en arrière
- **App** : dans Cloudflare, revenir à la version précédente du Worker.
- **Base de données** : jamais de modification à la main en prod. Écrire une migration corrective et la déployer.

### Un incident
1. Consulter les logs du Worker (Cloudflare, ou via le MCP Cloudflare).
2. Chercher la référence d'erreur affichée à l'utilisateur dans les logs.
3. Corriger sur une branche, PR, merge.

## Rôles des utilisateurs

Un compte créé reçoit automatiquement le rôle `member`. Les administrateurs sont nommés à la main.

### Nommer le premier administrateur
1. L'utilisateur se connecte une première fois à l'application (son compte est alors créé).
2. Dans Supabase → **SQL Editor**, sur le bon projet (dev ou prod), exécuter en remplaçant l'email :

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'prenom.nom@entreprise.fr'
on conflict do nothing;
```

3. L'utilisateur recharge la page : les fonctions d'administration apparaissent.

En **production**, c'est la seule manipulation directe autorisée dans la base, et elle se fait par une personne dans le tableau de bord Supabase, jamais par Claude. Les administrateurs suivants peuvent ensuite être nommés depuis l'application quand un écran de gestion des rôles existera.

### Retirer un rôle
```sql
delete from public.user_roles
where role = 'admin' and user_id = (select id from auth.users where email = 'prenom.nom@entreprise.fr');
```

## Plafonds et alertes
- Plafond de dépense configuré dans la console Anthropic : _à compléter_.
- Alertes de facturation Cloudflare : _à compléter_.
