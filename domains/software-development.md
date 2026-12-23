---
context_version: 3
id: AICK-DOMAIN-SOFTWARE
type: domain
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-SPEC-RETRIEVAL]
---

# Software Development Domain Document

Adapts Context Protocol v3 for software repositories. Default to **Tier 1** for ~90% of projects; upgrade to **Tier 2** only when codebase size, multi-stream timelines, or compliance boundaries justify it.

## Anti-Redundancy Rule

> Only record what cannot be read from live code, manifests, or Git history in seconds.

- **Record**: one-line identity, core entry points, hard invariants and consequences, environment/platform/network gotchas (e.g., encoding rules, blocked external endpoints, OS limits), exact dev/build/test commands, major architecture trade-offs, and current phase/blockers.
- **Do not record**: hand-maintained `CODE_MAP` / `REPO_MAP` directory trees, dated "files changed today" logs (`git log` / `CHANGELOG.md` own history), copied source code, or raw terminal output.

## Default Structure: Tier 1 (Zero Frontmatter, Zero Required Scripts)

```text
<repo>/
  AGENTS.md                  # ≤ 100 lines: identity, key entries, hard constraints, commands, pointers
  ai-context/
    STATE.md                 # ≤ 80 lines: overwrite-in-place baseline, next step, known limits
    DECISIONS.md             # optional: concise append-only ADR (5–10 lines each)
```

For modern agents (Antigravity, Codex, Cursor, Windsurf), root `AGENTS.md` loads automatically — no manual startup prompt needed. Place `skills/ai-context-init/SKILL.md` in `.agents/skills/` for on-demand setup, state refreshes, and Tier 1 → Tier 2 evaluation.

## Upgrade To Tier 2 Only When Needed

Upgrade only if at least one holds:

- source files exceed ~100 and a single `STATE.md` cannot stay clear;
- multiple parallel workstreams span months or require frequent multi-agent handoffs;
- complex native bridges, cross-language protocol boundaries, multi-OS packaging matrices, or strict privacy/audit rules exist.

See `docs/TIER1_TO_TIER2_MIGRATION.md` for the mapping.

## Existing Context Adoption

Many repos already have `AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, `memory-bank/`, `ai-context/`, or handoff notes. Treat them as user-owned state:

1. Inspect top-level structure and entry files only before proposing changes.
2. Never overwrite, delete, rename, or move existing context files without explicit user approval.
3. Prefer consolidating mutable state under one canonical owner instead of keeping parallel drift-prone copies.

## Session Start

- **Tier 1**: rely on auto-loaded `AGENTS.md`, read `ai-context/STATE.md` (and `ai-context/DECISIONS.md` only when touching architecture, storage, security, or platform boundaries), then search live code directly.
- **Tier 2**: read `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, and `plans/active/current-plan.md`, then follow one task route only.

## Update & Validation Habits

- Overwrite `STATE.md` (or Tier 2 active plan) when phase, baseline, next step, or blockers change — verify against live manifests, tests, and `git status` first.
- Keep `ai-context/plans/active/` strictly clean in Tier 2: exactly one managed plan with valid frontmatter; move completed plans to archive immediately.
- Wire automated checks (`tools/context/check.mjs --root . --strict` and `tools/context/doctor.mjs --root . --strict`, or `node bin/aicontext.mjs check --root . --strict`) into `npm test`, CI, or pre-commit hooks instead of relying on manual memory.
- For monorepos, keep root `AGENTS.md` global and add concise nested `packages/*/AGENTS.md` files (≤ 60 lines warning / 80 lines error in Tier 1) for package-local gotchas.

## Required Evidence

- Cite source paths for architecture and behavior claims.
- Record focused and full validation commands with real verified results.
- Distinguish observed code behavior, accepted design, and proposed change.
