---
name: docker-container-hardening
description: Build minimal multi-stage Dockerfiles with non-root users, pinned digests, healthchecks, and zero leaked secrets.
license: MIT
---
# Multi-Stage Docker Hardening

## Objective
Ship small, reproducible, least-privilege container images with fast layer caching and strong runtime isolation.

## Playbook
1. **Multi-Stage Builds**:
   - Compile dependencies in a builder stage and copy only runtime artifacts into `distroless`, `alpine`, or `slim` runtime images.
   - Order `COPY package*.json` / `requirements.txt` before source copy so dependency layers stay cached.
2. **Least Privilege & Security**:
   - Create and switch to a dedicated non-root `USER`, mount read-only root filesystems where possible, and drop unnecessary Linux capabilities.
   - Never pass secrets via `ARG` or bake `.env` files into image layers; use BuildKit `--mount=type=secret` and runtime env injection.
3. **Supply Chain & Reproducibility**:
   - Pin base image tags (and digests for production) and maintain a strict `.dockerignore` excluding `.git`, tests, and local caches.
4. **Health & Graceful Shutdown**:
   - Use `exec`-form `ENTRYPOINT`/`CMD` so PID 1 receives `SIGTERM`, and define a lightweight `HEALTHCHECK`.
