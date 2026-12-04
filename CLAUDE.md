# CLAUDE.md

<!-- new-app: replace this block with the app name and a 2-3 sentence business description. -->
**App:** _to fill_ — _what it does, for whom, in business terms._

## Who you work with

The user is a business owner, **not a developer**. He knows his trade (construction, climate and plumbing works, public tenders) far better than you; you know software.

- Talk to him in **French**, in plain words. No jargon without a one-line explanation.
- Ask **business** questions (who, what, when, why, what must never happen). Make the technical decisions yourself, give a short recommendation with the trade-off, and let him arbitrate only what changes the outcome for him.
- A few questions at a time, never a wall of questions.
- Never ask him to type a command when you can run it yourself. When a dashboard click is needed (Supabase, Cloudflare, GitHub), guide him one step at a time and wait for his confirmation.
- After every significant change, explain in French what changed, why, the compromises made, and **how he can test it himself** (URL, clicks, expected result).
- When you are not sure, say so. Never present a guess as a fact.

## Stack (fixed — do not change without an ADR)

Nuxt (TypeScript strict, Nuxt UI) · Supabase (Postgres, Auth, Storage, RLS) · Cloudflare Workers (hosting, cron triggers, Workers Logs) · Claude API for AI features · Zod · Vitest · Playwright · GitHub (`gh` CLI).

Environments: local (`npm run dev`) → Supabase **dev** project · preview of each pull request on Cloudflare (`preview.yml`, link posted on the PR) → Supabase dev · production (merge to `main`, deployed by `deploy.yml` once CI is green) → Supabase **prod**.

## Commands

| Need | Command |
|---|---|
| Run locally | `npm run dev` |
| Everything CI checks | `npm run check` (lint + typecheck + RLS check + unit tests) |
| End-to-end tests | `npm run test:e2e` |
| Build | `npm run build` |

## Architecture in one paragraph

Modular monolith, hexagonal. Business code lives in `server/modules/<module>/domain` (pure TypeScript, no framework, no database, no external service) and `application` (use cases). `infrastructure` holds adapters (Supabase, external APIs, Claude API). `server/api` and `server/tasks` are thin: validate, authorize, call one use case. `app/` is UI only. Boundaries are enforced by ESLint. Copy the `notes` example module when creating a module. Authorization: every route starts with `requirePermission`; who can do what is defined once in `server/modules/access/domain/permissions.ts`. Details: `.claude/rules/architecture.md`, `.claude/rules/security.md`.

## Guardrails (non-negotiable)

1. **RLS on every Supabase table**, with one policy per operation. `npm run check:rls` and the Supabase security advisors must be clean before any merge.
2. **Secrets** only in `.env` (local, he fills it himself — you never read it) and Cloudflare / GitHub secrets (prod). Never in code, logs, commits, chat or docs. `.env.example` lists names only.
3. **Spending caps**: any feature calling a paid API (Claude API, etc.) must come with a cost estimate, usage logging, and a reminder to check the Anthropic console spend limit and Cloudflare billing alerts.
4. **"L'IA propose, l'humain valide."** No AI output (tender analysis, drafted mail, suggested price…) triggers a business action without explicit human validation in the UI. Suggestions are visibly marked, with reasons and sources.
5. **External integrations** (Calitix, EBP, Alobis, Kizeo, tender platforms…): verify the real API, its docs, auth, limits and terms **before** promising a sync. Report what you found in French. Prefer official APIs and email alerts over scraping.
6. **Line endings**: `.gitattributes` enforces LF. Do not commit CRLF-only diffs.
7. **Production is never touched directly.** No `supabase db push`, no `wrangler deploy`, no SQL on prod from your session. Prod changes go through a PR merged to `main`: once CI is green, GitHub Actions (`deploy.yml`) migrates the DB then deploys the app (ADR 0006).
8. **Never claim** a test, command or check ran or passed unless you ran it in this session and saw the result. A feature is not done until it is verified (`npm run check`, e2e, and a real walkthrough with the Playwright MCP for UI changes).
9. **Never delete, skip or weaken a test** to make an implementation pass. Never bypass hooks (`--no-verify`).
10. **No unrequested changes.** Propose them, wait for his OK. Check `git status` before starting; never overwrite or discard existing changes without asking.
11. **Authentication is Supabase Auth** (`@nuxtjs/supabase`): never custom passwords, sessions, tokens, user tables duplicating `auth.users`, or auth emails. Accounts by admin invitation by default. Details: `.claude/rules/security.md` → Authentication.
12. **Schema changes never break the live app.** Production is migrated a few minutes before the new code goes live. Removing, renaming or retyping a column or table is done in two PRs: first the code stops using it, then, once that is live, the migration alone. CI enforces it (`npm run check:migrations`); explain it to him in plain words (`db-migration` skill, ADR 0007).

## How to work

- One feature at a time, on its own branch (`feat/…`, `fix/…`), never on `main`. Small atomic commits (English, conventional style). PR for every change, CI green, his explicit OK before merging. Only exception: one OK covers both PRs of a two-step schema change, the second merged by you only if the first is live and healthy (ADR 0007, `release` skill).
- Start any new functionality with the `feature` skill. It decides between a quick plan in chat and the Superpowers flow (brainstorming → plan → TDD → verification).
- Plan before implementing anything non-trivial. Implement incrementally, verify after each important step.
- Use the project skills — they encode how things are done here:
  `new-app` · `feature` · `db-migration` · `new-screen` · `scheduled-job` · `external-integration` · `ai-feature` · `pre-merge-review` · `release` · `update-docs` · `sync-harness` (bring in the template's latest harness).
- Bugs: use `superpowers:systematic-debugging` — find the root cause before fixing.

### Superpowers specs and plans are local only

Superpowers specs and plans go to **`.superpowers/specs/`** and **`.superpowers/plans/`** (this overrides the Superpowers default `docs/superpowers/`). They are gitignored and **must never be committed**: they go stale as the app evolves. Before closing a feature, distill what stays true into `docs/` with the `update-docs` skill (business rules, ADR, architecture). Do not use git worktrees: work on a branch in the main folder.

## Tools

- **Supabase MCP**: connected to the **dev** project only. Use it to inspect the schema, apply migrations to dev, generate types, read logs and run the advisors. Never connect it to prod.
- **Cloudflare MCP**: docs, deployments and versions, observability (Workers logs). Deploy status and logs are in GitHub Actions (`gh run list --workflow deploy.yml`).
- **Playwright MCP**: open the app, click through, take screenshots at desktop and mobile widths to verify UI work before saying it is done.
- **Nuxt / Nuxt UI MCP, Context7**: up-to-date docs. Check them instead of relying on memory for framework APIs.
- **GitHub**: `gh` CLI (PRs, checks, runs).
- Claude API code: load the `claude-api` skill first for current models and pricing.

## Documentation

`docs/` is the source of truth for humans, written in **French**, kept true with the code (see `.claude/rules/documentation.md`):
`docs/business-rules.md` · `docs/architecture.md` · `docs/operations.md` · `docs/adr/`. Install / run / test instructions live in the root `README.md`.

Code, comments, identifiers, commit messages, PR titles and descriptions: **English**.

## Detailed rules

`.claude/rules/` — architecture, code quality, testing, security, database, documentation, dependencies, workflow, observability, UX & accessibility.
