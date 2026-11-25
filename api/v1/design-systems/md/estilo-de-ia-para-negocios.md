---
title: "Estilo de IA para Negócios — DESIGN.md"
description: "Professional and data-driven landing page for a sales AI platform. Ideal for landing pages, modern websites. AI-ready template."
canonical: "https://designmd.app/library/estilo-de-ia-para-negocios"
last-updated: 2026-11-13
---

# Estilo de IA para Negócios — DESIGN.md

> Professional and data-driven landing page for a sales AI platform. Ideal for landing pages, modern websites. AI-ready template.

## When to Use

Reach for this style when you're designing anything that sits at the intersection of data, automation, and human decision-making. CRM platforms, revenue intelligence dashboards, sales copilots, pipeline forecasting tools, lead scoring interfaces. It works when your product needs to communicate 'we're AI-powered' without descending into generic tech-bro gradients. Best suited for B2B products where trust and clarity matter more than delight — where the user is a sales rep at 4pm on a Thursday, not someone browsing for fun.

**Use case:** Landing pages, Modern websites

## Historical Context

Salesforce didn't just build a CRM — they invented what business software looks like. That blue-and-white dashboard language, the card-based layouts, the endless sidebar navigation. HubSpot came along and softened it. Rounded corners, friendlier type, orange accents that said 'hey, enterprise doesn't have to feel like a tax form.' Together they established the visual grammar of B2B SaaS: data-dense but approachable, functional but not brutalist.

Now AI is reshaping that entire surface. The CRM interface is no longer just a place to log calls — it's predictive, conversational, ambient. Gong, Clari, People.ai — they're layering intelligence on top of pipeline views, turning static tables into living dashboards that surface insights before you ask. The design challenge shifted: how do you make a machine's confidence score feel trustworthy? How do you visualize automation without making salespeople feel replaced?

The best work in this space makes complexity disappear. Not by hiding it — by choreographing it. Progressive disclosure, contextual AI suggestions that fade in at the right moment, automation flows that read like sentences rather than flowcharts. The aesthetic is clean but charged. Futuristic without being sci-fi. It says: this tool is smarter than you, and that's okay.

## DESIGN.md

---
version: "alpha"
name: "Estilo de IA para Negócios"
description: "Professional and data-driven landing page for a sales AI platform. Ideal for landing pages, modern websites. AI-ready template."
colors:
  primary: "#00A1E0"
  secondary: "#FFFFFF"
  tertiary: "#333333"
  neutral: "#F2F2F2"
  surface: "#008000"
  accent: "#FFA500"
typography:
  h1:
    fontFamily: Helvetica
    fontSize: 2.5rem
    fontWeight: 700
  body-md:
    fontFamily: Helvetica
    fontSize: 1rem
    fontWeight: 400
rounded:
  sm: 4px
  md: 8px
  lg: 12px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.sm}"
    padding: 12px
---

## Overview

Professional and data-driven landing page for a sales AI platform. Ideal for landing pages, modern websites. AI-ready template. Salesforce didn't just build a CRM — they invented what business software looks like. That blue-and-white dashboard language, the card-based layouts, the endless sidebar navigation. HubSpot came along and softened it. Rounded corners, friendlier type, orange accents that said 'hey, enterprise doesn't have to feel like a tax form.' Together they established the visual grammar of B2B SaaS: data-dense but approachable, functional but not brutalist.

Now AI is reshaping that entire surface. The CRM interface is no longer just a place to log calls — it's predictive, conversational, ambient. Gong, Clari, People.ai — they're layering intelligence on top of pipeline views, turning static tables into living dashboards that surface insights before you ask. The design challenge shifted: how do you make a machine's confidence score feel trustworthy? How do you visualize automation without making salespeople feel replaced?

The best work in this space makes complexity disappear. Not by hiding it — by choreographing it. Progressive disclosure, contextual AI suggestions that fade in at the right moment, automation flows that read like sentences rather than flowcharts. The aesthetic is clean but charged. Futuristic without being sci-fi. It says: this tool is smarter than you, and that's okay.

- Density: 5/10 — Balanced
- Variance: 4/10 — Moderate
- Motion: 4/10 — Subtle

- **Style:** Professional, Data-Driven, User-Centric
- **Keywords:** CRM, AI, sales, business, intelligence, data-driven, professional, intuitive, connected, efficient
- **Era:** 2026+ Business Intelligence
- **Light/Dark:** ✓ Full / ✗ No

## Colors

- **Azul Negócios** (#00A1E0) — Accent highlight, links and focus states
- **Branco** (#FFFFFF) — Light surface, card backgrounds
- **Cinza Escuro** (#333333) — Dark surface, primary background
- **Cinza Claro** (#F2F2F2) — Secondary text, borders, muted elements
- **Verde** (#008000) — Success states, positive indicators
- **Laranja** (#FFA500) — Warm accent, call-to-action secondary
- **Roxo** (#800080) — Accent color, emphasis elements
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

Visualizações de dados interativas, diagramas de fluxo de trabalho, brilhos sutis em elementos de IA, tipografia limpa (sans-serif), micro-interações de feedback, elementos modulares, animações de progresso de vendas.

- **Physics:** Ease-out curves, 200-300ms duration. Smooth and predictable.
- **Entry animations:** Fade + translate-Y (16px → 0) over 420ms ease-out. Staggered cascades for lists: 80ms between items.
- **Hover states:** Subtle color shift + shadow adjustment over 200ms.
- **Page transitions:** Fade only (200ms).
- **Performance:** Only transform and opacity animated. No layout-triggering properties.


## Shapes

Base corner radius: 4px. See rounded tokens in front matter for the full scale.


## Components

- **Primary Button:** Rounded (4px) shape. Accent color fill. Hover: 8% darken + subtle lift shadow. Active: -1px translate tactile press. Font weight 600. No outer glows.
- **Secondary / Ghost Button:** Outline variant. 1.5px border in muted color. Text in primary color. Hover: subtle background fill.
- **Cards:** Rounded (4px) corners. Surface background. Subtle shadow (0 2px 12px rgba(0,0,0,0.06)). 1px border stroke.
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

- Do Visualizações de dados interativas
- Do Diagramas de fluxo de trabalho
- Do Brilhos de IA
- Do Tipografia limpa
- Do Micro-interações de feedback
- Do Animações de progresso de vendas.


## Use Case

Landing pages, Modern websites


---
Source: https://designmd.app/library/estilo-de-ia-para-negocios
Download: https://designmd.app/library/estilo-de-ia-para-negocios/design.md
Library: https://designmd.app/library
