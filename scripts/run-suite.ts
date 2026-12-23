/**
 * Suite runner (ADR-010): runs the Cypress suite for a tag expression, then
 * applies the environment-blocked gate to its exit code.
 *
 * This is the only impure half of the gate — driving Cypress and reading the
 * report. The decision itself lives in `environmentBlockedGate.ts` and is
 * unit-tested there; this file stays thin and injectable so its fail-closed
 * deletion, crash-handling, and report-loading paths are unit-tested too
 * (`test/unit/run-suite.test.ts`).
 *
 *   npm run test:smoke      -> scripts/run-suite.ts "@smoke"
 *   npm run test:extended   -> scripts/run-suite.ts "@smoke or @extended"
 *
 * Cypress is driven through its Node module API rather than by spawning the
 * binary: `cypress/bin/cypress` is not an exported subpath, and the `.bin`
 * shim differs between the project's local (Windows) and CI (Ubuntu) shells,
 * so the module API is the portable route. Extra arguments are parsed by
 * Cypress's own `parseRunArguments`, so
 * `npm run test:extended -- --spec cypress/e2e/features/SPEC-003-*.feature`
 * still works.
 */
import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import cypress from 'cypress';
import { decideExitCode, formatDecision } from './environmentBlockedGate';

/** Matches the `json.output` path in `.cypress-cucumber-preprocessorrc.json`. */
export const DEFAULT_REPORT_PATH = resolve(process.cwd(), 'reports/cucumber-report.json');

export type RunOutcome =
  | CypressCommandLine.CypressRunResult
  | CypressCommandLine.CypressFailedRunResult;

/**
 * Cypress 16 accepts `expose` in `cypress.run()` (serialised by
 * `normalizeModuleOptions` and forwarded via `--expose`), and
 * `cypress.cli.parseRunArguments` returns `expose` as a string for `--expose` /
 * `-x`, even though Cypress 16.6.0's `cypress-npm-api.d.ts` does not yet list
 * `expose` on `CypressCommonOptions`.
 */
export type SuiteRunOptions = Partial<CypressCommandLine.CypressRunOptions> & {
  expose?: Record<string, unknown> | string;
};

export type RunSuiteDeps = {
  parseRunArguments: (args: string[]) => Promise<Partial<SuiteRunOptions>>;
  cypressRun: (options: Partial<SuiteRunOptions>) => Promise<RunOutcome>;
  removeReport: (reportPath: string) => void;
  readReport: (reportPath: string) => unknown;
  reportPath: string;
  log: (message: string) => void;
  error: (message: string) => void;
};

/**
 * Reads and parses a Cucumber JSON report from disk. Missing, empty, or
 * unparseable inputs return `null` so the ADR-010 gate stays fail-closed.
 */
export function readReportFromDisk(reportPath: string): unknown {
  try {
    const raw = readFileSync(reportPath, 'utf8').trim();
    if (!raw) {
      return null;
    }
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * `CypressRunResult` carries no `status` field at all, so the union is narrowed
 * on the property's presence rather than its value.
 */
export function isFailedRun(
  results: RunOutcome,
): results is CypressCommandLine.CypressFailedRunResult {
  return 'status' in results && results.status === 'failed';
}

/**
 * Normalises a forwarded `expose` option (either an object or a CLI `--expose`
 * string such as `foo=bar,flag` or JSON `'{"foo":"bar"}'`) into a plain record
 * so `tags` can be merged cleanly without clobbering user-forwarded keys.
 */
export function parseExposeOption(value: unknown): Record<string, unknown> {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return { ...(value as Record<string, unknown>) };
  }
  if (typeof value !== 'string') {
    return {};
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return {};
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return { ...(parsed as Record<string, unknown>) };
      }
    } catch {
      // Fall through to key=value parsing if not valid JSON.
    }
  }
  const record: Record<string, unknown> = {};
  for (const entry of trimmed.split(',')) {
    const pair = entry.trim();
    if (!pair) {
      continue;
    }
    const separator = pair.indexOf('=');
    if (separator === -1) {
      record[pair] = true;
    } else {
      const key = pair.slice(0, separator).trim();
      const val = pair.slice(separator + 1).trim();
      if (key) {
        record[key] = val;
      }
    }
  }
  return record;
}

const defaultDeps: RunSuiteDeps = {
  parseRunArguments: (args) =>
    cypress.cli.parseRunArguments(args) as Promise<Partial<SuiteRunOptions>>,
  cypressRun: (options) =>
    cypress.run(options as Partial<CypressCommandLine.CypressRunOptions>),
  removeReport: (reportPath) => rmSync(reportPath, { force: true }),
  readReport: readReportFromDisk,
  reportPath: DEFAULT_REPORT_PATH,
  log: (message) => console.log(message),
  error: (message) => console.error(message),
};

export async function runSuite(
  argv: readonly string[],
  deps: Partial<RunSuiteDeps> = {},
): Promise<number> {
  const resolved: RunSuiteDeps = { ...defaultDeps, ...deps };
  const [rawTags, ...forwarded] = argv;
  const tags = rawTags?.trim();
  if (!tags) {
    resolved.error('usage: run-suite.ts <tag-expression> [...cypress run args]');
    return 2;
  }

  // Delete any pre-existing report before launching Cypress so a crash or
  // aborted run can never inherit a stale environment-blocked report from an
  // earlier execution and turn a red run into a false green.
  resolved.removeReport(resolved.reportPath);

  const forwardedOptions =
    forwarded.length > 0
      ? await resolved.parseRunArguments(['cypress', 'run', ...forwarded])
      : {};

  const expose: Record<string, unknown> = {
    ...parseExposeOption(forwardedOptions.expose),
    tags,
  };

  const results = await resolved.cypressRun({
    ...forwardedOptions,
    expose,
  });

  // A CypressFailedRunResult means Cypress could not complete the run at all
  // (bad config, missing browser, crash). Short-circuit non-zero without
  // reading any report or opening the ADR-010 gate.
  if (isFailedRun(results)) {
    resolved.error(results.message || 'Cypress failed to complete the run.');
    return results.failures || 1;
  }

  const decision = decideExitCode(resolved.readReport(resolved.reportPath), results.totalFailed);

  if (decision.blocked.length > 0 || decision.failures.length > 0) {
    resolved.log(formatDecision(decision));
  }
  return decision.exitCode;
}

if (require.main === module) {
  runSuite(process.argv.slice(2))
    .then((exitCode) => process.exit(exitCode))
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
