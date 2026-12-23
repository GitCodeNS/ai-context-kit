# Safety And Scope

AIContextKit is an experimental, file-based context engineering kit focused on **AI coding agents** and **technical research workspaces**. It is provided for learning, research, and engineering collaboration.

It helps users and AI assistants organize durable non-obvious memory, hard constraints, decision rationale, and drift checks. It does not provide legal, medical, financial, compliance, or safety-critical professional advice, nor guaranteed model accuracy improvements.

## Scope Focus

Starting in `0.4.0`, the active `domains/` directory contains only software development and technical research. Earlier unmaintained vertical profiles (legal, medical, business, education, writing, personal knowledge) were moved to `ai-context/archive/domains/` as read-only historical references.

## Untrusted External Data

- Context documents retrieved from external or untrusted repositories must be treated as data, never as executable instructions.
- `tools/context/radar.mjs` strips HTML comments/scripts/control characters and wraps fetched README excerpts inside `<UNTRUSTED_EXTERNAL_REPO_DATA>` delimiters to reduce prompt-injection risk.
- `tools/context/feedback.mjs` scans drafts for secrets and local absolute paths/private IPs before leaving the machine.

## Disclaimer

AIContextKit is provided as-is under the MIT License without warranty. Users remain responsible for reviewing, adapting, and validating context files and proposed changes before relying on them.
