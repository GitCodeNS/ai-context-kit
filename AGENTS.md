# AIContextKit Repository Instructions

This repository dogfoods **Tier 2** of Context Protocol v3 (`0.4.0`) to continuously validate its own governed tooling. At the start of a task, read in order:

1. `ai-context/AI_CONTEXT.md`
2. `ai-context/CONTEXT_BUDGET.md`
3. `ai-context/maps/RETRIEVAL_INDEX.md`
4. `ai-context/plans/active/current-plan.md`
5. Only files selected by the task route

Do not scan the whole repository at startup. Keep public protocol content separate from this repository's internal working context. Treat generated indexes as derived artifacts, not sources of truth.

Validation commands:

```powershell
npm test
node bin/aicontext.mjs sync
node bin/aicontext.mjs check --strict
node bin/aicontext.mjs doctor --strict
node bin/aicontext.mjs check --root examples/tier1-minimal --strict --no-git
node bin/aicontext.mjs check --root examples/software-repo --strict --no-git
```

Do not commit or push unless the user explicitly authorizes that Git action.
