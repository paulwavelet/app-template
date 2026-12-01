# Règles métier

> Les règles et invariants que l'application doit toujours respecter, écrits pour un humain.
> Une règle = un titre, une explication, un exemple concret, et où elle est appliquée dans le code.
> Mis à jour dans la même PR que le code (skill `update-docs`).

## Comptes

### Un compte se crée sur invitation
- **Règle** : personne ne peut créer son compte seul. Un administrateur invite la personne par email depuis la page « Utilisateurs », en choisissant son rôle. Elle reçoit un email et choisit son mot de passe.
- **Exemple** : l'administrateur invite `marie.durand@entreprise.fr` comme membre ; Marie clique sur le lien reçu, choisit son mot de passe, puis arrive dans l'application. Inviter une adresse qui a déjà un compte est refusé (« Un compte existe déjà pour cette adresse email »).
- **Appliquée dans** : réglage Supabase « Allow new users to sign up » désactivé, `server/modules/access/application/invite-user.ts`.

### Le lien reçu par email ne sert qu'une fois
- **Règle** : les liens d'invitation et de mot de passe oublié sont à usage unique et expirent. Un lien expiré affiche « Lien invalide ou expiré » et propose d'en demander un nouveau.
- **Appliquée dans** : Supabase Auth, page `/nouveau-mot-de-passe`.

### Mot de passe oublié : on ne dit jamais si un compte existe
- **Règle** : après une demande de mot de passe oublié, le message est le même que l'adresse ait un compte ou non, pour ne pas révéler qui utilise l'application.
- **Appliquée dans** : page `/mot-de-passe-oublie`.

### Un mot de passe fait au moins 8 caractères
- **Appliquée dans** : page `/nouveau-mot-de-passe` et réglage Supabase (longueur minimale).

## Rôles et droits

Chaque utilisateur a un ou plusieurs rôles. Un compte nouvellement créé est **membre** ; seul un **administrateur** peut donner ou retirer un rôle, depuis la page « Utilisateurs ».

- On garde toujours **au moins un rôle** par compte (pour couper l'accès à quelqu'un, on supprime son compte dans Supabase).
- On ne peut **pas donner plus de droits que les siens**.
- Un administrateur ne peut **pas se retirer lui-même** le droit de gérer les rôles : un autre administrateur doit le faire. Ainsi, il reste toujours quelqu'un capable de corriger les rôles.
- **Appliquée dans** : `server/modules/access/domain/user-account.ts`, et en base par les règles RLS de `public.user_roles`.

| Rôle | Pour qui |
|---|---|
| `admin` | Gère les comptes et les rôles, voit toutes les données |
| `member` | Utilisateur standard |

Les rôles métier s'ajoutent selon l'application. Exemple pour une entreprise de travaux : `direction` (pilotage, voit tout), `conducteur_travaux` (ses chantiers), `charge_appels_offres` (qualification et chiffrage des appels d'offres).

### Qui a le droit de faire quoi

| Action | admin | member |
|---|:---:|:---:|
| Voir et créer ses propres notes (exemple) | ✓ | ✓ |
| Voir les notes de tout le monde (exemple) | ✓ | |
| Voir les comptes et inviter une personne | ✓ | |
| Gérer les rôles des utilisateurs | ✓ | |

Tout ce qui n'est pas autorisé dans ce tableau est interdit. Ce tableau doit rester identique à `server/modules/access/domain/permissions.ts`.

## Exemple de format (module `notes`, à supprimer)

### Une note a toujours un titre
- **Règle** : impossible d'enregistrer une note sans titre, ou avec un titre de plus de 120 caractères.
- **Exemple** : « Réunion chantier Lyon 3 » est accepté ; un titre vide est refusé avec le message « Le titre est obligatoire ».
- **Appliquée dans** : `server/modules/notes/domain/` (règle) et contrainte `check` en base (filet de sécurité).
