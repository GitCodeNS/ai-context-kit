# Tier 1 Minimal Example

A complete, zero-frontmatter **Tier 1** software repository context example following Context Protocol v3.

Contains only three files:

- `AGENTS.md` — thin cross-tool auto-loaded entry (hard constraints, environment gotchas, commands, pointers).
- `ai-context/STATE.md` — overwrite-in-place living status (completed baseline, current phase, known limits).
- `ai-context/DECISIONS.md` — concise append-only ADR for high-impact trade-offs only.

Validate it directly from the repository root:

```powershell
node tools/context/check.mjs --root examples/tier1-minimal --strict --no-git
```

Compare with `examples/software-repo/` to see when and how a project expands to Tier 2.
