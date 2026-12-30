---
context_version: 3
id: AICK-BOOTSTRAP
type: profile
status: active
authority: canonical
visibility: internal
updated: 2026-12-29
related: [AICK-PLAN-CURRENT, AICK-MAP-RETRIEVAL, AICK-POLICY-BUDGET, AICK-ADR-0002, AICK-ADR-0003]
---

# AIContextKit AI Context

## Project

- Name: AIContextKit (`0.4.0`, Context Protocol v3)
- Remote: `https://github.com/GitCodeNS/ai-context-kit.git`
- Purpose: portable, file-based, two-tier context protocol kit (Tier 1 lightweight default + Tier 2 governed scale) with optional zero-dependency validators and modern agent skills.
- Dogfooding tier: **Tier 2 (self)** to keep Tier 2 specs and validators continuously exercised; `examples/tier1-minimal/` demonstrates Tier 1.

## Current Stage

`0.4.0` baseline (`d71ed5d`, `61c56b4`, `87b76ca`) is pushed to `origin/main`. **Phases 1–3** of the post-`ponytail`-review plan (Windows hook hardening + `plugin.json` `1.1.1` + `repo-invariants.test.mjs`, revisit-trigger convention + `README.md` scope/footprint + `COMPATIBILITY.md` L1/L2/L3 matrix, `doctor --changed` + read-only stdout `aicontext map`) are complete and passed independent read-only QA (`VERDICT: PASS`).

## Hard Constraints

- Preserve backward compatibility for v2 Tier 2 documents (`context_version: 2` and `3`) and existing `templates/*.template.md` paths.
- Keep core Markdown workflows usable without Node.js or a specific AI vendor.
- Adapters and `skills/` must stay thin/portable and never duplicate mutable project facts.
- `ai-context/AI_CONTEXT.md` is a router, overwritten in place — never a dated history archive.
- `ai-context/plans/active/` must contain exactly one managed plan with valid frontmatter.
- Adoption and migration default to dry-run/read-only and must never overwrite existing context silently.
- No Git commit or push without explicit user authorization.

## Startup Read Order

1. `ai-context/AI_CONTEXT.md`
2. `ai-context/CONTEXT_BUDGET.md`
3. `ai-context/maps/RETRIEVAL_INDEX.md`
4. `ai-context/plans/active/current-plan.md`
5. Task-routed files only

## Source Of Truth

- Ownership and precedence: `ai-context/maps/SOURCE_OF_TRUTH_MAP.md`
- Active execution plan: `ai-context/plans/active/current-plan.md`
- Context governance: `ai-context/CONTEXT_PLAN.md`
- Protocol specification: `spec/CONTEXT_PROTOCOL.md`
- Public positioning: `README.md`
- Generated inventory: `ai-context/maps/CONTEXT_INDEX.md` (derived)

## Validation

```powershell
npm test
node tools/context/sync.mjs
node tools/context/index.mjs --check
node tools/context/check.mjs --strict
git diff --check
```
