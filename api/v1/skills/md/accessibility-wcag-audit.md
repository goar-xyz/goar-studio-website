---
name: accessibility-wcag-audit
description: Audit and fix semantic HTML, color contrast, keyboard navigation, modal focus traps, and screen-reader announcements.
license: MIT
---
# WCAG 2.2 AA Accessibility Audit

## Objective
Make every screen, interactive widget, and modal effortlessly usable by keyboard and assistive technology users.

## Playbook
1. **Semantic Structure**:
   - Use native `<button>`, `<a href>`, `<nav>`, `<main>`, and sequential headings (`h1` -> `h2` -> `h3`) instead of clickable `<div>` elements.
2. **Keyboard & Focus Management**:
   - Guarantee visible `:focus-visible` outlines, logical Tab order, Escape-to-close on dialogs/popovers, and focus restoration when modals dismiss.
3. **Contrast & Labels**:
   - Verify >= 4.5:1 contrast for body text and >= 3:1 for large text and UI controls; pair icon-only buttons with descriptive `aria-label` attributes.
4. **Motion & Live Regions**:
   - Respect `prefers-reduced-motion: reduce` and announce async status changes via `aria-live="polite"`.
