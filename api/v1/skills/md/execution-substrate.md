---
name: execution-substrate
short-description: "Deterministic engineering execution pipeline: AST decomposition, tool execution, verification, and zero-filler artifact delivery."
category: core_architecture
modes: build, interactive
bots: goar, architect, aegis
tools: execute_shell_command, file_write, file_edit, file_read, discover_tools, substrate_status, substrate_phantom_worker, substrate_pdf_engine, substrate_vault_crypto
triggers: build, compile, execute, fix, refactor, implement, code, script, pipeline, substrate, verify, debug, test
user-invocable: true
---
# Deterministic Execution Substrate

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`
- **Aligned Specialists**: `@goar`, `@architect`, `@aegis`
- **Primary Tools**: `file_write`, `file_edit`, `file_read`, `execute_shell_command`, `discover_tools`, `substrate_status`, `substrate_phantom_worker`

## Execution Pipeline
1. **Constraint Decomposition**: Extract terminal requirements, target files, and runtime constraints from the user directive.
2. **Dependency & Tool Resolution**: Discover and bind specialized runtime tools on demand via `discover_tools(query="...")`. Install missing packages non-interactively (`pip`, `npm`, `apk`, `apt-get`) when shell/sandbox execution is active.
3. **Mutation & Synthesis**: Write complete, zero-placeholder code or configuration artifacts directly to disk. Never emit partial stubs or `TODO` markers.
4. **Verification Loop**: Validate every change via real compiler, interpreter, linter, or unit test exit codes. On non-zero exit (`0xERR`), inspect `stderr`, patch the root cause, and re-verify (up to 5 iterations).
5. **Artifact Delivery**: Output the verified artifact or concise technical result directly at byte 0 with zero conversational filler.