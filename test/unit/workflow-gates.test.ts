/**
 * Deterministic workflow-gate and audit-evidence verification tests
 * (BFX-MAINT-01 Risks #6, #8, XPS-01 D6 & Theme 5).
 *
 * Asserts that all committed GitHub Actions workflows and `package.json` obey
 * our supply-chain and CI hygiene invariants, and proves every negative control
 * (NC7) rejects non-compliant workflow YAML or malformed audit JSON.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAuditSummaryMarkdown,
  parseAuditEvidence,
  validateAuditEvidenceFile,
} from '../../scripts/validateAuditEvidence';

const REPO_ROOT = resolve(__dirname, '../..');

function validateWorkflowSecurity(workflowContent: string): string[] {
  const violations: string[] = [];

  // Every `uses:` reference must pin a full 40-char hexadecimal commit SHA.
  const usesMatches = [...workflowContent.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)];
  if (usesMatches.length === 0) {
    violations.push('workflow declares zero GitHub Actions uses: steps');
  }
  for (const match of usesMatches) {
    const ref = match[1] ?? '';
    if (!/^[^@]+@[0-9a-f]{40}$/.test(ref)) {
      violations.push(`unpinned action reference: ${ref}`);
    }
  }

  if (!/^\s*permissions:\s*\r?\n\s+contents:\s*read\b/m.test(workflowContent)) {
    violations.push('missing least-privilege permissions: contents: read');
  }

  if (!/^\s*concurrency:/m.test(workflowContent)) {
    violations.push('missing concurrency group');
  }

  if (!/^\s*timeout-minutes:\s*\d+/m.test(workflowContent)) {
    violations.push('missing timeout-minutes');
  }

  if (/npx\s+--yes\b/.test(workflowContent)) {
    violations.push('disallowed npx --yes network fetch in workflow');
  }

  return violations;
}

describe('committed GitHub Actions workflows satisfy supply-chain and parity gates', () => {
  const workflowFiles = ['ci.yml', 'pages.yml', 'dependency-audit.yml'];

  for (const file of workflowFiles) {
    test(`.github/workflows/${file} passes SHA pinning, permissions, concurrency, timeout, and offline checks`, () => {
      const content = readFileSync(join(REPO_ROOT, '.github', 'workflows', file), 'utf8');
      assert.deepEqual(validateWorkflowSecurity(content), []);
    });
  }

  test('ci.yml runs audit:ci and lint:kanban in both smoke and extended jobs with concurrency on both', () => {
    const ci = readFileSync(join(REPO_ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
    const auditMatches = ci.match(/npm run audit:ci/g) ?? [];
    const kanbanMatches = ci.match(/npm run lint:kanban/g) ?? [];
    const concurrencyMatches = ci.match(/^\s*concurrency:/gm) ?? [];
    assert.equal(auditMatches.length, 2);
    assert.equal(kanbanMatches.length, 2);
    assert.equal(concurrencyMatches.length, 2);
  });

  test('dependency-audit.yml schedules Mondays 06:00 UTC, validates JSON evidence, checks --omit=dev and audit:ci, and uploads reports/audit/', () => {
    const wf = readFileSync(join(REPO_ROOT, '.github', 'workflows', 'dependency-audit.yml'), 'utf8');
    assert.match(wf, /cron:\s*'0 6 \* \* 1'/);
    assert.match(wf, /workflow_dispatch:/);
    assert.match(wf, /validateAuditEvidence\.ts/);
    assert.match(wf, /npm audit --omit=dev/);
    assert.match(wf, /npm run audit:ci/);
    assert.match(wf, /if-no-files-found:\s*error/);
    assert.match(wf, /retention-days:\s*7/);
  });

  test('package.json contains zero npx --yes invocations and pins exact portfolio-kanban-generator@1.2.1', () => {
    const rawPkg = readFileSync(join(REPO_ROOT, 'package.json'), 'utf8');
    assert.equal(/npx\s+--yes/.test(rawPkg), false);
    const pkg = JSON.parse(rawPkg) as {
      engines?: { node?: string };
      devDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    assert.equal(pkg.engines?.node, '>=24');
    assert.equal(pkg.devDependencies?.['portfolio-kanban-generator'], '1.2.1');
    assert.match(pkg.scripts?.['lint:kanban'] ?? '', /^generate-kanban\b/);
    assert.match(pkg.scripts?.['kanban:sync'] ?? '', /^generate-kanban\b/);
  });
});

describe('audit evidence parser & summary renderer', () => {
  const validAuditJson = JSON.stringify({
    vulnerabilities: {
      glob: { name: 'glob', severity: 'moderate' },
      minimatch: { name: 'minimatch', severity: 'moderate' },
    },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 4, high: 0, critical: 0, total: 4 },
      dependencies: { prod: 0, dev: 380, optional: 12, peer: 0, peerOptional: 0, total: 380 },
    },
  });

  const validProdAuditJson = JSON.stringify({
    vulnerabilities: {},
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
      dependencies: { prod: 0, dev: 0, optional: 0, peer: 0, peerOptional: 0, total: 0 },
    },
  });

  test('parses valid lockfile audit JSON and renders summary markdown', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bfx-audit-'));
    try {
      const fullPath = join(dir, 'full.json');
      const prodPath = join(dir, 'prod.json');
      writeFileSync(fullPath, validAuditJson, 'utf8');
      writeFileSync(prodPath, validProdAuditJson, 'utf8');

      const full = validateAuditEvidenceFile(fullPath);
      const prod = validateAuditEvidenceFile(prodPath);
      assert.equal(full.vulnerabilities.moderate, 4);
      assert.equal(full.advisoryCount, 2);
      assert.equal(full.totalDependencies, 380);
      assert.equal(prod.vulnerabilities.total, 0);

      const md = formatAuditSummaryMarkdown(full, prod);
      assert.match(md, /Production \(`--omit=dev`\)/);
      assert.match(md, /\| 0 \| 0 \| 4 \| 0 \| 0 \| 4 \|/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('handles optional metadata.dependencies omission gracefully', () => {
    const parsed = parseAuditEvidence(
      JSON.stringify({
        metadata: {
          vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
        },
      }),
    );
    assert.equal(parsed.totalDependencies, null);
    assert.equal(parsed.advisoryCount, 0);
    const md = formatAuditSummaryMarkdown(parsed, parsed);
    assert.match(md, /unknown/);
  });
});

describe('NC7: mandatory failing negative controls for workflow gates and audit-evidence parser', () => {
  test('NC7a: rejects unpinned @v6 action tag, npx --yes, missing timeout-minutes, missing concurrency, and missing permissions: contents: read', () => {
    const unpinned = `
permissions:
  contents: read
concurrency:
  group: test
jobs:
  a:
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v6
`;
    assert.ok(validateWorkflowSecurity(unpinned).some((v) => /unpinned action/.test(v)));

    const withNpxYes = `
permissions:
  contents: read
concurrency:
  group: test
jobs:
  a:
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803
      - run: npx --yes portfolio-kanban-generator@1.2.0 --check
`;
    assert.ok(validateWorkflowSecurity(withNpxYes).some((v) => /npx --yes/.test(v)));

    const missingGuards = `
jobs:
  a:
    steps:
      - run: echo hi
`;
    const violations = validateWorkflowSecurity(missingGuards);
    assert.ok(violations.some((v) => /zero GitHub Actions/.test(v)));
    assert.ok(violations.some((v) => /permissions: contents: read/.test(v)));
    assert.ok(violations.some((v) => /concurrency/.test(v)));
    assert.ok(violations.some((v) => /timeout-minutes/.test(v)));
  });

  test('NC7b: rejects empty, malformed, non-object, error-payload, or schema-incomplete audit JSON', () => {
    assert.throws(() => parseAuditEvidence(''), /empty/);
    assert.throws(() => parseAuditEvidence('{bad'), /invalid JSON/);
    assert.throws(() => parseAuditEvidence('[]'), /top-level JSON object/);
    assert.throws(
      () => parseAuditEvidence(JSON.stringify({ error: { summary: 'ENOTFOUND registry.npmjs.org' } })),
      /error payload/,
    );
    assert.throws(() => parseAuditEvidence(JSON.stringify({ metadata: {} })), /missing metadata\.vulnerabilities/);
    assert.throws(
      () =>
        parseAuditEvidence(
          JSON.stringify({
            metadata: { vulnerabilities: { info: 0, low: 0, moderate: '4', high: 0, critical: 0, total: 4 } },
          }),
        ),
      /non-negative integer/,
    );
  });
});
