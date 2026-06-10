import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main, readWorkspace, renderReport } from '../src/index.js';

test('good workspace passes all checks and writes reports', () => {
  const temp = mkdtempSync(join(tmpdir(), 'agent-runbook-proof-'));
  const reportPath = join(temp, 'proof.md');
  const jsonPath = join(temp, 'proof.json');
  try {
    const code = main(['fixtures/good-workspace', '--out', reportPath, '--json', jsonPath]);
    assert.equal(code, 0);
    const report = readFileSync(reportPath, 'utf8');
    const payload = JSON.parse(readFileSync(jsonPath, 'utf8'));
    assert.match(report, /Status: PASS/);
    assert.equal(payload.status, 'PASS');
    assert.equal(payload.score, payload.max_score);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('weak workspace fails with actionable missing checks', () => {
  const code = main(['fixtures/weak-workspace']);
  assert.equal(code, 1);
  const workspace = readWorkspace('fixtures/weak-workspace');
  const result = {
    target: 'fixtures/weak-workspace',
    status: 'NEEDS_WORK',
    score: 1,
    max_score: 8,
    findings: [
      { passed: false, label: 'Trace readiness', reason: 'Explain trace evidence.' },
    ],
  };
  assert.equal(workspace.licenseExists, false);
  assert.match(renderReport(result), /Trace readiness/);
});
