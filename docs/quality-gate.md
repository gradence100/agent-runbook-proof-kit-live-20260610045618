# Quality Gate

Agent Runbook Proof Kit is intentionally stricter than a README linter. It checks whether a repository gives humans and agents enough evidence to trust an onboarding or release runbook.

## Passing Criteria

A workspace passes when both are true:

- `score_percent` is at least the configured `minScore`.
- Every configured `requiredChecks` item passes.

The default checks cover positioning, activation, trust, safety, observability, agent-readiness, operability, release readiness, and machine-readable integration.

## Configuration

Create `agent-runbook-proof-kit.config.json`:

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

Run with an explicit config:

```bash
agent-runbook-proof-kit . --config agent-runbook-proof-kit.config.json --json proof-report.json
```

## Output Contract

The JSON report uses `schema_version: agent_runbook_proof_v2` and includes:

- `status`, `score_percent`, `missing_required`
- `inventory` for docs, workflows, config, package metadata, and license evidence
- `findings[]` with `id`, `category`, `passed`, `weight`, `earned`, `evidence`, and `remediation`

## Safety Boundary

The scanner performs static local file inspection only. It does not execute package scripts, read environment variables, call network APIs, create GitHub objects, or publish packages.
