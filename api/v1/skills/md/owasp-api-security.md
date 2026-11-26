---
name: owasp-api-security
description: Harden REST and GraphQL APIs against BOLA, mass assignment, SSRF, injection, and abuse with strict authz and rate limits.
license: MIT
---
# OWASP API Top 10 Defense

## Objective
Prevent the highest-impact API vulnerabilities through server-side ownership checks, allowlisted inputs, and defense in depth.

## Playbook
1. **Object & Function-Level Authorization**:
   - Verify resource ownership (`record.ownerId === auth.uid`) on every read, update, and delete — never rely solely on route authentication or client-sent user IDs.
2. **Input & Output Hygiene**:
   - Validate all payloads against explicit allowlist schemas to prevent mass assignment; serialize explicit response DTOs so internal fields never leak.
3. **SSRF & Injection Protection**:
   - Use parameterized SQL/ORM queries exclusively; block private IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, IPv6 ULA) before fetching user-supplied URLs.
4. **Abuse & Security Headers**:
   - Apply per-IP and per-identity rate limits on auth and expensive endpoints, enforce strict CORS allowlists, and return safe generic errors to clients.
