---
context_version: 3
id: AICK-SPEC-RETRIEVAL
type: specification
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-POLICY-BUDGET]
---

# Retrieval Rules

## Progressive Disclosure Model

Modern AI coding agents load repository instructions automatically and support on-demand skills. AIContextKit v3 separates retrieval into two layers:

1. **Always-on thin rules (`AGENTS.md`)**: identity, hard invariants, environment gotchas, exact commands, and pointers to current state. Keep short (≤ 100 lines in Tier 1; ≤ 4 KiB in Tier 2).
2. **On-demand skills & deeper docs (`SKILL.md`, `ai-context/DECISIONS.md`, task-routed specs)**: loaded only when the active task matches (e.g., initializing context, refreshing drifted state, or migrating Tier 1 → Tier 2).

Static hand-maintained repository trees (`REPO_MAP` / `CODE_MAP`) SHOULD be avoided: agents can inspect current directory layout and symbols directly via search tools in seconds.

## Selection Model

Retrieve files that improve the active task along these dimensions:

1. relevance to the requested outcome;
2. authority for the fact or rule needed;
3. freshness for mutable state;
4. evidence or validation value;
5. acceptable sensitivity and disclosure scope;
6. context cost proportional to expected value.

## Default Sequence

- **Tier 1**: read the auto-loaded root `AGENTS.md`, then read `ai-context/STATE.md` (and `ai-context/DECISIONS.md` only when modifying architecture/storage/security/platform boundaries), then inspect live code with targeted search.
- **Tier 2**:
  1. Read the short bootstrap packet.
  2. Select one task route.
  3. Search before broad reading.
  4. Open authoritative sections or files.
  5. Follow explicit references only as needed.
  6. Validate conclusions against source or executable evidence.

## Broad Review Exception

Repository-wide audits, migrations, security reviews, inventory generation, and explicit user requests MAY require broad discovery. Even then, tools SHOULD summarize metadata before full content is loaded into the reasoning context.

## Observable Pressure Signals

Because vendors may not expose token usage, hand off or narrow scope when:

- the active task has split into unrelated objectives;
- more sources are being summarized than used;
- old decisions repeatedly re-enter reasoning;
- validation output cannot be summarized safely;
- the next action is no longer clear from `STATE.md` or the active plan;
- conflicting instructions cannot be resolved locally.

Vendor token percentages MAY supplement these signals but MUST NOT be required by the universal core.
