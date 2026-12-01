---
name: update-docs
description: Use after any feature, fix, integration, migration or architecture change, and whenever docs may be out of date. Triggers on "mets à jour la doc", "documente ça", "note cette règle", "pourquoi on a fait ce choix ?", "c'est quoi les règles de…", and automatically at the end of a feature before pre-merge-review.
---

# Update docs

`docs/` is the durable truth of the app. Superpowers specs and plans in `.superpowers/` are working notes: they go stale, stay local and are **never committed**. Anything worth keeping from them goes into `docs/`.

Docs are written in **French** (he reads them). Keep them short, factual and true.

## 1. Decide what to update

For the change just made, go through this list and update only what is affected:

| File | Update when |
|---|---|
| `docs/business-rules.md` | A business rule, calculation, threshold, status or invariant was added or changed |
| `docs/architecture.md` | A module, data flow, external service or interaction between components changed |
| `docs/adr/NNNN-title.md` | An important or non-obvious technical decision was made |
| `docs/operations.md` | Env var, secret name, cron, deployment step, procedure or incident |
| `README.md` (root) | Install, run or test instructions changed |

## 2. Business rules (`docs/business-rules.md`)

- One section per module. Each rule: what it says, why, and a concrete example with numbers.
- State invariants explicitly ("un chantier clôturé ne peut plus recevoir de commande").
- Point to where it is implemented (module/use case name), not line numbers.
- Confirm wording with him if the rule came from his explanation.

## 3. Architecture (`docs/architecture.md`)

- List modules and their responsibility in one line each.
- Describe interactions and data flows (who calls whom, which scheduled task does what, which external service is used and how).
- Keep any diagram (Mermaid) in sync or remove it.

## 4. ADR (`docs/adr/`)

Write one when a choice is important, costly to reverse, or surprising (new external service, model choice, data model trade-off, integration by email instead of API…).

- [ ] Copy `docs/adr/template.md` to `docs/adr/NNNN-short-title.md` (next number from `0100`: `0001`–`0099` are reserved for template ADRs synced by `sync-harness`).
- [ ] Sections: Contexte, Décision, Alternatives envisagées, Conséquences.
- [ ] Never rewrite an accepted ADR: supersede it with a new one and mark the old one "Remplacée par NNNN".

## 5. Operations (`docs/operations.md`)

- Env var and secret **names** with purpose and where they are set (local `.env`, Cloudflare secrets, GitHub secrets). Never values.
- Scheduled tasks: schedule, what they do, how to check they ran.
- Procedures: deploy, rollback, migration, incident notes.

## 6. Distill Superpowers notes

If `.superpowers/` contains a spec or plan for this work:
- [ ] Move durable content (decisions, business rules, constraints) into the files above.
- [ ] Leave the spec/plan where it is. Do not `git add` anything under `.superpowers/`.

## 7. Style

- Document the why and the non-obvious. Do not paraphrase the code.
- Delete or correct statements that are no longer true — outdated docs are worse than none.
- Short sentences, plain French, examples over abstractions.

## Done when

- [ ] Every affected file in the table was updated, or you checked it needed nothing.
- [ ] No statement in the touched files contradicts the current code.
- [ ] `git status` shows doc changes staged with the feature, and nothing from `.superpowers/`.
- [ ] You told him in one French sentence what was documented.
