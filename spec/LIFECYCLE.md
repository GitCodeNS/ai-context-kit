---
context_version: 3
id: AICK-SPEC-LIFECYCLE
type: specification
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-METADATA, AICK-SPEC-PRECEDENCE]
---

# Context Lifecycle

## Core Flow

```text
capture → classify → validate → activate → overwrite/maintain → supersede/archive → prune
```

## Tier 1 Overwrite Contract

In Tier 1 projects, `ai-context/STATE.md` is the single living status file:

- **Overwrite in place** whenever the phase, baseline, next step, or open blocker changes.
- **Remove resolved temporary items** once they no longer change future engineering decisions.
- **Never append** dated commit-by-commit change logs to `STATE.md` or `AGENTS.md`.
- Keep `ai-context/DECISIONS.md` append-only only for high-impact architecture, protocol, storage, security, or platform trade-offs (5–10 lines per decision).

## Tier 2 State Rules

- `proposed` material cannot override accepted or active canonical state.
- `active` means currently operative, not merely unfinished.
- `accepted` records a decision or conclusion that governs current work.
- `blocked` plans remain current but cannot advance until the blocker changes.
- `completed` plans no longer drive startup and MUST move to an archive path (`plans/archived/` or `archive/plans/`).
- `rejected` proposals remain traceable but non-operative.
- `superseded` documents MUST identify or link to their replacement.
- `archived` material is provenance-only and excluded from startup.

## Active Plan Invariant (Tier 2)

To prevent dual-track drift (for example, dropping an untracked roadmap file beside a stale `current-plan.md`):

- A Tier 2 project MUST have no more than one canonical active plan per declared planning scope (normally exactly one in `ai-context/plans/active/`).
- Every `.md` file inside `ai-context/plans/active/` (except `README.md`) MUST carry valid Tier 2 frontmatter with `type: plan`.
- Files in `ai-context/plans/active/` MUST NOT remain in terminal status (`completed`, `archived`, `superseded`, `rejected`); move them to archive immediately when done.

## Freshness

- Tier 1 refreshes the single `Updated` date line in `ai-context/STATE.md` when overwriting state.
- Tier 2 documents whose mutable content changes MUST update the `updated` frontmatter field.
- Projects using Git SHOULD monitor drift between code commits and canonical state documents (for example, warning when state lags code by ≥ 30 days and ≥ 10 non-context commits).

## Handoffs

A handoff file is created only when a short router or `STATE.md` cannot preserve a complex incomplete task. After intake, its durable decisions and state move to canonical owners, then the handoff becomes archived.

## Pruning

Pruning MAY delete low-value derived or temporary context after its sources and required provenance are safe. Canonical decisions, external confirmations, and migration baselines MUST follow explicit retention policy.
