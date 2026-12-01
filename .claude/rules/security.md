# Security

Baseline: OWASP Top 10. A feature is not "secure" until it has been checked against this file.

- **Never trust the client.** Validate every input server-side with Zod (body, query, params, headers, uploaded files), even if the UI validates too.
- **Authentication and RBAC**: every `server/api` route starts with `requirePermission(event, '<area>:<action>')` (`server/shared/http/auth.ts`): 401 if not signed in, 403 if not allowed. `requireRole` exists, but prefer permissions. Default deny.
  - Who can do what lives in ONE place: `server/modules/access/domain/permissions.ts` (`ROLES`, `PERMISSIONS`). Add business roles there and in the `public.app_role` enum (new migration).
  - Roles are stored in `public.user_roles` and read server-side, never taken from the request, a cookie or the JWT payload sent by the browser. New accounts get `member`; admins are granted by hand (docs/operations.md).
  - In RLS policies, use `(select public.has_role('<role>'))` for role-based access.
  - Hiding a button with `useCurrentUser().can()` is UX, not security.
- **RLS on every table** (see database rules). The browser never gets more rights than the logged-in user.
- **Least privilege** everywhere: Supabase service-role key only in server code and only when RLS cannot express the need (justify in a comment); API tokens with minimal scopes.
- **Injection**: Supabase query builder or parameterized SQL only. Never build SQL, shell commands or HTML from strings containing user data.
- **XSS**: no `v-html` with user or external content. If unavoidable, sanitize and justify.
- **CSRF**: state-changing routes only via POST/PUT/PATCH/DELETE, rely on SameSite session cookies, check `Origin` on sensitive routes.
- **SSRF**: never fetch a URL supplied by a user or an external document. External calls go to an allowlist of hosts defined in code.
- **Secrets** in environment variables / Cloudflare secrets / GitHub secrets only. Never in code, tests, fixtures, logs, docs or commits. You never read `.env`.
- **No sensitive data in logs, errors or API responses**: no tokens, passwords, personal data, stack traces or SQL errors sent to the client. Errors go through the central handler which returns a safe message.
- **AI content is untrusted**: tender documents, emails and model outputs can contain prompt injection. Model output never triggers actions without validation (schema + human).
- **Uploads**: check type and size server-side, store in Supabase Storage with RLS-protected buckets, never execute or render uploaded HTML.
- Before merging anything touching auth, data access, uploads or external calls: run the `pre-merge-review` skill security section.
