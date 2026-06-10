#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';

const DEFAULT_CONFIG = {
  minScore: 85,
  requiredChecks: [
    'target_user_or_pain',
    'install_or_first_run',
    'verification_and_ci',
    'agent_safety_boundary',
    'license_decision',
  ],
  ignoreDirs: ['.git', '.hg', '.svn', 'node_modules', 'target', 'dist', 'coverage', '.next'],
};

const CHECKS = [
  {
    id: 'target_user_or_pain',
    label: 'Target user and pain',
    category: 'positioning',
    weight: 10,
    reason: 'High-quality runbooks name the maintainer, team, or operator and the failure they prevent.',
    remediation: 'Add a short Target User / Pain section that states who uses the project and what costly failure it prevents.',
    sources: ['readme', 'spec'],
    patterns: ['target user', 'for maintainers', 'for developers', 'for teams', 'pain', 'problem', 'failure it prevents'],
  },
  {
    id: 'install_or_first_run',
    label: 'Install and first-run path',
    category: 'activation',
    weight: 10,
    reason: 'Users should see the first useful command within minutes.',
    remediation: 'Add Quickstart commands for install, first run, and expected success/failure status.',
    sources: ['readme', 'packageJson'],
    patterns: ['quickstart', 'getting started', 'npm install', 'npm test', 'npx ', 'node src/index.js', 'usage'],
  },
  {
    id: 'demo_or_expected_output',
    label: 'Demo and expected output',
    category: 'activation',
    weight: 8,
    reason: 'A strong README shows what success and failure look like before users invest effort.',
    remediation: 'Add a demo command plus a representative PASS and NEEDS_WORK output block.',
    sources: ['readme', 'docsText'],
    patterns: ['demo', 'expected output', 'example output', 'screenshot', 'you should see', 'needs_work', 'pass agent'],
  },
  {
    id: 'verification_and_ci',
    label: 'Verification and CI',
    category: 'trust',
    weight: 12,
    reason: 'Public projects need deterministic local tests and a visible CI path.',
    remediation: 'Document the test command and add a CI workflow, or explain the equivalent release verification path.',
    test: (workspace) => {
      const textPassed = containsAny(`${workspace.readme}\n${workspace.packageJson}`, ['npm test', 'node --test', 'verification', 'test plan', 'ci']);
      return textPassed && (workspace.workflowFiles.length > 0 || containsAny(workspace.readme, ['ci', 'continuous integration']));
    },
    evidence: (workspace) => [
      ...evidenceFromSources(workspace, ['readme', 'packageJson'], ['npm test', 'node --test', 'verification', 'ci']),
      ...workspace.workflowFiles.map((filePath) => evidence(filePath, 'CI workflow exists')),
    ],
  },
  {
    id: 'agent_safety_boundary',
    label: 'Agent safety boundary',
    category: 'safety',
    weight: 12,
    reason: 'Agent projects must state what they will not execute, read, publish, or mutate.',
    remediation: 'Add a Safety Boundary section covering tokens, external writes, untrusted scripts, and network behavior.',
    sources: ['readme', 'agents', 'docsText'],
    patterns: ['no external writes', 'never executes', 'no tokens', 'safety boundary', 'untrusted scripts', 'no network calls', 'never reads environment secrets'],
  },
  {
    id: 'trace_readiness',
    label: 'Trace-ready proof artifacts',
    category: 'observability',
    weight: 8,
    reason: 'The project should explain what evidence feeds future review, chronicle, cards, or audit trails.',
    remediation: 'Document markdown and JSON report artifacts and how they are retained for future review.',
    sources: ['readme', 'agents', 'docsText'],
    patterns: ['trace', 'debug trace', 'audit', 'proof-report', 'proof report', 'json report', 'chronicle', 'collaboration cards'],
  },
  {
    id: 'differentiation',
    label: 'Differentiation from alternatives',
    category: 'positioning',
    weight: 8,
    reason: 'A useful public project should explain why it is not another generic checklist or wrapper.',
    remediation: 'Add a Why This vs Alternatives section with concrete differences from README linters and agent harnesses.',
    sources: ['readme', 'spec'],
    patterns: ['alternative', 'alternatives', 'unlike', 'different from', 'why this', ' vs ', 'not just'],
  },
  {
    id: 'license_decision',
    label: 'License decision',
    category: 'release',
    weight: 8,
    reason: 'Users need clear rights before adopting a public tool.',
    remediation: 'Add a LICENSE file and mention the license in README/package metadata.',
    test: (workspace) => workspace.licenseExists && containsAny(`${workspace.readme}\n${workspace.packageJson}`, ['license', 'mit', 'apache-2.0', 'bsd']),
    evidence: (workspace) => [
      workspace.licenseExists ? evidence(workspace.licensePath, 'License file exists') : null,
      ...evidenceFromSources(workspace, ['readme', 'packageJson'], ['license', 'mit', 'apache-2.0', 'bsd']),
    ].filter(Boolean),
  },
  {
    id: 'agent_instructions',
    label: 'Agent instructions are explicit',
    category: 'agent-readiness',
    weight: 7,
    reason: 'Agent-ready repositories should separate human docs from agent operating rules.',
    remediation: 'Add AGENTS.md or equivalent docs with safe operating rules, ownership, and verification expectations.',
    test: (workspace) => Boolean(workspace.agents.trim()) || containsAny(workspace.readme, ['agents.md', 'agent instructions']),
    evidence: (workspace) => [
      workspace.agents.trim() ? evidence('AGENTS.md', 'Agent instruction file exists') : null,
      ...evidenceFromSources(workspace, ['readme'], ['agents.md', 'agent instructions']),
    ].filter(Boolean),
  },
  {
    id: 'configurable_gate',
    label: 'Configurable quality gate',
    category: 'operability',
    weight: 6,
    reason: 'Teams need a way to tune thresholds without editing source code.',
    remediation: 'Add an agent-runbook-proof-kit config file or document config options such as minScore and requiredChecks.',
    test: (workspace) => Boolean(workspace.configPath) || containsAny(`${workspace.readme}\n${workspace.docsText}`, ['minscore', 'requiredchecks', 'configuration', 'config file']),
    evidence: (workspace) => [
      workspace.configPath ? evidence(workspace.configPath, 'Config file exists') : null,
      ...evidenceFromSources(workspace, ['readme', 'docsText'], ['minScore', 'requiredChecks', 'configuration', 'config file']),
    ].filter(Boolean),
  },
  {
    id: 'release_readiness',
    label: 'Release readiness',
    category: 'release',
    weight: 6,
    reason: 'A public project should show versioning, changelog/release notes, package metadata, or a release gate.',
    remediation: 'Add CHANGELOG.md, package metadata, repository URL, and release verification notes.',
    test: (workspace) => {
      const packageData = parsePackageJson(workspace.packageJson);
      return Boolean(workspace.changelog) && Boolean(packageData.version) && Boolean(packageData.license);
    },
    evidence: (workspace) => [
      workspace.changelog ? evidence('CHANGELOG.md', 'Changelog exists') : null,
      ...evidenceFromSources(workspace, ['packageJson', 'readme'], ['version', 'license', 'release', 'changelog']),
    ].filter(Boolean),
  },
  {
    id: 'machine_readable_output',
    label: 'Machine-readable output contract',
    category: 'integration',
    weight: 5,
    reason: 'High-quality CLIs expose stable JSON for CI, dashboards, and future agents.',
    remediation: 'Document the JSON schema/version and keep markdown output human-readable.',
    sources: ['readme', 'docsText', 'spec'],
    patterns: ['json report', 'schema_version', 'machine-readable', '--json', 'output contract'],
  },
];

function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.init) {
    initConfig(args.target, args.force);
    return 0;
  }
  const workspace = readWorkspace(args.target, args.config);
  const config = loadConfig(workspace, args);
  const findings = CHECKS.map((check) => evaluateCheck(check, workspace));
  const score = findings.reduce((total, finding) => total + finding.earned, 0);
  const maxScore = findings.reduce((total, finding) => total + finding.weight, 0);
  const scorePercent = Math.round((score / maxScore) * 100);
  const missingRequired = findings
    .filter((finding) => !finding.passed && config.requiredChecks.includes(finding.id))
    .map((finding) => finding.id);
  const status = scorePercent >= config.minScore && missingRequired.length === 0 ? 'PASS' : 'NEEDS_WORK';
  const result = {
    schema_version: 'agent_runbook_proof_v2',
    generated_at: new Date().toISOString(),
    target: workspace.target,
    target_type: workspace.targetType,
    root: workspace.root,
    status,
    score,
    max_score: maxScore,
    score_percent: scorePercent,
    min_score: config.minScore,
    missing_required: missingRequired,
    inventory: workspace.inventory,
    findings,
  };
  const report = renderReport(result);
  writeOutputs(args, report, result);
  printSummary(result, args.out, args.json);
  return result.status === 'PASS' ? 0 : 1;
}

function parseArgs(argv) {
  const args = { target: '.', out: null, json: null, config: null, minScore: null, init: false, force: false };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--out') args.out = readArg(argv, ++index, item);
    else if (item === '--json') args.json = readArg(argv, ++index, item);
    else if (item === '--config') args.config = readArg(argv, ++index, item);
    else if (item === '--min-score') args.minScore = Number(readArg(argv, ++index, item));
    else if (item === '--init') args.init = true;
    else if (item === '--force') args.force = true;
    else if (item === '--help' || item === '-h') {
      printHelp();
      process.exit(0);
    } else if (!item.startsWith('--')) {
      args.target = item;
    } else {
      throw new Error(`Unknown argument: ${item}`);
    }
  }
  if (args.minScore !== null && (!Number.isFinite(args.minScore) || args.minScore < 0 || args.minScore > 100)) {
    throw new Error('--min-score must be a number between 0 and 100');
  }
  return args;
}

function readArg(argv, index, option) {
  const value = argv[index];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${option}`);
  return value;
}

function readWorkspace(target, explicitConfigPath = null) {
  const resolved = resolve(target);
  if (!existsSync(resolved)) throw new Error(`Target does not exist: ${target}`);
  const targetStat = statSync(resolved);
  const root = targetStat.isDirectory() ? resolved : resolve(dirname(resolved));
  const readmePath = targetStat.isDirectory() ? join(root, 'README.md') : resolved;
  const configPath = findConfigPath(root, explicitConfigPath);
  const configText = configPath ? readIfExists(configPath) : '';
  const scanConfig = parseConfigText(configText, configPath);
  const ignoreDirs = Array.isArray(scanConfig.ignoreDirs) ? scanConfig.ignoreDirs : DEFAULT_CONFIG.ignoreDirs;
  const docs = readDocs(root, ignoreDirs);
  const workflowFiles = listWorkflowFiles(root);
  const licensePath = ['LICENSE', 'LICENSE.md', 'COPYING'].map((name) => join(root, name)).find(existsSync) || null;
  const topLevelFiles = readdirSync(root)
    .filter((entry) => !ignoreDirs.includes(entry))
    .sort();
  return {
    target,
    targetType: targetStat.isDirectory() ? 'workspace' : 'readme',
    root,
    readme: readIfExists(readmePath),
    readmePath: relativeOrName(root, readmePath),
    agents: readIfExists(join(root, 'AGENTS.md')),
    packageJson: readIfExists(join(root, 'package.json')),
    spec: readIfExists(join(root, 'SPEC.md')),
    changelog: readIfExists(join(root, 'CHANGELOG.md')),
    docsText: docs.map((doc) => doc.text).join('\n'),
    docs,
    workflowFiles,
    configPath: configPath ? relativeOrName(root, configPath) : null,
    configText,
    licenseExists: Boolean(licensePath),
    licensePath: licensePath ? relativeOrName(root, licensePath) : null,
    inventory: {
      top_level_files: topLevelFiles,
      docs: docs.map((doc) => doc.path),
      workflows: workflowFiles,
      has_agents: existsSync(join(root, 'AGENTS.md')),
      has_package_json: existsSync(join(root, 'package.json')),
      has_config: Boolean(configPath),
      has_changelog: existsSync(join(root, 'CHANGELOG.md')),
      has_license: Boolean(licensePath),
    },
  };
}

function loadConfig(workspace, args) {
  const fileConfig = parseConfigText(workspace.configText, workspace.configPath);
  return {
    ...DEFAULT_CONFIG,
    ...fileConfig,
    minScore: args.minScore ?? fileConfig.minScore ?? DEFAULT_CONFIG.minScore,
    requiredChecks: Array.isArray(fileConfig.requiredChecks) ? fileConfig.requiredChecks : DEFAULT_CONFIG.requiredChecks,
  };
}

function evaluateCheck(check, workspace) {
  const passed = typeof check.test === 'function'
    ? Boolean(check.test(workspace))
    : containsAny(sourcesText(workspace, check.sources), check.patterns);
  const evidenceItems = typeof check.evidence === 'function'
    ? check.evidence(workspace)
    : evidenceFromSources(workspace, check.sources, check.patterns);
  return {
    id: check.id,
    label: check.label,
    category: check.category,
    passed,
    weight: check.weight,
    earned: passed ? check.weight : 0,
    reason: check.reason,
    remediation: check.remediation,
    evidence: evidenceItems.slice(0, 4),
  };
}

function sourcesText(workspace, sourceNames = []) {
  return sourceNames.map((sourceName) => workspace[sourceName] || '').join('\n');
}

function evidenceFromSources(workspace, sourceNames = [], patterns = []) {
  const sourceMap = {
    readme: [workspace.readmePath, workspace.readme],
    agents: ['AGENTS.md', workspace.agents],
    packageJson: ['package.json', workspace.packageJson],
    spec: ['SPEC.md', workspace.spec],
    docsText: ['docs/', workspace.docsText],
  };
  return sourceNames.flatMap((sourceName) => {
    const [sourcePath, text] = sourceMap[sourceName] || [sourceName, ''];
    return evidenceFromText(sourcePath, text, patterns);
  });
}

function evidenceFromText(sourcePath, text, patterns) {
  const lines = String(text || '').split(/\r?\n/);
  const matches = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) continue;
    if (patterns.some((pattern) => line.toLowerCase().includes(String(pattern).toLowerCase()))) {
      matches.push(evidence(`${sourcePath}:${index + 1}`, truncate(line, 160)));
    }
  }
  return matches;
}

function evidence(source, excerpt) {
  return { source, excerpt };
}

function renderReport(result) {
  const lines = [
    '# Agent Runbook Proof Report',
    '',
    `Target: ${result.target}`,
    `Status: ${result.status}`,
    `Score: ${result.score_percent}/100 (${result.score}/${result.max_score})`,
    `Minimum score: ${result.min_score}/100`,
    `Missing required checks: ${result.missing_required.length ? result.missing_required.join(', ') : 'none'}`,
    '',
    '## Findings',
    '',
    '| Check | Category | Result | Weight | Evidence | Next step |',
    '|---|---|---:|---:|---|---|',
    ...result.findings.map((finding) => {
      const evidenceText = finding.evidence.length
        ? finding.evidence.map((item) => `${item.source} — ${item.excerpt}`).join('<br>')
        : 'No matching evidence found';
      return `| ${finding.label} | ${finding.category} | ${finding.passed ? 'PASS' : 'MISSING'} | ${finding.earned}/${finding.weight} | ${escapeTable(evidenceText)} | ${escapeTable(finding.passed ? finding.reason : finding.remediation)} |`;
    }),
    '',
    '## Inventory',
    '',
    `- Top-level files: ${result.inventory.top_level_files.join(', ') || 'none'}`,
    `- Docs: ${result.inventory.docs.join(', ') || 'none'}`,
    `- Workflows: ${result.inventory.workflows.join(', ') || 'none'}`,
    `- Config: ${result.inventory.has_config ? 'yes' : 'no'}`,
    `- License: ${result.inventory.has_license ? 'yes' : 'no'}`,
    '',
    '## Safety',
    '',
    'This report is produced by static local file inspection only. No repository scripts were executed, no secrets were read, and no network calls were made.',
    '',
  ];
  return lines.join('\n');
}

function writeOutputs(args, report, result) {
  if (args.out) {
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(args.out, report, 'utf8');
  }
  if (args.json) {
    mkdirSync(dirname(resolve(args.json)), { recursive: true });
    writeFileSync(args.json, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  }
}

function printSummary(result, outPath, jsonPath) {
  console.log(`${result.status} Agent Runbook Proof Kit`);
  console.log(`Target: ${result.target}`);
  console.log(`Score: ${result.score_percent}/100 (${result.score}/${result.max_score})`);
  if (result.missing_required.length) console.log(`Missing required: ${result.missing_required.join(', ')}`);
  for (const finding of result.findings) {
    const marker = finding.passed ? 'PASS' : 'MISSING';
    console.log(`- ${marker}: ${finding.label} (${finding.earned}/${finding.weight})`);
  }
  if (outPath) console.log(`Report: ${outPath}`);
  if (jsonPath) console.log(`JSON: ${jsonPath}`);
}

function initConfig(target, force = false) {
  const root = resolve(target || '.');
  const configPath = join(root, 'agent-runbook-proof-kit.config.json');
  if (existsSync(configPath) && !force) throw new Error(`Config already exists: ${configPath}. Use --force to overwrite.`);
  writeFileSync(configPath, `${JSON.stringify(DEFAULT_CONFIG, null, 2)}\n`, 'utf8');
  console.log(`Created ${configPath}`);
}

function readDocs(root, ignoreDirs) {
  const docsRoot = join(root, 'docs');
  if (!existsSync(docsRoot)) return [];
  return walkFiles(docsRoot, ignoreDirs)
    .filter((filePath) => filePath.endsWith('.md'))
    .sort()
    .map((filePath) => ({ path: relativeOrName(root, filePath), text: readIfExists(filePath) }));
}

function walkFiles(root, ignoreDirs) {
  const entries = readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = join(root, entry.name);
    if (entry.isDirectory()) {
      if (ignoreDirs.includes(entry.name)) return [];
      return walkFiles(fullPath, ignoreDirs);
    }
    return entry.isFile() ? [fullPath] : [];
  });
}

function listWorkflowFiles(root) {
  const workflowRoot = join(root, '.github', 'workflows');
  if (!existsSync(workflowRoot)) return [];
  return readdirSync(workflowRoot)
    .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'))
    .sort()
    .map((name) => relativeOrName(root, join(workflowRoot, name)));
}

function findConfigPath(root, explicitConfigPath) {
  if (explicitConfigPath) {
    const resolved = resolve(explicitConfigPath);
    if (!existsSync(resolved)) throw new Error(`Config file does not exist: ${explicitConfigPath}`);
    return resolved;
  }
  return ['agent-runbook-proof-kit.config.json', '.agent-runbook-proof-kit.json']
    .map((name) => join(root, name))
    .find(existsSync) || null;
}

function parseConfigText(configText, configPath = 'config') {
  if (!String(configText || '').trim()) return {};
  try {
    return JSON.parse(configText);
  } catch (error) {
    throw new Error(`Invalid config JSON in ${configPath}: ${error.message}`);
  }
}

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

function containsAny(text, needles = []) {
  const lower = String(text || '').toLowerCase();
  return needles.some((needle) => lower.includes(String(needle).toLowerCase()));
}

function parsePackageJson(text) {
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function relativeOrName(root, path) {
  return relative(root, path) || basename(path);
}

function truncate(text, length) {
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

function escapeTable(text) {
  return String(text).replaceAll('|', '\\|');
}

function printHelp() {
  console.log(`Usage: agent-runbook-proof-kit [workspace-or-readme] [options]

Options:
  --out <path>          Write a markdown proof report
  --json <path>         Write a machine-readable JSON report
  --config <path>       Use an explicit config file
  --min-score <0-100>   Override the configured passing score
  --init [dir]          Create agent-runbook-proof-kit.config.json
  --force              Overwrite config when used with --init

Static checks only; this CLI never executes repository scripts, reads secrets, or performs network calls.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

export { CHECKS, DEFAULT_CONFIG, main, parseArgs, readWorkspace, renderReport };
