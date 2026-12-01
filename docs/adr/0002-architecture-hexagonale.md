# 0002 — Code métier isolé (monolithe modulaire, architecture hexagonale)

- **Date** : 2026-12-01
- **Statut** : acceptée

## Contexte
Les applications vont évoluer longtemps, avec du code écrit majoritairement par une IA. Sans frontières claires, le métier se mélange au framework, à la base de données et aux API externes, et chaque changement devient risqué.

## Décision
Un seul déploiement (monolithe), découpé en modules métier. Dans chaque module : `domain` (règles métier pures), `application` (cas d'usage), `infrastructure` (Supabase, API externes, API Claude). Les routes HTTP et les tâches planifiées sont fines et appellent un cas d'usage. Les frontières sont vérifiées par ESLint.

## Alternatives envisagées
- **Code organisé par type technique (controllers, services…)** : plus simple au début, mais le métier se disperse.
- **Microservices** : complexité d'exploitation injustifiée pour ces applications.

## Conséquences
- Les règles métier se testent vite, sans base de données ni réseau.
- Changer de fournisseur (API, base) ne touche que l'infrastructure.
- Un peu plus de fichiers par fonctionnalité : on copie le module d'exemple pour aller vite.
