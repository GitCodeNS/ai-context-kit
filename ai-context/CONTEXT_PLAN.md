---
context_version: 3
id: AICK-POLICY-CONTEXT
type: policy
status: active
authority: canonical
visibility: internal
updated: 2026-12-23
related: [AICK-BOOTSTRAP, AICK-POLICY-BUDGET, AICK-MAP-SOURCE-OF-TRUTH]
---

# AIContextKit Context Plan

## Purpose

Define how this repository dogfoods Tier 2 of Context Protocol v3 while keeping public protocol assets independent and reusable.

## Layers

1. Entry: `AGENTS.md` routes supported agents into the local startup packet.
2. Hot context: bootstrap, budget, retrieval index, and exactly one active plan.
3. Canonical context: specifications, decisions, policies, maps, and current reports.
4. Task context: files selected by the retrieval route for the active task.
5. History: archived plans, old handoffs, raw baselines, and superseded material.
6. Derived context: generated indexes and status output; never authoritative.

## Ownership Rules

- Every durable fact category has one canonical owner listed in `maps/SOURCE_OF_TRUTH_MAP.md`.
- Other files link to the owner instead of copying mutable facts.
- Public files explain the product; internal `ai-context/` files control this repository's current work.
- Examples are validated fixtures, not normative sources of truth.
- Adapters and skills route or guide workflows without owning mutable project state.

## Update Triggers

Update durable context when a goal, next action, decision, blocker, validation result, canonical path, or compatibility rule changes. Overwrite mutable state in place; never append commit-by-commit logs or static directory trees.

## Lifecycle

- New decisions start as `proposed` and become `accepted`, `rejected`, or `superseded`.
- Current work lives only in `plans/active/current-plan.md` with valid frontmatter.
- Completed plans and obsolete handoffs move to `ai-context/archive/` with provenance retained.
- Derived indexes are regenerated deterministically via `tools/context/sync.mjs`.
- Sensitive material must follow `spec/PRIVACY_AND_RETENTION.md`.
