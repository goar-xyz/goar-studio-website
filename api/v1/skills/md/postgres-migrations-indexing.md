---
name: postgres-migrations-indexing
description: Execute lock-safe PostgreSQL schema migrations, concurrent indexes, EXPLAIN ANALYZE tuning, and safe expand-contract rollouts.
license: MIT
---
# Zero-Downtime Postgres Migrations

## Objective
Evolve production PostgreSQL schemas without table-locking outages or query regressions.

## Playbook
1. **Expand-Contract Pattern**:
   - Add nullable columns or new tables first, dual-write from application code, backfill in small throttled batches, then switch reads and drop legacy columns in a separate release.
2. **Lock-Safe DDL**:
   - Always create indexes with `CREATE INDEX CONCURRENTLY` outside a transaction block.
   - Set explicit `lock_timeout = '3s'` and `statement_timeout` on migration sessions so blocked DDL aborts cleanly instead of queuing traffic.
   - Add `NOT NULL` constraints via `CHECK (col IS NOT NULL) NOT VALID` followed by `VALIDATE CONSTRAINT`.
3. **Query & Index Verification**:
   - Inspect hot queries with `EXPLAIN (ANALYZE, BUFFERS)`, verify composite index column order (equality before range), and eliminate N+1 round-trips.
