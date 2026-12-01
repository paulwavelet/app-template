# Dependency management

- Minimize external dependencies. Prefer what Nuxt, Nuxt UI, Nitro, Supabase and the platform already provide.
- Never add a package, library or external service without justification. Before `npm install <pkg>`, tell the user in French: what it does, why it is needed, the alternative without it.
- Check before adding: actively maintained (recent releases), adoption, known vulnerabilities (`npm audit`), license compatible with commercial use (MIT, Apache-2.0, BSD, ISC are fine; ask for anything else), works on Cloudflare Workers.
- Locked versions: exact versions in `package.json`, `package-lock.json` committed, `npm ci` in CI.
- Controlled updates: Dependabot PRs, one group at a time, CI green, changelog read for majors.
- Do not reimplement what a proven library covers well (dates, validation, CSV, PDF…) — but do not pull a library for a 5-line function.
