# Agent Runbook Proof Kit Spec

## Source Candidate

- Candidate: agent-runbook-proof-kit-01
- Decision: build
- Current version: 0.2.0

## Product Goal

Agent Runbook Proof Kit converts an agent-ready repository into a verifiable proof report. It checks whether humans can trust the project before onboarding teammates or publishing it: target user, first-run path, demo output, CI, safety boundaries, trace readiness, agent instructions, configuration, release metadata, and machine-readable evidence.

## Wedge

A local-only static scanner that is stricter than a README linter but safer than an agent harness. It does not execute target repository scripts or read secrets. It turns release-readiness expectations into a weighted proof report that can be used by CI, debug trace, chronicle, and collaboration-card systems.

## Non-Goals

- Do not orchestrate agents.
- Do not call LLMs.
- Do not execute scanned workspace scripts.
- Do not perform network calls, GitHub writes, issue creation, PR creation, releases, or package publishing.
- Do not replace human release judgment; produce evidence for it.

## Quality Checks

The `agent_runbook_proof_v2` gate scores 12 checks across these categories:

- Positioning: target user, pain, and differentiation.
- Activation: install, first-run, demo, expected output.
- Trust: verification command and CI workflow.
- Safety: no tokens, no external writes, no untrusted scripts, no network calls.
- Observability: trace-ready markdown and JSON proof artifacts.
- Agent-readiness: `AGENTS.md` or equivalent operating rules.
- Operability: configurable `minScore` and `requiredChecks`.
- Release: license, changelog, package metadata, release notes, package smoke, CI matrix, and community/security files.
- Integration: stable machine-readable JSON output contract.

## Output Contract

JSON reports use:

```json
{
  "schema_version": "agent_runbook_proof_v2",
  "status": "PASS",
  "score_percent": 100,
  "missing_required": [],
  "inventory": {},
  "findings": []
}
```

Each finding includes `id`, `label`, `category`, `passed`, `weight`, `earned`, `reason`, `remediation`, and `evidence`.

## Configuration

`agent-runbook-proof-kit.config.json` supports:

- `minScore`: passing threshold from 0 to 100.
- `requiredChecks`: check IDs that must pass regardless of score.
- `ignoreDirs`: directories skipped during local inventory/doc scans. Explicit missing config paths must fail instead of falling back to defaults.

## Acceptance

- Reads a local workspace directory or README file.
- Produces terminal, markdown, and JSON proof reports.
- Fails weak workspaces with required-check blockers and remediation.
- Passes a strong fixture and this repository under a strict 90+ score gate.
- Includes CI, changelog, config, docs, package metadata, license, and agent instructions.
- Makes no external network or GitHub write calls and never executes untrusted repository scripts.

## Verification

```bash
npm test
npm run demo
npm run proof:self
npm run proof:missing-config
npm run pack:smoke
node src/index.js fixtures/weak-workspace
```

Expected results:

- `npm test`: all tests pass.
- `npm run demo`: strong fixture passes and writes proof reports.
- `npm run proof:self`: this repository passes at 100/100.
- `npm run proof:missing-config`: an explicit missing config path fails safely.
- `npm run pack:smoke`: packaged files include the CLI, docs, fixtures, tests, and governance files needed for published usage.
- weak fixture exits with status 1 and lists missing required checks.
