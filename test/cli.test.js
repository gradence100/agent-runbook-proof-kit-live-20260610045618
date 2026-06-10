import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main, parseArgs, readWorkspace, renderReport } from '../src/index.js';

test('strong workspace passes the weighted evidence gate and writes reports', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-'));
  const reportPath = join(temp, 'proof.md');
  const jsonPath = join(temp, 'proof.json');
  try {
    const code = main(['fixtures/good-workspace', '--out', reportPath, '--json', jsonPath]);
    assert.equal(code, 0);
    const report = readFileSync(reportPath, 'utf8');
    const payload = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.match(report, /Status: PASS/);
    assert.equal(payload.schema_version, 'agent_runbook_proof_v2');
    assert.equal(payload.status, 'PASS');
    assert.equal(payload.score_percent, 100);
    assert.deepEqual(payload.missing_required, []);
    assert.ok(payload.findings.every((finding) => finding.evidence.length > 0));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('weak workspace fails with required-check blockers and remediations', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-'));
  const jsonPath = join(temp, 'weak.json');
  try {
    const code = main(['fixtures/weak-workspace', '--json', jsonPath]);
    assert.equal(code, 1);
    const payload = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.equal(payload.status, 'NEEDS_WORK');
    assert.ok(payload.score_percent < payload.min_score);
    assert.ok(payload.missing_required.includes('agent_safety_boundary'));
    assert.ok(payload.findings.some((finding) => finding.passed === false && finding.remediation));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('self project passes strict local proof gate', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-'));
  const jsonPath = join(temp, 'self.json');
  try {
    const code = main(['.', '--json', jsonPath]);
    assert.equal(code, 0);
    const payload = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.equal(payload.status, 'PASS');
    assert.ok(payload.inventory.workflows.includes('.github/workflows/ci.yml'));
    assert.ok(payload.inventory.has_config);
    assert.ok(payload.inventory.has_changelog);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('custom min score can tighten a workspace without changing config', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-'));
  const jsonPath = join(temp, 'tight.json');
  try {
    const code = main(['fixtures/good-workspace', '--min-score', '100', '--json', jsonPath]);
    assert.equal(code, 0);
    const payload = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.equal(payload.min_score, 100);
    assert.equal(payload.score_percent, 100);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('readme target resolves workspace inventory without executing scripts', () => {
  const workspace = readWorkspace('fixtures/good-workspace/README.md');
  assert.equal(workspace.targetType, 'readme');
  assert.ok(workspace.workflowFiles.includes('.github/workflows/ci.yml'));
  assert.equal(workspace.licenseExists, true);
  assert.match(renderReport({
    target: 'fixtures/good-workspace',
    status: 'PASS',
    score: 10,
    max_score: 10,
    score_percent: 100,
    min_score: 90,
    missing_required: [],
    inventory: workspace.inventory,
    findings: [{
      label: 'Trace-ready proof artifacts',
      category: 'observability',
      passed: true,
      earned: 8,
      weight: 8,
      reason: 'Trace exists.',
      remediation: 'Add trace docs.',
      evidence: [{ source: 'README.md:1', excerpt: 'Trace readiness' }],
    }],
  }), /Trace-ready proof artifacts/);
});

test('argument parser rejects invalid score overrides', () => {
  assert.throws(() => parseArgs(['.', '--min-score', '101']), /between 0 and 100/);
});

test('init creates a reusable config file', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-init-'));
  try {
    const code = main([temp, '--init']);
    assert.equal(code, 0);
    assert.ok(existsSync(join(temp, 'agent-runbook-proof-kit.config.json')));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
