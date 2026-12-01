# Règles métier

> Les règles et invariants que l'application doit toujours respecter, écrits pour un humain.
> Une règle = un titre, une explication, un exemple concret, et où elle est appliquée dans le code.
> Mis à jour dans la même PR que le code (skill `update-docs`).

## Rôles et droits

Chaque utilisateur a un ou plusieurs rôles. Un compte nouvellement créé est **membre** ; seul un **administrateur** peut donner ou retirer un rôle.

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
| Gérer les rôles des utilisateurs | ✓ | |

Tout ce qui n'est pas autorisé dans ce tableau est interdit. Ce tableau doit rester identique à `server/modules/access/domain/permissions.ts`.

## Exemple de format (module `notes`, à supprimer)

### Une note a toujours un titre
- **Règle** : impossible d'enregistrer une note sans titre, ou avec un titre de plus de 120 caractères.
- **Exemple** : « Réunion chantier Lyon 3 » est accepté ; un titre vide est refusé avec le message « Le titre est obligatoire ».
- **Appliquée dans** : `server/modules/notes/domain/` (règle) et contrainte `check` en base (filet de sécurité).
