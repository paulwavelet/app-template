# 0003 — Les specs et plans Superpowers ne sont pas versionnés

- **Date** : 2026-12-01
- **Statut** : acceptée

## Contexte
Superpowers produit une spec et un plan d'implémentation pour chaque fonctionnalité complexe. Ces documents décrivent l'état du code au moment où ils sont écrits et deviennent faux dès que l'application évolue. Versionnés, ils induisent en erreur les sessions suivantes de Claude.

## Décision
Les specs et plans vont dans `.superpowers/` (ignoré par git) et ne sont jamais commités. Ce qui reste vrai durablement est reporté dans `docs/` à la fin de la fonctionnalité : règles métier, architecture, ADR. Le blocage est assuré par `.gitignore`, par une règle dans `CLAUDE.md` et par un hook qui refuse de les ajouter à git.

## Alternatives envisagées
- **Les commiter dans `docs/superpowers/`** (comportement par défaut de Superpowers) : traçabilité, mais documentation qui se périme sans que personne ne la corrige.

## Conséquences
- `docs/` reste la seule source de vérité, maintenue à jour.
- Une spec perdue (PC changé) n'est pas grave : elle n'était utile que pendant le développement.
