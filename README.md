# Agent Runbook Proof Kit

Agent Runbook Proof Kit is a local CLI for developers and small teams adopting coding agents across Claude Code, Codex, Cursor, MCP, and similar workflows. It checks whether a repository gives humans enough evidence to trust an agent runbook before onboarding teammates or publishing the project.

## Target User And Pain

For maintainers using coding agents, agent setup rules often spread across `README.md`, `AGENTS.md`, package scripts, trace files, and release notes. The pain is not that teams lack another checklist; it is that they cannot quickly prove a workspace has a safe first-run path, verification commands, trace readiness, and release boundaries without executing untrusted scripts.

## Quickstart

```bash
npm install
npm test
node src/index.js fixtures/good-workspace --out proof-report.md --json proof-report.json
```

Expected output:

```text
PASS Agent Runbook Proof Kit
Score: 8/8
Report: proof-report.md
JSON: proof-report.json
```

## Demo

```bash
npm run demo
```

The demo scans `fixtures/good-workspace`, writes `proof-report.md`, and prints a PASS summary. To see failure guidance, run:

```bash
node src/index.js fixtures/weak-workspace
```

Expected weak output includes missing quickstart, demo, verification, trace, safety, differentiation, and license checks.

## What It Checks

- Target user or pain is stated clearly.
- Install and first-run command are visible.
- Demo or expected output is present.
- Verification or test command is documented.
- Agent safety boundary says no tokens, no external writes, and no untrusted script execution.
- Trace or audit evidence exists for future chronicle/story/card generation.
- Competitor, alternative, or differentiation context is explained.
- License decision exists in `README.md` or a `LICENSE` file.

## Why This vs Alternatives

Unlike a generic README linter, Agent Runbook Proof Kit focuses on agent-workspace evidence: `AGENTS.md`, safety boundaries, trace readiness, release-gate language, and deterministic proof artifacts. Unlike an agent harness such as ECC or Hermes Agent, it does not orchestrate agents; it verifies whether the repo around those agents is understandable and safe enough for humans to review.

## Safety Boundary

The CLI only reads local files and writes reports requested by the user. It never executes repository scripts, never reads environment secrets, never creates GitHub repositories, never opens issues or PRs, never publishes packages, and never performs network calls.

## Verification

```bash
npm test
```

Tests use Node's built-in test runner and fixture workspaces. No external service or token is required.

## License

MIT. See `LICENSE`.
