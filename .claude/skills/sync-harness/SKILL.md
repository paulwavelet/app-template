---
name: sync-harness
description: Use when the app must receive the latest improvements of the template's harness (rules, skills, hooks, CI, harness ADRs). Triggers on "mets à jour le harness", "récupère les nouveautés du modèle", "synchronise avec le template", "Alexandre a amélioré le modèle", "mets à jour les règles de Claude".
---

# Sync the harness from the template

Apps are created with "Use this template": a copy with no git link to the template. This skill brings the template's **harness** changes into this app, never its business code.

The user is not a developer: explain in French, in plain words, what changes for him (new rule, new recipe, stricter check…), not file names.

## What is synced (harness) and what is not

| Synced | Never synced |
|---|---|
| `CLAUDE.md` (except the app block at the top) | `app/`, `server/`, `supabase/`, `tests/` (business code) |
| `.claude/rules/`, `.claude/skills/`, `.claude/hooks/`, `.claude/settings.json` | `.claude/settings.local.json` |
| `.github/` (workflows, dependabot) | `.mcp.json` (holds this app's Supabase project ref): report changes, port by hand |
| `scripts/`, `.gitattributes`, `.gitignore` | `package.json`, `package-lock.json`: report changes, propose them separately |
| `docs/adr/template.md` and template ADRs `0001`–`0099` | App ADRs (`0100` and up), other `docs/` files, `README.md` |

## Steps

### 1. Preconditions
- `git status` clean, on an up-to-date `main`. Create `chore/sync-harness-<yyyy-mm-dd>`.
- Read `.claude/template.json`: `templateRepo` (`<owner>/app-template`) and `syncedCommit` (template commit this app was last synced with).
- If `templateRepo` is missing: ask him which GitHub organisation holds his template, fill it in.

### 2. Fetch the template
```bash
git remote get-url template || git remote add template https://github.com/<templateRepo>.git
git fetch template main
```
`TARGET=$(git rev-parse template/main)`. If `TARGET` equals `syncedCommit`: tell him the harness is already up to date and stop.

### 3. Find the base
- If `syncedCommit` is set: `BASE=syncedCommit`.
- If it is empty (app created before this skill existed): find the template commit closest to the app's harness. For each commit of `git log --format=%H template/main`, count `git diff --stat <commit> HEAD -- .claude/rules .claude/hooks .github scripts` lines; take the smallest. Tell him this is an estimate and that conflicts are more likely this time.

### 4. Show what changed
- `git log --oneline BASE..template/main` and `git diff --stat BASE template/main -- <synced paths>`.
- Summarize for him in French, grouped by impact: new or changed rules, new or changed recipes (skills), new guardrails (hooks, permissions), CI changes, new template ADRs.
- Also list, as information only, template changes **outside** the harness (`git diff --stat BASE template/main -- app server supabase tests package.json .mcp.json`), e.g. "le modèle a aussi amélioré la gestion des rôles". Offer to port a specific one later as a normal feature (`feature` skill); never apply them here.
- Wait for his OK.

### 5. Apply with a 3-way merge
```bash
git diff BASE template/main -- CLAUDE.md .claude/rules .claude/skills .claude/hooks .claude/settings.json .github scripts .gitattributes .gitignore docs/adr/template.md 'docs/adr/00[0-9][0-9]-*' \
  | git apply --3way --index
```
- Conflicts: resolve file by file. App-specific customizations (the app block of `CLAUDE.md`, extra permissions, app-specific rules or skills) win unless the template change is a security fix. Explain each non-obvious resolution to him.
- A synced skill or rule the app had customized: keep the app's intent, merge the template's improvement into it.
- Template ADR numbers `0001`–`0099` are reserved for the template; if an app ADR uses one of them, renumber the app's ADR to `0100+` and fix links.

### 6. Check consistency
- New workflows or scripts may need npm scripts or packages: compare `package.json` scripts with what `.github/workflows/*` and `scripts/` call. Missing ones: propose the exact `package.json` change, explain it, apply only after his OK (dependencies rules apply).
- `.mcp.json` changes upstream: port them by hand, keeping this app's Supabase project ref.
- New template ADRs may come with a « Mise en œuvre dans une application existante » section: config outside the synced paths (`wrangler.jsonc`, `nuxt.config.ts`…) and dashboard steps (Cloudflare, GitHub, Supabase). Port the config changes in this PR (show him the diff), and give him the dashboard steps as numbered clicks, in the order the ADR gives — some must be done **before** the PR is merged.
- Update `.claude/template.json` `syncedCommit` to `TARGET`.

### 7. Verify and ship
- `npm run check`, `npm run build`, `npm run test:e2e` — run them, read the output.
- Commit (`chore: sync harness from template <short TARGET>`), then the `pre-merge-review` skill and a PR whose body lists the template commits brought in.
- Tell him in French what changed for him and that he must restart the Code session so new rules, skills and hooks load.

## Done when
- [ ] He approved the list of harness changes before they were applied.
- [ ] Only synced paths changed (`git diff --stat main` checked); no business code touched.
- [ ] Conflicts resolved and explained; `.claude/template.json` `syncedCommit` updated.
- [ ] `npm run check`, `npm run build`, `npm run test:e2e` pass — run in this session.
- [ ] PR open with green CI; French summary sent.
