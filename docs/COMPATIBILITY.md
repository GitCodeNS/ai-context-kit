# Compatibility

AIContextKit's Markdown core is vendor-neutral. Modern hosts automatically discover root instructions and support on-demand skills; adapters remain thin pointers that never duplicate mutable project facts.

| Host | Entry Adapter | Skill Support | Canonical State |
| --- | --- | --- | --- |
| Antigravity | Root `AGENTS.md` + optional global plugin (`adapters/antigravity/ai-context-workflow/`) | `.agents/skills/` / global plugins (`ai-context-init`, `ai-context-handoff`, `ai-context-feedback`, `ai-context-radar`) + `PreInvocation` guard | `ai-context/` |
| Codex | Root `AGENTS.md` (`adapters/codex/AGENTS.md.template`) | `.agents/skills/` | `ai-context/` |
| Claude Code | `CLAUDE.md` (`adapters/claude/CLAUDE.md.template`, routes to `AGENTS.md`) | Skills / slash workflows | `ai-context/` |
| Cursor | `.cursor/rules/` (`adapters/cursor/aicontextkit.mdc.template`, routes to `AGENTS.md`) | Project rules | `ai-context/` |
| Other assistants | Manual prompt (`adapters/generic/NEW_SESSION_PROMPT.md`) | Paste `SKILL.md` when initializing | `ai-context/` |

Host instruction precedence remains controlled by the host. AIContextKit governs project fact ownership after host instructions are resolved.
