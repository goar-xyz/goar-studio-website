---
name: static-github-pages-rest-api
description: "Architect static GitHub Pages JSON + Markdown REST APIs with /api/v1/ versioning, OpenAPI 3.1.0 schema, llms.txt, and global Fastly CDN caching."
category: cloud
user-invocable: true
---
# Static GitHub Pages REST API Architecture

## Blueprint
1. Place `.nojekyll` in the repository root so `_` and `.well-known/` paths serve cleanly.
2. Version endpoints under `/api/v1/<resource>/index.json` (lightweight searchable index) and `/api/v1/<resource>/md/<slug>.md` (lazy-loaded full payloads).
3. Publish `/api/v1/openapi.json` and `/llms.txt` at the root so AI agents and SDK generators discover every endpoint automatically.
4. GitHub Pages automatically sends permissive `Access-Control-Allow-Origin: *` headers on static JSON and Markdown files, making every endpoint instantly usable from browsers, mobile apps, and agents.
