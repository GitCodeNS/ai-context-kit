---
context_version: 3
id: AICK-EX-SW-PLAN-CURRENT
type: plan
status: active
authority: reference
visibility: public
updated: 2026-12-23
---

# Stabilize Auth Redirects

## Goal

Ensure session-backed return paths pass all auth redirect integration tests after the middleware refactor.

## Tasks

1. Audit middleware return-path storage and expiry handling.
2. Update auth redirect tests expecting legacy query-string parameters.
3. Re-run focused auth checks and the full test suite.

## Completion Criteria

- All auth redirect tests pass without leaking return URLs or tokens into query parameters.
- No duplicate guard logic remains in page components.
