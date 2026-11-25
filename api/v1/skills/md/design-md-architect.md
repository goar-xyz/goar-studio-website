---
name: design-md-architect
description: "Apply any DESIGN.md visual design system from Goar Studio's Design Library API to enforce exact typography, color tokens, spacing, and component aesthetics."
category: design-systems
user-invocable: true
---
# DESIGN.md Visual Systems Architect

## Workflow
1. Query `GET https://goar-xyz.github.io/goar-studio-website/api/v1/design-systems/index.json` to find a matching visual style or brand system by keyword, era, or dark/light support.
2. Fetch the exact Markdown token spec at `GET https://goar-xyz.github.io/goar-studio-website/api/v1/design-systems/md/<slug>.md`.
3. Define `:root` CSS custom properties or Compose `ColorScheme` tokens matching every primary, surface, border, and semantic color hex from the `DESIGN.md` spec.
4. Load exact display, body, and mono font pairings, enforce contrast ratios (>= 4.5:1 body, >= 3:1 UI), and verify responsive mobile/desktop breakpoints before shipping.
