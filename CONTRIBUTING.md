# Contributing

Thanks for improving Agent Runbook Proof Kit. Contributions should keep the CLI deterministic, local-only, and easy to verify from a fresh checkout.

## Development Loop

```bash
npm test
npm run demo
npm run proof:self
npm run pack:smoke
```

Before opening a PR, add or update a fixture for every behavior change. Important paths include:

- strong workspace passes
- weak workspace fails
- missing config fails
- configured `ignoreDirs` affects scanned docs
- package dry-run includes demo fixtures

## Design Rules

- Do not execute scripts from the scanned target workspace.
- Do not read environment secrets from target repositories.
- Do not add network calls to the scanner.
- Prefer explicit evidence over keyword-only checks when feasible.
- Keep JSON output backward-compatible or bump `schema_version`.

## Pull Request Checklist

- [ ] Tests cover the behavior change and at least one failure path.
- [ ] `npm run pack:smoke` succeeds.
- [ ] README/SPEC/docs reflect user-facing changes.
- [ ] No secrets or private paths are committed.
