/**
 * Unit tests and mandatory failing negative controls for `scripts/run-suite.ts`
 * (BFX-MAINT-01 Risk #1 / P-15).
 *
 * Proves that the suite runner:
 * - migrates tag forwarding to Cypress 16 `expose` (never `env`) and merges
 *   forwarded `--expose` options cleanly,
 * - deletes any stale `reports/cucumber-report.json` BEFORE invoking Cypress,
 * - short-circuits non-zero on `CypressFailedRunResult` without reading any
 *   report or opening the ADR-010 gate, and
 * - fails closed (non-zero) on missing, empty, truncated, or non-array reports
 *   whenever Cypress reports failed tests.
 */
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isFailedRun,
  parseExposeOption,
  readReportFromDisk,
  runSuite,
  type RunOutcome,
  type SuiteRunOptions,
} from '../../scripts/run-suite';

const ENVIRONMENT_BLOCKED_REPORT = [
  {
    name: 'SPEC-003 Trades channel',
    elements: [
      {
        name: 'Observe live trades',
        steps: [
          {
            result: {
              status: 'failed',
              error_message: 'EnvironmentBlockedError: environment-blocked: quiet market',
            },
          },
        ],
      },
    ],
  },
];

const PRODUCT_FAILURE_REPORT = [
  {
    name: 'SPEC-004 Order book',
    elements: [
      {
        name: 'Verify checksums',
        steps: [
          {
            result: {
              status: 'failed',
              error_message: 'AssertionError: checksum mismatch at index 27',
            },
          },
        ],
      },
    ],
  },
];

function makeRunResult(totalFailed: number): CypressCommandLine.CypressRunResult {
  return { totalFailed } as CypressCommandLine.CypressRunResult;
}

function makeFailedRunResult(
  failures: number,
  message = 'Could not load cypress.config.ts',
): CypressCommandLine.CypressFailedRunResult {
  return { status: 'failed', failures, message };
}

let tempDir: string;
let reportPath: string;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), 'bfx-run-suite-'));
  reportPath = join(tempDir, 'cucumber-report.json');
});

afterEach(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe('parseExposeOption', () => {
  test('handles undefined, empty strings, plain objects, JSON strings, and key=value pairs', () => {
    assert.deepEqual(parseExposeOption(undefined), {});
    assert.deepEqual(parseExposeOption('   '), {});
    assert.deepEqual(parseExposeOption({ foo: 'bar', n: 1 }), { foo: 'bar', n: 1 });
    assert.deepEqual(parseExposeOption('{"foo":"bar","nested":true}'), {
      foo: 'bar',
      nested: true,
    });
    assert.deepEqual(parseExposeOption('foo=bar,flag,baz=a=b,'), {
      foo: 'bar',
      flag: true,
      baz: 'a=b',
    });
    assert.deepEqual(parseExposeOption('{not-json=1'), { '{not-json': '1' });
    assert.deepEqual(parseExposeOption('=missingKey'), {});
  });
});

describe('isFailedRun', () => {
  test('distinguishes CypressFailedRunResult from CypressRunResult', () => {
    assert.equal(isFailedRun(makeFailedRunResult(1)), true);
    assert.equal(isFailedRun(makeRunResult(0)), false);
  });
});

describe('runSuite positive paths', () => {
  test('exits 2 with usage error when tags are missing or blank', async () => {
    const errors: string[] = [];
    let cypressCalled = false;

    const codeEmpty = await runSuite([], {
      error: (msg) => errors.push(msg),
      cypressRun: async () => {
        cypressCalled = true;
        return makeRunResult(0);
      },
    });
    const codeBlank = await runSuite(['   '], {
      error: (msg) => errors.push(msg),
      cypressRun: async () => {
        cypressCalled = true;
        return makeRunResult(0);
      },
    });

    assert.equal(codeEmpty, 2);
    assert.equal(codeBlank, 2);
    assert.equal(cypressCalled, false);
    assert.equal(errors.length, 2);
    assert.match(errors[0] ?? '', /usage: run-suite\.ts/);
  });

  test('passes tags via Cypress 16 expose (never env) and merges forwarded --expose args', async () => {
    let capturedOptions: Partial<SuiteRunOptions> | undefined;

    const exitCode = await runSuite(['@smoke', '--spec', 'a.feature', '--expose', 'foo=bar'], {
      reportPath,
      parseRunArguments: async () => ({ spec: 'a.feature', expose: 'foo=bar,debug=true' }),
      cypressRun: async (options) => {
        capturedOptions = options;
        return makeRunResult(0);
      },
    });

    assert.equal(exitCode, 0);
    assert.ok(capturedOptions);
    assert.equal('env' in capturedOptions, false);
    assert.deepEqual(capturedOptions.expose, {
      foo: 'bar',
      debug: 'true',
      tags: '@smoke',
    });
    assert.equal(capturedOptions.spec, 'a.feature');
  });

  test('opens the ADR-010 gate (exit 0) when a fresh report shows only environment-blocked failures', async () => {
    const logs: string[] = [];

    const exitCode = await runSuite(['@extended'], {
      reportPath,
      log: (msg) => logs.push(msg),
      cypressRun: async () => {
        writeFileSync(reportPath, JSON.stringify(ENVIRONMENT_BLOCKED_REPORT), 'utf8');
        return makeRunResult(1);
      },
    });

    assert.equal(exitCode, 0);
    assert.equal(logs.length, 1);
    assert.match(logs[0] ?? '', /environment-blocked gate \(ADR-010\)/);
    assert.match(logs[0] ?? '', /Passing the build/);
  });

  test('keeps the build red (non-zero) when a fresh report contains a product failure', async () => {
    const logs: string[] = [];

    const exitCode = await runSuite(['@extended'], {
      reportPath,
      log: (msg) => logs.push(msg),
      cypressRun: async () => {
        writeFileSync(reportPath, JSON.stringify(PRODUCT_FAILURE_REPORT), 'utf8');
        return makeRunResult(1);
      },
    });

    assert.equal(exitCode, 1);
    assert.equal(logs.length, 1);
    assert.match(logs[0] ?? '', /\[FAILURE\]/);
    assert.match(logs[0] ?? '', /Staying red/);
  });
});

describe('runSuite mandatory failing negative controls (Risk #1 / P-15)', () => {
  test('NC1a: deletes stale environment-blocked report and fails closed on CypressFailedRunResult without reading report', async () => {
    writeFileSync(reportPath, JSON.stringify(ENVIRONMENT_BLOCKED_REPORT), 'utf8');
    let reportExistedWhenCypressStarted = true;
    let readReportCalled = false;
    const errors: string[] = [];

    const exitCode = await runSuite(['@smoke'], {
      reportPath,
      error: (msg) => errors.push(msg),
      readReport: (path) => {
        readReportCalled = true;
        return readReportFromDisk(path);
      },
      cypressRun: async () => {
        reportExistedWhenCypressStarted = existsSync(reportPath);
        return makeFailedRunResult(1, 'Browser crashed before run');
      },
    });

    assert.equal(reportExistedWhenCypressStarted, false);
    assert.equal(existsSync(reportPath), false);
    assert.equal(readReportCalled, false);
    assert.equal(exitCode, 1);
    assert.match(errors[0] ?? '', /Browser crashed before run/);
  });

  test('NC1b: CypressFailedRunResult with failures=0 still fails closed with exit 1', async () => {
    const errors: string[] = [];
    const exitCode = await runSuite(['@smoke'], {
      reportPath,
      error: (msg) => errors.push(msg),
      cypressRun: async (): Promise<RunOutcome> => makeFailedRunResult(0, ''),
    });

    assert.equal(exitCode, 1);
    assert.match(errors[0] ?? '', /Cypress failed to complete the run/);
  });

  test('NC1c: deletes stale environment-blocked report and fails closed when Cypress fails without writing a new report', async () => {
    writeFileSync(reportPath, JSON.stringify(ENVIRONMENT_BLOCKED_REPORT), 'utf8');

    const exitCode = await runSuite(['@smoke'], {
      reportPath,
      cypressRun: async () => {
        // Simulates a Cypress run that reports totalFailed=1 without emitting a new JSON report.
        return makeRunResult(1);
      },
    });

    assert.equal(existsSync(reportPath), false);
    assert.equal(exitCode, 1);
  });

  test('NC2: fails closed (non-zero) on missing, empty, truncated, and non-array reports when totalFailed > 0', async () => {
    const cases: Array<{ label: string; contents: string | null }> = [
      { label: 'missing file', contents: null },
      { label: 'empty string', contents: '' },
      { label: 'truncated JSON', contents: '{bad' },
      { label: 'non-array JSON object', contents: '{}' },
    ];

    for (const { label, contents } of cases) {
      const caseReportPath = join(tempDir, `${label.replace(/\s+/g, '-')}.json`);
      const exitCode = await runSuite(['@smoke'], {
        reportPath: caseReportPath,
        cypressRun: async () => {
          if (contents !== null) {
            writeFileSync(caseReportPath, contents, 'utf8');
          }
          return makeRunResult(1);
        },
      });
      assert.notEqual(exitCode, 0, `expected non-zero exit for ${label}`);
      assert.equal(exitCode, 1, `expected exit 1 for ${label}`);
    }
  });
});
