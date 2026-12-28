# Platform Adapters

Modern AI coding agents load repository instructions automatically and support on-demand skills. AIContextKit separates these into two thin layers that never duplicate mutable project facts:

1. **Always-on entry (`AGENTS.md`)**: unified cross-tool root instruction file (Antigravity, Codex, Cursor, Windsurf, etc.).
2. **On-demand skill (`skills/ai-context-init/SKILL.md`)**: place in `.agents/skills/` (or your host's plugin directory) to initialize, refresh, or evaluate Tier 1 → Tier 2 upgrades only when invoked.

Host-specific adapter templates:

- `antigravity/ai-context-workflow/`: full Antigravity global plugin bundle (`plugin.json`, `hooks.json`, `scripts/context-guard.mjs`, `rules/AGENTS.md`) synced via `node bin/aicontext.mjs sync-plugin --apply`.
- `codex/AGENTS.md.template`: cross-tool root `AGENTS.md` routing template (Tier 1 & Tier 2 variants).
- `claude/CLAUDE.md.template`: thin pointer for Claude Code routing to `AGENTS.md` and `ai-context/`.
- `cursor/aicontextkit.mdc.template`: thin Cursor project rule routing to `AGENTS.md` and `ai-context/`.
- `generic/NEW_SESSION_PROMPT.md`: manual fallback prompt for hosts without automatic project instruction loading.

Copy only the adapter needed by the target project. Keep mutable state in `ai-context/`, never in the adapter.
