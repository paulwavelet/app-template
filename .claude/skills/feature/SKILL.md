---
name: feature
description: Use when the user asks for any new functionality or a change of behaviour in the app, small or large. Triggers on "ajoute", "je voudrais que", "il faudrait pouvoir", "nouvelle fonctionnalité", "crée un module", "on peut faire en sorte que", "change le fonctionnement de".
---

# Feature workflow

The entry point for every functional change. The user knows the business, not the code. You own the technical decisions; he owns the business decisions.

## 1. Frame the need (French, business words)
Ask at most 2–3 questions per message, only what you cannot infer. Cover:
- **Qui** utilise la fonctionnalité (rôle : direction, conducteur de travaux, chargé d'AO…) ?
- **Quoi** : ce qu'il doit pouvoir faire, en une phrase.
- **Pourquoi** : le problème métier résolu.
- **Exemple concret** avec de vraies données (un chantier, un appel d'offres réel).
- **Qui a le droit de faire quoi** : quels rôles voient, créent, modifient, suppriment ? Un rôle nouveau (ex. « conducteur de travaux ») ? Default answer if he has no opinion: least privilege, admins manage.
- **Ce qui ne doit pas arriver** (erreurs, accès interdits, cas limites).
Reformulate the need in 3–5 lines and get his "oui" before planning.

## 2. Size it
- **Small** (one screen or one rule, < ~1h, no new table or one simple column): write a short plan in the chat (5–10 bullets: files touched, tests, how he will test). Wait for his OK.
- **Complex** (new module, new table(s), external API, AI, scheduled job, permissions): use `superpowers:brainstorming`, then `superpowers:writing-plans`.
  - Save specs to `.superpowers/specs/` and plans to `.superpowers/plans/` — never `docs/superpowers/`, never committed (gitignored).
  - During brainstorming, ask him business questions only; decide technical options yourself and state them with a one-line reason.
- Unsure? Treat it as complex.
- **Something disappears from the database** (a column or table removed, renamed or retyped): plan **two PRs** from the start, see `db-migration` → « Remove or rename in two steps ». Tell him in the plan, in plain words, and ask for one OK covering both.

## 3. Branch
- `git status` must be clean; pull `main`; create `feat/<short-slug>` in the main checkout (no worktrees).

## 4. Implement, layer by layer
Follow the architecture in `CLAUDE.md` and copy the `notes` module patterns:
1. **Domain** (`server/modules/<module>/domain`): entities, value objects, rules, ports. Pure TypeScript. TDD: write the failing Vitest test first (`superpowers:test-driven-development`), including edge cases and error cases.
2. **Application** (`…/application`): one use case per action (command or query), depending on ports only. Test with in-memory adapters.
3. **Infrastructure** (`…/infrastructure`): Supabase repositories, external API clients, Claude API adapter. Validate every external response with Zod.
4. **Database**: any schema change goes through the `db-migration` skill.
5. **Permissions**: add the new business permissions (`<area>:<action>`) and any new role to `server/modules/access/domain/permissions.ts` (+ a migration adding the role to `public.app_role`), with unit tests. Write the "who can do what" in `docs/business-rules.md`.
6. **API** (`server/api`): thin route — `requirePermission(event, '<area>:<action>')` first, Zod validation of input, one use case call, mapped errors via the central handler.
7. **UI**: through the `new-screen` skill.
8. **Scheduled work**: through the `scheduled-job` skill.
Commit after each green step (atomic, English message). Do not add unrequested features; if you see something worth doing, propose it, don't do it.

## 5. Verify for real
- `npm run check` (lint, typecheck, unit tests, check:rls) — read the output.
- `npm run test:e2e` for the main path.
- Walk through the feature with Playwright MCP like the user would: happy path + one error case + empty state; take screenshots at desktop and 375px.
- If anything fails: `superpowers:systematic-debugging`. Never delete, skip or weaken a test to get green.

## 6. Docs and review
- `update-docs` skill: business rules, architecture, ADR if a structural decision was made.
- `pre-merge-review` skill, then push and `gh pr create` (English title/description explaining the why).

## 7. Hand over (French, plain words)
- What changed for the users (not the files).
- The trade-offs you made and why.
- How to test it on the **preview URL** of the branch: 3–5 numbered steps.
- What is left or deliberately out of scope.
He merges after testing. Never merge for him unless he explicitly asks.

## Done when
- [ ] He validated the reformulated need (and the plan for complex work).
- [ ] `npm run check` and `npm run test:e2e` pass — run in this session, output read.
- [ ] Playwright MCP walkthrough done, screenshots desktop + mobile.
- [ ] Docs updated; nothing from `.superpowers/` staged (`git status` checked).
- [ ] PR open with green CI (`gh pr checks`).
- [ ] French hand-over message sent with preview test steps.
