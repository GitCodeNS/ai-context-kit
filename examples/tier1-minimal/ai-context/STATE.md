# PROJECT STATE

- Updated: 2026-12-23

## Completed Baseline

- Express single-port server hosting API and built frontend assets on `127.0.0.1:3080`.
- Atomic JSON persistence with automatic sensitive-header redaction.
- REST polling connector, webhook ingest endpoint, and local health probe cards.
- Automated API test suite passing (`npm test`).

## Current Phase & Next Steps

- Current phase: baseline stable, preparing next feature cycle.
- Candidate next steps:
  1. Add UI buttons for existing `/api/export` and `/api/import` endpoints.
  2. Stream connector/probe updates over SSE instead of 30s frontend polling.
  3. Support drag-and-drop layout order persistence.

## Known Limits & Open Questions

- `/api/export` and `/api/import` exist on the server but have no UI controls yet. (Revisit trigger: wire UI controls before onboarding external backups.)
- Connector updates currently refresh on a 30s polling interval rather than SSE. (Revisit trigger: switch to SSE if update latency needs drop below 5s or active probe count exceeds 20.)
