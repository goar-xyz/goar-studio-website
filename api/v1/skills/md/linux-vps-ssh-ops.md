---
name: linux-vps-ssh-ops
description: Provision and operate headless Linux servers with Ed25519 SSH, UFW firewalls, systemd services, reverse proxies, and log triage.
license: MIT
---
# Headless Linux VPS & SSH Ops

## Objective
Configure resilient, locked-down Linux servers and troubleshoot live services cleanly over SSH without disrupting active traffic.

## Playbook
1. **SSH & Firewall Baseline**:
   - Enforce Ed25519 key authentication, disable root password login in `/etc/ssh/sshd_config`, and test with `sshd -t` before reloading.
   - Enable `ufw` or `nftables` allowing only SSH (22) and HTTP/HTTPS (80, 443); keep databases and admin ports bound strictly to `127.0.0.1`.
2. **Systemd Service Management**:
   - Run long-lived daemons as dedicated unprivileged users with `Restart=on-failure`, `RestartSec=3`, and explicit `EnvironmentFile` permissions (`0600`).
3. **Fast Incident Triage**:
   - Check `systemctl status`, `journalctl -u <svc> -n 100 --no-pager`, `ss -tulpn`, `df -h`, and `free -h` before changing configs.
   - Validate reverse proxy configs (`nginx -t` / `caddy validate`) prior to reload.
