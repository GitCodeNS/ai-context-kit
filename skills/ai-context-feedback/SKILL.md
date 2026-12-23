---
name: ai-context-feedback
description: Capture generalizable lessons, friction points, or protocol improvements discovered in any project into a local-first sanitized inbox, and optionally sync them to AIContextKit on GitHub as Issues when online. Use whenever the user wants to record a reusable context lesson back into AIContextKit.
---

# AI Context Feedback (Local-First Lesson Loop)

Turn real-world lessons from any active project into clean, reusable feedback for `AIContextKit` **without** leaking private project details or pushing directly to `main`.

## 4-Step Workflow

### 1. Abstract & Sanitize (Mandatory)

Distill the lesson into a short, project-agnostic note:

- **Remove**: repository/client names, internal URLs, private IPs, credentials/tokens, absolute local paths (`C:\Users\...`, `/home/...`), and raw source/log dumps.
- **Keep**: the general pattern (`symptom`, `root cause / context`, `proposed improvement`), affected tier (`tier1` | `tier2` | `both`), and target layer (`protocol` | `template` | `skill` | `domain` | `tooling`).

### 2. Ask The User To Confirm The Draft

Always show the sanitized draft (title, tier, target, symptom, cause, proposal) and wait for explicit user approval before writing or publishing.

### 3. Save To The Local-First Inbox First

Always persist locally before attempting any network action (so offline work is never lost and lessons never scatter across business repos):

```powershell
node <AIContextKit>/tools/context/feedback.mjs add `
  --title "<short generalized title>" `
  --tier tier1|tier2|both `
  --target protocol|template|skill|domain|tooling `
  --symptom "<what went wrong or caused friction>" `
  --cause "<why it happened>" `
  --proposal "<what to change in AIContextKit>"
```

Default inbox: `~/.ai-context-kit/inbox/` (override with `AICONTEXTKIT_INBOX` or `--inbox`). Items start with `status: pending` and `synced: false`.

### 4. Sync To GitHub Issues When Online (Never Push `main`)

Preview first (no network calls):

```powershell
node <AIContextKit>/tools/context/feedback.mjs sync
```

Only after the user confirms publishing online:

```powershell
node <AIContextKit>/tools/context/feedback.mjs sync --apply
```

- Uses `gh issue create` (no shell, no direct commits to `main`).
- On success, marks the local item `synced: true` and records `issue_url`.
- If offline or unauthenticated, keeps the item safely in the local inbox with `synced: false` so it can be retried later.

## Periodic Curation Inside AIContextKit

When working inside the `AIContextKit` repository itself:

1. Inspect local items (`feedback.mjs list`) and open GitHub Issues.
2. Promote genuinely reusable lessons into `spec/`, `PROTOCOL.md`, `templates/`, `skills/`, `domains/`, or `tools/context/`.
3. Mark processed local items with `feedback.mjs mark <filename> --status integrated` (or `dismissed`).
4. Run all validation gates and sync updated skills via `tools/context/sync-skills.mjs --target <global-or-project-skills-dir> --apply`.
