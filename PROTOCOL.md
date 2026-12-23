---
context_version: 3
id: AICK-GUIDE-PROTOCOL
type: specification
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-SPEC-RETRIEVAL]
---

# Universal AI Context Management Protocol (v3)

This is the approachable guide. Normative conformance, metadata, lifecycle, precedence, retrieval, and privacy rules live under `spec/`, beginning with `spec/CONTEXT_PROTOCOL.md`.

## Principle 0: Bind To Real Work

Before creating context files, identify the user's real work object (repository, folder, research corpus, writing project, etc.). Never manage this protocol in isolation.

If the target is unclear, ask:

```text
Which project, folder, task, or body of material should this context system manage?
```

## Core Principle

> The context window is for current reasoning. Long-term memory must be file-based, minimal, reviewable, cleanable, and portable.

## Anti-Redundancy Principle

Only record what **cannot** be quickly verified from the code, manifest, or Git history:

| Record (Cross-Session Memory) | Do NOT Record (Live-Queryable / High-Rot) |
| --- | --- |
| One-line project identity & key boundaries | Full directory trees or static `REPO_MAP` / `CODE_MAP` |
| Hard invariants & consequences of breaking them | Dated "files edited this session" change diaries (`git log` owns this) |
| Environment / platform / network gotchas | Copied source code blocks |
| Rationale & constraints behind major decisions | Raw terminal logs or full test transcripts |
| Current phase, next step, and open blockers | Unverified guesses or obsolete task checklists |

## Choose The Right Tier

Start with **Tier 1** unless you have a concrete reason to adopt **Tier 2**.

### Tier 1: Lightweight Default (~90% of projects)

Zero validation scripts required. Zero YAML frontmatter. Only 2–3 files:

```text
<project>/
  AGENTS.md                  # ≤ 100 lines: identity, key entries, hard constraints, commands, pointers
  ai-context/
    STATE.md                 # ≤ 80 lines: overwrite-in-place living status (baseline, next steps, limits)
    DECISIONS.md             # optional: concise append-only ADR (5–10 lines each)
```

- **Root `AGENTS.md`** is the cross-tool auto-loaded entry (Antigravity, Codex, Cursor, etc.). Thin host adapters (`CLAUDE.md`, `.cursor/rules/`) point to it without duplicating facts.
- **`ai-context/STATE.md`** is overwritten in place whenever stage, next steps, or blockers change — never appended as a running log.
- **`ai-context/DECISIONS.md`** records only high-impact architecture, protocol, storage, security, or platform trade-offs.

### Monorepo Nested `AGENTS.md`

For multi-package repositories (`apps/*`, `packages/*`), keep the root `AGENTS.md` focused on global invariants and add short nested `packages/<name>/AGENTS.md` files (≤ 60 lines warning / 80 lines error in Tier 1; ≤ 2 KiB / 3 KiB in Tier 2) containing only package-specific gotchas and commands.

### Tier 2: Governed Scale (Upgrade Only When Needed)

Upgrade only when at least one substantive threshold applies:

- source files exceed ~100 and a single `STATE.md` cannot stay clear;
- multiple parallel workstreams span months or frequent multi-agent handoffs;
- complex native bridges, cross-language protocol boundaries, multi-OS matrices, or strict privacy/audit rules exist.

Tier 2 adds `AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, `plans/active/` + `plans/archived/`, `decisions/*.md`, YAML frontmatter (`context_version: 3`, compatible with `2`), and automated validation. See `docs/TIER1_TO_TIER2_MIGRATION.md`.

## Modern Agent Workflow (Rules + Skills)

1. **Always-on thin rules (`AGENTS.md`)**: loaded automatically by modern agents at session start. No manual "paste this startup prompt every chat" required.
2. **On-demand skills (`SKILL.md`)**: place `skills/ai-context-init/SKILL.md` in `.agents/skills/` (or your host plugin system) so setup, refresh, and Tier 1 → Tier 2 evaluation load only when needed.
3. **Fallback for hosts without auto-discovery**: use `adapters/generic/NEW_SESSION_PROMPT.md`.

## Session Start Workflow

- **Tier 1**:
  1. Rely on auto-loaded `AGENTS.md`.
  2. Read `ai-context/STATE.md`.
  3. Read `ai-context/DECISIONS.md` only when touching architecture, storage, security, or platform boundaries.
  4. Verify code and manifest details via targeted search — never scan the whole repo blindly.
- **Tier 2**:
  1. Read `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, and `plans/active/current-plan.md`.
  2. Follow one task route only.
  3. Exclude `archive/`, `node_modules/`, `dist/`, `build/`, and generated indexes at startup.

## Update Triggers

Update durable context when:

- the active phase, baseline, next step, or blocker changes (overwrite `STATE.md` or active plan);
- a major architecture, protocol, storage, security, or platform decision is accepted;
- a new hard constraint or environment gotcha is discovered.

Before updating, verify facts against real code, config manifests, tests, or `git status` / recent commits.

## Anti-Patterns

- Forcing Tier 2 folders and 7-field frontmatter onto a small project.
- Treating `STATE.md` or `AI_CONTEXT.md` as a dated changelog.
- Dropping untracked roadmap files into `plans/active/` beside a stale `current-plan.md` (dual-track drift).
- Hand-maintaining static `REPO_MAP` trees that rot after every refactor.
- Duplicating mutable facts across `AGENTS.md`, `CLAUDE.md`, Cursor rules, and `ai-context/`.
- Running standalone validators only when someone remembers instead of wiring them into `npm test`, CI, or Git hooks.

## Optional Automated Checks

If you want lightweight drift protection, run `tools/context/check.mjs` from your existing test script or CI:

- **Tier 1**: verifies file presence, line/byte budgets, relative links, secrets, and optional Git staleness warning.
- **Tier 2**: additionally enforces frontmatter, `plans/active/` hygiene (no unmanaged wild files or terminal-status plans), references, budgets, and derived-index consistency.

## Universal Fallback Prompt (Hosts Without Auto-Load)

Tier 1:

```text
Continue this project. Read AGENTS.md and ai-context/STATE.md (check ai-context/DECISIONS.md only if needed), then continue the active task.
```

Tier 2:

```text
Continue this project. Read ai-context/AI_CONTEXT.md, follow its budget, retrieval index, and active plan, then continue the active task.
```
