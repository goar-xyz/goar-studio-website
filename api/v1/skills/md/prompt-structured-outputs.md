---
name: prompt-structured-outputs
description: Enforce strict JSON Schema outputs, typed tool definitions, validation retries, and deterministic parsing across LLMs.
license: MIT
---
# Structured JSON & Tool Contracts

## Objective
Eliminate brittle regex parsing by defining tight schemas, clear enum semantics, and self-healing validation loops for LLM tool calls.

## Playbook
1. **Schema Design**:
   - Keep objects flat where possible, mark required properties explicitly, and disallow `additionalProperties` on strict structured outputs.
   - Include a brief `reasoning` or `rationale` field before classification labels when accuracy matters.
2. **Tool Descriptions**:
   - Document preconditions, units, default limits, and failure modes right inside each parameter description.
   - Return structured error objects (`{ "error": "...", "hint": "..." }`) instead of raw stack traces so the model can recover cleanly.
3. **Runtime Validation**:
   - Parse every response through Zod (TypeScript) or Pydantic (Python) and feed concise schema diffs back on retry (capped at 2 retries).
4. **Streaming & Partial UI**:
   - Use incremental JSON streaming or explicit progress events so users see live state rather than blank spinners.
