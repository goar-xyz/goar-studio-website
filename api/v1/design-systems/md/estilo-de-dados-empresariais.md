---
title: "Estilo de Dados Empresariais — DESIGN.md"
description: "Robust and secure landing page for an Autonomous Database. Ideal for landing pages, modern websites. AI-ready template."
canonical: "https://designmd.app/library/estilo-de-dados-empresariais"
last-updated: 2026-11-13
---

# Estilo de Dados Empresariais — DESIGN.md

> Robust and secure landing page for an Autonomous Database. Ideal for landing pages, modern websites. AI-ready template.

## When to Use

Reach for this when you're building anything that surfaces structured data at scale. Database management consoles, cloud infrastructure dashboards, ETL pipeline monitors, admin panels where power users live eight hours a day. It works when your users expect density — they want information, not hand-holding. But it also works when you need to onboard less technical stakeholders without a separate 'simple mode.' The style bridges that gap between raw capability and visual clarity.

**Use case:** Landing pages, Modern websites

## Historical Context

Enterprise data interfaces spent decades looking like they hated their users. Gray rows, tiny monospace type, zero hierarchy. The database was powerful — the UI was punishment. Then Snowflake showed up and proved you could wrap petabyte-scale queries in something that didn't feel like a mainframe terminal. Databricks followed, leaning into notebooks and collaborative workflows. Suddenly data platforms had opinions about whitespace.

The shift wasn't cosmetic. It was philosophical. These tools recognized that the people querying data weren't all DBAs anymore — they were analysts, PMs, marketers. The interface had to flatten the learning curve without dumbing down the power. That's a brutal design constraint.

What emerged is a distinct aesthetic: structured density with breathing room. Dark-mode-first palettes that reduce eye strain during long sessions. Tables that actually communicate hierarchy through subtle color shifts rather than heavy borders. Status indicators that parse at a glance. The futuristic feel isn't decoration — it signals competence. When you're trusting a tool with your company's data infrastructure, it better look like it knows what it's doing.

## DESIGN.md

---
version: "alpha"
name: "Estilo de Dados Empresariais"
description: "Robust and secure landing page for an Autonomous Database. Ideal for landing pages, modern websites. AI-ready template."
colors:
  primary: "#F80000"
  secondary: "#000080"
  tertiary: "#FFFFFF"
  neutral: "#666666"
  surface: "#ADD8E6"
  accent: "#008000"
typography:
  h1:
    fontFamily: Helvetica
    fontSize: 2.5rem
    fontWeight: 700
  body-md:
    fontFamily: Helvetica
    fontSize: 1rem
    fontWeight: 400
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    padding: 12px
---

## Overview

Robust and secure landing page for an Autonomous Database. Ideal for landing pages, modern websites. AI-ready template. Enterprise data interfaces spent decades looking like they hated their users. Gray rows, tiny monospace type, zero hierarchy. The database was powerful — the UI was punishment. Then Snowflake showed up and proved you could wrap petabyte-scale queries in something that didn't feel like a mainframe terminal. Databricks followed, leaning into notebooks and collaborative workflows. Suddenly data platforms had opinions about whitespace.

The shift wasn't cosmetic. It was philosophical. These tools recognized that the people querying data weren't all DBAs anymore — they were analysts, PMs, marketers. The interface had to flatten the learning curve without dumbing down the power. That's a brutal design constraint.

What emerged is a distinct aesthetic: structured density with breathing room. Dark-mode-first palettes that reduce eye strain during long sessions. Tables that actually communicate hierarchy through subtle color shifts rather than heavy borders. Status indicators that parse at a glance. The futuristic feel isn't decoration — it signals competence. When you're trusting a tool with your company's data infrastructure, it better look like it knows what it's doing.

- Density: 5/10 — Balanced
- Variance: 2/10 — Structured
- Motion: 4/10 — Subtle

- **Style:** Robust, Secure, Professional
- **Keywords:** database, cloud, enterprise, autonomous, AI, secure, scalable, reliable, professional, structured
- **Era:** 2026+ Data Intelligence
- **Light/Dark:** ✓ Full / ✗ No

## Colors

- **Vermelho Corporativo** (#F80000) — Error states, destructive actions
- **Azul Escuro** (#000080) — Dark surface, primary background
- **Branco** (#FFFFFF) — Light surface, card backgrounds
- **Cinza** (#666666) — Secondary text, borders, muted elements
- **Azul Claro** (#ADD8E6) — Secondary accent
- **Verde** (#008000) — Success states, positive indicators
- **Laranja** (#FFA500) — Warm accent, call-to-action secondary
- **Preto** (#000000) — Deep contrast surface


## Typography

- **Display / Hero:** Helvetica — Weight 700, tight tracking, used for headline impact
- **Body:** Helvetica — Weight 400, 16px/1.6 line-height, max 72ch per line
- **UI Labels / Captions:** Helvetica — 0.875rem, weight 500, slight letter-spacing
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

Visualizações de dados complexos, diagramas de arquitetura de nuvem, brilhos sutis em elementos de segurança, tipografia corporativa e limpa, micro-interações de status de sistema, elementos modulares, animações de fluxo de dados.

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

- Do Visualizações de dados
- Do Diagramas de arquitetura
- Do Brilhos de segurança
- Do Tipografia corporativa
- Do Micro-interações de status
- Do Animações de fluxo de dados.


## Use Case

Landing pages, Modern websites


---
Source: https://designmd.app/library/estilo-de-dados-empresariais
Download: https://designmd.app/library/estilo-de-dados-empresariais/design.md
Library: https://designmd.app/library
