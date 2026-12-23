# Templates

AIContextKit provides two sets of templates matching Context Protocol v3's two tiers:

## Tier 1 Templates (`templates/tier1/`, Default)

Zero YAML frontmatter, zero required scripts. Copy directly into small-to-medium projects and replace placeholders:

- `tier1/AGENTS.template.md` → root `AGENTS.md` (≤ 100 lines)
- `tier1/STATE.template.md` → `ai-context/STATE.md` (≤ 80 lines, overwrite in place)
- `tier1/DECISIONS.template.md` → `ai-context/DECISIONS.md` (optional single-file ADR)

## Tier 2 Templates (Top-Level `templates/*.template.md`)

Kept at their existing top-level paths to preserve backward compatibility with v2 links. These files carry AIContextKit asset frontmatter.

When copying a Tier 2 template into a real project:

1. replace the template asset ID with a project-unique ID;
2. change `type` to the copied document's real responsibility;
3. choose project-appropriate `status`, `authority`, and `visibility`;
4. set `context_version: 3` (or `2` if staying on v2), `updated`, and every body placeholder;
5. run the target project's context check when available.

Do not leave `AICK-TEMPLATE-*` metadata in an active user-project document.
