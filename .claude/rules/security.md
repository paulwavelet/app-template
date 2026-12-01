# Security

Baseline: OWASP Top 10. A feature is not "secure" until it has been checked against this file.

- **Never trust the client.** Validate every input server-side with Zod (body, query, params, headers, uploaded files), even if the UI validates too.
- **Authentication and RBAC**: every `server/api` route starts with `requirePermission(event, '<area>:<action>')` (`server/shared/http/auth.ts`): 401 if not signed in, 403 if not allowed. `requireRole` exists, but prefer permissions. Default deny.
  - Who can do what lives in ONE place: `server/modules/access/domain/permissions.ts` (`ROLES`, `PERMISSIONS`). Add business roles there and in the `public.app_role` enum (new migration).
  - Roles are stored in `public.user_roles` and read server-side, never taken from the request, a cookie or the JWT payload sent by the browser. New accounts get `member`; the first admin is named by hand (docs/operations.md), then admins manage roles in `/admin/utilisateurs`.
  - In RLS policies, use `(select public.has_role('<role>'))` for role-based access.
  - Hiding a button with `useCurrentUser().can()` is UX, not security.
- **Authentication = Supabase Auth**, through `@nuxtjs/supabase`. See "Authentication" below.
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

## Authentication

Supabase Auth already does accounts, passwords, sessions, emails and invitations, securely. Never rebuild any of it.

- **Never** custom password storage or hashing, custom session / token / cookie handling, custom "users" tables duplicating `auth.users` (email, password, confirmed flag), custom confirmation / reset / invitation tokens, or auth emails sent by the app.
- Sign-in, sign-up, email confirmation, password reset and new password use `supabase.auth.*` from the **browser client** (`useSupabaseClient()`, PKCE): `signInWithPassword`, `signUp`, `resetPasswordForEmail`, `verifyOtp`, `updateUser`. No server route for them.
- Admin actions (invite, list, delete users) use `supabase.auth.admin.*` **server-side only**, with the secret key, behind `requirePermission` (see `server/modules/access/infrastructure/supabase-auth-user-directory.ts`). The secret key never reaches the browser.
- Accounts are created **by admin invitation** by default (`/admin/utilisateurs`), public sign-up is off in Supabase. If an app needs public sign-up or "sign-up + admin approval", build it on Supabase Auth (`signUp` + a `profiles.status` column), never a parallel system. See `docs/adr/0005-authentification-supabase-auth.md`.
- Auth emails (confirmation, reset, invitation) are sent **by Supabase**, with custom SMTP in production; their wording lives in the Supabase email templates.
- Redirect URLs (`redirectTo`) are built from `runtimeConfig.public.siteUrl`, never from user input, and must be listed in Supabase → Authentication → URL Configuration.
- App data about users (name, phone, status, company/agency links…) goes in a `public.profiles` table keyed by `auth.users.id` (`on delete cascade`), filled by an `after insert on auth.users` trigger, with RLS. Roles stay in `public.user_roles`.
- Forms: Nuxt UI `UAuthForm` (or `UForm`) + Zod. Messages never reveal whether an account exists (same answer for "forgot password" whatever the email).
