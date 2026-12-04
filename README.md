# Nom de l'application

> À remplir : à quoi sert l'application, pour qui, en deux ou trois phrases.

Application créée à partir du **repo modèle** : Nuxt (écrans et logique), Supabase (données, comptes, fichiers), Cloudflare Workers (mise en ligne et tâches automatiques), API Claude (IA).

## Prérequis

Sur un PC Windows :

- [Git for Windows](https://git-scm.com/download/win) (obligatoire, Claude Code s'en sert)
- [Node.js 26 LTS](https://nodejs.org/) (version « LTS » proposée sur le site)
- Un projet Supabase **dev** (gratuit) et ses clés

## Installation

```bash
npm install
```

Puis copier `.env.example` en `.env` et remplir les valeurs du projet Supabase **dev**. Le fichier `.env` ne doit jamais être commité.

## Lancer l'application en local

```bash
npm run dev
```

L'application est disponible sur http://localhost:3000.

## Tester

| Commande | Ce qu'elle fait |
|---|---|
| `npm test` | Tests unitaires et d'intégration (règles métier, cas d'usage) |
| `npm run test:e2e` | Tests de bout en bout dans un vrai navigateur (Playwright) |
| `npm run lint` | Vérifie le style du code et les règles d'architecture |
| `npm run typecheck` | Vérifie les types TypeScript |
| `npm run check:rls` | Vérifie que chaque table a la sécurité par ligne (RLS) activée |
| `npm run check` | Lance lint + types + RLS + contrôle des migrations destructrices + tests unitaires |

Les tests e2e fonctionnent sans projet Supabase : ils ne visitent que les pages publiques. La première fois, installer le navigateur avec `npx playwright install chromium`.

Les mêmes vérifications tournent automatiquement sur GitHub à chaque pull request et à chaque merge (`.github/workflows/ci.yml`).

## Base de données

| Commande | Ce qu'elle fait |
|---|---|
| `npm run db:new -- nom_du_changement` | Crée un nouveau fichier de migration dans `supabase/migrations/` |
| `npm run db:types` | Régénère les types TypeScript à partir de la base **dev** (après `npx supabase link`) |

Règles : une migration par changement, ne jamais modifier une migration déjà appliquée, RLS activée sur chaque table.

## Mise en ligne

- **Application** : après un merge sur `main`, la CI repasse sur `main` ; si elle est verte, GitHub Actions (`.github/workflows/deploy.yml`) construit l'application, applique les nouvelles migrations sur la base **prod**, puis met en ligne le Worker Cloudflare. Si la CI est rouge, rien n'est mis en ligne. Suivi : onglet **Actions → Deploy (production)** du repo GitHub. Voir l'[ADR 0006](docs/adr/0006-mise-en-ligne-par-github-actions.md).
  - Le repo n'est **pas** relié au Worker dans Cloudflare (pas de Workers Builds).
  - Secrets du repo GitHub : `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`. Environnement GitHub `production` : secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROD_PROJECT_REF`, `SUPABASE_PROD_DB_PASSWORD` et variables `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`.
  - Réglages du Worker dans Cloudflare (Settings → Variables and Secrets) : `NUXT_PUBLIC_SITE_URL` en texte, `NUXT_SUPABASE_SECRET_KEY` et `NUXT_ANTHROPIC_API_KEY` en **secrets**. Conservés à chaque mise en ligne (`keep_vars` dans `wrangler.jsonc`).
- **Versions de test (previews)** : chaque pull request obtient sa copie en ligne, reliée à la base **dev**, dont le lien est posté en commentaire de la PR (`.github/workflows/preview.yml`). Facultatif : environnement GitHub `preview` avec les variables `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY` (valeurs **dev**) et, si besoin, le secret `NUXT_SUPABASE_SECRET_KEY` de dev. Avec les secrets `SUPABASE_ACCESS_TOKEN` et `SUPABASE_DEV_PROJECT_REF`, chaque preview applique d'abord ses nouvelles migrations à la base de test partagée ([ADR 0007](docs/adr/0007-migrations-sans-coupure.md)).
- **Comptes et emails** : les comptes sont créés sur invitation (page `/admin/utilisateurs`), les emails sont envoyés par Supabase. Réglages Supabase à faire à la main (URL, inscription publique désactivée, modèles d'email, SMTP en production) : voir [Exploitation → Comptes et authentification](docs/operations.md#comptes-et-authentification).
- **Base de données** : les nouvelles migrations sont appliquées au projet Supabase **prod** par le même workflow, juste avant la mise en ligne du code. Supprimer, renommer ou changer le type d'une colonne se fait en **deux PR** (le code d'abord, la migration seule ensuite) : la CI l'impose ([ADR 0007](docs/adr/0007-migrations-sans-coupure.md)).
- **Tâches automatiques** : déclarées dans `nuxt.config.ts` (`nitro.scheduledTasks`) et dans `wrangler.jsonc` (`triggers.crons`), en heure UTC. En local, une tâche se lance à la main via `http://localhost:3000/_nitro/tasks/<nom-de-la-tâche>`.

## Où est quoi

| Dossier | En clair |
|---|---|
| `app/` | Les écrans : pages, composants, mise en page |
| `server/api/` | Les points d'entrée appelés par les écrans (fins : ils vérifient et délèguent) |
| `server/tasks/` | Les tâches automatiques (crons) |
| `server/modules/<module>/domain/` | **Les règles métier**, indépendantes de tout outil |
| `server/modules/<module>/application/` | Les cas d'usage : ce qu'un utilisateur ou un cron veut faire |
| `server/modules/<module>/infrastructure/` | Les branchements vers Supabase, les API externes, etc. |
| `server/shared/` | Le socle commun : erreurs, logs, sécurité, assemblage |
| `supabase/migrations/` | L'historique des changements de la base de données |
| `tests/` | Les tests unitaires (`unit/`) et de bout en bout (`e2e/`) |
| `docs/` | La documentation (voir ci-dessous) |

Le module `notes` est un **exemple** complet à copier pour créer un nouveau module, puis à supprimer (code, migration, page, tests).

## Documentation

- [Architecture](docs/architecture.md)
- [Règles métier](docs/business-rules.md)
- [Décisions d'architecture (ADR)](docs/adr/)
- [Exploitation : déploiement, secrets, surveillance](docs/operations.md)
