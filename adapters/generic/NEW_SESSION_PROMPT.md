# Generic New-Session Prompt (Fallback)

Use this only for hosts that do **not** automatically load root `AGENTS.md`.

## Tier 1 (Default)

```text
Continue this project. Read AGENTS.md and ai-context/STATE.md (check ai-context/DECISIONS.md only if needed), then continue the active task.
```

## Tier 2 (Governed Scale)

```text
Continue this project. Read ai-context/AI_CONTEXT.md, then its context budget, retrieval index, and current active plan. Follow the active task route, load only the evidence needed for that task, and validate before updating durable context.
```
