---
name: seo-structured-data
description: Optimize canonical URLs, OpenGraph cards, XML sitemaps, JSON-LD structured data, and semantic crawlability for web apps.
license: MIT
---
# Technical SEO & JSON-LD Schema

## Objective
Ensure search engines, social previews, and AI discovery crawlers index every public page accurately and cleanly.

## Playbook
1. **Metadata & Canonicals**:
   - Give every route a unique `<title>` (<= 60 chars), crisp `<meta name="description">` (120-155 chars), self-referencing `<link rel="canonical">`, and complete OpenGraph + Twitter card tags.
2. **Structured Data (JSON-LD)**:
   - Emit valid `schema.org` JSON-LD (`SoftwareApplication`, `WebSite`, `Article`, `FAQPage`, `BreadcrumbList`) matching visible page content verbatim.
3. **Crawl Hygiene**:
   - Maintain clean `robots.txt`, updated `sitemap.xml`, fast HTTP 200 responses, and clean 301 redirects for retired paths without redirect chains.
