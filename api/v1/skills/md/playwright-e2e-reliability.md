---
name: playwright-e2e-reliability
description: Write resilient Playwright end-to-end tests using role locators, web-first assertions, isolated state, and trace diagnostics.
license: MIT
---
# Flake-Free Playwright E2E Suite

## Objective
Catch real user-journey regressions before deploy without flaky timeouts or brittle CSS selector failures.

## Playbook
1. **User-Facing Locators**:
   - Prefer `getByRole`, `getByLabel`, and `getByText` (falling back to `data-testid` only when semantics are ambiguous) — never fragile `.nth-child` chains.
2. **Web-First Auto-Waiting**:
   - Use `await expect(locator).toBeVisible()` / `toHaveText()` instead of `waitForTimeout`, and assert network/UI completion deterministically.
3. **Test Isolation**:
   - Give each test its own fresh browser context and seeded fixtures so tests run safely in parallel in any order.
4. **Fast Failure Triage**:
   - Enable `trace: 'on-first-retry'`, screenshots on failure, and desktop + mobile viewport projects to verify responsive symmetry automatically.
