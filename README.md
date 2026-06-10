# Agent Runbook Proof Kit

Agent Runbook Proof Kit is a local, static CLI that proves whether an agent-ready repository has enough public evidence for humans to trust it: clear user pain, quickstart, demo output, tests, CI, safety boundaries, trace artifacts, release notes, and a machine-readable quality report.

It is designed for maintainers adopting coding agents across Claude Code, Codex, Cursor, MCP, custom swarms, and similar workflows.

## Why This Exists

Agent projects often fail in boring but costly ways:

- The README says “run the agent” but does not explain the target user or first useful command.
- Safety rules live in scattered prompts, `AGENTS.md`, release notes, and tribal knowledge.
- A demo works locally but leaves no JSON evidence for CI, audits, chronicles, or collaboration cards.
- A project gets published before tests, license, trace readiness, and release boundaries are visible.

This CLI turns those expectations into a repeatable proof report without executing the target repository.

## Quickstart

```bash
npm install
npm test
npm run pack:smoke
node src/index.js . --out proof-report.md --json proof-report.json
```

Expected output for this repository:

```text
PASS Agent Runbook Proof Kit
Target: .
Score: 100/100
Report: proof-report.md
JSON: proof-report.json
```

Try a deliberately weak fixture:

```bash
node src/index.js fixtures/weak-workspace
```

Expected weak output starts with `NEEDS_WORK` and lists missing required checks.

## What It Checks

The quality gate is weighted, evidence-based, and configurable:

| Area | Example Evidence |
|---|---|
| Positioning | Target user, pain, and differentiation from alternatives |
| Activation | Quickstart, first-run command, demo, expected output |
| Trust | Local verification command and `.github/workflows` CI |
| Safety | No tokens, no external writes, no untrusted script execution |
| Observability | Markdown and JSON proof reports for trace/chronicle/card systems |
| Agent-readiness | `AGENTS.md` or equivalent operating rules |
| Operability | Configurable `minScore` and `requiredChecks` |
| Release | License, changelog, package metadata, release readiness |
| Integration | Stable `schema_version: agent_runbook_proof_v2` JSON output |

## Configuration

Use `agent-runbook-proof-kit.config.json` to raise or lower the quality bar:

```json
{
  "minScore": 90,
  "requiredChecks": [
    "target_user_or_pain",
    "install_or_first_run",
    "verification_and_ci",
    "agent_safety_boundary",
    "license_decision",
    "machine_readable_output"
  ]
}
```

Override from the CLI when needed:

```bash
node src/index.js . --min-score 95 --json proof-report.json
```

## Output Contract

The JSON report is stable enough for CI and future agents:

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

Each finding includes `id`, `category`, `passed`, `weight`, `earned`, `evidence`, and `remediation`. The markdown report mirrors the same evidence in a human-readable table.

## Demo

```bash
npm run demo
```

The demo scans `fixtures/good-workspace`, writes `proof-report.md` and `proof-report.json`, and prints a PASS summary.

## CI Usage

This repository includes `.github/workflows/ci.yml` with a Node 18/20/22 matrix and release-smoke checks:

```bash
npm test
npm run demo
npm run proof:self
npm run proof:missing-config
npm run pack:smoke
npm run proof:missing-config
npm run pack:smoke
```

The package smoke uses `npm pack --dry-run --json` so maintainers catch missing files before publishing. For another project, use:

```yaml
- run: npm test
- run: npx agent-runbook-proof-kit . --min-score 90 --json proof-report.json
```

Upload `proof-report.json` as a CI artifact if you want trace, chronicle, or collaboration-card systems to cite exact evidence later.

## Maintainer And Security Workflow

This repository includes `SECURITY.md`, `CONTRIBUTING.md`, issue templates, a PR template, and Dependabot configuration. New checks should include both a passing fixture and a failing/error-path fixture before release.

## Safety Boundary

The CLI only performs static local file inspection. It never executes repository scripts from the scanned workspace, never reads environment secrets, never calls network APIs, never creates GitHub repositories, never opens issues or PRs, and never publishes packages.

## Why This vs Alternatives

Unlike a generic README linter, Agent Runbook Proof Kit focuses on agent-workspace evidence: `AGENTS.md`, safety boundaries, trace readiness, release gates, CI, and deterministic proof artifacts.

Unlike an agent harness such as ECC or Hermes Agent, it does not orchestrate agents. It verifies whether the repository around those agents is understandable, safe, and release-ready enough for humans to review.

## Verification

```bash
npm test
npm run demo
npm run proof:self
npm run proof:missing-config
npm run pack:smoke
npm run proof:missing-config
npm run pack:smoke
```

No external service or token is required.

## License

MIT. See `LICENSE`.
