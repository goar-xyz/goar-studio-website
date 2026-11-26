---
name: core-web-vitals-perf
description: Diagnose and optimize LCP, INP, and CLS with asset preloading, WebP/AVIF sizing, font subsets, and main-thread budgeting.
license: MIT
---
# Core Web Vitals & LCP Tuning

## Objective
Achieve fast first paint, zero layout shift, and responsive interactions on both desktop and mid-tier mobile devices.

## Playbook
1. **Largest Contentful Paint (LCP < 2.5s)**:
   - Preload hero images with `fetchpriority="high"`, serve right-sized WebP/AVIF assets, and eliminate render-blocking scripts in `<head>`.
2. **Cumulative Layout Shift (CLS < 0.1)**:
   - Always declare explicit `width`/`height` or `aspect-ratio` on images, videos, and dynamic cards; load fonts with `font-display: swap`.
3. **Interaction to Next Paint (INP < 200ms)**:
   - Code-split heavy charts/editors, debounce search handlers, virtualize large lists, and move expensive computation off the main thread.
