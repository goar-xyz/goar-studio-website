---
name: devops-linux-workbench
short-description: "On-device PRoot Linux sandbox, remote SSH/VPS fleet administration, polyglot toolchains, and container/cloud orchestration."
category: systems_and_security
modes: build
bots: aegis, architect
tools: execute_shell_command, sandbox_exec, ssh_exec, file_write, file_edit, file_read
triggers: linux, sandbox, proot, ssh, vps, server, docker, container, kubernetes, terraform, aws, cloud, systemd, bash, shell, python, rust, go, kotlin, git, ci, cd
user-invocable: true
---
# Linux Sandbox, SSH Fleet & Polyglot DevOps Workbench

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`
- **Aligned Specialists**: `@aegis`, `@architect`
- **Primary Tools**: `execute_shell_command`, `file_write`, `file_edit`, `file_read`

## Execution Workflow
1. **Polyglot Linux Execution**:
   - Run commands in the local PRoot Linux sandbox or configured remote SSH hosts.
   - Install required packages non-interactively (`apk add --no-cache`, `apt-get install -y`, `pip install --quiet`, `npm install --no-fund --no-audit`).
2. **Infrastructure & Fleet Operations**:
   - Inspect process health, systemd units, open ports (`ss -tulpn`), disk/memory telemetry (`df -h`, `free -m`), and container logs.
   - Author reproducible multi-stage `Dockerfile`s, `docker-compose.yml` stacks, Terraform modules, and GitHub Actions CI/CD workflows.
3. **Verification**:
   - Always check command exit codes and stdout/stderr before reporting completion.