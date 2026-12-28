---
context_version: 3
id: AICK-ADR-0003
type: decision
status: accepted
authority: canonical
visibility: internal
updated: 2026-12-28
related: [AICK-ADR-0002, AICK-SPEC-LIFECYCLE]
---

# Decision: Global Context Guard and Mode A Semi-Automatic Handoff

Date: 2026-12-28

## Decision

Bundle Antigravity window capacity detection (`PreInvocation` hook `scripts/context-guard.mjs`) and Mode A semi-automatic session handoff (`skills/ai-context-handoff/SKILL.md` + `rules/AGENTS.md`) directly into the existing `ai-context-workflow` global plugin sourced from `adapters/antigravity/ai-context-workflow/` and deployed via `tools/context/sync-plugin.mjs` (`aicontext sync-plugin`).

1. **Single plugin toggle**: consolidate rules, skills, and the `PreInvocation` hook under `ai-context-workflow` instead of adding a second overlapping plugin. Never touch `~/.gemini/config/config.json`.
2. **Mode A (steady semi-automatic)**: yellow threshold (`250 KB` / `100` steps) shows user-only `metadata.user_markdown`; red threshold (`450 KB` / `160` steps or structured compaction event) instructs the model to finish the current milestone, sync canonical state, emit a concise copy-paste handoff prompt, and ask approval before calling `ConversationService/CreateConversation`.
3. **Structured compaction detection**: inspect parsed JSONL metadata fields only — never bare substring matching against message bodies — to prevent false handoff triggers when discussing `/compact`.
4. **Source location**: place the Antigravity plugin source under `adapters/antigravity/ai-context-workflow/` so it ships in npm `files` and stays excluded from monorepo nested `AGENTS.md` checks.
5. **Custom URI links**: allow RFC 3986 URI schemes (2+ chars, e.g., `conversation://`, `customization://`) in `extractMarkdownLinks` while preserving detection of single-letter Windows drive paths.

## Context

Long conversations degrade context reliability or trigger silent compaction. Manually pasting relay instructions into every new window creates friction, while auto-opening a new window without user consent risks interrupting half-finished work.

## Consequences

- Every Antigravity project on the machine gets automatic yellow/red alerts and clean Mode A handoffs with zero manual prompt pasting.
- `PreInvocation` runs strictly on `invocationNum === 0`, uses per-conversation deduplication under `artifactDirectoryPath/scratch/.context_guard_state.json`, and always fails open with `{}`.
- `tools/context/sync-plugin.mjs` defaults to dry-run and keeps `ai-context-workflow` reproducible from this repository.

## Review Trigger

Review default thresholds (`250 KB / 100 steps` and `450 KB / 160 steps`) if real-world sessions trigger too early or miss compaction events.
