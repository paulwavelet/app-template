# 0004 — Rôles et permissions (RBAC)

- **Date** : 2026-12-01
- **Statut** : acceptée

## Contexte
Les applications métier ont plusieurs profils d'utilisateurs (par exemple direction, conducteur de travaux, chargé d'appels d'offres) qui n'ont pas les mêmes droits. Le modèle se contentait de vérifier qu'un utilisateur était connecté. Il faut une façon unique, simple et sûre de dire « qui a le droit de faire quoi », que Claude réutilise dans chaque application.

## Décision
- Les rôles sont stockés en base, dans `public.user_roles` (un type `public.app_role` liste les rôles possibles). Un compte nouveau reçoit `member` ; les administrateurs sont nommés à la main.
- Une **matrice des droits** unique, en TypeScript pur : `server/modules/access/domain/permissions.ts`. Les routes vérifient des **permissions** métier (`notes:read-all`), pas des rôles : on peut réorganiser les rôles sans toucher aux routes.
- Chaque route commence par `requirePermission(event, …)` : 401 si non connecté, 403 si non autorisé. Les rôles sont relus en base à chaque requête, jamais pris dans la requête.
- La base revérifie avec les règles RLS et la fonction `public.has_role()`.
- L'interface adapte l'affichage via `GET /api/me`, sans que ce soit une barrière de sécurité.

## Alternatives envisagées
- **Rôles dans le jeton de connexion (custom access token hook Supabase)** : évite une requête, mais un rôle retiré reste actif jusqu'à l'expiration du jeton et la configuration est plus délicate. À reconsidérer si le volume le justifie.
- **Rôles dans `user_metadata`** : modifiable par l'utilisateur lui-même, donc dangereux.
- **Table de permissions en base, éditable** : plus souple, mais beaucoup plus complexe pour un besoin qui change rarement.

## Conséquences
- Ajouter un rôle métier = une migration (`alter type public.app_role add value …`) + la matrice des droits + `docs/business-rules.md`.
- Une requête de plus par appel d'API pour lire les rôles (petite, indexée, mise en cache le temps de la requête).
- Le premier administrateur se nomme en SQL (voir `docs/operations.md`). Les rôles des autres utilisateurs se gèrent depuis l'écran `/admin/utilisateurs` (ajouté par l'ADR 0005).
