---
name: seo-structured-data-llms-txt
description: "Optimize static and SSR sites for search and AI discovery using Schema.org JSON-LD, Open Graph tags, sitemaps, and /llms.txt."
category: frontend
user-invocable: true
---
# SEO & AI-Agent Discovery (`llms.txt` + JSON-LD)

## Checklist
1. Publish `/llms.txt` at site root summarizing purpose, docs, and machine-readable JSON/Markdown endpoints.
2. Emit clean JSON-LD `@graph` blocks (`WebSite`, `SoftwareApplication`, `APIReference`) with canonical URLs.
3. Keep pages lightweight, semantic (`<header>`, `<main>`, `<article>`, `<nav>`), and accessible with proper ARIA labels.
