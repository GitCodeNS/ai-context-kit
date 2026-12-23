# Roadmap

## Phase 0–3: Foundation, Context Protocol v2, Tooling, Fixtures

Status: completed (published baseline `0.2.0`).

- Universal protocol, domains, templates, examples, and zero-dependency tools.
- Normative metadata, lifecycle, precedence, retrieval, privacy, and security contracts.

## Phase 4: Context Protocol v3 (`0.3.0`)

Status: completed (`57a76f3`, `1b66cce`).

- Two-tier protocol (Tier 1 lightweight default + Tier 2 governed scale).
- Anti-redundancy principle and overwrite-in-place `STATE.md` contract.
- Modern agent integration: cross-tool root `AGENTS.md`, `ai-context-init`, and `ai-context-feedback` local-first loop.
- Tooling upgrades: auto tier detection, `--self` decoupling, `plans/active/` wild-file enforcement, deterministic `index.mjs` date, optional Git staleness warning.

## Phase 5: Anti-Rot Doctor, Unified CLI & Peer Radar (`0.4.0`)

Status: completed (ready for review and commit authorization).

- Semantic anti-rot `doctor` verifying `npm run` scripts, `node <script>` commands, and inline repository paths.
- Monorepo nested `AGENTS.md` checks integrated into `check.mjs` and `doctor.mjs`.
- Unified `bin/aicontext.mjs` (`aicontext` / `aick`) CLI ready for `npx`.
- Selective peer-learning radar (`tools/context/radar.mjs`, `skills/ai-context-radar/SKILL.md`, `.github/workflows/peer-radar.yml`, `docs/PEER_LEARNING.md`).
- Focused `domains/` on software development and technical research; archived 6 unmaintained vertical domains.

## Next Possibilities

- Publish real-world before/after benchmark numbers (bare vs. 6-file Memory Bank vs. Tier 1).
- Tune `doctor` heuristics as more real repositories report edge cases via `feedback.mjs`.
- Consider npm registry publication once `0.4.0` stabilizes across multiple projects.
