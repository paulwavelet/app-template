---
paths:
  - "app/**"
---
# UX and accessibility

- Use the `new-screen` skill for any page or significant component.
- **WCAG 2.2 AA**: semantic HTML, labels on every input, sufficient contrast, visible focus, alt text, headings in order. Never sacrifice accessibility for looks.
- **Keyboard navigation** and assistive technology compatibility: everything reachable and usable with the keyboard, logical tab order, `aria-*` only when native semantics are not enough.
- **Responsive**: works from 375px wide (phone on a job site) to desktop.
- **Every async view has its four states**: loading, error, empty, success. Empty states say what to do next.
- **Explicit, understandable errors** in French, without technical details; tell the user what to do.
- **Clear feedback** on every action: confirmation before destructive actions, progress for long ones, a toast or message with the result.
- **Consistency**: Nuxt UI components and existing patterns only. No custom design system, no one-off styles when a component exists.
