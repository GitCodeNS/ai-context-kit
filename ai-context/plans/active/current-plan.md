---
context_version: 3
id: AICK-PLAN-CURRENT
type: plan
status: active
authority: canonical
visibility: internal
updated: 2026-12-29
related: [AICK-BOOTSTRAP, AICK-ADR-0002, AICK-ADR-0003, AICK-SPEC-PROTOCOL]
---

# Context Protocol v3 (`0.4.0`) Maintenance & Release

## Goal

Keep the focused Context Protocol v3 (`0.4.0`) toolkit (two-tier protocol, semantic `doctor`, unified CLI, feedback loop, and selective peer radar) accurate and green.

## Current State

- `0.3.0` baseline and local-first feedback loop: pushed to `origin/main` (`57a76f3`, `1b66cce`).
- `0.4.0` baseline (`d71ed5d`, `61c56b4`, `87b76ca` incl. Antigravity context guard & Mode A handoff): pushed to `origin/main`.
- **Phase 1 (Complete locally, QA `VERDICT: PASS`, uncommitted)**:
  - Hardened `adapters/antigravity/ai-context-workflow/scripts/context-guard.mjs` (3-level symlink/junction check, `tmpCreated`-tracked atomic `wx` + rename write, `readStdinWithTimeout` with ref'd 1000ms timer, 1 MiB cap, and UTF-8 BOM strip); bumped `plugin.json` to `1.1.1` (Scheme A independent versioning).
  - Added `tools/context/tests/repo-invariants.test.mjs` (version/tag guard, zero runtime/optional/peer deps, tightened semantic canary anchors) and wired into `package.json` `scripts.test` without touching `tools/context/lib/checks.mjs`.
  - Archived `DietrichGebert/ponytail` in `docs/REFERENCE_SCAN.md` and `tools/context/radar-sources.json`; expanded `tools/context/tests/context-guard.test.mjs`.
- **Phase 2 (Complete locally, QA `VERDICT: PASS`, uncommitted)**:
  - Added optional revisit-trigger convention to `templates/tier1/STATE.template.md`, `templates/tier1/DECISIONS.template.md`, `skills/ai-context-init/SKILL.md`, and concrete placeholder-free examples in `examples/tier1-minimal/ai-context/`.
  - Added `When To Use / Skip` and locally measured `Footprint` table to `README.md`; upgraded `docs/COMPATIBILITY.md` to L1/L2/L3 capability tiers with honest verification status.
  - Closed Phase 1 polish items (`if (settled) return;` in `context-guard.mjs`, `AI_CONTEXT_GUARD_STDIN_TIMEOUT_MS` in plugin README).
- **Phase 3 (Complete, QA `VERDICT: PASS`)**:
  - Added `doctor --changed` / `--base <ref>` (`stale-changed-ref`, leading-`-` option-injection rejection, rename hints, nested-vs-root existence guard, spaced backticked ref handling, non-Git graceful degradation) in `tools/context/lib/core.mjs`, `tools/context/lib/doctor.mjs`, and `tools/context/doctor.mjs`.
  - Added strictly read-only stdout `aicontext map` (`tools/context/lib/map.mjs`, `tools/context/map.mjs`, wired in `bin/aicontext.mjs`) rejecting `--write`/`--apply`/`--output`/`-o`, enforcing byte/file caps and symlink boundaries, never connected to `context-guard.mjs`.
  - Added unit tests in `tools/context/tests/doctor-and-radar.test.mjs` and updated CLI/guard docs.

## Next Actions

1. Run the peer radar weekly via GitHub Actions or on demand and evaluate promising peers with `skills/ai-context-radar/SKILL.md`.
2. Revisit optional non-blocking follow-ups as needed (empty-repo `HEAD` label in `doctor.mjs`, large `git diff` buffer/timeout reporting, `formatRepoMapText` `truncated` flag when `total_source_files === 0`).

## Completion Criteria

All unit tests, deterministic index checks, strict context checks, semantic `doctor`, example checks, and whitespace checks pass with zero errors and zero warnings.
