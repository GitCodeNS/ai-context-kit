# Migrating From Tier 1 To Tier 2

Stay on **Tier 1** for as long as it remains clear. Upgrading early adds maintenance cost that causes dual-track drift.

## Upgrade Checklist

Upgrade only when **at least one** substantive complexity threshold holds:

- [ ] Source files exceed ~100 and a single `ai-context/STATE.md` can no longer summarize active areas clearly.
- [ ] Multiple parallel workstreams run across months or require frequent multi-agent / multi-team handoffs.
- [ ] Complex native bridges, cross-language protocol boundaries, multi-OS packaging matrices, or strict privacy/audit rules require formal ownership and lifecycle tracking.

## Smooth File Mapping

| Tier 1 File | Tier 2 Destination | Action |
| --- | --- | --- |
| `AGENTS.md` | `AGENTS.md` | Keep thin (≤ 4 KiB). Replace `STATE.md` pointer with the Tier 2 startup read order. |
| `ai-context/STATE.md` | `ai-context/AI_CONTEXT.md` + `ai-context/plans/active/current-plan.md` | Split stable project routing/state into `AI_CONTEXT.md` and active execution steps into `current-plan.md`. Add 7-field frontmatter (`context_version: 3`). Archive old `STATE.md` under `ai-context/archive/` if provenance is needed. |
| `ai-context/DECISIONS.md` | `ai-context/decisions/0001-*.md`, `0002-*.md`, ... | Split each `D-NNN` section into one file with `type: decision`, `status: accepted`. |
| *(new)* | `ai-context/CONTEXT_BUDGET.md` | Define byte limits, exclusions, and expansion signals. |
| *(new)* | `ai-context/maps/RETRIEVAL_INDEX.md` | Add task-based routing (do **not** copy a full directory tree). |
| *(optional)* | `ai-context/CONTEXT_PLAN.md`, `maps/SOURCE_OF_TRUTH_MAP.md`, `maps/VALIDATION_MAP.md` | Add only when multiple owners or formal release gates exist. |

## Anti-Drift Rules After Upgrading

1. **Single active plan**: `ai-context/plans/active/` holds exactly one canonical plan with valid Tier 2 frontmatter (`type: plan`). Move completed plans to `ai-context/plans/archived/` or `ai-context/archive/plans/` immediately.
2. **Never drop untracked roadmaps in `plans/active/`**: `tools/context/check.mjs` flags unmanaged files without frontmatter as `error: active-plan-unmanaged`.
3. **No static repo trees**: route by task intent and authoritative owners, not by hand-copied file listings.
4. **Automate checks inside existing workflows**: wire validation into `package.json` `test` scripts, CI, or pre-commit hooks rather than relying on manual memory.

```json
{
  "scripts": {
    "test": "node --test && node path/to/AIContextKit/tools/context/check.mjs --root . --strict"
  }
}
```

## Backward Compatibility With v2 Projects

Existing v2 projects (`context_version: 2`) do not need a flag-day rewrite:

- `tools/context/check.mjs` accepts both `context_version: 2` and `3`.
- Move any untracked roadmap files out of `ai-context/plans/active/` (or add proper frontmatter and consolidate to one active plan) so the strengthened anti-drift gate passes.
- Bump `context_version` to `3` incrementally when touching documents.
