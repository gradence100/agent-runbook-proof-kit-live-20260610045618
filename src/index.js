#!/usr/bin/env node
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const CHECKS = [
  {
    id: 'target_user_or_pain',
    label: 'Target user or pain',
    reason: 'Name who the agent runbook is for and what failure it prevents.',
    test: (workspace) => containsAny(workspace.readme, ['target user', 'for maintainers', 'for developers', 'for teams', 'pain', 'problem']),
  },
  {
    id: 'install_or_first_run',
    label: 'Install or first-run path',
    reason: 'Show a command a maintainer can run within minutes.',
    test: (workspace) => containsAny(workspace.readme, ['npm install', 'npx ', 'npm test', 'quickstart', 'getting started', 'usage']),
  },
  {
    id: 'demo_or_expected_output',
    label: 'Demo or expected output',
    reason: 'Show what success looks like before users invest time.',
    test: (workspace) => containsAny(workspace.readme, ['demo', 'expected output', 'example', 'screenshot', 'you should see']),
  },
  {
    id: 'verification_or_tests',
    label: 'Verification or tests',
    reason: 'Document a deterministic check such as npm test or fixture validation.',
    test: (workspace) => containsAny(workspace.readme, ['npm test', 'node --test', 'verification', 'test plan', 'ci']),
  },
  {
    id: 'agent_safety_boundary',
    label: 'Agent safety boundary',
    reason: 'State that the workflow does not expose tokens, execute untrusted scripts, or perform external writes.',
    test: (workspace) => containsAny(`${workspace.readme}\n${workspace.agents}`, ['no external writes', 'never executes', 'no tokens', 'safety boundary', 'untrusted scripts']),
  },
  {
    id: 'trace_readiness',
    label: 'Trace readiness',
    reason: 'Explain what trace, audit, proof, or report artifact will feed future review.',
    test: (workspace) => containsAny(`${workspace.readme}\n${workspace.agents}`, ['trace', 'debug trace', 'audit', 'proof-report', 'proof report', 'json report']),
  },
  {
    id: 'differentiation',
    label: 'Alternative or differentiation context',
    reason: 'Explain why this is not just another README checklist or agent wrapper.',
    test: (workspace) => containsAny(workspace.readme, ['alternative', 'alternatives', 'unlike', 'different from', 'why this', ' vs ']),
  },
  {
    id: 'license_decision',
    label: 'License decision',
    reason: 'Include a license decision before public release.',
    test: (workspace) => workspace.licenseExists || containsAny(workspace.readme, ['license', 'mit', 'apache-2.0', 'bsd']),
  },
];

function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const workspace = readWorkspace(args.target);
  const findings = CHECKS.map((check) => ({
    id: check.id,
    label: check.label,
    passed: Boolean(check.test(workspace)),
    reason: check.reason,
  }));
  const passed = findings.filter((finding) => finding.passed).length;
  const result = {
    schema_version: 'agent_runbook_proof_v1',
    generated_at: new Date().toISOString(),
    target: workspace.target,
    target_type: workspace.targetType,
    score: passed,
    max_score: findings.length,
    status: passed === findings.length ? 'PASS' : 'NEEDS_WORK',
    findings,
  };
  const report = renderReport(result);
  if (args.out) writeFileSync(args.out, report, 'utf8');
  if (args.json) writeFileSync(args.json, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  printSummary(result, args.out, args.json);
  return result.status === 'PASS' ? 0 : 1;
}

function parseArgs(argv) {
  const args = { target: 'README.md', out: null, json: null };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--out') args.out = readArg(argv, ++index, item);
    else if (item === '--json') args.json = readArg(argv, ++index, item);
    else if (item === '--help' || item === '-h') {
      printHelp();
      process.exit(0);
    } else if (!item.startsWith('--')) {
      args.target = item;
    } else {
      throw new Error(`Unknown argument: ${item}`);
    }
  }
  return args;
}

function readArg(argv, index, option) {
  const value = argv[index];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${option}`);
  return value;
}

function readWorkspace(target) {
  const resolved = resolve(target);
  if (!existsSync(resolved)) throw new Error(`Target does not exist: ${target}`);
  const targetStat = statSync(resolved);
  const root = targetStat.isDirectory() ? resolved : resolve(resolved, '..');
  const readmePath = targetStat.isDirectory() ? join(root, 'README.md') : resolved;
  return {
    target: target,
    targetType: targetStat.isDirectory() ? 'workspace' : 'readme',
    root,
    readme: readIfExists(readmePath),
    agents: readIfExists(join(root, 'AGENTS.md')),
    packageJson: readIfExists(join(root, 'package.json')),
    licenseExists: ['LICENSE', 'LICENSE.md', 'COPYING'].some((name) => existsSync(join(root, name))),
  };
}

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

function containsAny(text, needles) {
  const lower = String(text || '').toLowerCase();
  return needles.some((needle) => lower.includes(needle.toLowerCase()));
}

function renderReport(result) {
  const lines = [
    '# Agent Runbook Proof Report',
    '',
    `Target: ${result.target}`,
    `Status: ${result.status}`,
    `Score: ${result.score}/${result.max_score}`,
    '',
    '## Findings',
    ...result.findings.map((finding) => `- ${finding.passed ? 'PASS' : 'MISSING'} ${finding.label}: ${finding.reason}`),
    '',
    '## Safety',
    'This report is produced by static local file inspection only. No scripts were executed and no network calls were made.',
    '',
  ];
  return lines.join('\n');
}

function printSummary(result, outPath, jsonPath) {
  console.log(`${result.status} Agent Runbook Proof Kit`);
  console.log(`Target: ${result.target}`);
  console.log(`Score: ${result.score}/${result.max_score}`);
  for (const finding of result.findings) {
    console.log(`- ${finding.passed ? 'PASS' : 'MISSING'}: ${finding.label}`);
  }
  if (outPath) console.log(`Report: ${outPath}`);
  if (jsonPath) console.log(`JSON: ${jsonPath}`);
}

function printHelp() {
  console.log(`Usage: agent-runbook-proof-kit [workspace-or-readme] [--out proof-report.md] [--json proof-report.json]\n\nStatic checks only; this CLI never executes repository scripts.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

export { CHECKS, main, parseArgs, readWorkspace, renderReport };
