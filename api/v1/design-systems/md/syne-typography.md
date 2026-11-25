---
title: "Syne Typography — DESIGN.md"
description: "Render a 2D isolated text on a solid background. Ideal for cultural institutions, creative studios, posters, and edgy editorial layouts.. AI-ready template."
canonical: "https://designmd.app/library/syne-typography"
last-updated: 2026-11-13
---

# Syne Typography — DESIGN.md

> Render a 2D isolated text on a solid background. Ideal for cultural institutions, creative studios, posters, and edgy editorial layouts.. AI-ready template.

## When to Use

Syne belongs on projects where creative confidence needs to be communicated instantly — agency portfolios, art direction decks, exhibition identities, editorial mastheads. It works when you need geometric structure but refuse the sterility of Futura or the overexposure of Montserrat. Pair it with generous whitespace and let it breathe at large sizes. Avoid it for body text or anything requiring warmth — Syne is intentionally cool, intentionally precise. It's a headline typeface that earns its place through restraint, not volume.

**Use case:** Cultural institutions, creative studios, posters, and edgy editorial layouts.

## Historical Context

Syne was designed by Bonjour Monde (Lucas Descroix) for the Synesthésie art center in Saint-Denis, France. It wasn't born from a type foundry's catalog ambitions — it came from a specific cultural context that needed a voice both intellectual and unapologetically bold. The family spans five distinct styles from geometric sans to monospace, but it's Syne's condensed bold weights that became its signature in the design world.

What makes Syne interesting is its refusal to be neutral. Where most geometric sans-serifs chase universality, Syne leans into personality. The letterforms carry a tension between mathematical precision and deliberate quirks — slightly unconventional proportions, terminals that don't behave exactly as expected. It reads as confident without being aggressive.

Compared to Clash Display, Syne operates in a different register. Clash is maximalist, designed to dominate. Syne is more considered — it signals that you've made a deliberate typographic choice rather than reaching for the loudest thing available. Clash says 'look at me.' Syne says 'I know what I'm doing.' For creative studios that want authority without shouting, that distinction matters enormously.

## DESIGN.md

---
version: "alpha"
name: "Syne Typography"
description: "Render a 2D isolated text on a solid background. Ideal for cultural institutions, creative studios, posters, and edgy editorial layouts.. AI-ready template."
colors:
  primary: "#FFFFFF"
  secondary: "#0B2B43"
typography:
  h1:
    fontFamily: Syne
    fontSize: 2.5rem
    fontWeight: 700
  body-md:
    fontFamily: Syne
    fontSize: 1rem
    fontWeight: 400
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    padding: 12px
---

## Overview

Render a 2D isolated text on a solid background. Ideal for cultural institutions, creative studios, posters, and edgy editorial layouts.. AI-ready template. Syne was designed by Bonjour Monde (Lucas Descroix) for the Synesthésie art center in Saint-Denis, France. It wasn't born from a type foundry's catalog ambitions — it came from a specific cultural context that needed a voice both intellectual and unapologetically bold. The family spans five distinct styles from geometric sans to monospace, but it's Syne's condensed bold weights that became its signature in the design world.

What makes Syne interesting is its refusal to be neutral. Where most geometric sans-serifs chase universality, Syne leans into personality. The letterforms carry a tension between mathematical precision and deliberate quirks — slightly unconventional proportions, terminals that don't behave exactly as expected. It reads as confident without being aggressive.

Compared to Clash Display, Syne operates in a different register. Clash is maximalist, designed to dominate. Syne is more considered — it signals that you've made a deliberate typographic choice rather than reaching for the loudest thing available. Clash says 'look at me.' Syne says 'I know what I'm doing.' For creative studios that want authority without shouting, that distinction matters enormously.

- Density: 7/10 — Compact
- Variance: 4/10 — Moderate
- Motion: 4/10 — Subtle

- **Style:** Artsier, experimental geometric sans
- **Keywords:** Syne, geometric sans, condensed, graphic shapes, bold weights, art center voice
- **Era:** Modern Experimental
- **Light/Dark:** ✗ No / ✓ Full

## Colors

- **#FFFFFF** (#FFFFFF) — Primary surface or dominant color
- **#0B2B43** (#0B2B43) — Extended palette, decorative use


## Typography

- **Display / Hero:** Syne — Weight 700, tight tracking, used for headline impact
- **Body:** Syne — Weight 400, 16px/1.6 line-height, max 72ch per line
- **UI Labels / Captions:** Syne — 0.875rem, weight 500, slight letter-spacing
- **Monospace:** JetBrains Mono — Used for code, metadata, and technical values

Scale:
- Hero: clamp(2.5rem, 5vw, 4rem)
- H1: 2.25rem
- H2: 1.5rem
- Body: 1rem / 1.6
- Small: 0.875rem


## Layout

- **Grid:** CSS Grid primary. Max-width containment: 1280px centered with 1.5rem side padding.
- **Spacing rhythm:** Balanced. Base unit: 0.5rem (8px).
- **Section vertical gaps:** clamp(4rem, 8vw, 8rem).
- **Hero layout:** Split-screen (text left, visual right).
- **Feature sections:** Zig-zag alternating text+image rows. No 3-equal-columns.
- **Mobile collapse:** All multi-column layouts collapse below 768px. No horizontal overflow.
- **z-index contract:** base (0) / sticky-nav (100) / overlay (200) / modal (300) / toast (500).


## Elevation & Depth

Tight tracking (-4%), 90% leading

- **Physics:** Ease-out curves, 200-300ms duration. Smooth and predictable.
- **Entry animations:** Fade + translate-Y (16px → 0) over 420ms ease-out. Staggered cascades for lists: 80ms between items.
- **Hover states:** Subtle color shift + shadow adjustment over 200ms.
- **Page transitions:** Fade only (200ms).
- **Performance:** Only transform and opacity animated. No layout-triggering properties.


## Shapes

Base corner radius: 8px. See rounded tokens in front matter for the full scale.


## Components

- **Primary Button:** Subtly rounded (0.5rem) shape. Accent color fill. Hover: 8% darken + subtle lift shadow. Active: -1px translate tactile press. Font weight 600. No outer glows.
- **Secondary / Ghost Button:** Outline variant. 1.5px border in muted color. Text in primary color. Hover: subtle background fill.
- **Cards:** Subtly rounded (0.5rem) corners. Surface background. Subtle shadow (0 2px 12px rgba(0,0,0,0.06)). 1px border stroke.
- **Inputs:** Label above input. 1px border stroke. Focus ring: 2px accent color offset 2px. Error text below in semantic red. No floating labels.
- **Navigation:** Primary surface background. Active item: accent color indicator. Font weight 500 when active.
- **Skeletons:** Shimmer animation matching component dimensions. No circular spinners.
- **Empty States:** Icon-based composition with descriptive text and action button.


## Do's and Don'ts

- No emojis in UI — use icon system only (Lucide, Heroicons)
- No pure black (#000000) — use off-black or charcoal variants
- No oversaturated accent colors (saturation cap: 80%)
- No 3-column equal-width feature layouts — use zig-zag or asymmetric grid
- No `h-screen` — use `min-h-[100dvh]`
- No AI copywriting clichés: "Elevate", "Seamless", "Unleash", "Next-Gen"
- No broken external image links — use picsum.photos or inline SVG
- No generic lorem ipsum in demos

- Do Syne Font
- Do Color: #FFFFFF
- Do Tracking -4%
- Do Background #0B2B43


## Use Case

Cultural institutions, creative studios, posters, and edgy editorial layouts.


---
Source: https://designmd.app/library/syne-typography
Download: https://designmd.app/library/syne-typography/design.md
Library: https://designmd.app/library
