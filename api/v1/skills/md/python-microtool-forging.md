---
name: python-microtool-forging
description: "Forge, statically validate, and execute reusable Python 3 micro-tools under workspace/tools/ with clean JSON stdin/stdout contracts."
category: engineering
user-invocable: true
---
# Dynamic Python Micro-Tool Forging

## Standards
1. Every forged micro-tool accepts JSON via `GOAR_TOOL_ARGS` or `sys.argv[1]` and emits strict JSON to `stdout`.
2. Pass static safety gates: zero destructive filesystem calls, explicit timeouts on network calls, and deterministic exit codes.
3. Document purpose on line 1 (`# goar_tool_desc: ...`) so tool scanners auto-index it for future runs and subagents.
