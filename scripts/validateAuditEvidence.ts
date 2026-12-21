/**
 * Fail-closed lockfile audit evidence validator and summary renderer used by
 * `.github/workflows/dependency-audit.yml` (XPS-01 D6 / BFX-MAINT-01).
 *
 * Ensures that captured `npm audit --package-lock-only --json` evidence files
 * exist, parse as JSON objects, and carry valid integer vulnerability counts
 * under `metadata.vulnerabilities` (so an upstream registry outage or truncated
 * capture fails the workflow instead of uploading corrupt artefacts).
 */
import { readFileSync } from 'node:fs';

export type VulnerabilityCounts = {
  info: number;
  low: number;
  moderate: number;
  high: number;
  critical: number;
  total: number;
};

export type ParsedAuditEvidence = {
  vulnerabilities: VulnerabilityCounts;
  advisoryCount: number;
  totalDependencies: number | null;
};

const REQUIRED_SEVERITIES = ['info', 'low', 'moderate', 'high', 'critical', 'total'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/**
 * Parses and validates raw JSON output from `npm audit --package-lock-only --json`.
 * Throws a descriptive Error on empty, malformed, or schema-incomplete JSON.
 */
export function parseAuditEvidence(rawJson: string, label = 'audit evidence'): ParsedAuditEvidence {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    throw new Error(`${label}: JSON payload is empty`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`${label}: invalid JSON (${detail})`, { cause: err });
  }
  if (!isRecord(parsed)) {
    throw new Error(`${label}: expected top-level JSON object`);
  }
  if (isRecord(parsed.error)) {
    const summary = typeof parsed.error.summary === 'string' ? parsed.error.summary : 'unknown error';
    throw new Error(`${label}: npm audit returned an error payload (${summary})`);
  }
  if (!isRecord(parsed.metadata) || !isRecord(parsed.metadata.vulnerabilities)) {
    throw new Error(`${label}: missing metadata.vulnerabilities object`);
  }

  const rawVulns = parsed.metadata.vulnerabilities;
  for (const key of REQUIRED_SEVERITIES) {
    if (!isNonNegativeInteger(rawVulns[key])) {
      throw new Error(`${label}: metadata.vulnerabilities.${key} must be a non-negative integer`);
    }
  }

  const vulnerabilities: VulnerabilityCounts = {
    info: rawVulns.info as number,
    low: rawVulns.low as number,
    moderate: rawVulns.moderate as number,
    high: rawVulns.high as number,
    critical: rawVulns.critical as number,
    total: rawVulns.total as number,
  };

  const advisoryCount = isRecord(parsed.vulnerabilities)
    ? Object.keys(parsed.vulnerabilities).length
    : 0;

  let totalDependencies: number | null = null;
  if (isRecord(parsed.metadata.dependencies) && isNonNegativeInteger(parsed.metadata.dependencies.total)) {
    totalDependencies = parsed.metadata.dependencies.total;
  }

  return { vulnerabilities, advisoryCount, totalDependencies };
}

/**
 * Reads and validates an audit JSON evidence file from disk (fail-closed).
 */
export function validateAuditEvidenceFile(filePath: string): ParsedAuditEvidence {
  const raw = readFileSync(filePath, 'utf8');
  return parseAuditEvidence(raw, filePath);
}

/** Renders a concise Markdown summary suitable for `$GITHUB_STEP_SUMMARY`. */
export function formatAuditSummaryMarkdown(
  full: ParsedAuditEvidence,
  prod: ParsedAuditEvidence,
): string {
  const f = full.vulnerabilities;
  const p = prod.vulnerabilities;
  return [
    '## Weekly Dependency Audit Summary (`bfx-ws-screenplay`)',
    '',
    '| Scope | Critical | High | Moderate | Low | Info | Total |',
    '|---|---:|---:|---:|---:|---:|---:|',
    `| Production (\`--omit=dev\`) | ${p.critical} | ${p.high} | ${p.moderate} | ${p.low} | ${p.info} | ${p.total} |`,
    `| Full lockfile (dev + prod) | ${f.critical} | ${f.high} | ${f.moderate} | ${f.low} | ${f.info} | ${f.total} |`,
    '',
    `Lockfile dependencies audited: ${full.totalDependencies ?? 'unknown'}. Policy: \`docs/dependency-audit-policy.md\`.`,
    '',
  ].join('\n');
}

if (require.main === module) {
  const [fullPath, prodPath] = process.argv.slice(2);
  if (!fullPath || !prodPath) {
    console.error('usage: validateAuditEvidence.ts <full-audit-json> <prod-audit-json>');
    process.exit(2);
  }
  try {
    const full = validateAuditEvidenceFile(fullPath);
    const prod = validateAuditEvidenceFile(prodPath);
    process.stdout.write(formatAuditSummaryMarkdown(full, prod));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
