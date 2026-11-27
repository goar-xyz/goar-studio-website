---
name: goar-styled-cards-and-microinteractions
description: "Craft flagship, Figma-grade styled cards with layered interactive visual stages, optical depth, hairline specular borders, strict mathematical grid symmetry, and 60fps GPU-accelerated micro-interactions (transform/opacity only, pointer-tracked sheen, calm ambient motion, prefers-reduced-motion safe)."
short-description: "Richly styled interactive cards & 60fps tactile micro-interactions"
when-to-use: "Whenever designing card grids, feature showcases, bento layouts, pricing cards, dashboards, app launchers, or motion-polished web interfaces"
allowed-tools: create_project_file, edit_project_file, read_project_file
triggers: card, styled cards, bento, grid, animation, micro-interaction, hover, motion, showcase, landing page, polish, ui cards
user-invocable: true
disable-model-invocation: false
category: design
modes: build, ask, interactive
---
# Goar Master Skill: Flagship Styled Cards & 60fps Micro-Interactions

Never ship flat white rectangles containing a tiny generic icon and two lines of text. A flagship card (Apple, Manus, Linear, Stripe, Arc standard) feels **crafted, tactile, and alive** — every card pairs a **layered visual stage** with crisp editorial typography, optical borders, and restrained physical motion.

---

## 1. Anatomy of a Flagship Styled Card

Every showcase card splits cleanly into two harmonious zones:

```
┌─────────────────────────────────────────┐
│  VISUAL STAGE (fixed height, e.g. 164px)│  <- Layered mini UI, live SVG waveform,
│  Recessed tinted canvas + hairline      │     cropped studio artwork, or brand dock
│  + subtle radial glow + real depth      │     (NEVER an empty solid color box!)
├─────────────────────────────────────────┤
│  CARD BODY (24px–28px padding, flex: 1) │
│  Title (1 crisp line, 18px, -0.02em)    │
│  Concrete human description (2–3 lines, │
│  matched character count across row)    │
└─────────────────────────────────────────┘
```

### Mandatory Card Craft Rules
1. **Strict Visual Stage Parity**: Every sibling card in a grid row MUST lock its visual stage to the exact same height (`height: 164px` or `aspect-ratio: 16 / 10`) with `overflow: hidden` so cards align horizontally to `0.0px` variance.
2. **Double-Layer Optical Border**: Combine a subtle outer hairline (`1px solid var(--border-hairline)`) with a crisp top specular inset (`inset 0 1px 0 rgba(255,255,255,0.88)` in light mode, `rgba(255,255,255,0.06)` in dark mode) so cards catch light like machined aluminum or thick cotton stationery.
3. **Real Mini-UI Illustrations Inside Stages**:
   - Instead of a lonely 20px icon, render a **composed micro-interface** inside the visual stage:
     - *Multi-model switcher*: Overlapping frosted glass model pills with one active pill elevated in crisp ink.
     - *Live app / game preview*: Recessed device/window header with subtle play chrome over real visual artwork or live animated mini-canvas.
     - *Voice & Media*: Stacked media frames + live gentle equalizer bars.
     - *Connected Tools*: Clean horizontal monochrome app dock linking brand marks cleanly to the central hub.
     - *Offline Mode*: Minimal airplane badge + crisp local chat reply bubble on recessed paper.
     - *Privacy Vault*: Subtle concentric shield ring + clean lock surface.
4. **Strict Copy Discipline**: Zero generic fluff, zero arbitrary metric bragging without context, and match line counts across every sibling card (`±12` characters).

---

## 2. 60fps GPU-Only Motion System

Animate **ONLY** `transform` and `opacity` (never `top`, `left`, `width`, `height`, or `margin` during transitions!).

### A. Tactile Pointer-Tracked Specular Card Glow (Desktop Fine Pointer Only)
```css
.styled-card {
  position: relative;
  border-radius: 22px;
  background: var(--surface-card);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--inset-specular), var(--shadow-card);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.28s ease,
              box-shadow 0.34s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}
.styled-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0;
  background: radial-gradient(360px circle at var(--mx, 50%) var(--my, 35%),
    rgba(255, 255, 255, 0.45), transparent 65%);
  transition: opacity 0.3s ease;
}
[data-theme="dark"] .styled-card::before {
  background: radial-gradient(360px circle at var(--mx, 50%) var(--my, 35%),
    rgba(255, 255, 255, 0.08), transparent 65%);
}
@media (hover: hover) and (pointer: fine) {
  .styled-card:hover {
    transform: translate3d(0, -4px, 0);
    border-color: var(--border-strong);
    box-shadow: var(--inset-specular), var(--shadow-card-hover);
  }
  .styled-card:hover::before {
    opacity: 1;
  }
}
```

### B. Staggered Scroll Reveals (Zero Above-the-Fold Flash!)
- NEVER hide above-the-fold hero elements at `opacity: 0` before JS runs.
- Apply `.gs-reveal` strictly to below-the-fold cards with `IntersectionObserver` (`threshold: 0.12`, `rootMargin: "0px 0px -40px 0px"`), staggered cleanly by `65ms` per sibling column (`--stagger-idx: 0, 1, 2`).

### C. Calm Ambient Stage Animations
- Voice wave bars: `scaleY(0.35) -> scaleY(1)` staggered `0.12s` across 5–7 bars (`1.6s ease-in-out infinite alternate`).
- Floating mini-UI cards: subtle `translate3d(0, -3px, 0)` breathing on `4.5s ease-in-out infinite alternate`.
- Always disable all motion cleanly under accessibility preference:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```

---

## 3. Quality Gate
- Sibling card heights in every grid row match within `0.5px`.
- Zero horizontal scrollbars at `375px`, `768px`, and `1440px`.
- Cards look equally refined in BOTH light warm stone paper and dark obsidian surfaces.
