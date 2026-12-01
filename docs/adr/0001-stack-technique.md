# 0001 — Stack technique commune à toutes les applications

- **Date** : 2026-12-01
- **Statut** : acceptée

## Contexte
Les applications sont construites par un non-développeur avec Claude Code, sur un PC Windows. Il faut une stack unique, que Claude maîtrise bien, qui tourne localement sans installation lourde, se déploie par un simple merge et sait exécuter des tâches automatiques (collecte et analyse d'appels d'offres).

## Décision
Nuxt (TypeScript, Nuxt UI) + Supabase (Postgres, Auth, Storage) + Cloudflare Workers (hébergement, crons, logs) + API Claude. Un repo par application, créé depuis le repo modèle.
- Base de données de dev = un projet Supabase en ligne (pas de Supabase local, qui demande Docker sur Windows).
- Tâches planifiées = Cron Triggers Cloudflare dans le même projet. GitHub Actions seulement pour des jobs lourds exceptionnels.
- Appels d'offres = API ouvertes (BOAMP, TED) et alertes email des plateformes lues par un Email Worker. Pas de scraping par défaut.
- Plans gratuits en dev ; Supabase Pro et Workers Paid dès que l'application contient de vraies données.

## Alternatives envisagées
- **Next.js + Supabase + Vercel** : Claude y est très à l'aise, mais l'offre gratuite de Vercel interdit l'usage commercial et ses crons sont limités.
- **Cloudflare seul (D1 + R2)** : moins cher, mais authentification à construire et pas d'interface pour consulter les données.
- **Laravel + Filament** : excellent pour du back-office, mais PHP sur Windows et hébergement plus lourd.
- **Lovable / Bolt** : rapide pour un prototype, incompatible avec un harness Claude sur mesure.

## Conséquences
- Le runtime Cloudflare n'est pas un Node complet : certaines librairies npm ne fonctionnent pas. Les PDF sont envoyés directement à l'API Claude.
- La sécurité des données repose sur les règles RLS de Supabase : vérification automatique obligatoire.
- Coût estimé en production : environ 60 $/mois (Supabase Pro, Workers Paid, API Claude), hors abonnement Claude.
