---
name: new-screen
description: Use when creating or changing anything the user sees - a page, a list, a form, a dashboard, a modal, a button, a filter. Triggers on "nouvelle page", "ajoute un écran", "un tableau qui affiche", "un formulaire pour", "ajoute un bouton", "change l'affichage", "c'est moche", "sur mobile ça ne marche pas".
---

# New screen (Nuxt 4 + Nuxt UI)

## 1. Before coding
- Ask him (French) who uses the screen, on which device (bureau, tablette chantier, téléphone), and the 1–3 actions that matter most. Sketch the layout in words or ASCII and get his OK for anything non-trivial.
- Look for an existing page or component doing something similar and copy its patterns (`app/pages`, `app/components`, the `notes` example).
- Use **Nuxt UI** components (UTable, UForm, UFormField, UInput, USelect, UButton, UModal, UCard, UAlert, UBadge, UPagination, UEmpty/UAlert for empty states, useToast). No custom design system, no new UI library, no hard-coded colors: use the theme tokens.
- Check the current Nuxt UI API with context7 / Nuxt UI docs when unsure; do not guess props.

## 2. Data
- The browser talks to **`server/api` routes only** for business data. Do not query Supabase tables directly from the client (except Supabase Auth helpers).
- Fetch with `useFetch` / `$fetch`, typed from the route's return type.
- Lists: server-side pagination (page + pageSize, max page size enforced server-side), sorting and filters as query params; show total count.
- Role-dependent UI: `const { can } = useCurrentUser()` then `v-if="can('<area>:<action>')"` to hide what the user cannot use. This is **UX only**: the route must still call `requirePermission`. A page reached without the right role shows a friendly 403 state ("Accès réservé…"), like `app/pages/admin/notes.vue`.
- Forms: one Zod schema shared between the form (UForm `:schema`, for instant feedback) and the API route (authoritative validation). Never trust client validation alone.

## 3. Every screen handles four states
- **Loading**: skeleton or spinner within the layout, no layout jump; disable submit while pending.
- **Empty**: explain why it is empty and the next action ("Aucun chantier pour cette agence. Créer un chantier").
- **Error**: French, human, actionable message ("Impossible d'enregistrer le chantier. Réessayez ; si le problème continue, contactez …"). Never show stack traces, SQL or technical codes. Log technical details server-side.
- **Success**: toast or inline confirmation after every action; redirect or update the list.
- Destructive actions (supprimer, annuler, archiver): confirmation modal stating what will be lost.

## 4. Responsive and accessibility (WCAG 2.2 AA)
- Mobile first. Check at **375px**, 768px and 1280px. Wide tables: horizontal scroll or card layout on mobile.
- Every input has a visible label; errors linked to their field; required fields marked.
- Contrast AA (4.5:1 text). Do not rely on color alone for status — add text or icon.
- Full keyboard use: logical tab order, visible focus, Escape closes modals, Enter submits forms.
- Semantic HTML first (button, nav, main, h1–h3 in order, table for tabular data); `aria-*` only when semantics are not enough.
- Touch targets ≥ 44px on mobile. French copy, short, consistent vocabulary with `docs/business-rules.md`.

## 5. Tests and checks
- Playwright e2e (`tests/e2e/`) for the main path of the screen: open, act, see the result. Use role/label selectors (`getByRole`, `getByLabel`), not CSS classes.
- Component logic worth testing (formatting, computed states) → Vitest.
- Manual walkthrough with **Playwright MCP**: happy path, an error (invalid form), the empty state; screenshots at desktop and 375px. Look at the screenshots yourself before claiming it works.
- Keyboard pass with Playwright MCP: tab through the page, submit a form without the mouse.

## Done when
- [ ] Nuxt UI components only, patterns consistent with existing screens.
- [ ] Loading, empty, error, success states implemented and seen in screenshots.
- [ ] Same Zod schema used client and server; server rejects invalid input (tested).
- [ ] Desktop + 375px screenshots taken and reviewed; keyboard navigation works.
- [ ] `npm run check` and `npm run test:e2e` pass (run, output read).
