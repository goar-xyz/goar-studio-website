---
name: workspace-and-automation
description: "Manage notes, documents, calendar events, workspace files, Linux sandbox commands, SSH hosts, and recurring automations seamlessly."
short-description: "Files, notes, documents, calendar, Linux sandbox, and scheduled tasks"
when-to-use: "When organizing files, drafting documents, managing notes/calendar, running Linux commands, or scheduling recurring tasks"
allowed-tools: file_read, file_write, file_edit, run_shell, notes_create, calendar_create, schedule_task
triggers: file, folder, note, document, calendar, reminder, schedule, terminal, linux, ssh, vps, sandbox
user-invocable: true
disable-model-invocation: false
category: goar_capabilities
modes: ask, build, interactive
---
# Workspace & Automation

## Workflow
1. **Inspect Before Modifying**: Check existing files, notes, or schedules so edits stay clean and non-destructive.
2. **Automate Repetitive Work**: Turn recurring requests into scheduled Goar tasks or clean shell scripts automatically.
3. **Keep Outputs Organized**: Save generated documents, exports, and scripts into clear paths and summarize what was created or updated.
