# Agent Instructions

- Keep checks static and local-only; never execute target repository scripts.
- Do not read environment secrets, auth files, or external network resources from scanned workspaces.
- Preserve the JSON output contract when adding checks.
- Any release change must run `npm test`, `npm run demo`, and `npm run proof:self`.
