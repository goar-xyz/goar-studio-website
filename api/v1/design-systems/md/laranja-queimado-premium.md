---
title: "Laranja Queimado Premium — DESIGN.md"
description: "Warm, earthy, and elegant UI with a premium feel. Ideal for marcas orgânicas, cafeterias premium, produtos artesanais, restaurantes farm-to-table, lifestyle natural. AI-ready template."
canonical: "https://designmd.app/library/laranja-queimado-premium"
last-updated: 2026-11-13
---

# Laranja Queimado Premium — DESIGN.md

> Warm, earthy, and elegant UI with a premium feel. Ideal for marcas orgânicas, cafeterias premium, produtos artesanais, restaurantes farm-to-table, lifestyle natural. AI-ready template.

## When to Use

Reach for burnt orange when your brand needs to feel rooted without feeling rustic. It's the right call for autumn product launches, natural and organic positioning, artisan goods that justify their price through craft narrative, and any luxury context where warmth needs to replace coldness without sacrificing sophistication. Avoid it for clinical, tech-forward, or youth-energy contexts — it carries too much gravity for that.

**Use case:** Brands orgânicas, Cafeterias premium, Products artesanais, Restaurantes farm-to-table, Lifestyle natural

## Historical Context

Burnt orange sits at the intersection of earth and fire — a color that humans have trusted since we first ground ochre pigments into cave walls. There's nothing accidental about its resurgence in premium contexts. While cooler palettes dominated the minimalist decade, burnt orange quietly held its ground in architecture, ceramics, and haute couture where material authenticity matters more than trend cycles.

The color communicates something specific: that warmth isn't weakness. In a market saturated with clinical whites and safe navy blues, burnt orange signals confidence in craft. It reads as aged leather, terracotta, spice markets, kiln-fired glazes — all things that gain value through process and time. Hermès understood this decades ago. So did every Scandinavian architect who paired it with raw concrete.

What makes burnt orange work at the premium tier is its inherent imperfection. Unlike pure orange (which screams retail energy), the burnt variant absorbs light rather than reflecting it. It feels considered rather than loud. It tells your audience you chose depth over safety, substance over sterility.

## DESIGN.md

---
version: "alpha"
name: "Laranja Queimado Premium"
description: "Warm, earthy, and elegant UI with a premium feel. Ideal for marcas orgânicas, cafeterias premium, produtos artesanais, restaurantes farm-to-table, lifestyle natural. AI-ready template."
colors:
  primary: "#994C27"
  secondary: "#224229"
  tertiary: "#F5F5DC"
  neutral: "#B8860B"
  surface: "#5C4033"
  accent: "#F0E68C"
typography:
  h1:
    fontFamily: Playfair Display
    fontSize: 2.25rem
    fontWeight: 700
  body-md:
    fontFamily: Playfair Display
    fontSize: 1rem
    fontWeight: 400
  label-caps:
    fontFamily: Playfair Display
    fontSize: 0.75rem
    fontWeight: 500
rounded:
  sm: 8px
  md: 16px
  lg: 24px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.sm}"
    padding: 12px
---

## Overview

Warm, earthy, and elegant UI with a premium feel. Ideal for marcas orgânicas, cafeterias premium, produtos artesanais, restaurantes farm-to-table, lifestyle natural. AI-ready template. Burnt orange sits at the intersection of earth and fire — a color that humans have trusted since we first ground ochre pigments into cave walls. There's nothing accidental about its resurgence in premium contexts. While cooler palettes dominated the minimalist decade, burnt orange quietly held its ground in architecture, ceramics, and haute couture where material authenticity matters more than trend cycles.

The color communicates something specific: that warmth isn't weakness. In a market saturated with clinical whites and safe navy blues, burnt orange signals confidence in craft. It reads as aged leather, terracotta, spice markets, kiln-fired glazes — all things that gain value through process and time. Hermès understood this decades ago. So did every Scandinavian architect who paired it with raw concrete.

What makes burnt orange work at the premium tier is its inherent imperfection. Unlike pure orange (which screams retail energy), the burnt variant absorbs light rather than reflecting it. It feels considered rather than loud. It tells your audience you chose depth over safety, substance over sterility.

- Density: 5/10 — Balanced
- Variance: 8/10 — Expressive
- Motion: 4/10 — Subtle

- **Style:** Natural Elegance
- **Keywords:** Warm, earthy, natural, premium, elegant, autumnal, rich, sophisticated, organic, cozy
- **Era:** Timeless Organic Modern
- **Light/Dark:** ✓ Full

## Colors

- **Burnt Orange** (#994C27) — Warm accent, call-to-action secondary
- **Deep Forest Green** (#224229) — Secondary surface or text color
- **Cream Beige** (#F5F5DC) — Light surface, card backgrounds
- **Muted Gold** (#B8860B) — Secondary text, borders, muted elements
- **Dark Brown** (#5C4033) — Deep contrast surface
- **Soft Yellow** (#F0E68C) — Warning states, attention indicators


## Typography

- **Display / Hero:** Playfair Display — Weight 700, tight tracking, used for headline impact
- **Accent:** Open Sans — Used for decorative or emphasis text
- **Body:** Playfair Display — Weight 400, 16px/1.6 line-height, max 72ch per line
- **UI Labels / Captions:** Playfair Display — 0.875rem, weight 500, slight letter-spacing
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
- **Hero layout:** Asymmetric composition.
- **Feature sections:** Asymmetric grid with varied card sizes. No 3-equal-columns.
- **Mobile collapse:** All multi-column layouts collapse below 768px. No horizontal overflow.
- **z-index contract:** base (0) / sticky-nav (100) / overlay (200) / modal (300) / toast (500).


## Elevation & Depth

Soft gradients, subtle natural textures (wood, linen), elegant serif typography for headings, clean sans-serif for body, minimal and diffused shadows, focus on natural light and depth, smooth transitions

- **Physics:** Ease-out curves, 200-300ms duration. Smooth and predictable.
- **Entry animations:** Fade + translate-Y (16px → 0) over 420ms ease-out. Staggered cascades for lists: 80ms between items.
- **Hover states:** Subtle color shift + shadow adjustment over 200ms.
- **Page transitions:** Fade only (200ms).
- **Performance:** Only transform and opacity animated. No layout-triggering properties.


## Shapes

Base corner radius: 8px. See rounded tokens in front matter for the full scale.


## Components

- **Primary Button:** Rounded (8px) shape. Accent color fill. Hover: 8% darken + subtle lift shadow. Active: -1px translate tactile press. Font weight 600. No outer glows.
- **Secondary / Ghost Button:** Outline variant. 1.5px border in muted color. Text in primary color. Hover: subtle background fill.
- **Cards:** Rounded (8px) corners. Surface background. Subtle shadow (0 2px 12px rgba(0,0,0,0.06)). 1px border stroke.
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

- Do Burnt Orange primary #994C27
- Do Earthy and natural color palette
- Do Elegant serif typography for headings
- Do Soft
- Do diffused shadows
- Do Organic textures (e.g.
- Do wood grain
- Do linen)
- Do Responsive design for all devices


## Use Case

Brands orgânicas, Cafeterias premium, Products artesanais, Restaurantes farm-to-table, Lifestyle natural


---
Source: https://designmd.app/library/laranja-queimado-premium
Download: https://designmd.app/library/laranja-queimado-premium/design.md
Library: https://designmd.app/library
