---
name: api-and-mcp-integration
short-description: "Dynamic OpenAPI/Swagger tool binding via API Hub, Model Context Protocol (MCP) server tools, REST/GraphQL APIs, and database schemas."
category: systems_and_security
modes: build, ask, interactive
bots: architect, aegis
tools: discover_tools, execute_shell_command, file_write, file_edit
triggers: api, openapi, swagger, mcp, rest, graphql, webhook, websocket, endpoint, postgres, sql, sqlite, database, schema, migration, oauth, token
user-invocable: true
---
# API Hub, MCP Servers & Backend Data Architecture

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Ask`, `Interactive`
- **Aligned Specialists**: `@architect`, `@aegis`
- **Primary Tools**: `discover_tools`, `execute_shell_command`, `file_write`, `file_edit`

## Integration Workflow
1. **Dynamic Tool Discovery**:
   - Call `discover_tools(query="...")` to bind connected Model Context Protocol (MCP) server tools and imported API Hub OpenAPI/Swagger endpoints on demand.
2. **REST, GraphQL & Webhook Engineering**:
   - Validate request/response schemas, authentication headers (Bearer, HMAC, OAuth2), idempotency keys, rate-limit retries, and error payloads.
3. **Database & Schema Design**:
   - Design normalized SQL/NoSQL schemas, composite indexes, safe forward-compatible migrations, and parameterized queries.