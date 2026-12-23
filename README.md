# AIContextKit

AIContextKit is a portable, file-based context protocol kit for long-running AI coding and knowledge collaboration.

Current version: **`0.3.0`** (Context Protocol v3).

> Only record what cannot be read from live code, manifests, or Git history in seconds.

## Choose The Right Tier

AIContextKit v3 uses a **two-tier protocol** so small projects stay fast and large projects stay governed:

| Tier | Best For | Files | Frontmatter |
| --- | --- | --- | --- |
| **Tier 1 (Default)** | ~90% of repos | `AGENTS.md` (≤ 100 lines), `ai-context/STATE.md` (≤ 80 lines, overwrite in place), optional `ai-context/DECISIONS.md` | **None** |
| **Tier 2 (Upgrade)** | > ~100 source files, multi-month parallel streams, or complex bridge/compliance boundaries | `AGENTS.md`, `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, `plans/active/`, `decisions/*.md` | 7-field YAML (`context_version: 3`, accepts `2`) |

Start on **Tier 1**. Upgrade only when complexity justifies it — see [Tier 1 → Tier 2 Migration](docs/TIER1_TO_TIER2_MIGRATION.md).

## Modern Agent Workflow (Rules + Skills)

Modern coding agents (Antigravity, Codex, Claude Code, Cursor, Windsurf) automatically load root project instructions and support on-demand skills:

1. **Always-on thin entry (`AGENTS.md`)**: identity, key entry points, hard constraints, environment gotchas, commands, and pointers to `ai-context/`. No manual "paste this prompt every chat" required.
2. **On-demand skill (`skills/ai-context-init/SKILL.md`)**: copy into `.agents/skills/` (or your host plugin system) so initializing, refreshing drifted state, and evaluating Tier 1 → Tier 2 upgrades load only when needed.
3. **Fallback for hosts without auto-load**: use [adapters/generic/NEW_SESSION_PROMPT.md](adapters/generic/NEW_SESSION_PROMPT.md).

## Quick Start

### Option 1: Tier 1 In Under A Minute

Copy the three zero-frontmatter templates from [`templates/tier1/`](templates/tier1/) into your repository:

- `templates/tier1/AGENTS.template.md` → `AGENTS.md`
- `templates/tier1/STATE.template.md` → `ai-context/STATE.md`
- `templates/tier1/DECISIONS.template.md` → `ai-context/DECISIONS.md` (optional)

Replace the placeholders with verified facts from your repo. See [`examples/tier1-minimal/`](examples/tier1-minimal/) for a complete reference.

### Option 2: Use The Portable Skill

Copy [`skills/ai-context-init/SKILL.md`](skills/ai-context-init/SKILL.md) into your project's `.agents/skills/ai-context-init/` directory and ask your AI assistant to initialize or refresh your project context.

### Option 3: Optional Zero-Dependency Checks

Wire automated validation into your existing `test` script, CI, or Git hook instead of relying on manual memory:

```powershell
# Auto-detects Tier 1 or Tier 2 on any project root
node tools/context/check.mjs --root <project> --strict
node tools/context/status.mjs --root <project>
node tools/context/adopt.mjs --root <project>
```

- On **Tier 1**, checks file presence, line/byte budgets, relative Markdown links, secret patterns, and optional Git staleness warning (default: ≥ 30 days & ≥ 10 non-context commits).
- On **Tier 2**, additionally enforces YAML frontmatter (`context_version: 2` or `3`), `plans/active/` hygiene (blocks unmanaged wild files and terminal-status plans), reference checks, budgets, and deterministic derived indexes.

## Start Here

- [Universal guide](PROTOCOL.md)
- [Normative Context Protocol v3](spec/CONTEXT_PROTOCOL.md)
- [Tier 1 → Tier 2 Migration](docs/TIER1_TO_TIER2_MIGRATION.md)
- [User workflow](docs/USER_WORKFLOW.md)
- [Platform compatibility](docs/COMPATIBILITY.md)
- [Templates](templates/) (`tier1/` + Tier 2)
- [Examples](examples/) (`tier1-minimal/` vs `software-repo/` vs `research-notes/`)
- [Portable Skills](skills/ai-context-init/SKILL.md) (`ai-context-init`, [ai-context-feedback](skills/ai-context-feedback/SKILL.md))
- [Cross-Project Feedback Loop](docs/FEEDBACK_LOOP.md)
- [Optional Context Tools](tools/context/README.md)

## Repository Layout

```text
AIContextKit/
  AGENTS.md                  # Root auto-loaded entry (dogfoods Tier 2)
  PROTOCOL.md                # Approachable universal guide (v3)
  spec/                      # Normative Context Protocol v3 specs & schema
  skills/
    ai-context-init/         # Portable Skill: setup / refresh / upgrade
    ai-context-feedback/     # Portable Skill: local-first lesson capture & Issue sync
  templates/
    tier1/                   # Zero-frontmatter Tier 1 templates (default)
    *.template.md            # Tier 2 templates (preserved paths)
  adapters/                  # Thin host routing adapters (Codex, Claude, Cursor, generic)
  domains/                   # Domain-specific adaptations
  examples/
    tier1-minimal/           # Tier 1 reference fixture
    software-repo/           # Tier 2 software reference fixture
    research-notes/          # Tier 2 research reference fixture
  tools/context/             # Zero-dependency checks, status, init, adopt, index
  docs/                      # Workflow, migration, compatibility, roadmap, governance
  ai-context/                # This repository's own Tier 2 working context
```

## License & Disclaimer

MIT License. AIContextKit is an experimental context organization kit provided as-is without warranty. Always review generated context files before relying on them.
