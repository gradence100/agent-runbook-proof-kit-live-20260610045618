# Agent Runbook Proof Kit Spec

## Source Candidate

- Candidate: agent-runbook-proof-kit-01
- Decision: build
- Result count: 5

## Wedge

a local CLI that converts an agent workspace into a verifiable runbook proof: it checks prompt-tail context, skills, safety gates, trace readiness, and produces a human-readable PASS/FAIL artifact without sending code anywhere

## Top Findings

- Pain is real for agent-heavy teams because safety rules, skills, memory and verification drift across tools.
- Main risk is checklist fatigue; the proof must be concrete and runnable, not prose-only.
- Smallest useful path is static workspace scanner plus markdown/json proof report.
- Do not execute project scripts; inspect files only and ship fixtures for weak/good workspaces.
- First screen should promise a two-minute local proof for agent runbook readiness.
- README needs install, quickstart, demo output, safety boundary, alternatives, tests and license.
- Demo can run against fixtures/good-workspace and fixtures/weak-workspace with deterministic PASS/FAIL output.
- Expected output should include target-user, quickstart, verification, trace, safety and release-gate checks.
- Release is safe only if package stays private false at publish time, README documents no external writes, tests pass, and LICENSE exists.
- Package publish can remain disabled until npm token and owner review are available.

## Blockers

- None recorded.

## Acceptance

- Reads a local workspace directory or README file.
- Checks target user/pain, first-run path, demo output, verification, safety boundary, trace readiness, differentiation, and license decision.
- Produces a concise terminal summary plus optional markdown and JSON proof reports.
- Uses deterministic fixtures for weak and strong workspaces.
- Makes no external network or GitHub write calls and never executes untrusted repository scripts.

## Verification

```bash
npm test
npm run demo
node src/index.js fixtures/weak-workspace
```
