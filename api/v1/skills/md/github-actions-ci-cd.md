---
name: github-actions-ci-cd
description: Architect fast, pinned GitHub Actions workflows with dependency caching, concurrency cancellation, and OIDC cloud deploys.
license: MIT
---
# Fast GitHub Actions CI/CD

## Objective
Keep pull-request feedback loops under 5 minutes while enforcing strict supply-chain security on deployment jobs.

## Playbook
1. **Speed & Concurrency**:
   - Add `concurrency: { group: "${{ github.workflow }}-${{ github.ref }}", cancel-in-progress: true }` on PR workflows.
   - Split lint, typecheck, unit tests, and builds into parallel jobs with native package-manager caching.
2. **Hardened Permissions**:
   - Declare top-level `permissions: { contents: read }` and elevate permissions only on specific release jobs.
   - Pin third-party actions to full commit SHAs and authenticate to cloud providers via short-lived OIDC tokens instead of static keys.
3. **Safe Deployments**:
   - Gate production environments behind required reviewers or passing smoke checks, and upload build artifacts for reproducible rollbacks.
