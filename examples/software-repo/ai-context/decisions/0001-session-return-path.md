---
context_version: 3
id: AICK-EX-SW-ADR-0001
type: decision
status: accepted
authority: reference
visibility: public
updated: 2026-12-23
---

# Decision: Use Session-Backed Return Paths

## Decision

Store post-login return paths in the server session rather than URL query parameters.

## Reason

Prevents open-redirect tampering and keeps sensitive navigation state out of browser history and server access logs.

## Constraint

Middleware must clear the stored return path immediately after redirecting and fall back to `/` if the value is missing or non-relative.
