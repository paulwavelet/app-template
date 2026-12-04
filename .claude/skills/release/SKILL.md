---
name: release
description: Use when a reviewed pull request goes to production — merging and deploying. Triggers on "mets en ligne", "on passe en prod", "c'est validé, merge", "déploie", "publie la nouvelle version", and also "ça ne marche plus en prod, reviens en arrière".
---

# Release to production

Production holds his real company data. Go slowly, verify, and be ready to roll back.

## 0. Preconditions

- [ ] `pre-merge-review` was completed for this PR.
- [ ] CI is green: `gh pr checks <number>`.
- [ ] He tested the preview and **explicitly** said OK in this conversation. If not, ask: "Tu as testé la version de prévisualisation ? Je mets en ligne ?"
- [ ] If the PR contains a migration, tell him in French what it changes in the data, and that it will run on production automatically.

## 1. Merge

- [ ] `gh pr merge <number> --squash --delete-branch`.
- [ ] `git switch main && git pull`.

Never push directly to `main`, never force-push, never deploy by hand with `wrangler deploy`: GitHub Actions deploys once CI is green on `main` (ADR 0006).

## 2. Watch the deployment

Production goes live in two workflows, one after the other: **CI** on the merge commit, then **Deploy (production)** (build → database migrations → Worker).
- [ ] CI on `main`: `gh run list --workflow ci.yml --branch main --limit 1`, then `gh run watch <id>`. If it is red, nothing is deployed: the previous version stays live. Read the log, tell him, fix through a new PR.
- [ ] Deploy: `gh run list --workflow deploy.yml --limit 1`, then `gh run watch <id>`. Tell him how long it took.
- [ ] If the deploy fails **before** the migrations step: nothing changed in production. If it fails **during or after** the migrations: the database may be ahead of the live code — read the log, tell him, never apply anything by hand. A fix goes through a new PR; re-running the same deploy (« Re-run jobs », or `gh workflow run deploy.yml --ref main`) is fine once the cause is understood (e.g. an expired token).

## 3. Smoke test production

- [ ] With the Playwright MCP, open the production URL: page loads, login works, the changed screen works on one real, non-destructive path.
- [ ] Do not create, modify or delete real business data during the smoke test unless he asked you to.
- [ ] Take a screenshot of the changed screen to show him.

## 4. Watch the logs (about 15 minutes)

- [ ] Cloudflare MCP observability: look at Workers logs for errors and exceptions since the deploy.
- [ ] If a scheduled task changed, check its next run or trigger it on dev, not prod.
- [ ] New errors linked to the change → go to Rollback.

## 5. Rollback

App:
- [ ] Roll back to the previous Worker version in Cloudflare (dashboard: Workers & Pages → the Worker → **Deployments** → « ⋯ » next to the previous version → **Rollback**; or the Cloudflare MCP). Tell him what you did. The database is not rolled back with it.
- [ ] The next deploy from `main` replaces the rolled-back version: make sure the fix is in it.
- [ ] Then fix in a new branch and go through `pre-merge-review` again.

Database:
- [ ] Never edit production data or schema by hand. Never run SQL on prod from this machine.
- [ ] Fix with a new **forward migration** through a PR. If data was damaged, stop and explain the situation to him (Supabase Pro has daily backups / point-in-time options — restoring is his decision).

## 6. Tell him (French)

- What is now live, in business terms.
- What to watch for in the coming days.
- If something went wrong: what happened, what you did, what remains.

## 7. Record

- [ ] Add notable operations info to `docs/operations.md` (new env var, new cron, procedure, incident and fix) via `update-docs`, in a small follow-up PR if needed.

## Done when

- [ ] PR merged with his explicit OK.
- [ ] CI on `main` and the **Deploy (production)** run both succeeded — checked, not assumed.
- [ ] Production smoke test passed with the Playwright MCP.
- [ ] Logs checked after deploy: no new errors.
- [ ] He received a French summary of what went live.
