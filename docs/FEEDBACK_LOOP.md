# Cross-Project Feedback Loop

AIContextKit improves continuously from real projects without embedding protocol copies in every business repository or risking premature edits to `main`.

## Three-Layer Architecture

```text
Any business project (coding / hitting friction)
  │  Layer 1: Auto-loaded thin rules + synced Skills (zero repo intrusion)
  ▼
Layer 2: ai-context-feedback Skill
  │  Sanitize + secret/path scan + user confirmation
  ▼
Local-First Inbox (~/.ai-context-kit/inbox/YYYY-MM-DD-<slug>.md, synced: false)
  │
  ├─ Online & approved ─▶ GitHub Issue via `gh issue create` (never pushes `main`)
  └─ Offline / later ───▶ Safely retained locally; batch-sync anytime
  │
  ▼
Layer 3: Periodic curation inside AIContextKit
  Promote universal fixes → run gates → release patch → re-sync Skills
```

## Four Safety Guardrails

1. **Sanitize before leaving the project**: `feedback.mjs` blocks common secret patterns (`sk-`, `ghp_`, `github_pat_`, `AKIA`, private keys, long `Bearer` tokens) without printing values, and warns/blocks on local absolute paths and private IPv4 addresses during sync unless explicitly reviewed (`--allow-paths`).
2. **Never push directly to `main`**: capture proposes Issues; curation merges changes after review and passing tests.
3. **Zero submodule/copy bloat in business repos**: keep `AIContextKit` as the single source of truth and distribute Skills via `tools/context/sync-skills.mjs`.
4. **One central local inbox (not scattered `.feedback/` folders)**: whether online or offline, every lesson lands in `~/.ai-context-kit/inbox/` (override with `AICONTEXTKIT_INBOX`) so nothing gets forgotten.

## Commands

### Layer 1: Sync Skills (Dry-Run First)

```powershell
# Preview
node tools/context/sync-skills.mjs --target <global-or-project-skills-dir>

# Apply after reviewing
node tools/context/sync-skills.mjs --target <global-or-project-skills-dir> --apply
```

### Layer 2: Capture & Sync Lessons

```powershell
# Save to local inbox (works 100% offline)
node tools/context/feedback.mjs add `
  --title "Keep Windows cmd launch scripts pure ASCII" `
  --tier both `
  --target domain `
  --symptom "cmd.exe fails on non-ASCII comments in .cmd scripts" `
  --cause "UTF-8 BOM or localized strings break Windows cmd parsing" `
  --proposal "Document pure ASCII without BOM as a Windows gotcha example"

# Inspect unsynced / pending items
node tools/context/feedback.mjs list

# Preview GitHub Issue sync (no network call)
node tools/context/feedback.mjs sync

# Publish to GitHub Issues (requires gh CLI login; offline errors keep items unsynced)
node tools/context/feedback.mjs sync --apply
```

### Layer 3: Mark After Curation

```powershell
node tools/context/feedback.mjs mark 2026-12-23-keep-windows-cmd-launch-scripts-pure-ascii.md --status integrated
```
