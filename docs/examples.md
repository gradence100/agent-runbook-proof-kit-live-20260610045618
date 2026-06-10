# Examples

## Strong Workspace

```bash
agent-runbook-proof-kit fixtures/good-workspace --json proof-report.json
```

Expected summary:

```text
PASS Agent Runbook Proof Kit
Score: 100/100
```

## Weak Workspace

```bash
agent-runbook-proof-kit fixtures/weak-workspace
```

Expected summary:

```text
NEEDS_WORK Agent Runbook Proof Kit
Missing required: target_user_or_pain, install_or_first_run, verification_and_ci, agent_safety_boundary, license_decision
```

## CI Integration

```yaml
- run: npm test
- run: npx agent-runbook-proof-kit . --min-score 90 --json proof-report.json
```

Keep `proof-report.json` as an artifact so future trace, chronicle, and collaboration-card systems can cite exact evidence.
