# Project Structure

```text
AIContextKit/
  bin/aicontext.mjs          # Unified zero-dependency CLI (aicontext / aick)
  AGENTS.md                  # Root auto-loaded entry (dogfoods Tier 2)
  README.md                  # Public positioning & quick start
  PROTOCOL.md                # Approachable universal guide (v3)
  spec/                      # Normative Context Protocol v3 specs & schema
  skills/
    ai-context-init/         # Portable Agent Skill (setup / refresh / upgrade)
    ai-context-feedback/     # Portable Agent Skill (local-first feedback loop)
    ai-context-radar/        # Portable Agent Skill (selective peer learning)
  domains/                   # Focused active domains (software-development, research-academic)
  templates/
    tier1/                   # Zero-frontmatter Tier 1 templates (default)
    *.template.md            # Tier 2 templates (preserved paths)
  adapters/                  # Thin host routing files
  examples/
    tier1-minimal/           # Tier 1 default reference fixture
    software-repo/           # Tier 2 software reference fixture
    research-notes/          # Tier 2 research reference fixture
  tools/context/             # Zero-dependency check, doctor, adopt, index, feedback, radar
  docs/                      # Workflow, migration, feedback loop, peer learning, governance
  ai-context/                # This repository's own Tier 2 working context & archives
```

## Public And Internal Boundaries

- `bin/` exposes the unified `aicontext` / `aick` CLI entry point.
- `spec/` owns normative contracts; `PROTOCOL.md` and `README.md` explain them.
- `skills/` provides portable progressive-disclosure workflows for modern agents.
- `domains/` contains active focused domains only; retired vertical profiles live in `ai-context/archive/domains/`.
- `templates/tier1/` is the default zero-frontmatter starting point; top-level `templates/*.template.md` serve Tier 2 without breaking v2 links.
- `adapters/` improve host discovery but never duplicate mutable project facts.
- `examples/` demonstrate and test Tier 1 and Tier 2 contracts; they are not normative.
- `tools/context/` is optional zero-dependency assurance, feedback, and radar tooling.
- `ai-context/` controls this repository's own Tier 2 working context and is not a copy template.

Existing context is preserved by default. Use `adopt.mjs` and a clear migration plan before renaming, moving, archiving, or replacing files.
