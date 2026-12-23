# Software Repository Example (Tier 2)

This example demonstrates a **Tier 2** software repository using Context Protocol v3: root `AGENTS.md` routes supported agents into `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, a single managed plan in `plans/active/current-plan.md`, and concise ADRs in `decisions/`.

Validate directly from the repository root:

```powershell
node tools/context/check.mjs --root examples/software-repo --strict --no-git
```

For ~90% of smaller repositories, start with `examples/tier1-minimal/` instead.
