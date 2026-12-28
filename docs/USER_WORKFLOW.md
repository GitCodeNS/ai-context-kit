# User Workflow

AIContextKit v3 is built around **low-friction Tier 1 defaults** and **modern agent auto-discovery** (`AGENTS.md` + optional `SKILL.md`).

## Recommended Path: Tier 1

1. Copy [`templates/tier1/`](../templates/tier1/) into your repository (`AGENTS.md`, `ai-context/STATE.md`, optional `ai-context/DECISIONS.md`) — or install [`skills/ai-context-init/SKILL.md`](../skills/ai-context-init/SKILL.md) under `.agents/skills/`.
2. Ask your agent to verify real facts first (`package.json` / `pyproject.toml`, key entry points, `git status --short`, real test commands) before filling the files.
3. Keep only non-obvious constraints, environment gotchas, decision rationale, and current state. Do **not** copy directory trees or commit diaries.
4. Overwrite `ai-context/STATE.md` in place whenever phase, baseline, next step, or blockers change.

For hosts that auto-load `AGENTS.md` (Antigravity, Codex, Cursor, Windsurf), no manual startup prompt is needed. On Antigravity, you can also sync the optional global plugin (`node bin/aicontext.mjs sync-plugin --apply`) for automatic window capacity alerts and Mode A semi-automatic handoff — see [`docs/CONTEXT_GUARD_AND_HANDOFF.md`](CONTEXT_GUARD_AND_HANDOFF.md).

## Upgrading To Tier 2

Stay on Tier 1 until at least one complexity threshold applies (> ~100 source files, multi-month parallel streams, or complex native/cross-platform/compliance boundaries). Then follow [`docs/TIER1_TO_TIER2_MIGRATION.md`](TIER1_TO_TIER2_MIGRATION.md).

## Adopting Existing Context Safely

If a repository already has `AGENTS.md`, `CLAUDE.md`, `.cursor/rules`, `memory-bank/`, or `ai-context/`:

1. Run read-only analysis: `node tools/context/adopt.mjs --root <project>`.
2. Preserve existing user-authored files by default.
3. Consolidate competing mutable state files into one canonical owner (`STATE.md` for Tier 1; `AI_CONTEXT.md` + single active plan for Tier 2).

## Automating Drift Protection

Instead of remembering to run scripts manually, attach `tools/context/check.mjs` to your existing `test` script, CI pipeline, or pre-commit hook:

```json
{
  "scripts": {
    "test": "node --test && node path/to/AIContextKit/tools/context/check.mjs --root . --strict"
  }
}
```

Pass `--no-git` if running outside a Git checkout or when you want to disable staleness warnings. Adjust sensitivity with `--stale-days` (default `30`) and `--stale-commits` (default `10`).

## Fallback For Hosts Without Auto-Load

Use the short manual prompt in [`adapters/generic/NEW_SESSION_PROMPT.md`](../adapters/generic/NEW_SESSION_PROMPT.md).
