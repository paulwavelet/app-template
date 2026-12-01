# 0005 — Authentification : Supabase Auth, comptes sur invitation

- **Date** : 2026-12-01
- **Statut** : acceptée

## Contexte
Le modèle ne proposait qu'une page de connexion et une page de retour d'email. Pas de mot de passe oublié, pas d'invitation, pas d'écran de gestion des utilisateurs, et aucune règle disant comment faire. Dans une vraie application construite à partir du modèle, Claude a donc fabriqué un système de comptes complet à côté de Supabase : route d'inscription côté serveur, envoi d'emails maison, page de confirmation compliquée. C'est plus de code, plus de failles possibles (stockage de mots de passe, jetons, énumération de comptes) et un comportement différent d'une application à l'autre, alors que Supabase Auth, le module `@nuxtjs/supabase` et Nuxt UI (`UAuthForm`) font déjà tout cela.

Les applications visées sont des outils internes d'entreprise : on sait qui doit y avoir accès, et un compte ouvert par erreur donne accès à des données de l'entreprise.

## Décision
- **Toute l'authentification passe par Supabase Auth**, via `@nuxtjs/supabase`. Jamais de mots de passe, sessions, jetons, tables d'utilisateurs ou emails d'authentification faits maison (règle dans `.claude/rules/security.md` → Authentication, garde-fou 11 de `CLAUDE.md`).
- **Les comptes sont créés sur invitation d'un administrateur** (page `/admin/utilisateurs`, permission `users:manage`). Le serveur appelle `auth.admin.inviteUserByEmail` avec la clé secrète, uniquement après `requirePermission`, puis attribue le rôle choisi. L'inscription publique est **désactivée** dans Supabase.
- L'invité reçoit un email **envoyé par Supabase** et arrive sur `/nouveau-mot-de-passe` pour choisir son mot de passe. Même page pour « mot de passe oublié » (`/mot-de-passe-oublie` → `resetPasswordForEmail`).
- Les liens des emails d'invitation et de réinitialisation utilisent `token_hash` (modèles d'email modifiés dans Supabase, voir `docs/operations.md`) et sont vérifiés dans le navigateur avec `verifyOtp`. Raisons : une invitation ne peut pas utiliser PKCE (elle part du serveur, pas du navigateur de l'invité), et un lien vérifié par la page n'est pas « grillé » par les antivirus de messagerie qui ouvrent les liens.
- En production, les emails passent par un **SMTP personnalisé** (Resend, Brevo…) : le service d'email intégré de Supabase est réservé aux tests (2 emails par heure, uniquement vers les membres de l'équipe du projet).
- Les données propres à l'application sur les personnes (nom, téléphone, statut, agence…) iront dans une table `public.profiles` liée à `auth.users`, alimentée par un trigger, avec RLS. Les rôles restent dans `public.user_roles` (ADR 0004).

## Alternatives envisagées
- **Inscription publique ouverte** : simple, mais n'importe qui peut créer un compte et accéder aux fonctions « membre ». Reste possible en option (réglage Supabase), documentée dans `docs/operations.md`.
- **Inscription + validation par un administrateur** : utile pour une application ouverte à des partenaires. À construire au cas par cas sur Supabase Auth (`signUp` dans le navigateur + colonne `profiles.status`), jamais avec un système parallèle.
- **Système de comptes maison** : c'est ce qu'on veut éviter ; aucun avantage face à Supabase Auth, beaucoup de risques.
- **Connexion par lien magique uniquement (sans mot de passe)** : agréable, mais dépend entièrement de la délivrabilité des emails et déroute certains utilisateurs. Peut s'ajouter plus tard.

## Conséquences
- Chaque application doit configurer Supabase Auth à la main : URL du site, URL de redirection autorisées, inscription publique désactivée, modèles d'email « Invite user » et « Reset password », SMTP en production (skill `new-app`, `docs/operations.md`).
- Nouvelle variable `NUXT_PUBLIC_SITE_URL` : les liens des emails pointent dessus. Une valeur fausse en production donne des liens cassés.
- La clé secrète Supabase est maintenant utilisée par une route d'API (gestion des comptes), en plus des tâches planifiées. Elle reste côté serveur et n'est utilisée qu'après la vérification de permission ; les rôles, eux, sont toujours écrits avec la session de l'administrateur, donc contrôlés par la RLS.
- Le premier administrateur se nomme toujours en SQL (ADR 0004) ; les suivants depuis `/admin/utilisateurs`.
- Les applications existantes reçoivent la règle, le skill et cet ADR par « mets à jour le harness ». Les pages, routes et la migration sont du code métier : elles doivent être demandées comme une fonctionnalité.
