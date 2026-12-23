---
context_version: 3
id: AICK-PLAN-CURRENT
type: plan
status: active
authority: canonical
visibility: internal
updated: 2026-12-23
related: [AICK-BOOTSTRAP, AICK-ADR-0002, AICK-SPEC-PROTOCOL]
---

# Context Protocol v3 Release & Maintenance

## Goal

Keep the Context Protocol v3 (`0.3.0`) two-tier specification, tooling, skill, templates, and examples coherent and green.

## Current State

- Two-tier specification (`spec/`, `PROTOCOL.md`), migration guide (`docs/TIER1_TO_TIER2_MIGRATION.md`), and ADR `AICK-ADR-0002`: completed.
- Tooling upgrades (`tools/context/`): auto tier detection, `--self` decoupling, Tier 1 light checks, Tier 2 `plans/active/` wild-file enforcement, deterministic `index.mjs` date, optional Git staleness warning, and expanded test suite: completed.
- Modern agent assets (`skills/ai-context-init/SKILL.md`, `skills/ai-context-feedback/SKILL.md`, `docs/FEEDBACK_LOOP.md`, `templates/tier1/`, `adapters/`, `domains/software-development.md`, `examples/tier1-minimal/`, refreshed `examples/software-repo/`): completed.
- Cross-project feedback & skill sync tooling (`tools/context/feedback.mjs`, `tools/context/sync-skills.mjs`): completed locally; awaiting review and commit authorization.
- Local `0.3.0` baseline commit `57a76f3`: pushed to `origin/main`.

## Next Actions

1. Review the `0.3.0` diff and decide whether to authorize committing and pushing.
2. Collect real-world feedback on Tier 1 line limits and Git staleness warning thresholds.
3. Open a new scoped active plan before starting future releases.

## Completion Criteria

All unit tests, self-checks, example validations, deterministic index checks, and whitespace hygiene checks pass with zero errors and zero warnings.
