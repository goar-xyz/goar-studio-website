---
name: oauth21-pkce-mobile-web
description: "Implement OAuth 2.1 + PKCE authentication flows with S256 code challenges, automatic refresh rotation, and encrypted token storage."
category: security
user-invocable: true
---
# OAuth 2.1 + PKCE Implementation Guide

## Security Invariants
1. Always use `code_challenge_method=S256` with cryptographically random 32+ byte `code_verifier` and `state`.
2. Never embed client secrets in static websites or mobile APKs; use public PKCE clients or backend token exchanges.
3. On HTTP 401 responses, perform a single serialized refresh-token exchange and retry idempotently.
