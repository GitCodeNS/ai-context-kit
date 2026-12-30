# Window Context Guard & Mode A Semi-Automatic Handoff

AIContextKit ships an optional zero-dependency **Antigravity** plugin bundle (`adapters/antigravity/ai-context-workflow/`) that adds global window capacity detection and **Mode A** semi-automatic session handoff across every workspace and conversation without requiring manual copy-pasted relay rules.

## Install / Sync Into Antigravity

Preview changes first (dry-run by default):

```powershell
node bin/aicontext.mjs sync-plugin
```

Apply to the default global plugin directory (`~/.gemini/config/plugins/ai-context-workflow`):

```powershell
node bin/aicontext.mjs sync-plugin --apply
```

The sync script copies `plugin.json`, `README.md`, `hooks.json`, `rules/AGENTS.md`, `scripts/context-guard.mjs`, and every `skills/*/SKILL.md` (including `ai-context-handoff`). It never reads or modifies `~/.gemini/config/config.json`.

Manage or toggle the single unified plugin at `customization://ai-context-workflow`.

## How `context-guard.mjs` Works

- **Lifecycle event**: mounted at `PreInvocation` (flat handler array, 5-second timeout, cross-platform `node ./scripts/context-guard.mjs`).
- **Low overhead**: runs checks only when `invocationNum === 0` (start of each user turn). Subsequent tool-loop calls return `{}` immediately.
- **Fail-open safety**: missing/unreadable `transcriptPath`, malformed JSONL lines, or corrupt state files always output `{}` with exit code `0`.
- **Strict protojson output**: emits only `{}` or `{"injectSteps":[...]}` with `systemMessage.systemMessage` and `systemMessage.metadata.user_markdown`.
- **Deduplication**: records `warnSent` / `handoffSent` per `conversationId` inside `artifactDirectoryPath/scratch/.context_guard_state.json` (capped at 200 recent conversations).
- **Compaction detection**: inspects structured JSONL metadata fields (`type`, `step_type`, `event_type`, `compacted`, `isCompaction`, `compaction`, `contextSummary`, etc.) instead of raw body substring matching, avoiding false positives when discussing `/compact`.

## Default Thresholds & Overrides

| Tier | Default Trigger | Action |
| --- | --- | --- |
| **Warn (Yellow)** | `transcript >= 250 KB` (`256000` bytes) OR `initialNumSteps >= 100` | Sets `systemMessage: ""` and fills only `metadata.user_markdown` (user-only gentle notice) |
| **Handoff (Red)** | `transcript >= 450 KB` (`460800` bytes) OR `initialNumSteps >= 160` OR structured compaction trace | Shows prominent `metadata.user_markdown` and injects Mode A instructions via `systemMessage` |

Override defaults optionally via `ai-context/context-guard.json` inside a workspace, via `AI_CONTEXT_GUARD_CONFIG`, or with environment variables:

- `AI_CONTEXT_GUARD_DISABLED` (`true`/`1`)
- `AI_CONTEXT_GUARD_WARN_BYTES`, `AI_CONTEXT_GUARD_WARN_STEPS`
- `AI_CONTEXT_GUARD_HANDOFF_BYTES`, `AI_CONTEXT_GUARD_HANDOFF_STEPS`
- `AI_CONTEXT_GUARD_DETECT_COMPACTION` (`false`/`0`)
- `AI_CONTEXT_GUARD_STDIN_TIMEOUT_MS` (positive integer, default `1000` ms; prevents hanging if stdin EOF is swallowed on Windows and should remain below the outer 5-second `hooks.json` timeout)

## Mode A Semi-Automatic Handoff

1. Finish the current milestone cleanly (never hard-abort mid-task).
2. Reconcile real facts and overwrite `ai-context/STATE.md` (Tier 1) or `ai-context/AI_CONTEXT.md` + `ai-context/plans/active/` (Tier 2), then run project context checks.
3. Explicitly notify the user at the end of the reply that the window has reached the handoff threshold.
4. Provide a concise copy-paste handoff prompt (baseline, next actions, key limits, validation status — no bloated relay rules).
5. Ask before opening a new window. Only after explicit approval, invoke `skills/ai-context-handoff/SKILL.md` to call `ConversationService/CreateConversation` (with `$ANTIGRAVITY_PROJECT_ID` when present) and return a clickable `[进入接力窗口](conversation://<new-id>)` link.

Users can also trigger `ai-context-handoff` manually at any time by asking to hand off or open a relay window.
