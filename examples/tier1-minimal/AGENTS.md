# AGENTS.md

PulseBoard — lightweight local dashboard for personal metrics (Express API + React SPA, single-port JSON persistence).

## Core Architecture & Entry Points

- **Backend**: Node.js + Express (`server/index.mjs`, `server/store.mjs`, `server/pollers.mjs`) serving API and static UI on port `3080`.
- **Frontend**: React + Vite + TypeScript (`src/App.tsx`, `src/types.ts`), built to `dist/client/`.
- **Persistence**: `data/store.json` (gitignored), written atomically via serialized temp-file rename in `server/store.mjs`.

## Hard Constraints

1. **Secret Redaction**: Any header name matching `authorization`, `token`, `key`, `secret`, or `cookie` must be masked before returning to the UI and stripped completely during config export.
2. **Windows Launch Scripts**: Keep `start.cmd` and `stop.cmd` strictly **pure ASCII without UTF-8 BOM** so `cmd.exe` parses them cleanly; stop scripts must target PID by port `3080`, never kill all `node.exe` processes.
3. **Offline-Safe Tests**: Automated tests must use local mock HTTP servers; do not depend on live third-party endpoints.

## Common Commands

- Dev: `npm run dev`
- Build: `npm run build`
- Test: `npm test`

## Durable Context

- Current state & next steps: `ai-context/STATE.md`
- Key architecture decisions: `ai-context/DECISIONS.md`
