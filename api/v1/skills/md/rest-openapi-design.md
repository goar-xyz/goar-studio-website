---
name: rest-openapi-design
description: Design consistent, agent-friendly REST APIs with OpenAPI 3.1 specs, cursor pagination, RFC 9457 errors, and safe versioning.
license: MIT
---
# OpenAPI 3.1 REST API Design

## Objective
Publish intuitive, backward-compatible HTTP APIs that both human developers and AI agents can consume reliably on the first try.

## Playbook
1. **Resource & Verb Consistency**:
   - Use plural nouns (`/v1/projects/{id}/deployments`), standard HTTP semantics (`GET` idempotent, `POST` create, `PATCH` partial update), and stable ISO-8601 UTC timestamps.
2. **Pagination & Filtering**:
   - Prefer opaque cursor pagination (`cursor`, `limit`, `next_cursor`, `has_more`) on growing collections so concurrent inserts never duplicate or skip rows.
3. **Structured Error Envelopes**:
   - Return RFC 9457 Problem Details (`type`, `title`, `status`, `detail`, `errors[]`) with actionable error codes and `request_id` headers.
4. **Contract-First Docs**:
   - Keep `openapi.json` synced with concrete request/response examples and validate breaking changes in CI.
