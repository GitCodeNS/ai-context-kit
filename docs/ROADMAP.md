# Roadmap

## Phase 0–3: Foundation, Context Protocol v2, Tooling, Fixtures

Status: completed (published baseline `0.2.0`).

- Universal protocol, domains, templates, examples, and zero-dependency tools.
- Normative metadata, lifecycle, precedence, retrieval, privacy, and security contracts.

## Phase 4: Context Protocol v3 (`0.3.0`)

Status: completed (ready for review and commit authorization).

- Two-tier protocol (Tier 1 lightweight default + Tier 2 governed scale).
- Anti-redundancy principle and overwrite-in-place `STATE.md` contract.
- Modern agent integration: cross-tool root `AGENTS.md` + portable `skills/ai-context-init/SKILL.md`.
- Tooling upgrades: auto tier detection, `--self` decoupling, `plans/active/` wild-file enforcement, deterministic `index.mjs` date, optional Git staleness warning.
- New `templates/tier1/`, `examples/tier1-minimal/`, `docs/TIER1_TO_TIER2_MIGRATION.md`, and refreshed `examples/software-repo/`.

## Next Possibilities

- Gather multi-project feedback on Tier 1 line limits and Git staleness thresholds.
- Packaged CLI wrapper if distribution demand warrants it.
- Additional lightweight domain examples (writing, personal knowledge).
- Optional evaluation harness comparing agent task accuracy across Tier 1 and Tier 2 setups.
