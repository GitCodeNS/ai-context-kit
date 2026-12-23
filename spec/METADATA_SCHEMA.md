---
context_version: 3
id: AICK-SPEC-METADATA
type: specification
status: active
authority: canonical
visibility: public
updated: 2026-12-23
related: [AICK-SPEC-PROTOCOL, AICK-SPEC-LIFECYCLE]
---

# Metadata Schema

## Tier Applicability

- **Tier 1 (Lightweight Default)**: YAML frontmatter is **not required and not recommended**. `AGENTS.md`, `ai-context/STATE.md`, and `ai-context/DECISIONS.md` stay plain Markdown for zero maintenance friction.
- **Tier 2 (Governed Scale)**: Managed context documents MUST include the 7-field YAML frontmatter below. Validators accept both `context_version: 2` and `context_version: 3` for smooth backward compatibility.

## Required Fields For Tier 2 Managed Context

```yaml
---
context_version: 3
id: PROJECT-TYPE-NAME
type: policy
status: active
authority: canonical
visibility: internal
updated: 2026-12-23
related: []
---
```

| Field | Meaning |
| --- | --- |
| `context_version` | Protocol major version used by the document (`2` or `3`) |
| `id` | Stable identifier, unique inside the work object |
| `type` | Document responsibility |
| `status` | Lifecycle state |
| `authority` | Whether it owns, derives, or merely references facts |
| `visibility` | Intended disclosure boundary |
| `updated` | Last durable semantic update, `YYYY-MM-DD` |
| `related` | Optional list of stable document IDs |

## Types

Allowed core types:

```text
profile policy plan decision map report handoff domain template
example specification repair_plan archive index
```

Extensions MAY define additional types using a project prefix. Validators SHOULD warn, rather than fail, on declared extensions.

## Statuses

Allowed statuses:

```text
active proposed accepted blocked completed rejected superseded archived
```

Not every status applies to every type. Decisions normally use proposed, accepted, rejected, or superseded. Plans normally use active, blocked, completed, or archived.

## Authority

- `canonical`: owns the current truth for its category.
- `derived`: generated or summarized from canonical sources.
- `reference`: historical, external, illustrative, or non-owning material.

## Visibility

- `public`: safe and intended for public distribution.
- `internal`: project working context not intended as a public artifact.
- `sensitive`: requires explicit need, controlled access, and retention review.

## Optional Fields

Projects MAY use `source`, `replaces`, `expires`, `review_after`, `sensitivity`, or namespaced extension fields. Optional fields MUST NOT contradict required fields.

## Templates And Skills

- Tier 1 templates (`templates/tier1/`) and Tier 1 examples (`examples/tier1-minimal/`) omit context metadata frontmatter.
- Tier 2 templates MAY contain placeholders and are not active project documents. A copied Tier 2 template MUST replace placeholders before passing a strict check.
- Agent Skills (`skills/*/SKILL.md`) use the Agent Skills frontmatter (`name`, `description`), not the 7-field context metadata schema.
