---
name: goar-figma-design-systems
description: "Extract real Figma design tokens, frames, Auto Layout grids, and community component patterns via Figma Official MCP and build cohesive, studio-grade editorial & SaaS UIs with 3-tier semantic tokens, optical typography, crisp dark/light parity, and strict grid symmetry."
short-description: "Figma Official MCP extraction, resource libraries & 3-tier design systems"
when-to-use: "Whenever designing websites, mobile apps, dashboards, landing pages, styled cards, component libraries, or translating Figma URLs and design specs into production UI"
allowed-tools: design_md_search, design_md_fetch, connector_discover_and_install, create_project_file, edit_project_file, read_project_file
triggers: figma, design system, design tokens, resource library, component library, auto layout, ui design, landing page, brand, typography, card design, editorial, stitch, design.md
user-invocable: true
disable-model-invocation: false
category: design
modes: build, ask, interactive
---
# Goar Master Skill: Figma Design Systems & Resource Library Craft

Every interface built in Goar Studio must look like it came directly out of a **senior product designer's Figma file** — never generic boilerplate HTML, default Bootstrap/Tailwind boxes, or unbalanced random grids.

---

## 1. Live Figma Integration (Figma Official MCP First)

Goar Studio ships with **Figma Dev Mode Official MCP** (`https://mcp.figma.com/mcp`, OAuth 2.1 PKCE) built directly into **Settings → Connectors**.

When the user supplies a Figma link (`figma.com/design/...` or `figma.com/file/...`) or asks to match a Figma file:
1. Check if **Figma Official MCP** is active; if not, invoke `connector_discover_and_install(query="figma")` to connect via 1-tap OAuth 2.1.
2. Pull the exact **Figma Variables** (colors, spacing, radii, typography scale), **Auto Layout** constraints (`padding`, `itemSpacing`, `layoutMode`, `primaryAxisSizingMode`), and **Component Variants** before writing a single line of CSS.
3. Map Figma Variables 1:1 into CSS custom properties (`:root` for light mode, `[data-theme="dark"]` for dark mode) — never hardcode stray hex values inside component classes.

---

## 2. Curated Figma Resource Library Patterns (Open Web Equivalents)

When no custom Figma file is supplied, draw from Goar's **759 built-in DESIGN.md systems** (`design_md_search` + `design_md_fetch`) and proven Figma community design libraries mapped to verified jsDelivr resources:

| Figma Community Library Pattern | Visual DNA | Verified Web / jsDelivr Resource |
|---|---|---|
| **Apple HIG / Warm Editorial (Manus / Arc)** | Warm stone paper `#F3F0EA`, crisp `#FFFFFF` elevated cards, `Newsreader` serif + `Inter`, 1px hairlines, ultra-calm whitespace | Google Fonts `Newsreader` + `Inter`, Lucide `1.6px` stroke icons |
| **Linear / Vercel Dark Precision** | Deep obsidian `#0B0B0D`, hairline `rgba(255,255,255,0.08)`, radial specular light-follow sheen, `Geist` / `Inter` + `JetBrains Mono` | `lucide@0.475.0`, crisp CSS specular border tokens |
| **Radix / shadcn Modular SaaS** | Semantic surface ladder (`bg -> subtle -> surface -> elevated`), keyboard-first focus rings, 8pt spatial rhythm, crisp badge hierarchy | Tailwind CSS v4 tokens + accessible ARIA patterns |
| **Phosphor & Lucide Icon Libraries** | Consistent 20px/24px optical stroke weight (`1.6–1.8px`), monochrome fill discipline, uniform squircle icon containers | `https://cdn.jsdelivr.net/npm/lucide@0.475.0/dist/umd/lucide.min.js` / `@phosphor-icons/web@2.1.1` |

---

## 3. Three-Tier Figma Variable Architecture (Mandatory)

Structure every stylesheet with a disciplined 3-tier token stack:

```css
:root {
  /* Tier 1 — Primitives */
  --stone-50: #FAF8F5;
  --stone-100: #F3F0EA;
  --stone-200: #E6E0D6;
  --stone-300: #D4CCC0;
  --ink-950: #151517;
  --ink-600: #57575E;

  /* Tier 2 — Semantic Surfaces & Ink */
  --surface-canvas: var(--stone-100);
  --surface-card: #FFFFFF;
  --surface-recessed: #EAE5DC;
  --border-hairline: rgba(21, 21, 23, 0.10);
  --border-strong: rgba(21, 21, 23, 0.22);
  --text-primary: var(--ink-950);
  --text-secondary: var(--ink-600);

  /* Tier 3 — Component Elevation & Rhythm */
  --radius-card: 22px;
  --radius-stage: 14px;
  --radius-pill: 999px;
  --space-section: clamp(64px, 7vw, 96px);
  --space-grid-gap: 24px;
  --shadow-card: 0 1px 2px rgba(21,21,23,0.04), 0 10px 30px -16px rgba(21,21,23,0.12);
  --shadow-card-hover: 0 2px 6px rgba(21,21,23,0.06), 0 22px 46px -18px rgba(21,21,23,0.18);
  --inset-specular: inset 0 1px 0 rgba(255, 255, 255, 0.9);
}
```

And ALWAYS author a true `[data-theme="dark"]` inversion where:
- Canvas is deep warm obsidian (`#121110`), NOT harsh `#000000`.
- Elevated cards step UP cleanly in luminance (`#1A1816` → `#221F1C`), with crisp `rgba(255,255,255,0.09)` hairlines and subtle top specular highlights (`inset 0 1px 0 rgba(255,255,255,0.06)`).
- Contrast ratio stays **>= 4.5:1** for body text and **>= 7:1** for headlines in BOTH light and dark mode.

---

## 4. Figma Auto-Layout Discipline in CSS (Strict Symmetry Rules)

1. **Zero lopsided rows**: Every sibling card in a horizontal row MUST share:
   - Identical visual stage height (e.g. `height: 164px` or `aspect-ratio: 16 / 10`).
   - Identical heading line count (1 line, concise 3–5 words).
   - Identical body line count (2–3 lines, matched within ±15 characters across siblings).
   - `align-items: stretch` + `height: 100%` + `display: flex; flex-direction: column`.
2. **No orphan badges, pulsing dots, or stray duplicate CTAs**: Every control earns its pixel. If an interactive preview IS the primary call to action, do not place competing redundant CTA buttons beside it.
3. **8-Point Optical Grid**: Every padding, gap, icon box, and radius aligns to `4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 / 64 / 88px`.
4. **Typography Hierarchy**:
   - Editorial Display (`H1`/`H2`): Tight negative tracking (`-0.025em`), confident line-height (`1.04–1.12`), balanced `text-wrap: balance`.
   - Body Copy: `15–17px`, line-height `1.6`, max measure `52–62ch` so lines never stretch edge-to-edge.
   - Micro Labels: `11.5–12.5px`, weight `600`, letter-spacing `+0.04em` uppercase or clean sentence-case pills.

---

## 5. Pre-Ship Visual QA Protocol
Before completing any UI/website build:
1. Measure sibling card bounding boxes across desktop (`1440px`), tablet (`768px`), and mobile (`390px`) — confirm `0px` horizontal overflow and exact sibling height parity.
2. Inspect both **Light Mode** and **Dark Mode** contrast and icon visibility (no dark icons disappearing on dark cards, no white boxes around favicons).
3. Audit every single sentence for concrete human meaning — kill vague clichés and developer jargon on consumer screens.
