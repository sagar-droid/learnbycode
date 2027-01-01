import { Client } from 'pg';
import { Parser } from 'node-sql-parser';
import { MySqlLayerId, TraceResult, TraceStep } from '../../core/types';
import { config } from '../../config';

const parser = new Parser();

function toPgSql(ast: any): string {
  return parser.sqlify(ast, { database: 'PostgresQL' });
}

function exprToSql(node: any): string {
  if (!node) return '';
  try {
    return toPgSql({ type: 'select', columns: [{ expr: node, as: null }], from: null }).replace(/^SELECT\s+/i, '');
  } catch {
    return '(expression)';
  }
}

function formatVal(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  return v;
}

async function runStage(client: Client, stageSql: string) {
  const start = performance.now();
  const cntRes = await client.query(`SELECT COUNT(*)::int AS cnt FROM (${stageSql}) AS _t`);
  const dataRes = await client.query(`SELECT * FROM (${stageSql}) AS _p LIMIT ${config.limits.maxTracePreviewRows}`);
  const columns = dataRes.fields.map((f) => f.name);
  const rows = dataRes.rows.map((r) => {
    const out: Record<string, unknown> = {};
    for (const c of columns) out[c] = formatVal(r[c]);
    return out;
  });
  return {
    count: Number(cntRes.rows[0]?.cnt ?? rows.length),
    columns,
    rows,
    durationMs: Number((performance.now() - start).toFixed(2)),
  };
}

export async function tracePostgresSelect(client: Client, sql: string): Promise<TraceResult> {
  const stripped = sql.trim().replace(/;+\s*$/, '').replace(/^EXPLAIN\s*(?:\([^)]*\))?\s*/i, '');
  const touchedLayers: MySqlLayerId[] = ['connection', 'parser', 'optimizer', 'executor', 'innodb_buffer', 'innodb_btree'];

  if (!/^(SELECT|WITH)\b/i.test(stripped)) {
    return {
      supported: false,
      reason: 'Step-by-step tracing is available for SELECT / WITH queries.',
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }

  let ast: any;
  try {
    const parsed = parser.astify(stripped, { database: 'PostgresQL' });
    ast = Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    return {
      supported: false,
      reason: 'This query uses advanced PostgreSQL syntax (such as DISTINCT ON, :: casts, FILTER, or JSONB operators) that the step previewer skips. Your real PostgreSQL 17 output and Speed plan are fully live!',
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }

  if (!ast || ast.type !== 'select' || !ast.from || ast.from.length === 0 || ast._next) {
    return {
      supported: false,
      reason: 'Direct query output and EXPLAIN plan are available in the other tabs.',
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }

  const steps: TraceStep[] = [];
  let order = 0;
  let prevCount = 0;
  const withClause = ast.with || null;
  const makeBase = (fromList: any[]) => ({
    with: withClause,
    type: 'select',
    columns: '*',
    from: fromList,
    where: null,
    groupby: null,
    having: null,
    orderby: null,
    limit: null,
  });

  try {
    const baseFrom = [ast.from[0]];
    const baseLabel = ast.from[0].table ? `${ast.from[0].table}${ast.from[0].as ? ` AS ${ast.from[0].as}` : ''}` : 'subquery';
    const fromSql = toPgSql(makeBase(baseFrom));
    const fromRes = await runStage(client, fromSql);
    order += 1;
    steps.push({
      id: `step-${order}`,
      clause: 'FROM',
      order,
      title: `FROM ${baseLabel}`,
      expression: baseLabel,
      explanation: `PostgreSQL starts by reading \`${baseLabel}\` (${fromRes.count} rows).`,
      rowCountBefore: 0,
      rowCountAfter: fromRes.count,
      columns: fromRes.columns,
      rows: fromRes.rows,
      executedSql: fromSql,
      durationMs: fromRes.durationMs,
    });
    prevCount = fromRes.count;

    if (ast.where) {
      const whereSql = toPgSql({ ...makeBase(ast.from), where: ast.where });
      const whereExpr = exprToSql(ast.where);
      const res = await runStage(client, whereSql);
      order += 1;
      steps.push({
        id: `step-${order}`,
        clause: 'WHERE',
        order,
        title: 'WHERE (Filter Rows)',
        expression: `WHERE ${whereExpr}`,
        explanation: `Kept ${res.count} row(s) and filtered out ${Math.max(0, prevCount - res.count)}.`,
        rowCountBefore: prevCount,
        rowCountAfter: res.count,
        columns: res.columns,
        rows: res.rows,
        executedSql: whereSql,
        durationMs: res.durationMs,
      });
      prevCount = res.count;
    }

    const selectSql = toPgSql({ ...ast, orderby: null, limit: null });
    const selRes = await runStage(client, selectSql);
    order += 1;
    steps.push({
      id: `step-${order}`,
      clause: 'SELECT',
      order,
      title: 'SELECT (Project Columns)',
      expression: selectSql.split(/\bFROM\b/i)[0].trim(),
      explanation: `Projects final columns (${selRes.columns.join(', ')}) across ${selRes.count} row(s).`,
      rowCountBefore: prevCount,
      rowCountAfter: selRes.count,
      columns: selRes.columns,
      rows: selRes.rows,
      executedSql: selectSql,
      durationMs: selRes.durationMs,
    });
    prevCount = selRes.count;

    if (ast.orderby && ast.orderby.length > 0) {
      const ordSql = toPgSql({ ...ast, limit: null });
      const res = await runStage(client, ordSql);
      order += 1;
      steps.push({
        id: `step-${order}`,
        clause: 'ORDER BY',
        order,
        title: 'ORDER BY (Sort Result)',
        expression: 'ORDER BY ...',
        explanation: `Sorted ${res.count} row(s).`,
        rowCountBefore: prevCount,
        rowCountAfter: res.count,
        columns: res.columns,
        rows: res.rows,
        executedSql: ordSql,
        durationMs: res.durationMs,
      });
    }

    if (ast.limit) {
      const limSql = toPgSql(ast);
      const res = await runStage(client, limSql);
      order += 1;
      steps.push({
        id: `step-${order}`,
        clause: 'LIMIT',
        order,
        title: 'LIMIT (Slice Output)',
        expression: 'LIMIT ...',
        explanation: `Returned final ${res.count} row(s).`,
        rowCountBefore: prevCount,
        rowCountAfter: res.count,
        columns: res.columns,
        rows: res.rows,
        executedSql: limSql,
        durationMs: res.durationMs,
      });
    }

    return {
      supported: steps.length > 0,
      steps,
      clauseOrderNote: 'Logical execution order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  } catch {
    return {
      supported: false,
      reason: 'Could not trace intermediate steps for this query, though live PostgreSQL results and Speed plan work normally.',
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }
}
