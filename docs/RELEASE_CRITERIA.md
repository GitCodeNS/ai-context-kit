# Release Criteria

## Product Coherence

- README, `PROTOCOL.md`, `spec/`, `skills/`, `templates/`, `examples/`, and real paths agree on Context Protocol v3 (`0.3.0`).
- Tier 1 requires zero scripts and zero YAML frontmatter.
- Tier 2 preserves backward compatibility with `context_version: 2` and `3`.
- Adapters remain thin routing pointers without duplicating mutable project facts.
- Public assets contain only synthetic or intentionally public data.

## Context Contract

- Root `AGENTS.md` exists for repository dogfooding and stays within budget.
- Exactly one managed canonical active plan exists in `ai-context/plans/active/`.
- Metadata IDs are unique and lifecycle values are valid.
- Derived index is deterministic across dates and marked non-canonical.

## Examples And Templates

- `examples/tier1-minimal/`, `examples/software-repo/`, and `examples/research-notes/` contain every path they claim and zero unresolved placeholders.
- `examples/tier1-minimal/` and `examples/software-repo/` pass `tools/context/check.mjs --strict --no-git` independently.

## Tooling

```powershell
npm test
npm run context:sync
npm run context:index:check
npm run context:check
node tools/context/check.mjs --root examples/tier1-minimal --strict --no-git
node tools/context/check.mjs --root examples/software-repo --strict --no-git
git diff --check
```

All commands must pass with zero strict errors and warnings.

## Security & Git

- `init` remains dry-run and `adopt` remains read-only.
- Write paths cannot escape the selected project root; symlinks/junctions are rejected.
- Git staleness checks invoke `git` directly without a shell and verify repository root identity.
- Secret-pattern diagnostics never echo secret values.
- Commits and pushes require explicit user authorization.
