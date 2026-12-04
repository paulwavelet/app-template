---
name: new-app
description: Use when starting a brand-new application from this template repository, when the project still has template placeholders (app name, Supabase project_ref, Cloudflare setup), to resume an unfinished setup, or when the user wants to create another app while inside an existing one. Triggers on "nouvelle app", "démarre une nouvelle app", "crée une nouvelle app", "je veux une autre app", "je démarre une nouvelle application", "initialise le projet", "configure le projet", "on reprend la mise en place", "premier déploiement", "mets l'app en ligne pour la première fois".
---

# New app setup wizard

Guide him from a fresh copy of the template to an app running locally, then online. It is a conversation, not a script: he answers business questions, you do the technical work, and every dashboard action is a numbered list of clicks.

## How to run the wizard
- French, plain words. **One step at a time**, never two dashboard steps in one message.
- Start every message with where we are: `Étape 3/9 · Base de données de dev`.
- Dashboard steps: numbered clicks, then STOP and wait for "c'est fait". If he is stuck, ask for a screenshot.
- Secrets: he pastes them himself into `.env` or a dashboard. Never ask for a secret in the chat, never read `.env`. Non-secret identifiers (project ref, URLs, emails) are fine in the chat.
- Setup spans several sessions. Progress lives in `docs/operations.md`, section `## Mise en place` (a checklist, committed). On every start: read it, tell him what is done and what comes next, resume there.
- Steps 6–9 (production) can wait: offer to stop after step 5 and come back "quand tu seras prêt à mettre en ligne".

## Step 0 · Where are we? (decide before touching anything)
A Code session works inside **one folder**. Find out which case applies:

| Case | How to tell | What to do |
|---|---|---|
| **A. Fresh copy of the template** | `gh repo view --json name` is not `app-template`, the `CLAUDE.md` app block still says `_to fill_`, and step 1 of `## Mise en place` is not ticked | Continue with the wizard below. |
| **B. Setup in progress** | Some `## Mise en place` boxes ticked, not all, and he wants to continue this app | Resume at the first unticked step. |
| **C. He wants a NEW app but this folder is another app** (setup started or finished) **or the template itself** | The app block is filled / boxes ticked / repo is `app-template`, and he says "nouvelle app", "une autre app"… | **Never modify this repo.** Create the new repo next to it (below), then stop. |

If unsure between B and C, ask: « Tu veux continuer la mise en place de <nom de l'app actuelle>, ou créer une toute nouvelle app ? »

### Case C · Create the new repo next to the current one
1. Ask the new app's name; derive the slug (`carnet-chantiers`).
2. Template and owner: read `templateRepo` in `.claude/template.json` (`<org>/app-template`); in the template itself, use its own `owner/name`. If empty, ask which GitHub organisation holds his template.
3. Check the name is free: `gh repo view <org>/<slug>` must fail.
4. Tell him what you will do and get his OK, then:
   ```bash
   gh repo create <org>/<slug> --private --template <org>/app-template
   cd "$(dirname "$(git rev-parse --show-toplevel)")"   # the folder holding his apps, e.g. C:\Dev
   gh repo clone <org>/<slug>                           # retry after a few seconds if GitHub is still generating it
   ```
5. Verify: `<parent>/<slug>/CLAUDE.md` exists and `git -C <parent>/<slug> log --oneline -1` works. Nothing changed in the current repo (`git status`).
6. Tell him, in French: the new app is in `C:\Dev\<slug>`; open that folder in the Code tab (new session), then say « démarre une nouvelle app » — the wizard starts at step 1 there. Stop here: this session cannot work in the other folder.

## Starting the wizard (cases A and B)
- `git status` clean, on `main`, `node -v` ≥ `.nvmrc`, `npm install` succeeds.
- Create (or switch to) `chore/bootstrap`. The `## Mise en place` checklist in `docs/operations.md` tracks steps 1–9 (re-create it if missing). Commit after each step.

## Step 1 · Cadrage (interview, 3 short rounds max)
Ask a few questions per message, offer examples, accept "je ne sais pas encore":
1. **L'app** : son nom ; en une ou deux phrases, à quoi elle sert et quel problème elle règle.
2. **Les utilisateurs** : qui va s'en servir (métiers, pas des noms), combien de personnes, sur ordinateur, sur téléphone au chantier, ou les deux.
3. **Les rôles** : pour chaque type d'utilisateur, ce qu'il doit pouvoir faire et ce qu'il ne doit **pas** pouvoir faire. Qui administre (gère les comptes et les droits) ?
4. **Les données principales** : les « objets » de l'app (chantiers, appels d'offres, fournisseurs…) en une ligne chacun.
5. **Les connexions prévues** : outils externes (BOAMP, Kizeo, EBP…), tâches automatiques (« chaque matin… »), usage de l'IA. Only listed here, built later.
6. **Comment on obtient un compte** (explain the three options in one line each, recommend the first):
   - **Sur invitation d'un administrateur** (recommandé pour un outil d'entreprise) : personne ne s'inscrit seul, l'admin invite par email depuis la page « Utilisateurs ». Built in the template.
   - **Inscription libre** : n'importe qui peut créer un compte (rare pour un outil interne). Supabase setting + a sign-up page.
   - **Inscription + validation par un admin** : la personne s'inscrit, l'admin valide avant qu'elle accède à quoi que ce soit. Built later as a feature, on Supabase Auth (`signUp` + `profiles.status`), never a custom account system.

Then write back a **fiche projet** (10–15 lines) and get his "oui". Write it to:
- `CLAUDE.md` app block (name + 2–3 sentence business description, replacing the `_to fill_` line);
- `README.md` title and intro;
- `docs/business-rules.md` (users, roles, how accounts are created, in plain words; remove the `notes` example section);
- `docs/architecture.md` (planned modules and external services, marked "prévu").

## Step 2 · Rename
- Slug in kebab-case from the name (`carnet-chantiers`). Update `package.json` `name`, `wrangler.jsonc` `name`, `supabase/config.jsonc` `project_id`, `nuxt.config.ts` app title if present.
- `.claude/template.json`: `templateRepo` (`<his-org>/app-template`; ask if unsure) and `syncedCommit` = first column of `git ls-remote https://github.com/<templateRepo>.git main`. `sync-harness` relies on it.
- `grep -rn "app-template\|TODO(new-app)" --exclude-dir=node_modules .` returns nothing relevant.

## Step 3 · Supabase DEV
- Clicks: supabase.com → New project → organisation for dev (free plan), name `<slug>-dev`, region **West EU (Paris)**, DB password generated and saved in his password manager.
- He pastes the **Project ref** (URL `…/project/<ref>`). Replace `REPLACE_WITH_DEV_PROJECT_REF` in `.mcp.json`. Ask him to restart the Code session and approve the Supabase MCP; after the restart, resume from `## Mise en place`.
- Verify `list_tables` answers. Apply every migration of `supabase/migrations/` with `apply_migration`, in filename order. Run `get_advisors` (security, performance) and report. Regenerate types (`generate_typescript_types`) into `app/types/database.types.ts`.
- **Then, in a separate message, authentication settings** (Supabase Auth sends the emails; these settings are not in the code). Numbered clicks, values from `docs/operations.md` → « Réglages Supabase », items 1–4:
  1. Authentication → URL Configuration: Site URL `http://localhost:3000`; Redirect URLs `http://localhost:3000/**`.
  2. Authentication → Sign In / Providers → Email: « Confirm email » on, minimum password length 8.
  3. Invitation mode (step 1 answer): turn **off** « Allow new users to sign up ». Public sign-up modes: leave it on.
  4. Authentication → Emails → Templates: in « Invite user » and « Reset password », replace the link with the one given in `docs/operations.md` (copy it for him; he pastes it). Offer to write the French wording of both emails.
- Tell him: on this dev project, Supabase's built-in email service only sends to the members of his Supabase team, about 2 emails per hour. Enough to test with his own address; real emails come with step 8.

## Step 4 · Local keys (`.env`)
- `cp .env.example .env` (never open it afterwards). Tell him which value goes where, one line each:
  - `NUXT_PUBLIC_SUPABASE_URL`: Supabase → Project Settings → Data API → Project URL.
  - `NUXT_PUBLIC_SUPABASE_KEY`: Project Settings → API Keys → **publishable** key.
  - `NUXT_SUPABASE_SECRET_KEY`: same page → **secret** key (server only, never shared).
  - `NUXT_ANTHROPIC_API_KEY`: leave empty unless the app uses AI now (step 6).
- `git check-ignore .env` must print `.env`.
- `NUXT_PUBLIC_SITE_URL` stays `http://localhost:3000` locally.
- `npm run dev`, open http://localhost:3000 with the Playwright MCP, screenshot. Ask him to open it too (the login page loads; his account comes at step 5).

## Step 5 · Roles and first admin
- From the step 1 roles, propose role slugs (`direction`, `conducteur_travaux`, `charge_appels_offres`…) and a permission matrix in a table (`<area>:<action>` → roles). Keep `admin`; keep `member` only if a "basic user" exists. Get his "oui".
- New migration (`db-migration` skill): `alter type public.app_role add value '<role>';` per role. Update `ROLES` and `PERMISSIONS` in `server/modules/access/domain/permissions.ts` (remove the `notes:*` example permissions only when the `notes` module is removed) and their unit tests. Describe each role in `docs/business-rules.md`.
- Apply the migration to DEV. Add each new role's French name to `ROLE_LABELS` in `app/composables/useUsers.ts`.
- **His account** (public sign-up is off): clicks Supabase → Authentication → Users → Add user → **Create new user**, his email, a password he keeps, « Auto Confirm User » ticked. Wait for "c'est fait".
- Make **him** admin on DEV: `execute_sql` with the insert from `docs/operations.md` → « Créer le premier compte et nommer le premier administrateur », using his email. He signs in on `/login`: the « Utilisateurs » link shows.
- Let him try, and say what to expect: « Mot de passe oublié ? » with his email → email received → `/nouveau-mot-de-passe` → new password works. Inviting a colleague works only for members of his Supabase team until SMTP is set (step 8).
- `npm run check` passes. Offer to remove the `notes` example now or when the first real module exists.

## Step 6 · Anthropic console (only if the app uses AI, else mark "plus tard")
- Clicks: console.anthropic.com → Billing → monthly spend limit (propose 20–50 $) + email alert; API keys `<slug>-dev` (into his `.env`) and `<slug>-prod` (kept for step 7).

## Step 7 · Cloudflare (first time online)
Explain first (ADR 0006): Cloudflare **hosts** the app; **GitHub Actions puts it online** (`deploy.yml`, after CI is green on `main`) and builds one preview per pull request (`preview.yml`). The Worker is created by the first deploy (step 9). **Never** connect the GitHub repo in Cloudflare (« Import a repository », Workers Builds): it would deploy without waiting for CI, and its previews would use production settings.
- Clicks: dash.cloudflare.com → **Workers & Pages**. If asked, choose the account's `workers.dev` subdomain (e.g. the company name): the app will live at `https://<worker>.<subdomain>.workers.dev`. Note the subdomain in `docs/operations.md`.
- **Account ID**: Workers & Pages → **Account Details** (right column) → copy **Account ID** (an identifier, not a secret: fine in the chat).
- **API token** (an account token, so it keeps working if he leaves the account): **Manage Account → Account API Tokens → Create Token** → template **Edit Cloudflare Workers** → **Use template** → Account Resources: *Include* + his account; Zone Resources: *All zones from an account* + his account → **Continue to summary** → **Create Token**. Name it `<slug>-github`. Cloudflare shows it **once**: he copies it straight into GitHub (next click), never into the chat.
- GitHub → repo → **Settings → Secrets and variables → Actions → Secrets → New repository secret**: `CLOUDFLARE_API_TOKEN` (the token), `CLOUDFLARE_ACCOUNT_ID`.
- Billing notifications on (Manage Account → Notifications), and tell him the Workers Free plan is fine until real data (then Workers Paid, 5 $/month).

## Step 8 · Supabase PROD + CI
- Project `<slug>-prod`, EU region, **Pro plan** once real data arrives (explain: daily backups, never paused, about 25 $/month).
- GitHub → Settings → **Environments** → **New environment** `production`. Add the secrets listed at the top of `.github/workflows/deploy.yml` (Environment secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROD_PROJECT_REF`, `SUPABASE_PROD_DB_PASSWORD`) and its **Environment variables** `NUXT_PUBLIC_SUPABASE_URL` and `NUXT_PUBLIC_SUPABASE_KEY` (PROD project URL and **publishable** key: public by design). He pastes the values.
- Previews (recommended): environment `preview` with the same two variables, **DEV** values; optionally the secret `NUXT_SUPABASE_SECRET_KEY` (DEV secret key: needed only to test invitations and scheduled tasks on a preview). Recommended secrets `SUPABASE_ACCESS_TOKEN` (his Supabase access token: Account → Access Tokens, name `<slug>-previews`) and `SUPABASE_DEV_PROJECT_REF`: each preview then applies its new migrations to the DEV project (ADR 0007). One DEV project is shared by everyone who opens PRs: decide which one with him. No Supabase change needed: on a preview, email links point to `NUXT_PUBLIC_SITE_URL` (`http://localhost:3000` by default), so invitations and password resets are tested locally.
- **Authentication settings on PROD**, same four clicks as step 3 with the production address (Site URL and Redirect URLs).
- **Emails (separate message), before any real user is invited.** Explain: Supabase's built-in email service is for testing only (only his team, about 2 emails/hour, no guarantee — check the current limits on supabase.com « Custom SMTP » with WebFetch and say what you found). Real emails need a sending service:
  1. Propose a provider with a free tier (Resend or Brevo); he creates the account and adds his company domain (SPF/DKIM DNS records: guide him, or ask who manages his domain).
  2. Supabase PROD → Authentication → Emails → SMTP Settings: enable custom SMTP, sender `no-reply@<his domain>`, sender name = app name, host/port/user/password from the provider (he pastes the password himself).
  3. Test: « Mot de passe oublié ? » on the production URL with his address after step 9; the email arrives from his domain, not in spam.
- Write in `docs/operations.md` which provider sends the emails and who owns the account (never the password).

## Step 9 · First deploy
- PR from `chore/bootstrap`, CI green (`gh pr checks --watch`), preview URL (PR comment from the **Preview** workflow) checked with Playwright MCP. He merges (explain the button). Watch CI on `main`, then the **Deploy (production)** run (`gh run watch`): build, migrations, Worker.
- Runtime settings of the new Worker (it exists now): Cloudflare → Workers & Pages → `<worker>` → **Settings → Variables and Secrets → Add**: `NUXT_PUBLIC_SITE_URL` (type *Text*, the production address), `NUXT_SUPABASE_SECRET_KEY` and `NUXT_ANTHROPIC_API_KEY` (type *Secret*, **PROD** values) → **Deploy**. They are kept by every later deploy (`keep_vars`). Update `NUXT_PUBLIC_SITE_URL` if the domain changes.
- On PROD: he creates his account in the Supabase PROD dashboard (Authentication → Users → Add user → Create new user, Auto Confirm), then names himself admin **himself** (SQL editor, query from `docs/operations.md`); Claude never runs SQL on prod. He signs in on the production URL, then invites a first colleague from « Utilisateurs » and checks the email arrives. Screenshot of the prod app.
- Fill `docs/operations.md`: URLs, project refs (not secrets), where each secret lives, who owns which account. Tick the last `## Mise en place` box.

## Done when
- [ ] Fiche projet validated and written to CLAUDE.md, README, docs.
- [ ] Account creation mode chosen (invitation by default) and written in `docs/business-rules.md`.
- [ ] Roles and permission matrix validated, migration applied on DEV, he is admin on DEV.
- [ ] Supabase Auth configured on DEV (and PROD when online): URLs, sign-up setting, invite and reset email templates; custom SMTP on PROD.
- [ ] `npm run check` passes; local app loads (screenshot) — run in this session.
- [ ] (When online) PR CI green, preview and production URLs work, **Deploy (production)** green after CI, he is admin on PROD, spend limit and billing alerts set.
- [ ] No template placeholder left; `## Mise en place` checklist up to date.
