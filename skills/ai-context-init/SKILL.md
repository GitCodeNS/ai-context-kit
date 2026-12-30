---
name: ai-context-init
description: Initialize, refresh, or evaluate upgrading a project's lightweight AI context files (AGENTS.md, ai-context/STATE.md, ai-context/DECISIONS.md). Use when setting up context for a new or existing repo, rewriting drifted state docs, or deciding whether to migrate from Tier 1 to Tier 2.
---

# AI Context Init (Two-Tier Context Protocol v3)

Initialize or refresh low-friction, durable project context. Write all files in **UTF-8 without BOM**.

## 1. Verify Real Facts First

Before creating or overwriting context files, perform a lightweight truth check:

- Read build/dependency manifests (e.g., `package.json`, `pyproject.toml`, `Cargo.toml`) and key entry files.
- Check `git status --short` and a handful of recent commits when Git is available.
- Reference only real commands that exist in the repository.

## 2. Anti-Redundancy Rule

Only record what **cannot** be queried from live code, manifests, or Git history in seconds:

- **Record**: one-line identity, hard invariants and consequences, environment/platform/network gotchas, rationale behind major decisions, current phase, next step, and open blockers.
- **Do not record**: static directory trees (`REPO_MAP` / `CODE_MAP`), dated commit-by-commit change logs, copied source blocks, or raw terminal output.

## 3. Tier 1 Standard Templates (Default, Zero Frontmatter)

### 3.1 Root `AGENTS.md` (≤ 100 lines)

```markdown
# AGENTS.md

<One-line project identity and core stack>

## Core Architecture & Entry Points

- Backend / Core: <stack and key entry files>
- Frontend / UI: <stack and key entry files>
- Persistence / External Boundaries: <storage location or boundary>

## Hard Constraints

1. **<Constraint Name>**: <rule and consequence of violating it>
2. **<Environment / Platform Gotcha>**: <encoding, blocked domain, OS caveat>

## Common Commands

- Dev: `<cmd>`
- Build: `<cmd>`
- Test: `<cmd>`

## Durable Context

- Current state & next steps: `ai-context/STATE.md`
- Key architecture decisions: `ai-context/DECISIONS.md`
```

### 3.2 `ai-context/STATE.md` (≤ 80 lines, Overwrite In Place)

```markdown
# PROJECT STATE

- Updated: YYYY-MM-DD

## Completed Baseline

- <Capability 1>
- <Capability 2>

## Current Phase & Next Steps

- Current phase: <one line>
- Next / candidates: <short prioritized list>

## Known Limits & Open Questions

- <Environment limit, unfinished link, or pending decision>
- Optional revisit trigger format: <limit or shortcut> (Revisit trigger: <ceiling or event that prompts revisiting>)
```

**Overwrite contract**: replace outdated sections in place and remove resolved temporary items. Never append a dated diary of files modified per session.

### 3.3 `ai-context/DECISIONS.md` (Optional, Concise ADR)

Append only for high-impact architecture, protocol, storage, security, or platform trade-offs:

```markdown
## D-001 <Decision Title>
- **Decision**: <one line>
- **Reason**: <background and motivation>
- **Constraint**: <boundary or side effect future edits must respect>
- **Revisit trigger** *(optional)*: <ceiling, metric, or event that warrants revisiting>
```

## 4. Tier 1 → Tier 2 Upgrade Checklist

Recommend upgrading to Tier 2 **only** if at least one substantive threshold holds:

- [ ] Source size exceeds ~100 files and a single `STATE.md` can no longer stay clear.
- [ ] Multiple parallel workstreams span months or require frequent multi-agent handoffs.
- [ ] Complex native bridges, cross-language protocol boundaries, multi-OS matrices, or strict privacy/audit rules exist.

### Anti-Drift Guardrails After Upgrading

1. **Single active plan**: keep exactly one canonical plan with frontmatter in `ai-context/plans/active/` and move completed plans to archive immediately.
2. **No static repo maps**: route by task intent and authoritative owners, not copied directory trees.
3. **Wire validation into existing workflows**: run `tools/context/check.mjs --root . --strict` inside `npm test` / CI / Git hooks instead of relying on manual memory.
4. **Cold/hot separation**: keep `archive/`, old reports, and historical handoffs out of the startup read order.
