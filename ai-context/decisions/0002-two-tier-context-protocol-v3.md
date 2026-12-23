---
context_version: 3
id: AICK-ADR-0002
type: decision
status: accepted
authority: canonical
visibility: internal
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-ADR-0001]
---

# Decision: Adopt Two-Tier Context Protocol v3

Date: 2026-12-23

## Decision

Upgrade AIContextKit from the four-level, heavy-default Context Protocol v2 (`0.2.0`) to a **two-tier Context Protocol v3 (`0.3.0`)** built around:

1. **Tier 1 (Lightweight Default)**: root `AGENTS.md` (≤ 100 lines), overwrite-in-place `ai-context/STATE.md` (≤ 80 lines), and optional single-file `ai-context/DECISIONS.md` — zero YAML frontmatter and zero mandatory scripts.
2. **Tier 2 (Governed Scale)**: multi-directory structured context with YAML frontmatter (`context_version: 3`, backward-compatible with `2`) only when project complexity crosses explicit thresholds.
3. **Anti-Redundancy Principle**: record only what cannot be queried live from code/manifests/Git in seconds; avoid static `REPO_MAP` trees and dated change diaries.
4. **Modern Agent Workflow**: root `AGENTS.md` as the unified cross-tool auto-loaded entry plus portable on-demand Agent Skill (`skills/ai-context-init/SKILL.md`).
5. **Anti-Drift Tooling**: auto-detect Tier 1/Tier 2, decouple self-checks (`--self`) so external repos run `check.mjs` out of the box, reject unmanaged wild files in `plans/active/`, fix non-deterministic date generation in `index.mjs`, and add optional Git staleness warnings (default ≥ 30 days and ≥ 10 non-context commits).

## Context

Months of dogfooding Protocol v2 in a real project (`RuleDocx`) showed that forcing multi-directory layout, 7 required frontmatter fields, manual sync commands, and manual startup prompts onto every repo created high maintenance friction. People and agents bypassed the ceremony, leaving `canonical` plans stale while appending untracked roadmaps into `plans/active/` (dual-track drift). Meanwhile, modern agents (Antigravity, Codex, Claude Code, Cursor) now auto-load root instructions and support progressive-disclosure skills.

## Consequences

- New projects adopt Tier 1 in under a minute and avoid premature governance overhead.
- Existing v2 projects remain valid under `tools/context/check.mjs` (`context_version: 2` or `3`), except unmanaged wild files or terminal-status plans in `plans/active/` now fail validation as intended.
- `AIContextKit` itself remains a slim Tier 2 dogfooding repo to exercise Tier 2 tooling continuously, while `examples/tier1-minimal/` showcases the default Tier 1 layout.
- Existing `templates/*.template.md` stay in place alongside new `templates/tier1/` to avoid breaking external links.

## Review Trigger

Review this decision if Tier 1 defaults prove too rigid/loose across more projects, or if automated checks produce excessive false-positive staleness warnings.
