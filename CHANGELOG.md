# Changelog

All notable changes to AIContextKit are documented here.

## 0.3.0 - 2026-12-23

- Upgraded the specification to **Context Protocol v3** with a **two-tier architecture**:
  - **Tier 1 (Lightweight Default)**: root `AGENTS.md` (≤ 100 lines), overwrite-in-place `ai-context/STATE.md` (≤ 80 lines), and optional single-file `ai-context/DECISIONS.md` — zero YAML frontmatter and zero required scripts.
  - **Tier 2 (Governed Scale)**: multi-directory structured context with 7-field frontmatter (`context_version: 3`, backward-compatible with `2`) reserved for projects crossing explicit complexity thresholds.
- Added the **Anti-Redundancy Principle**: record only non-obvious cross-session memory (constraints, gotchas, decision rationale, current phase/blockers); avoid static `REPO_MAP`/`CODE_MAP` trees and dated change diaries.
- Modernized agent integration around auto-loaded root `AGENTS.md` and progressive-disclosure Agent Skills (`skills/ai-context-init/SKILL.md`), slimming `adapters/` and `docs/COMPATIBILITY.md`.
- Upgraded `tools/context/`:
  - Automatic Tier 1 / Tier 2 detection (`--tier 1|2` override) and `--self` decoupling so external repositories run `check.mjs` out of the box.
  - Tier 1 light validation (line/byte budgets, relative Markdown links, secret pattern checks; zero frontmatter required).
  - Tier 2 anti-drift enforcement: reject unmanaged wild files without frontmatter and terminal-status plans inside `ai-context/plans/active/` as errors.
  - Deterministic `index.mjs` updated date derived from indexed documents (fixes daily CI churn on `index.mjs --check`).
  - Optional Git staleness warning (default ≥ 30 days and ≥ 10 non-context commits; configurable via `--stale-days`, `--stale-commits`, `--no-git`).
- Added `templates/tier1/`, `examples/tier1-minimal/`, and `docs/TIER1_TO_TIER2_MIGRATION.md`; refreshed `examples/software-repo/` as a Tier 2 reference.
- Preserved existing `templates/*.template.md` paths and v2 frontmatter compatibility for smooth upgrades.

## 0.2.0 - 2026-08-13

- Added Context Protocol v2 normative specifications.
- Added repository dogfooding with a compact startup packet and automatic Codex entry.
- Added metadata, lifecycle, precedence, retrieval, privacy, and source-of-truth rules.
- Added zero-dependency context checks, indexing, status, synchronization, initialization, and adoption analysis.
- Converted software and research examples into complete validation fixtures.
- Added optional Codex, Claude, Cursor, and generic adapters.
- Added migration recovery, release gates, and security guidance.

## 0.1.0 - Draft

- Created the initial universal protocol, domains, templates, examples, and local context design.
