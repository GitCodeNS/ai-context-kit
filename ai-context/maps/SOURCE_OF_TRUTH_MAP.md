---
context_version: 3
id: AICK-MAP-SOURCE-OF-TRUTH
type: map
status: active
authority: canonical
visibility: internal
updated: 2026-12-28
related: [AICK-POLICY-CONTEXT, AICK-SPEC-PRECEDENCE]
---

# Source Of Truth Map

| Fact category | Canonical owner | Notes |
| --- | --- | --- |
| Product identity and public promise | `README.md` | Public-facing description |
| Universal behavior | `PROTOCOL.md` and `spec/CONTEXT_PROTOCOL.md` | Approachable guide and normative v3 contract |
| Metadata contract | `spec/METADATA_SCHEMA.md` and `spec/context.schema.json` | Tier 2 only; accepts v2 and v3 |
| Lifecycle & anti-drift invariants | `spec/LIFECYCLE.md` | Tier 1 overwrite & Tier 2 active-plan rules |
| Retrieval & progressive disclosure | `spec/RETRIEVAL_RULES.md` | Always-on rules + on-demand skills |
| Conflict precedence | `spec/PRECEDENCE.md` | Resolves instruction and fact conflicts |
| Privacy and retention | `spec/PRIVACY_AND_RETENTION.md` | Sensitivity and retention controls |
| Tier 1 → Tier 2 migration | `docs/TIER1_TO_TIER2_MIGRATION.md` | Upgrade thresholds & mapping |
| Portable setup, handoff, feedback & radar skills | `skills/ai-context-init/SKILL.md`, `skills/ai-context-handoff/SKILL.md`, `skills/ai-context-feedback/SKILL.md`, `skills/ai-context-radar/SKILL.md` | Progressive-disclosure workflows |
| Antigravity context guard & Mode A handoff plugin | `adapters/antigravity/ai-context-workflow/` and `docs/CONTEXT_GUARD_AND_HANDOFF.md` | Global `PreInvocation` hook & `sync-plugin` source |
| Cross-project feedback loop | `docs/FEEDBACK_LOOP.md` | Local-first inbox & Issue sync rules |
| Selective peer-learning radar | `docs/PEER_LEARNING.md` | Watchlist scan & 4-criteria evaluation |
| Unified CLI entry point | `bin/aicontext.mjs` | Zero-dependency `aicontext` / `aick` CLI |
| Current repository state | `ai-context/AI_CONTEXT.md` | Short router only |
| Current execution | `ai-context/plans/active/current-plan.md` | Exactly one managed active plan |
| Accepted architecture decisions | `ai-context/decisions/` | One decision per file |
| Generated inventory | `ai-context/maps/CONTEXT_INDEX.md` | Derived, deterministic, never canonical |
| Release readiness | `docs/RELEASE_CRITERIA.md` | Public release gate |
