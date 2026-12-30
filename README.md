# AIContextKit

AIContextKit is a **zero-runtime, anti-rot context engineering kit** for modern AI coding agents (Antigravity, Codex, Claude Code, Cursor, Windsurf) and technical research workspaces.

Current version: **`0.4.0`** (Context Protocol v3).

> Only record what cannot be read from live code, manifests, or Git history in seconds.

```text
$ aicontext doctor --strict
Context doctor: ISSUES FOUND
Repository: /path/to/my-app
Hot docs checked: 2 (path check: on)
Findings: 3
[ERROR] dead-npm-script: Referenced script 'npm run deploy:prod' does not exist in package.json (AGENTS.md)
[ERROR] dead-node-script: Referenced Node script 'scripts/seed.mjs' does not exist (AGENTS.md)
[ERROR] dead-path-ref: Referenced path 'src/auth-old.mjs' does not exist (stale or renamed?) (AGENTS.md)
```

## Why AIContextKit?

| Approach | What It Gives You | Typical Pain | AIContextKit Difference |
| --- | --- | --- | --- |
| **Bare `AGENTS.md`** | Static build rules & style | No living state, no staleness check | Adds overwrite-in-place `STATE.md` + semantic `doctor` |
| **6-File Memory Bank** | Structured Markdown memory | Heavy on small repos; rots silently | **Two-tier split** (Tier 1 zero-frontmatter default) |
| **Spec-Driven Pipelines** (`spec-kit` / `OpenSpec`) | Great feature-spec workflows | Heavy for everyday bugfixes | Complementary: owns durable implicit repo contracts |
| **Runtime Memory Servers** (`Mem0` / `Letta`) | Vector DB & auto-recall | Hard to review/version in Git | **Git-native, zero-dependency, human-auditable** |

## Two-Tier Protocol

| Tier | Best For | Files | Frontmatter |
| --- | --- | --- | --- |
| **Tier 1 (Default)** | ~90% of repos | `AGENTS.md` (≤ 100 lines), `ai-context/STATE.md` (≤ 80 lines, overwrite in place), optional `ai-context/DECISIONS.md` | **None** |
| **Tier 2 (Upgrade)** | > ~100 source files, multi-month parallel streams, or strict bridge/audit boundaries | `AGENTS.md`, `ai-context/AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `maps/RETRIEVAL_INDEX.md`, `plans/active/`, `decisions/*.md` | 7-field YAML (`context_version: 3`, accepts `2`) |

For **monorepos**, keep root `AGENTS.md` focused on global invariants and add short nested `packages/*/AGENTS.md` files (≤ 60 lines / 2 KiB warning) for package-specific gotchas.

## When To Use / Skip

- **Use AIContextKit when**:
  - A repo spans multiple sessions or agents and implicit invariants, platform gotchas, or active phase drift over time.
  - You want Git-native, human-auditable Markdown context with zero runtime services, vector databases, or vendor lock-in.
  - You want lightweight drift checks (`check` / `doctor`) wired into existing tests or CI instead of relying on memory.
- **Skip (or pair with a different tool) when**:
  - Building a throwaway script or single-file prototype that fits comfortably in one prompt.
  - You need automatic semantic/vector recall across large unstructured chat archives (consider runtime memory servers such as Mem0 or Letta).
  - You want coding-persona rules (e.g., YAGNI style prompts), PR polling workflows, or host telemetry dashboards — those are intentionally out of scope.
  - You want a full committed directory tree (`REPO_MAP` / repo packing): AIContextKit routes by intent and authoritative owners instead.

## Footprint (Measured Locally)

Measured on this repository (`2026-12-29`, LF line endings, UTF-8; CLI latency sampled on Windows / Node `v24.15.0`):

| Surface | Files | Lines | Bytes | Budget / Loading |
| --- | ---: | ---: | ---: | --- |
| Runtime / optional / peer npm deps | — | — | `0` | Zero-dependency (`node:*` only for CLI) |
| Tier 1 starter templates (`templates/tier1/`) | 3 | 54 | 1,577 | Zero frontmatter; `AGENTS` ≤ 100L, `STATE` ≤ 80L |
| Tier 1 example (`examples/tier1-minimal/`, 3 context files) | 3 | 62 | 3,470 | Always-on + on-demand `STATE` / `DECISIONS` |
| Tier 2 startup packet (4 files in `ai-context/`) | 4 | 215 | 9,031 | Per `CONTEXT_BUDGET.md` (excl. root `AGENTS.md`) |
| Tier 2 startup + root `AGENTS.md` (this repo, `BOOT_PATHS`) | 5 | 239 | 10,009 | 24 KiB warning / 32 KiB hard limit; `AGENTS.md`: 2 / 4 KiB |
| `skills/ai-context-init/SKILL.md` | 1 | 107 | 4,135 | Loaded on demand only |
| `adapters/antigravity/ai-context-workflow/scripts/context-guard.mjs` | 1 | 436 | 16,933 | Not injected into prompt; runs at `invocationNum === 0` |

Local CLI sample (this repo): `node bin/aicontext.mjs check --strict` ≈ `2.8 s`, `node bin/aicontext.mjs doctor --strict` ≈ `1.2 s` (Markdown core works without Node.js).

## Quick Start (Unified CLI & `npx`)

```powershell
# Run directly with npx or from a local clone via bin/aicontext.mjs
node bin/aicontext.mjs check --root . --strict     # Tier auto-detect, budgets, links, nested AGENTS, drift
node bin/aicontext.mjs doctor --root . --strict    # Dead file paths & missing npm/node commands
node bin/aicontext.mjs doctor --root . --changed --strict  # Also catch deleted/renamed Git refs
node bin/aicontext.mjs map --root .                # Read-only stdout export map (budget-capped, never writes)
node bin/aicontext.mjs init --root .               # Dry-run planner (Tier 1 default; --tier 2 optional)
node bin/aicontext.mjs adopt --root .              # Read-only analysis of existing context
node bin/aicontext.mjs sync-skills --target .agents/skills --apply
node bin/aicontext.mjs sync-plugin --apply          # Antigravity global guard + Mode A handoff plugin
```

Wire validation directly into your existing `test` script or CI instead of relying on manual memory:

```json
{
  "scripts": {
    "test": "node --test && npx github:GitCodeNS/ai-context-kit check --root . --strict"
  }
}
```

Or copy the zero-frontmatter templates directly from [`templates/tier1/`](templates/tier1/) (see [`examples/tier1-minimal/`](examples/tier1-minimal/)).

## Built-In Evolution Loops

1. **Cross-Project Lesson Feedback** ([`docs/FEEDBACK_LOOP.md`](docs/FEEDBACK_LOOP.md)): `ai-context-feedback` sanitizes lessons into `~/.ai-context-kit/inbox/` offline-first, then opens GitHub Issues via `gh` when online (never pushes `main`).
2. **Selective Peer Radar** ([`docs/PEER_LEARNING.md`](docs/PEER_LEARNING.md)): `ai-context-radar` + weekly GitHub Action (`.github/workflows/peer-radar.yml`) tracks similar open-source projects, sanitizes READMEs against prompt injection, and evaluates ideas against 4 strict criteria before human adoption.

## Key Links

- [Universal guide](PROTOCOL.md) | [Normative Context Protocol v3](spec/CONTEXT_PROTOCOL.md)
- [Tier 1 → Tier 2 Migration](docs/TIER1_TO_TIER2_MIGRATION.md)
- [User workflow](docs/USER_WORKFLOW.md) | [Platform compatibility](docs/COMPATIBILITY.md)
- [Portable Skills](skills/ai-context-init/SKILL.md) (`ai-context-init`, [`ai-context-handoff`](skills/ai-context-handoff/SKILL.md), [`ai-context-feedback`](skills/ai-context-feedback/SKILL.md), [`ai-context-radar`](skills/ai-context-radar/SKILL.md))
- [Context Guard & Mode A Handoff](docs/CONTEXT_GUARD_AND_HANDOFF.md) | [Feedback Loop](docs/FEEDBACK_LOOP.md) | [Peer Learning Radar](docs/PEER_LEARNING.md)
- [Examples](examples/) (`tier1-minimal/` vs `software-repo/` vs `research-notes/`)
- [Active Domains](domains/README.md) (`software-development`, `research-academic`)
- [Context Tools](tools/context/README.md)

## Repository Layout

```text
AIContextKit/
  bin/aicontext.mjs          # Unified zero-dependency CLI (aicontext / aick)
  AGENTS.md                  # Root auto-loaded entry (dogfoods Tier 2)
  PROTOCOL.md                # Approachable universal guide (v3)
  spec/                      # Normative Context Protocol v3 specs & schema
  skills/
    ai-context-init/         # Setup / refresh / Tier 1→2 evaluation
    ai-context-handoff/      # Mode A semi-automatic session handoff
    ai-context-feedback/     # Local-first lesson capture & Issue sync
    ai-context-radar/        # Selective peer open-source evaluation
  templates/
    tier1/                   # Zero-frontmatter Tier 1 templates (default)
    *.template.md            # Tier 2 templates (preserved paths)
  adapters/                  # Thin host routing adapters (Codex, Claude, Cursor, generic)
  domains/                   # Active core domains (software-development, research-academic)
  examples/                  # Validated Tier 1 & Tier 2 fixtures
  tools/context/             # check, doctor, map, status, init, adopt, index, feedback, radar
  docs/                      # Workflow, migration, feedback loop, peer learning, governance
  ai-context/                # This repository's own Tier 2 working context & archives
```

## License & Disclaimer

MIT License. AIContextKit is an experimental context engineering kit provided as-is without warranty. Always review generated context files and external radar reports before applying changes.
