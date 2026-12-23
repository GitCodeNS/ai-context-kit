# Examples

Practical examples comparing AIContextKit's two tiers:

| Example | Tier | Purpose | Validation Command |
| --- | --- | --- | --- |
| `tier1-minimal/` | **Tier 1 (Default)** | Zero-frontmatter `AGENTS.md` + `STATE.md` + `DECISIONS.md` for small-to-medium apps | `node tools/context/check.mjs --root examples/tier1-minimal --strict --no-git` |
| `software-repo/` | **Tier 2 (Governed)** | Multi-file software repo with `AI_CONTEXT.md`, active plan, budget, retrieval index, and ADR | `node tools/context/check.mjs --root examples/software-repo --strict --no-git` |
| `research-notes/` | **Tier 2 (Research)** | Source-heavy research workspace with literature map, claims/evidence, and open questions | Validated by `--self` contract checks |

Planned examples:

- writing or worldbuilding project,
- personal knowledge system.
