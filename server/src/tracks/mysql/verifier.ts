import {
  Challenge,
  ExecutionBundle,
  QueryResult,
  VerificationResult,
} from '../../core/types';
import { flattenExplainNodes } from './explain';

function normalizeCell(value: unknown, tolerance = 0.01): string {
  if (value === null || value === undefined) return '__NULL__';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    return Math.abs(value - Math.round(value)) < tolerance
      ? String(Math.round(value))
      : value.toFixed(2);
  }
  const str = String(value).trim();
  // Normalize decimal strings like "1588.00" vs "1588"
  if (/^-?\d+\.\d+$/.test(str)) {
    const n = Number(str);
    return Math.abs(n - Math.round(n)) < tolerance ? String(Math.round(n)) : n.toFixed(2);
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return str;
    }
  }
  return str;
}

function rowSignature(
  row: Record<string, unknown>,
  columns: string[],
  tolerance: number
): string {
  return columns.map((c) => normalizeCell(row[c], tolerance)).join('||');
}

function compareRows(
  expected: QueryResult,
  actual: QueryResult,
  orderMatters: boolean,
  tolerance: number
): { match: boolean; detail: string } {
  if (expected.rowCount !== actual.rowCount) {
    return {
      match: false,
      detail: `Expected ${expected.rowCount} row${expected.rowCount === 1 ? '' : 's'}, got ${actual.rowCount}.`,
    };
  }

  if (expected.columns.length !== actual.columns.length) {
    return {
      match: false,
      detail: `Expected ${expected.columns.length} column${expected.columns.length === 1 ? '' : 's'} (${expected.columns.join(', ')}), got ${actual.columns.length} (${actual.columns.join(', ')}).`,
    };
  }

  // Compare values by position (so flexible aliases still pass unless requireColumns enforces names)
  const expSigs = expected.rows.map((r) => rowSignature(r, expected.columns, tolerance));
  const actSigs = actual.rows.map((r) => rowSignature(r, actual.columns, tolerance));

  if (orderMatters) {
    for (let i = 0; i < expSigs.length; i++) {
      if (expSigs[i] !== actSigs[i]) {
        return {
          match: false,
          detail: `Row ${i + 1} differs from expected output or order.`,
        };
      }
    }
    return { match: true, detail: `All ${actual.rowCount} rows match in the exact required order!` };
  }

  const sortedExp = [...expSigs].sort();
  const sortedAct = [...actSigs].sort();
  for (let i = 0; i < sortedExp.length; i++) {
    if (sortedExp[i] !== sortedAct[i]) {
      return {
        match: false,
        detail: `Values differ from expected result (checked ${actual.rowCount} rows, order-independent).`,
      };
    }
  }
  return { match: true, detail: `All ${actual.rowCount} rows match expected values!` };
}

export function verifyChallengeResult(
  challenge: Challenge,
  bundle: ExecutionBundle,
  expectedResult?: QueryResult,
  engineLabel = 'MySQL 8.4'
): VerificationResult {
  const checks: VerificationResult['checks'] = [];
  const { assertion } = challenge;
  const actual = bundle.query;

  checks.push({
    label: `Query executes cleanly in ${engineLabel}`,
    passed: true,
    detail: `Completed in ${actual.durationMs} ms`,
  });

  if (assertion.requireColumns && assertion.requireColumns.length > 0) {
    const lowerCols = actual.columns.map((c) => c.toLowerCase());
    const missing = assertion.requireColumns.filter((c) => !lowerCols.includes(c.toLowerCase()));
    checks.push({
      label: 'Required column names present',
      passed: missing.length === 0,
      detail:
        missing.length === 0
          ? `Includes: ${assertion.requireColumns.join(', ')}`
          : `Missing column alias(es): ${missing.join(', ')}`,
    });
  }

  if ((assertion.mode === 'rows' || assertion.mode === 'both') && expectedResult) {
    const cmp = compareRows(
      expectedResult,
      actual,
      Boolean(assertion.orderMatters),
      assertion.numericTolerance ?? 0.01
    );
    checks.push({
      label: assertion.orderMatters
        ? 'Output rows & sort order match expected'
        : 'Output rows match expected values',
      passed: cmp.match,
      detail: cmp.detail,
    });
  }

  if ((assertion.mode === 'explain' || assertion.mode === 'both') && assertion.explainChecks) {
    const ec = assertion.explainChecks;
    const allNodes = flattenExplainNodes(bundle.explain);
    const targetNodes = ec.targetTable
      ? allNodes.filter((n) => n.table?.toLowerCase() === ec.targetTable?.toLowerCase())
      : allNodes.filter((n) => n.table);

    if (targetNodes.length === 0) {
      checks.push({
        label: 'Execution plan inspected',
        passed: false,
        detail: ec.targetTable
          ? `Expected query to access table \`${ec.targetTable}\`.`
          : 'Could not read table access nodes from EXPLAIN plan.',
      });
    } else {
      if (ec.forbidAccessTypes && ec.forbidAccessTypes.length > 0) {
        const offending = targetNodes.filter((n) =>
          ec.forbidAccessTypes!.includes(n.accessType || '')
        );
        checks.push({
          label: `Avoids slow scan (${ec.forbidAccessTypes.join(', ')})`,
          passed: offending.length === 0,
          detail:
            offending.length === 0
              ? `Access type is ${targetNodes.map((n) => n.accessType).join(', ')}.`
              : `Still using ${offending.map((n) => `${n.table}:${n.accessType}`).join(', ')}.`,
        });
      }

      if (ec.requireAccessTypes && ec.requireAccessTypes.length > 0) {
        const ok = targetNodes.some((n) => ec.requireAccessTypes!.includes(n.accessType || ''));
        checks.push({
          label: `Uses efficient access (${ec.requireAccessTypes.join(' / ')})`,
          passed: ok,
          detail: ok
            ? `Achieved ${targetNodes.map((n) => n.accessType).join(', ')}!`
            : `Got ${targetNodes.map((n) => n.accessType || 'unknown').join(', ')}.`,
        });
      }

      if (ec.requireKeyUsed) {
        const usedKey = targetNodes.find((n) => n.chosenKey);
        checks.push({
          label: 'Optimizer chooses an index',
          passed: Boolean(usedKey),
          detail: usedKey
            ? `Using index \`${usedKey.chosenKey}\` on \`${usedKey.table}\`.`
            : 'No index was chosen (key: NULL). Check index columns or non-sargable functions wrapping the column.',
        });
      }

      if (ec.maxRowsExamined !== undefined) {
        const maxSeen = Math.max(...targetNodes.map((n) => n.rowsExamined ?? 0));
        checks.push({
          label: `Examines <= ${ec.maxRowsExamined} rows`,
          passed: maxSeen <= ec.maxRowsExamined,
          detail: `EXPLAIN estimated ${maxSeen} rows examined.`,
        });
      }

      if (ec.forbidFilesort) {
        const hasSort = allNodes.some((n) => n.flags.some((f) => f.label === 'Using filesort'));
        checks.push({
          label: 'Eliminates Using filesort',
          passed: !hasSort,
          detail: hasSort ? 'Still performing filesort.' : 'No filesort needed!',
        });
      }

      if (ec.forbidTemporary) {
        const hasTmp = allNodes.some((n) => n.flags.some((f) => f.label === 'Using temporary'));
        checks.push({
          label: 'Eliminates Using temporary',
          passed: !hasTmp,
          detail: hasTmp ? 'Still creating a temporary table.' : 'No temp table needed!',
        });
      }
    }
  }

  const passed = checks.every((c) => c.passed);
  return {
    passed,
    headline: passed
      ? 'Challenge solved! You nailed it.'
      : 'Not quite yet — inspect the checks and Visual Tracer below.',
    checks,
    expectedColumns: expectedResult?.columns,
    expectedRows: expectedResult?.rows,
    expectedRowCount: expectedResult?.rowCount,
    actualRowCount: actual.rowCount,
    explanation: passed ? challenge.whyItWorks : undefined,
  };
}
