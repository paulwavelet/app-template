# Architecture

> Vue d'ensemble de l'application : les modules, comment ils communiquent, les services externes.
> Les décisions importantes sont détaillées dans `docs/adr/`.

## Vue d'ensemble

```
Navigateur ──► App Nuxt (Cloudflare Workers) ──► Supabase (Postgres + Auth + Storage)
                  │
                  ├── server/api      routes HTTP (fines : validation, droits, 1 cas d'usage)
                  ├── server/tasks    tâches planifiées (cron Cloudflare)
                  └── server/modules  le métier, module par module
                                         domain/          règles métier, sans dépendance technique
                                         application/     cas d'usage
                                         infrastructure/  Supabase, API externes, API Claude
```

Principe : **le code métier ne dépend de rien de technique**. On peut changer de base de données ou de fournisseur sans toucher aux règles métier. Ces frontières sont vérifiées automatiquement (ESLint).

## Modules

| Module | Rôle | Dépend de |
|---|---|---|
| `access` | Rôles et permissions (qui a le droit de faire quoi), invitation des utilisateurs et gestion de leurs rôles | Supabase Auth (comptes, via l'API d'administration) |
| `notes` | Exemple à copier, puis à supprimer | `access` (permissions) |

## Contrôle des accès

```
Requête ──► route server/api ──► requirePermission(event, 'notes:read-all')
                                    │ 1. utilisateur connecté ?          sinon 401
                                    │ 2. rôles lus en base (user_roles)  jamais depuis la requête
                                    │ 3. permission accordée ?           sinon 403
                                    ▼
                                 cas d'usage ──► Supabase, où la RLS revérifie (public.has_role)
```

- La **matrice des droits** est dans un seul fichier : `server/modules/access/domain/permissions.ts`.
- Deux barrières indépendantes : la route vérifie la permission, la base vérifie les règles RLS. Une erreur dans l'une est rattrapée par l'autre.
- L'interface masque ce que l'utilisateur ne peut pas faire (`useCurrentUser().can()`), mais c'est du confort : la sécurité est côté serveur.

## Authentification et comptes

Tout passe par **Supabase Auth** (ADR 0005) ; l'application ne stocke ni mot de passe ni jeton.

```
Connexion, mot de passe oublié, nouveau mot de passe
  Navigateur (pages /login, /mot-de-passe-oublie, /nouveau-mot-de-passe)
     └── supabase.auth.* (client navigateur, PKCE) ──► Supabase Auth ──► email envoyé par Supabase (SMTP)

Invitation (administrateur, page /admin/utilisateurs)
  POST /api/admin/users/invitations ──► requirePermission('users:manage')
     └── cas d'usage inviteUser
            ├── SupabaseAuthUserDirectory : auth.admin.inviteUserByEmail (clé secrète, serveur uniquement)
            └── SupabaseUserRoleRepository : set_user_roles (session de l'admin, RLS appliquée)
  L'invité clique ──► /nouveau-mot-de-passe?token_hash=… ──► verifyOtp puis updateUser({ password })
```

- La clé secrète Supabase n'est utilisée que côté serveur, après la vérification de permission, et seulement pour ce que la RLS ne peut pas exprimer (lister les comptes, envoyer une invitation). Les rôles sont écrits avec la session de l'administrateur.
- L'adresse des liens d'email vient de la configuration (`NUXT_PUBLIC_SITE_URL`), jamais de la requête.
- Les données métier sur les personnes (nom, agence…) iront dans une table `profiles` liée à `auth.users`, jamais dans une table de comptes parallèle.

## Services externes

| Service | Usage | Adaptateur |
|---|---|---|
| Supabase | Données, comptes utilisateurs et emails d'authentification, fichiers | `server/modules/*/infrastructure/` |
| Cloudflare Workers | Hébergement, tâches planifiées, logs | — |

## Flux de données importants

_À compléter : par exemple « collecte quotidienne des appels d'offres : cron 6h → collecte BOAMP/TED → tri → analyse → validation humaine »._
