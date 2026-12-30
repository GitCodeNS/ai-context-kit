# Compatibility

AIContextKit's Markdown core is vendor-neutral. Modern hosts automatically discover root instructions and support on-demand skills; adapters remain thin pointers that never duplicate mutable project facts.

## Capability Tiers

- **L1 — Always-On Entry & Markdown Core (zero runtime)**: Root `AGENTS.md` (or thin host pointer) routing to `ai-context/`. Works without Node.js, plugins, or hooks.
- **L2 — On-Demand Skills & Optional CLI**: Portable `SKILL.md` workflows (`ai-context-init`, `ai-context-handoff`, `ai-context-feedback`, `ai-context-radar`) plus zero-dependency Node.js (`>=20`) CLI checks (`check`, `doctor`, `status`, `init`, `adopt`, `sync-skills`).
- **L3 — Host Lifecycle Automation**: Host-executed hooks (e.g., Antigravity `PreInvocation` via `context-guard.mjs`) and optional consent-gated native session handoff (`ConversationService/CreateConversation`).

## Host Matrix & Verification Status

| Host | Entry Adapter | L1 (Markdown Core) | L2 (Skills / CLI) | L3 (Hooks / Native Handoff) | Verification Status |
| --- | --- | --- | --- | --- | --- |
| Antigravity | Root `AGENTS.md` + optional global plugin (`adapters/antigravity/ai-context-workflow/`, `plugin.json` `1.1.1`) | Root `AGENTS.md` auto-loaded | `.agents/skills/` or global plugin (`ai-context-init`, `ai-context-handoff`, `ai-context-feedback`, `ai-context-radar`) + CLI | `PreInvocation` guard (`hooks.json` 5s timeout, `scripts/context-guard.mjs` 1s stdin fallback) + consent-gated `CreateConversation` handoff | **L1/L2 Verified** (dogfooded + unit tests). **L3 Partially verified** (`context-guard.mjs` unit-tested on Windows; symlink tests skip when OS forbids links; live `CreateConversation` depends on active desktop host). |
| Codex | Root `AGENTS.md` (`adapters/codex/AGENTS.md.template`) | Root `AGENTS.md` routing template | `.agents/skills/` + CLI | N/A (not bundled) | **Template provided** (no automated Codex host-runtime smoke test in this repo). |
| Claude Code | `CLAUDE.md` (`adapters/claude/CLAUDE.md.template`, routes to `AGENTS.md`) | Thin pointer routing to `AGENTS.md` | Skills / slash workflows pointer + CLI | N/A (no Claude-specific hook/telemetry bundle shipped) | **Template provided** (no automated Claude Code host-runtime smoke test in this repo). |
| Cursor | `.cursor/rules/` (`adapters/cursor/aicontextkit.mdc.template`, routes to `AGENTS.md`) | Thin project rule routing to `AGENTS.md` | Project rules / manual `SKILL.md` paste + CLI | N/A (not bundled) | **Template provided** (no automated Cursor host-runtime smoke test in this repo). |
| Other assistants | Manual prompt (`adapters/generic/NEW_SESSION_PROMPT.md`) | Paste prompt manually | Paste `SKILL.md` when initializing + CLI | N/A | **Manual fallback** (host-agnostic). |

## Status Legend & Scope Notes

- **Verified**: Exercised directly by this repository's automated tests (`npm test`) and/or active dogfooding.
- **Partially verified**: Script/protocol behavior is covered by unit tests, while live desktop-host integration depends on the local host runtime.
- **Template provided**: Thin pointer template maintained in `adapters/`; verify loading order inside your target host version.
- **N/A**: Intentionally not bundled (avoids shipping unverified host-specific hooks or copying 20+ redundant rule files).

Host instruction precedence remains controlled by the host. AIContextKit governs project fact ownership after host instructions are resolved. CLI and unit tests are currently verified locally on Windows with Node.js `>=20`; core Markdown usage has no runtime requirement.
