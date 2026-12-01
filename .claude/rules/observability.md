# Performance and observability

- **Structured logs** via `server/shared` logger only (JSON: level, message, module, request/run id, useful ids and counts). Never log secrets, tokens or personal data. Workers Logs are enabled in `wrangler.jsonc`.
- **Centralized error handling**: throw typed `AppError`s; the central handler logs the full error server-side and returns a safe French message to the client.
- **Identify critical operations** (tender collection job, AI analysis, imports, payments-like actions) and log their start, end, duration, counts and failures with a run id.
- **Monitoring and alerts on deploy**: after each production deploy, check Workers logs for new errors (Cloudflare MCP observability). Failed scheduled jobs must be visible (logged as `error`, and surfaced in the app's admin view when the feature exists).
- Do not optimize prematurely, but avoid obviously inefficient choices: N+1 queries, unbounded lists, loading whole tables, sequential calls that could be batched.
- **Volumes**: paginate every list (hard max page size), set limits on queries, batch sizes and external API calls, respect Cloudflare Workers CPU and subrequest limits.
- Avoid blocking or needlessly expensive operations in request handlers; move long work to scheduled jobs / queues.
- **Diagnostics**: each request and job carries an id that appears in logs and in error messages shown to users ("Erreur — référence abc123"), so a problem can be found quickly.
