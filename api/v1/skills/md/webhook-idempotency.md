---
name: webhook-idempotency
description: Verify HMAC webhook signatures, deduplicate retries with idempotency keys, and process async events without dropped orders.
license: MIT
---
# Resilient Webhooks & Idempotency

## Objective
Ensure payment, auth, and third-party webhook pipelines handle duplicate deliveries, out-of-order events, and traffic spikes safely.

## Playbook
1. **Signature & Replay Defense**:
   - Verify HMAC signatures against the exact raw request body using constant-time comparison and reject timestamps older than 5 minutes.
2. **Fast Ack + Durable Queue**:
   - Persist the raw event with a `UNIQUE(provider, event_id)` constraint and return `200 OK` immediately before running slow downstream side effects.
3. **Idempotent Processing**:
   - Design state transitions as idempotent upserts keyed by `event_id` or `idempotency_key` so retries never double-charge or double-provision.
4. **Dead-Letter Observability**:
   - Route exhausted retries to a dead-letter table with replay tooling and structured alerting.
