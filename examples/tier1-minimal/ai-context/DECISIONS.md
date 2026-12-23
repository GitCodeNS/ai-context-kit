# ARCHITECTURE DECISIONS

## D-001 Single-Port Express + Atomic JSON File Store
- **Decision**: Serve API and built static assets from one Express process (`3080`) backed by `data/store.json`.
- **Reason**: Zero external database setup for a single-user local tool.
- **Constraint**: Every write must go through `server/store.mjs`'s serialized queue + temp-file rename to avoid corrupting JSON on concurrent updates.

## D-002 Server-Side REST Proxy & Automatic Secret Masking
- **Decision**: Run outbound connector requests from Node.js instead of the browser; mask sensitive headers in responses and strip them from exports.
- **Reason**: Avoids browser CORS failures and keeps API tokens out of client state and backups.
- **Constraint**: Enforce response size and timeout caps; when the UI sends back a masked value, preserve the stored secret instead of overwriting it.
