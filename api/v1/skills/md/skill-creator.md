---
name: skill-creator
description: "Author clean, reusable Claude Agent SDK SKILL.md playbooks with valid YAML frontmatter, concise triggers, and deterministic steps."
short-description: "Create clean Claude Agent SDK SKILL.md playbooks"
when-to-use: "When creating, editing, or packaging a new reusable skill for Goar"
allowed-tools: create_skill_file, edit_skill_file, read_skill_file, list_skill_files
triggers: create skill, new skill, write skill, skill creator, skill.md, playbook
user-invocable: true
disable-model-invocation: false
category: claude_sdk_core
modes: ask, build, interactive
---
# Skill Creator (Claude Agent SDK Standard)

## SKILL.md Format
Every skill must start with clean YAML frontmatter:
```yaml
---
name: kebab-case-slug
description: "One concise sentence explaining what the skill does and when to trigger it."
when-to-use: "Clear natural-language trigger conditions"
allowed-tools: tool_a, tool_b
user-invocable: true
---
```

## Authoring Rules
1. Keep skills focused on one clear job — avoid bloated catch-all manuals.
2. Write short, numbered, deterministic workflow steps instead of prose essays.
3. Avoid hardcoding credentials, fragile URLs, or platform-specific noise.
4. Save with `create_skill_file` and verify it appears cleanly in `list_skill_files`.
