---
context_version: 3
id: AICK-MAP-VALIDATION
type: map
status: active
authority: canonical
visibility: internal
updated: 2026-12-23
related: [AICK-PLAN-CURRENT, AICK-POLICY-BUDGET]
---

# Validation Map

## Repository & Example Gates

```powershell
npm test
node bin/aicontext.mjs sync
node bin/aicontext.mjs index --check
node bin/aicontext.mjs check --strict
node bin/aicontext.mjs doctor --strict
node bin/aicontext.mjs check --root examples/tier1-minimal --strict --no-git
node bin/aicontext.mjs check --root examples/software-repo --strict --no-git
git diff --check
```

## Security & Hygiene

Executable context tools must reject paths outside the selected project root, keep `init` dry-run and `adopt` read-only, invoke `git` directly without a shell, avoid network access, and never print secrets from inspected files.

## Release Gate

Zero strict errors and warnings across tests, self-checks, example validations, deterministic index check, and whitespace check. No unauthorized Git commit or push.
