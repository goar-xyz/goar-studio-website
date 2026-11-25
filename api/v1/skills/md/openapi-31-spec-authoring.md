---
name: openapi-31-spec-authoring
description: "Design AI-friendly OpenAPI 3.1.0 specs with deterministic operationIds, concise descriptions, typed parameters, and zero-CORS static hosting."
category: api-integration
user-invocable: true
---
# AI-Ready OpenAPI 3.1.0 Authoring

## Rules
1. Give every operation a concise, unique snake_case `operationId` (`list_items`, `get_item_by_slug`) under 48 characters.
2. Keep descriptions concrete: state exact query filters, required path params, auth header format, and response shape.
3. Include realistic `examples` and `servers` URLs so OpenAPI importers (Goar Studio, Postman, Swagger UI) bind endpoints in one click.
