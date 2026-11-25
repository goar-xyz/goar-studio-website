---
name: find-skills
description: "Discover and import Claude Agent SDK (SKILL.md) playbooks on demand from Anthropic's official skills catalog, GitHub repositories, and tool providers."
short-description: "Find and import Claude-standard SKILL.md playbooks from providers"
when-to-use: "When the user wants a new capability, specialized workflow, or asks to find, browse, or install skills"
allowed-tools: find_remote_skills, import_skill_from_url, list_skill_files, read_skill_file, web_search
triggers: find skills, find-skills, install skill, import skill, claude skill, skill catalog, add skill, discover skill
user-invocable: true
disable-model-invocation: false
category: claude_sdk_core
modes: ask, build, interactive, research
---
# Find & Import Skills (Claude Agent SDK)

## Workflow
1. **Search First**: Call `find_remote_skills(query="...")` to search Anthropic's official Claude Agent SDK skills (`anthropics/skills`) and public GitHub `SKILL.md` providers.
2. **Verify Relevance**: Prefer official Anthropic/provider `SKILL.md` playbooks with clean YAML frontmatter (`name`, `description`) and focused instructions.
3. **Install Directly**: Call `import_skill_from_url(url="...")` to install the chosen skill into Goar's active library, then immediately apply it to the user's task.
4. **Fallback Authoring**: If no external skill matches, read `skill-creator.md` and author a clean, reusable local skill with `create_skill_file`.
