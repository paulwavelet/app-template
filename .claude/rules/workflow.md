# Development workflow

- Check the project state before changing anything: `git status`, current branch, uncommitted work. Never overwrite, discard or delete existing changes without asking.
- One feature at a time, one branch per feature, never commit on `main`.
- Plan before implementing complex features (`feature` skill → Superpowers brainstorming + plan). Specs and plans stay in `.superpowers/`, never committed.
- Incremental changes; verify after each important step (tests, lint, a look in the browser).
- Atomic commits with clear English messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`). Stage files explicitly; never commit `.env*` (except `.env.example`), `.superpowers/` or generated files.
- Code review before merge, even by an AI agent: `pre-merge-review` skill (runs `/code-review` or `superpowers:requesting-code-review`).
- Explain significant changes and the trade-offs made, in French, to the user.
- Never implement unrequested changes without his prior OK. Suggest them instead.
- Never claim a test, command or verification was executed when it was not.
- PRs: English title and description explaining *why*, CI green, his explicit OK before merge. Merge = production deploy (automatic, once CI is green on `main`). One OK may cover both PRs of a two-step schema change (ADR 0007): the second is merged only once the first is live and healthy.
