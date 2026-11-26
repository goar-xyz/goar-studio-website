---
name: design-system-tokens
description: Author portable DESIGN.md design systems defining color palettes, typography scales, elevation, spacing, and live specimens.
license: MIT
---
# DESIGN.md Visual System Craft

## Objective
Capture an unmistakable visual identity in a machine-readable `DESIGN.md` spec that coding agents can apply consistently across screens.

## Playbook
1. **Token Architecture**:
   - Define explicit canvas, elevated surface, hairline border, primary ink, muted ink, and a single intentional signature accent color for both Light and Dark modes.
2. **Typography & Rhythm**:
   - Pair an expressive display font with a legible UI sans and crisp monospace font; specify tight display tracking (`-0.03em` to `-0.045em`) and an 8px spacing scale.
3. **Component Rules & Symmetry**:
   - Document card radius, hairline weight, button heights, badge pills, and grid alignment constraints so generated UIs stay level and balanced.
4. **Live Specimen Verification**:
   - Validate every `DESIGN.md` with a standalone HTML specimen rendering hero typography, cards, forms, buttons, and data tables.
