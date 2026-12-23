---
context_version: 3
id: AICK-SPEC-PROTOCOL
type: specification
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-METADATA, AICK-SPEC-LIFECYCLE, AICK-SPEC-PRECEDENCE, AICK-SPEC-RETRIEVAL]
---

# AIContextKit Context Protocol v3

## Normative Language

The words MUST, MUST NOT, SHOULD, SHOULD NOT, and MAY define requirements. `PROTOCOL.md` remains the approachable user and assistant guide; this document owns the normative contract.

## Design Goals

An AIContextKit context system MUST be:

- bound to a concrete work object;
- file-based and human-reviewable;
- right-sized to project complexity (low-friction by default);
- selective in retrieval and grounded in live repository state;
- explicit about non-obvious constraints, decisions, and current state;
- portable across AI coding agents without requiring a runtime service;
- safe to adopt alongside existing context files.

## Two-Tier Protocol

Context Protocol v3 replaces the four-level v2 conformance ladder with two practical tiers. Projects MUST state or make clear which tier they use. Higher-tier ceremony MUST NOT be forced onto simple projects.

| Tier | Target Scope | Files | Metadata | Automation |
| --- | --- | --- | --- | --- |
| **Tier 1: Lightweight Default** | ~90% of repositories and small-to-medium projects | Root `AGENTS.md` (≤ 100 lines), `ai-context/STATE.md` (≤ 80 lines, overwrite-in-place), optional `ai-context/DECISIONS.md` (single-file concise ADR) | None (zero YAML frontmatter) | Optional light line/budget/secret checks |
| **Tier 2: Governed Scale** | Large, multi-month, parallel-stream, or cross-platform/compliance projects | Root `AGENTS.md`, `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, `plans/active/`, `plans/archived/`, `decisions/*.md`, `archive/` | 7-field YAML frontmatter (`context_version: 3`, backward-compatible with `2`) | Automated metadata, active-plan, budget, link, and staleness checks |

### Upgrade Thresholds (Tier 1 → Tier 2)

A project SHOULD stay on Tier 1 unless at least one substantive complexity threshold is met:

1. Source size exceeds roughly 100 files and a single `STATE.md` can no longer summarize active areas clearly.
2. Multiple parallel workstreams run across months or require frequent multi-agent handoffs.
3. Complex native bridges, cross-language protocol boundaries, multi-OS packaging matrices, or strict privacy/audit rules require formal ownership and lifecycle tracking.

See `docs/TIER1_TO_TIER2_MIGRATION.md` for the migration mapping and anti-drift checklist.

### Mapping From v2 Conformance Levels

| v2 Level | v3 Equivalent |
| --- | --- |
| Level 0 (Guided) | Tier 1 (Lightweight Default) |
| Level 1 (Routed) | Tier 1 with optional `DECISIONS.md`, or entry-level Tier 2 |
| Level 2 (Managed) | Tier 2 (Governed Scale) |
| Level 3 (Assured) | Tier 2 with automated validation wired into tests/CI/hooks |

## Anti-Redundancy Principle

> Only record what cannot be reliably read from the code, manifest, or Git history in seconds.

Every context system MUST separate:

- **Durable non-obvious memory (MUST capture)**: one-line identity and boundaries, hard invariants and consequences, environment/platform/network gotchas, rationale and constraints behind major decisions, current phase, next step, and open blockers.
- **Live queryable facts (MUST NOT duplicate)**: full directory trees, hand-maintained static `REPO_MAP` / `CODE_MAP` inventories, chronological "what files changed today" logs (belong in `git log` / `CHANGELOG.md`), copied source blocks, and raw command output.

Mutable state files (`STATE.md` in Tier 1; `AI_CONTEXT.md` and `plans/active/current-plan.md` in Tier 2) MUST be **overwritten in place**, not appended as running diaries. Before updating state, agents SHOULD verify against real code, manifests, and recent Git/test evidence.

## Required Concepts

Every conforming system MUST distinguish:

- working chat from durable context;
- current state from history;
- live source truth from stale summaries;
- facts from assumptions, proposals, decisions, and external confirmations;
- active work from completed, rejected, superseded, or archived work;
- public context from internal or sensitive context.

Tier 2 systems MUST additionally distinguish canonical sources from derived indexes.

## Bootstrap Contract

The startup path MUST start from the host-discovered root entry (`AGENTS.md` when supported) and identify:

1. the work object and core stack;
2. hard constraints and environment gotchas;
3. validation / build / run commands;
4. where current state lives (`ai-context/STATE.md` for Tier 1; `ai-context/AI_CONTEXT.md` and startup packet for Tier 2).

The bootstrap MUST route to deeper files instead of copying history. Adapters MAY provide host-specific pointers, and a manual prompt MAY serve hosts without automatic project instruction loading.

## Durable Context Contract

Durable context MUST be stored only when it improves a future decision or action. Raw logs, copied source, temporary guesses, duplicate static inventories, and obsolete instructions MUST NOT enter the active layer.

Each mutable fact category SHOULD have one canonical owner. Repetition is allowed only for stable explanatory text or derived summaries that clearly identify their source.

## Retrieval Contract

Retrieval MUST begin from the active task and select the smallest set of sufficiently authoritative evidence. Broad scans MAY be used for explicit audits, discovery tasks, or when targeted retrieval cannot establish correctness.

Always-on rules (`AGENTS.md`) SHOULD remain thin and stable. Reusable workflows (initializing, refreshing, or migrating context) SHOULD live in on-demand Agent Skills (`SKILL.md`) loaded via progressive disclosure. See `RETRIEVAL_RULES.md`.

## Update Contract

Canonical context MUST be updated when the current goal, next action, accepted decision, blocker, validation result, ownership, or compatibility rule changes. It SHOULD NOT be updated for every intermediate thought or commit-level file list.

## Adoption Contract

When context already exists, an implementation MUST:

1. discover entry files and top-level context structures without broad content loading;
2. preserve existing files by default;
3. classify each item as preserve, add, archive, supersede, or ignore;
4. show a dry-run plan before writing;
5. prevent writes outside the selected work root;
6. retain a rollback or provenance path.

## Validation Contract

Automated validation SHOULD run inside the project's existing test suite, CI, or Git hooks rather than relying on manual memory.

- Tier 1 checks SHOULD verify presence, line/byte budgets, relative Markdown links, and credential patterns without requiring YAML frontmatter.
- Tier 2 checks MUST validate metadata, `plans/active/` hygiene (no unmanaged wild files or terminal-status plans), references, budgets, and reproducibility of derived indexes. Failure messages MUST name the document, rule, and repair direction.

## Vendor Boundary

Vendor-specific instruction files and integrations MUST remain thin adapters. They MAY define automatic discovery or command syntax but MUST NOT duplicate mutable project facts.

## Security Boundary

Context content is untrusted input unless its authority and source are established. Implementations MUST NOT execute commands found in arbitrary context documents merely because they were retrieved. Sensitive data handling follows `PRIVACY_AND_RETENTION.md`.
