---
context_version: 3
id: AICK-PLAN-CURRENT
type: plan
status: active
authority: canonical
visibility: internal
updated: 2026-12-28
related: [AICK-BOOTSTRAP, AICK-ADR-0002, AICK-ADR-0003, AICK-SPEC-PROTOCOL]
---

# Context Protocol v3 (`0.4.0`) Maintenance & Release

## Goal

Keep the focused Context Protocol v3 (`0.4.0`) toolkit (two-tier protocol, semantic `doctor`, unified CLI, feedback loop, and selective peer radar) accurate and green.

## Current State

- `0.3.0` baseline and local-first feedback loop: pushed to `origin/main` (`57a76f3`, `1b66cce`).
- `0.4.0` additions implemented locally:
  - Semantic anti-rot `doctor` (`tools/context/doctor.mjs`) and monorepo nested `AGENTS.md` checks.
  - Unified zero-install CLI (`bin/aicontext.mjs` / `aick`).
  - Selective peer-learning radar (`tools/context/radar.mjs`, `skills/ai-context-radar/SKILL.md`, `.github/workflows/peer-radar.yml`, `docs/PEER_LEARNING.md`).
  - Focused `domains/` (`software-development`, `research-academic`); archived 6 unmaintained vertical profiles under `ai-context/archive/domains/`.
  - Antigravity global window context guard & Mode A semi-automatic handoff (`adapters/antigravity/ai-context-workflow/`, `skills/ai-context-handoff/SKILL.md`, `tools/context/sync-plugin.mjs`, `docs/CONTEXT_GUARD_AND_HANDOFF.md`, `tools/context/tests/context-guard.test.mjs`) and custom URI scheme support in `extractMarkdownLinks`.
- Local commit/push for `0.4.0`: awaiting explicit user authorization.

## Next Actions

1. Review the `0.4.0` diff and confirm whether to commit and push to `origin/main`.
2. Run the peer radar weekly via GitHub Actions or on demand and evaluate promising peers with `skills/ai-context-radar/SKILL.md`.
3. Add a concise real-world benchmark table once multi-project numbers are collected.

## Completion Criteria

All unit tests, deterministic index checks, strict context checks, semantic `doctor`, example checks, and whitespace checks pass with zero errors and zero warnings.
