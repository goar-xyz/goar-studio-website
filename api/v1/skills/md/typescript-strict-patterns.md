---
name: typescript-strict-patterns
description: Write zero-any TypeScript using discriminated unions, exhaustive switches, branded IDs, and runtime boundary validation.
license: MIT
---
# Strict TypeScript Architecture

## Objective
Catch entire classes of runtime bugs at compile time while keeping types readable and ergonomic for teams.

## Playbook
1. **Compiler Strictness**:
   - Enable `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true` in `tsconfig.json`.
   - Ban `any` and unsafe casts (`as unknown as ...`); narrow `unknown` inputs with type guards or schema parsers at I/O boundaries.
2. **State Modeling**:
   - Model async states and domain variants with discriminated unions (`{ status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; message: string }`) rather than bags of optional booleans.
   - Enforce exhaustive handling via `const _exhaustive: never = value`.
3. **API & Domain Clarity**:
   - Derive request/response types from a single source of truth (OpenAPI, Zod, or database schema) to prevent client-server drift.
