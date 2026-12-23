# Selective Peer Learning Loop

`AIContextKit` should not evolve in a vacuum — nor should it automatically rewrite itself whenever a flashy new repo trends. Peer learning runs as a **safe, human-gated 3-stage radar**:

```text
GitHub Watchlist + Search Queries (tools/context/radar-sources.json)
  │
  ▼  1. Discover (weekly GitHub Action or local CLI)
bin/aicontext.mjs radar scan
  │  Deduplicates via seen.json → highlights [NEW] and [UPDATED] repos
  ▼  2. Sanitize & Inspect
bin/aicontext.mjs radar inspect <owner/repo>
  │  Strips HTML comments/scripts/control chars; wraps in <UNTRUSTED_EXTERNAL_REPO_DATA>
  ▼  3. Selective Critique (skills/ai-context-radar/SKILL.md)
4-Criteria Filter: Subtraction | Anti-Rot Determinism | Zero-Runtime | License
  │
  ▼  Human decision: adopt / send to feedback inbox / skip
```

## Two Ways To Run It

### Automatic Weekly Digest (GitHub Actions)

`.github/workflows/peer-radar.yml` runs every Monday (`03:00 UTC`) and on manual `workflow_dispatch`. It writes a Markdown digest directly into the workflow **Job Summary** with read-only permissions (`contents: read`) — never pushing unreviewed commits to `main`.

### On-Demand Local Scan & Evaluation

```powershell
# Scan watchlist + queries and save digest under ~/.ai-context-kit/radar/
node bin/aicontext.mjs radar scan

# Inspect a specific peer safely (metadata + top-level layout + sanitized README)
node bin/aicontext.mjs radar inspect Fission-AI/OpenSpec

# List saved radar digests
node bin/aicontext.mjs radar list
```

Then ask your AI assistant (with `skills/ai-context-radar/SKILL.md` loaded) to critique the inspected report and draft a concrete adoption proposal.

## Safety Rules

- External READMEs are untrusted input and may contain prompt injection; `radar.mjs` strips hidden HTML comments, `<script>`/`<style>`, and zero-width characters before wrapping content in `<UNTRUSTED_EXTERNAL_REPO_DATA>`.
- No autonomous pushes to `main`: every architectural change still passes human review and `npm test` + `check` + `doctor`.
