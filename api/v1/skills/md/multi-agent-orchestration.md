---
name: multi-agent-orchestration
description: Coordinate planner, worker, and verifier agents with bounded context windows, explicit tool scopes, and durable state.
license: MIT
---
# Multi-Agent Handoffs & Context

## Objective
Structure autonomous agent workflows so complex multi-step tasks stay reliable, inspectable, and within context budgets.

## Playbook
1. **Plan-Approve-Execute Loop**:
   - Decompose multi-file or multi-tool work into an explicit numbered checklist before mutating external state.
   - Pause for user approval on destructive, public, or billing-impacting actions.
2. **Least-Privilege Delegation**:
   - Give research subagents read-only tools and narrow briefs; reserve write/deploy tools for scoped implementation workers.
   - Pass compact structured handoff summaries (files touched, verified facts, open blockers) instead of raw transcripts.
3. **Context Hygiene**:
   - Summarize long tool outputs into durable artifacts or state tables before context exceeds 65% capacity.
4. **Independent Verification**:
   - Run automated tests, linters, or a read-only verifier pass before reporting completion.
