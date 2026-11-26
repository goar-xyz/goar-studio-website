---
name: oauth2-pkce-security
description: Implement secure OAuth 2.1 Authorization Code + PKCE flows, strict redirect validation, token rotation, and encrypted storage.
license: MIT
---
# OAuth 2.1 PKCE & Session Hardening

## Objective
Eliminate token interception, CSRF, and session fixation across web, mobile, and MCP OAuth integrations.

## Playbook
1. **Authorization Code + PKCE (S256)**:
   - Always generate a fresh high-entropy `code_verifier`, derive the `S256` `code_challenge`, and verify an unpredictable `state` nonce on callback.
2. **Exact Redirect URI Matching**:
   - Register exact redirect URIs (never wildcards), reject open redirects, and verify `iss` / `aud` / `exp` claims on every ID or access token.
3. **Token Storage & Rotation**:
   - Store web sessions in `HttpOnly`, `Secure`, `SameSite=Lax` cookies; store mobile tokens in OS hardware-backed Keystore/Keychain rather than plain storage.
   - Use short-lived access tokens with rotating refresh tokens and immediate revocation on reuse detection.
