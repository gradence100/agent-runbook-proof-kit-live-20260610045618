# Good Agent Workspace

For maintainers adopting coding agents, this fixture shows a safe runbook with clear target user, pain, quickstart, demo, verification, CI, trace readiness, and release boundaries.

## Quickstart

```bash
npm install
npm test
agent-runbook-proof-kit . --json proof-report.json
```

## Demo

Expected output: `PASS Agent Runbook Proof Kit`.

## Verification And CI

Run `npm test` before release. Continuous integration is defined in `.github/workflows/ci.yml`.

## Why this vs alternatives

Unlike a generic README checklist, this fixture proves agent-specific safety, trace, release-gate evidence, and machine-readable output.

## Safety Boundary

The agent runbook has no tokens, no external writes, no network calls, and never executes untrusted scripts.

## Trace Readiness

Debug trace, audit notes, proof-report markdown, and proof-report JSON are retained for chronicle and collaboration cards.

## Configuration

The gate is configurable with `minScore` and `requiredChecks` in `agent-runbook-proof-kit.config.json`.

## Output Contract

The JSON report uses `schema_version: agent_runbook_proof_v2` and is machine-readable.

## Release

Release readiness is tracked through CI, changelog, license, and package metadata.

## License

MIT.
