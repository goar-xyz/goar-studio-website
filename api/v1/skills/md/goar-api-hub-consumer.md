---
name: goar-api-hub-consumer
description: "Consume Goar Studio's static GitHub Pages REST API & OpenAPI 3.1.0 spec to dynamically load Skills, DESIGN.md files, APIs, and MCP endpoints."
category: api-integration
user-invocable: true
---
# Goar Studio Open API Consumer

## Endpoints (`https://goar-xyz.github.io/goar-studio-website`)
- `GET /api/v1/index.json` — Root discovery manifest with counts & links
- `GET /api/v1/openapi.json` — Complete OpenAPI 3.1.0 schema (1-tap importable into Goar Studio, Postman, or ChatGPT Actions)
- `GET /api/v1/skills/index.json` & `/api/v1/skills/md/{slug}.md` — All verified `SKILL.md` playbooks
- `GET /api/v1/design-systems/index.json` & `/api/v1/design-systems/md/{slug}.md` — 800+ `DESIGN.md` visual specs
- `GET /api/v1/apis/index.json` — 150+ Zero-Key & Pro REST APIs with live test URLs
- `GET /api/v1/mcp/index.json` — 32+ Official Streamable HTTP & SSE MCP servers
