---
name: tailwind-css-architecture
description: Build cohesive, responsive Tailwind CSS interfaces backed by semantic CSS custom properties, dark mode tokens, and level grids.
license: MIT
---
# Tailwind CSS v4 & Design Tokens

## Objective
Deliver consistent spacing, typography, and theme-aware surfaces across desktop and mobile without utility bloat.

## Playbook
1. **Semantic Tokens First**:
   - Map surface, text, border, and accent colors through CSS custom properties (`--bg`, `--surface`, `--ink`, `--accent`) so light and dark modes switch cleanly without duplicating utilities.
2. **Symmetrical Layout Rhythm**:
   - Use CSS Grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-stretch`) with uniform card padding, clamped text heights (`line-clamp-2`), and `mt-auto` card footers so every row aligns level.
3. **Composable Primitives**:
   - Extract repeated interactive states (buttons, inputs, badges, modals) into typed components with clear focus-visible rings and 44px mobile touch targets.
