---
context_version: 3
id: AICK-DOMAIN-RESEARCH
type: domain
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-SPEC-RETRIEVAL]
---

# Research And Academic Domain Document

Adapts Context Protocol v3 for literature reviews, technical investigations, experiments, and research notes.

## Anti-Redundancy Rule

> Only record what cannot be re-read from primary papers, data files, or Git history in seconds.

- **Record**: research question and scope, source IDs and verification status, hypotheses vs. excluded directions, evidence strength, open questions, and current next step.
- **Do not record**: full pasted papers, unverified citations, vague summaries without source references, or dated reading diaries.

## Default Structure: Tier 1 (Lightweight)

```text
<research-workspace>/
  AGENTS.md                  # ≤ 100 lines: scope, citation rules, hard constraints, pointers
  ai-context/
    STATE.md                 # ≤ 80 lines: overwrite-in-place current question, baseline, next step
    DECISIONS.md             # optional: methodological choices and excluded directions
```

Upgrade to **Tier 2** (see `examples/research-notes/` and `docs/TIER1_TO_TIER2_MIGRATION.md`) only when source volume or claim-level provenance requires dedicated `SOURCES.md`, `LITERATURE_MAP.md`, `CLAIMS_AND_EVIDENCE.md`, and `OPEN_QUESTIONS.md`.

## Required Evidence

- Give every source a stable identifier, bibliographic metadata, access date, and verification status.
- Connect claims to sources and distinguish quotation, paraphrase, inference, and hypothesis.

## Common Failure Modes

- Treating an unsupported summary as evidence.
- Losing provenance while compressing multiple sources.
- Loading the full corpus when only claim-level verification is needed.
