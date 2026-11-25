---
name: parallel-subagent-orchestration
description: "Coordinate parallel tool-using subagents with a shared Task Ledger, specialist model routing, and circuit-breaker verification."
category: engineering
user-invocable: true
---
# Parallel Subagent Orchestration

## Pattern
1. Write the high-level goal and steps to the persistent `TaskLedger` first (`update_task_ledger` / `manage_execution_plan`).
2. Partition independent slices (research sources, backend vs frontend modules, security vs performance audit) and dispatch via `fan_out_tasks` or `spawn_subagent`.
3. Never repeat an identical failing tool call 3× — record dead ends in the ledger and pivot strategy immediately.
4. Synthesize verified subagent outputs with concrete file/URL citations.
