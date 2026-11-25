---
name: subagents-and-memory
short-description: "Multi-agent orchestration, background subagent spawning, @bot specialist consultation, and persistent memory management."
category: core_architecture
modes: ask, build
bots: goar
tools: spawn_subagent, await_subagents, list_hermes_bots, consult_hermes_bot, save_memory, update_active_memory, create_skill_file, edit_skill_file
triggers: subagent, delegate, parallel, orchestrate, bot, architect, aegis, quant, atlas, muse, memory, remember, skill, playbook
user-invocable: true
---
# Subagents, Specialist Bots & Dynamic Memory

## Dynamic Trigger & Tool Binding
- **Aligned Specialists**: `@goar` coordinating `@architect`, `@aegis`, `@quant`, `@atlas`, `@muse`
- **Primary Tools**: `spawn_subagent`, `await_subagents`, `list_hermes_bots`, `consult_hermes_bot`, `save_memory`, `update_active_memory`, `create_skill_file`, `edit_skill_file`

## Execution Workflow
1. **Parallel Subagent Delegation**: For multi-part tasks, spawn isolated background workers via `spawn_subagent(role, task)` and synchronize results with `await_subagents`.
2. **Specialist `@bot` Consultation**:
   - `@architect`: Full-stack web apps, 2D/3D Game Studio, and software architecture.
   - `@aegis`: Linux PRoot sandbox, SSH/VPS fleet administration, and OWASP security audits.
   - `@quant`: Python quantitative finance, data science, and Stripe/PayPal/Shopify commerce.
   - `@atlas`: Deep primary-source web research, OSINT, and browser automation.
   - `@muse`: Generative image/video synthesis and executive PDF/DOCX/CSV documents.
3. **Dynamic Skill Evolution**: When a new repeatable workflow succeeds, package it into a reusable markdown playbook with `create_skill_file` or refine existing playbooks via `edit_skill_file`.