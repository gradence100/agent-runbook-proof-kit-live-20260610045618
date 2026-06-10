# Security Policy

Agent Runbook Proof Kit is a static local scanner. It must not execute scripts from the target workspace, read environment secrets, call network APIs, or write to GitHub/package registries while scanning.

## Supported Versions

Security fixes target the latest published minor version and the current `main` branch.

## Reporting A Vulnerability

Please open a private security advisory or email the maintainers listed in the repository profile. Include:

- CLI version and Node.js version
- The command you ran
- A minimal workspace fixture that reproduces the issue
- Whether the issue involves secret exposure, unexpected execution, path traversal, or external writes

Do not include real tokens or private repository contents in public issues.

## Maintainer Response

Maintainers should acknowledge reports within 7 days, publish a mitigation plan, and include a regression fixture before release.
