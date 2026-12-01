# Documentation and traceability

Docs live in `docs/`, are written in **French**, and are updated in the same PR as the code they describe (use the `update-docs` skill).

| File | Content |
|---|---|
| `README.md` (repo root) | What the app is, prerequisites, install, run, test, deploy |
| `docs/business-rules.md` | Business rules and invariants, with examples |
| `docs/architecture.md` | Modules, how components interact, data flows, external services |
| `docs/operations.md` | Environment variables and secret names, crons, procedures (deploy, rollback, incidents) |
| `docs/adr/NNNN-title.md` | Architecture Decision Records for important or non-obvious decisions (copy `docs/adr/template.md`). `0001`–`0099` are reserved for the template (kept in sync by `sync-harness`); app ADRs start at `0100`. |

- Document the *why* and non-obvious choices, not every line of code.
- Remove or fix statements that are no longer true; outdated docs are worse than no docs.
- Superpowers specs and plans (`.superpowers/`) are working notes, never committed. Their durable content is distilled into the files above.
- Document prerequisites, dependencies, configuration and important procedures in `docs/operations.md`.
