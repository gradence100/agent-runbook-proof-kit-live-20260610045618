# Good Agent Workspace

For maintainers adopting coding agents, this fixture shows a safe runbook with clear pain, quickstart, demo, verification, trace readiness, and release boundaries.

## Quickstart

```bash
npm install
npm test
```

## Demo

Expected output: `PASS Agent Runbook Proof Kit`.

## Verification

Run `npm test` before release.

## Why this vs alternatives

Unlike a generic README checklist, this fixture proves agent-specific safety, trace, and release-gate evidence.

## Safety Boundary

The agent runbook has no tokens, no external writes, and never executes untrusted scripts.

## Trace Readiness

Debug trace and proof-report JSON are retained for audit, chronicle, and collaboration cards.

## License

MIT.
