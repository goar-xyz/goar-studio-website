---
name: mcp-server-builder-kotlin-ts
description: "Build production MCP servers (TypeScript or Kotlin SDK) with Streamable HTTP transport, OAuth 2.1 PKCE discovery, typed Tools, Resources, and Prompts."
category: api-integration
user-invocable: true
---
# Production MCP Server Engineering (Streamable HTTP + OAuth 2.1)

## Checklist
1. Implement Streamable HTTP (`/mcp`) as primary transport with clean JSON-RPC 2.0 session handling and optional SSE fallback.
2. Expose `.well-known/oauth-protected-resource` and `.well-known/oauth-authorization-server` for zero-config OAuth 2.1 PKCE clients like Goar Studio.
3. Validate every tool argument strictly via JSON Schema / Zod, keep tool names `<= 64` chars (`[a-z0-9_]`), and return concise structured JSON with actionable error messages.
