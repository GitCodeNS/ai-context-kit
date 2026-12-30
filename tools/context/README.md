---
context_version: 3
id: AICK-TOOLS-CONTEXT
type: policy
status: active
authority: canonical
visibility: public
updated: 2026-12-29
related: [AICK-SPEC-PROTOCOL, AICK-MAP-VALIDATION]
---

# Context Tools

Zero-dependency Node.js helpers for both **Tier 1** and **Tier 2** AIContextKit projects. The Markdown protocol itself remains usable without Node.js.

## Commands

```powershell
# Auto-detects Tier 1 or Tier 2 (run from any project root)
node tools/context/check.mjs --root <project> --strict
node tools/context/status.mjs --root <project>

# Dry-run planning and read-only adoption analysis
node tools/context/init.mjs --root <project>            # defaults to Tier 1
node tools/context/init.mjs --root <project> --tier 2   # Tier 2 structure
node tools/context/adopt.mjs --root <project>

# Tier 2 derived index (deterministic updated date)
node tools/context/index.mjs --root <project>
node tools/context/index.mjs --root <project> --check
node tools/context/sync.mjs --root <project>

# Cross-project local-first feedback inbox & Skill sync
node tools/context/feedback.mjs add --title "..." --tier both --target protocol --symptom "..." --cause "..." --proposal "..."
node tools/context/feedback.mjs list
node tools/context/feedback.mjs sync [--apply]
node tools/context/sync-skills.mjs --target <skills-dir> [--apply]
node tools/context/sync-plugin.mjs [--target <plugin-dir>] [--apply]

# Semantic anti-rot doctor, read-only export map & selective peer-learning radar
node bin/aicontext.mjs doctor --root <project> --strict
node bin/aicontext.mjs doctor --root <project> --changed [--base <ref>] --strict
node bin/aicontext.mjs map --root <project> [--max-bytes 8192] [--max-files 200] [--json]
node bin/aicontext.mjs radar scan
node bin/aicontext.mjs radar inspect <owner/repo>
```

## Key Flags

- `--tier 1|2`: override automatic tier detection (`tier1` if `AGENTS.md` or `ai-context/STATE.md`; `tier2` if `AI_CONTEXT.md`, `CONTEXT_BUDGET.md`, `plans/`, or `maps/RETRIEVAL_INDEX.md`).
- `--self`: enforce AIContextKit's own repository contracts (`spec/*`, `examples/*`). Enabled automatically only inside the AIContextKit repo.
- `--no-git`: disable the optional Git staleness warning.
- `--stale-days <n>`: days canonical state may lag non-context commits before warning (default `30`).
- `--stale-commits <n>`: non-context commits since last state update required to trigger the staleness warning (default `10`).
- `--changed` / `--base <ref>` (`doctor` only): cross-check deleted and renamed Git paths against hot docs and emit `stale-changed-ref`; `--base` rejects leading `-` (option injection) and gracefully degrades outside Git.

## Integrate Into Existing Workflows

Instead of relying on manual memory, wire checks into your existing `test` script, CI, or pre-commit hook:

```json
{
  "scripts": {
    "test": "node --test && node path/to/AIContextKit/tools/context/check.mjs --root . --strict"
  }
}
```

## Safety Guarantees

- `init` is dry-run only; automatic apply is intentionally disabled.
- `adopt` is read-only and never modifies files.
- `map` is strictly read-only stdout (explicitly rejects `--write`, `--apply`, `--output`, `-o`), enforces byte/file caps, skips symlinks/junctions, and is never injected into `context-guard.mjs`.
- All discovery/read helpers reject path traversal, symlinks/junctions, and oversized files.
- Git staleness checks invoke `git` directly via `execFileSync` (no shell) and verify the Git root matches the target project root.
- Index updates require an existing, non-linked `ai-context/maps/CONTEXT_INDEX.md` carrying the generator marker.
