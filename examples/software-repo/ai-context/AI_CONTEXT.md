---
context_version: 3
id: AICK-EX-SW-BOOTSTRAP
type: example
status: active
authority: reference
visibility: public
updated: 2026-12-23
---

# AI Context (Tier 2 Example)

Short bootstrap router for a larger software repository using Context Protocol v3 Tier 2. Overwrite sections in place; do not append dated change diaries.

## Binding

- Work object: ExampleApp software repository
- Domain: software development
- Domain document: `ai-context/domains/active-domain.md`
- Context budget: `ai-context/CONTEXT_BUDGET.md`
- Active plan: `ai-context/plans/active/current-plan.md`

## Current State

- Phase: authentication and routing stabilization.
- Active focus: resolve login redirect test failures after moving route guards into middleware.
- Blockers: none confirmed.

## Hard Constraints

- Do not expose session tokens in query strings or client logs.
- Keep route guard logic centralized in middleware rather than duplicated in page components.

## Startup Read Order

1. `ai-context/AI_CONTEXT.md`
2. `ai-context/CONTEXT_BUDGET.md`
3. `ai-context/maps/RETRIEVAL_INDEX.md`
4. `ai-context/plans/active/current-plan.md`
5. Task-routed source and test files only

## Canonical Owners

- Active execution plan: `ai-context/plans/active/current-plan.md`
- Decisions: `ai-context/decisions/0001-session-return-path.md`
- Context rules: `ai-context/CONTEXT_PLAN.md`

## Validation Commands

- Focused auth checks: `npm test -- tests/auth`
- Full checks: `npm test`
