import mysql from 'mysql2/promise';
import { Parser } from 'node-sql-parser';
import { MySqlLayerId, TraceResult, TraceStep } from '../../core/types';
import { config } from '../../config';

const parser = new Parser();

function toSql(ast: any): string {
  return parser.sqlify(ast, { database: 'MySQL' });
}

function exprToSql(node: any): string {
  if (!node) return '';
  try {
    const dummy = {
      type: 'select',
      columns: [{ expr: node, as: null }],
      from: null,
    };
    const s = toSql(dummy);
    return s.replace(/^SELECT\s+/i, '');
  } catch {
    return '(expression)';
  }
}

function sanitizeRows(
  rows: mysql.RowDataPacket[],
  fields: mysql.FieldPacket[]
): { columns: string[]; rows: Record<string, unknown>[] } {
  const columns = fields.map((f) => f.name);
  const sliced = rows.slice(0, config.limits.maxTracePreviewRows).map((r) => {
    const out: Record<string, unknown> = {};
    for (const col of columns) {
      const val = r[col];
      out[col] = val instanceof Date ? formatDate(val) : val;
    }
    return out;
  });
  return { columns, rows: sliced };
}

function formatDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

export function detectTouchedLayers(sql: string): MySqlLayerId[] {
  const upper = sql.toUpperCase();
  const layers = new Set<MySqlLayerId>(['connection', 'parser']);

  if (/^(SHOW|DESCRIBE|DESC)\b/.test(upper.trim())) {
    layers.add('executor');
    return Array.from(layers);
  }

  layers.add('optimizer');
  layers.add('executor');
  layers.add('innodb_buffer');
  layers.add('innodb_btree');

  if (/^(INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|TRUNCATE|START|BEGIN|COMMIT|ROLLBACK)\b/.test(upper.trim())) {
    layers.add('innodb_logs');
  }

  return Array.from(layers);
}

async function runStepQuery(
  conn: mysql.PoolConnection,
  stageSql: string
): Promise<{
  count: number;
  columns: string[];
  rows: Record<string, unknown>[];
  durationMs: number;
}> {
  const start = performance.now();
  let count = 0;
  try {
    const [cntRows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS __lbc_cnt FROM (${stageSql}) AS __lbc_t`
    );
    count = Number(cntRows[0]?.__lbc_cnt ?? 0);
  } catch {
    count = -1;
  }

  const [rows, fields] = await conn.query<mysql.RowDataPacket[]>(
    `SELECT * FROM (${stageSql}) AS __lbc_p LIMIT ${config.limits.maxTracePreviewRows}`
  );
  const durationMs = Number((performance.now() - start).toFixed(2));
  const sanitized = sanitizeRows(rows, fields);
  return {
    count: count >= 0 ? count : rows.length,
    columns: sanitized.columns,
    rows: sanitized.rows,
    durationMs,
  };
}

function makeSelectAllFrom(fromList: any[], withClause: any): any {
  return {
    with: withClause || null,
    type: 'select',
    options: null,
    distinct: null,
    columns: '*',
    from: fromList,
    where: null,
    groupby: null,
    having: null,
    orderby: null,
    limit: null,
  };
}

export async function traceSelectQuery(
  conn: mysql.PoolConnection,
  sql: string
): Promise<TraceResult> {
  const cleaned = sql.trim().replace(/;+\s*$/, '');
  const stripped = cleaned.replace(/^EXPLAIN\s+(FORMAT\s*=\s*\w+\s+)?/i, '');
  const touchedLayers = detectTouchedLayers(stripped);

  if (!/^(SELECT|WITH)\b/i.test(stripped)) {
    return {
      supported: false,
      reason: 'Clause-by-clause visual tracing is available for SELECT / WITH queries. Check Mutation Diff for writes!',
      steps: [],
      clauseOrderNote: 'SQL executes in logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }

  let ast: any;
  try {
    const parsed = parser.astify(stripped, { database: 'MySQL' });
    ast = Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    return {
      supported: false,
      reason: 'This query uses advanced MySQL syntax that the step-by-step AST tracer cannot decompose yet. Full real MySQL execution results and EXPLAIN still work!',
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }

  if (!ast || ast.type !== 'select' || !ast.from || ast.from.length === 0) {
    return {
      supported: false,
      reason: 'Constant SELECT (no FROM table) evaluates directly in the Execution Engine without scanning InnoDB pages.',
      steps: [],
      clauseOrderNote: 'No table scan required.',
      touchedLayers: ['connection', 'parser', 'executor'],
    };
  }

  // Handle UNION queries gracefully with a single summary step
  if (ast._next) {
    return {
      supported: false,
      reason: 'Multi-branch UNION queries execute each SELECT branch separately before combining (and deduplicating for UNION, or streaming for UNION ALL). Inspect the EXPLAIN tab to see each branch!',
      steps: [],
      clauseOrderNote: 'Each SELECT branch runs independently, then rows are merged by UNION / UNION ALL.',
      touchedLayers,
    };
  }

  const steps: TraceStep[] = [];
  let stepOrder = 0;
  let prevCount = 0;
  const withClause = ast.with || null;

  try {
    // 0. CTEs summary (if present)
    if (withClause && Array.isArray(withClause) && withClause.length > 0) {
      for (const cte of withClause) {
        const cteName = cte.name?.value || cte.name;
        const cteSql = toSql({
          with: withClause,
          type: 'select',
          columns: '*',
          from: [{ db: null, table: cteName, as: null }],
        });
        try {
          const res = await runStepQuery(conn, cteSql);
          stepOrder += 1;
          steps.push({
            id: `step-${stepOrder}`,
            clause: 'CTE',
            order: stepOrder,
            title: `CTE: ${cteName}`,
            expression: `WITH ${cteName} AS (...)`,
            explanation: `Builds the named temporary result set \`${cteName}\` (${res.count} row${res.count === 1 ? '' : 's'}) so the main query can reference it cleanly.`,
            rowCountBefore: 0,
            rowCountAfter: res.count,
            columns: res.columns,
            rows: res.rows,
            executedSql: cteSql,
            durationMs: res.durationMs,
          });
        } catch {
          // Skip CTE preview if it depends on outer alias / recursive edge case
        }
      }
    }

    // 1. FROM (base table)
    const baseFrom = [ast.from[0]];
    const baseLabel = ast.from[0].table
      ? `${ast.from[0].table}${ast.from[0].as ? ` AS ${ast.from[0].as}` : ''}`
      : `subquery${ast.from[0].as ? ` AS ${ast.from[0].as}` : ''}`;

    const fromSql = toSql(makeSelectAllFrom(baseFrom, withClause));
    let fromRes = await runStepQuery(conn, fromSql);
    stepOrder += 1;
    steps.push({
      id: `step-${stepOrder}`,
      clause: 'FROM',
      order: stepOrder,
      title: `FROM ${baseLabel}`,
      expression: baseLabel,
      explanation: `MySQL starts by reading the base source \`${baseLabel}\` — producing ${fromRes.count} row${fromRes.count === 1 ? '' : 's'}. Notice that FROM runs FIRST, even though you wrote SELECT at the top!`,
      rowCountBefore: 0,
      rowCountAfter: fromRes.count,
      columns: fromRes.columns,
      rows: fromRes.rows,
      executedSql: fromSql,
      durationMs: fromRes.durationMs,
    });
    prevCount = fromRes.count;

    // 2. JOIN steps (incremental)
    let accumulatedFrom = [ast.from[0]];
    let joinCountSoFar = 0;
    for (let i = 1; i < ast.from.length; i++) {
      const joinEntry = ast.from[i];
      accumulatedFrom = [...accumulatedFrom, joinEntry];
      joinCountSoFar += 1;
      const joinType = joinEntry.join || 'CROSS JOIN';
      const targetName = joinEntry.table
        ? `${joinEntry.table}${joinEntry.as ? ` AS ${joinEntry.as}` : ''}`
        : `derived${joinEntry.as ? ` AS ${joinEntry.as}` : ''}`;
      const onExpr = joinEntry.on ? exprToSql(joinEntry.on) : '';

      // Beware duplicate column names in SELECT * over JOIN: alias columns safely via raw query without subquery wrapper if needed
      let joinRes;
      const joinSql = toSql(makeSelectAllFrom(accumulatedFrom, withClause));
      try {
        joinRes = await runStepQuery(conn, joinSql);
      } catch {
        // Duplicate column names (like c.id and o.id) fail inside SELECT * FROM (SELECT * ...)
        // Fall back to direct query for preview & COUNT(*) with safe literal
        const start = performance.now();
        const [rawRows, rawFields] = await conn.query<mysql.RowDataPacket[]>(joinSql);
        const durationMs = Number((performance.now() - start).toFixed(2));
        // Deduplicate column names for display
        const seen = new Map<string, number>();
        const safeCols = rawFields.map((f) => {
          const base = f.table ? `${f.table}.${f.name}` : f.name;
          const cnt = seen.get(base) || 0;
          seen.set(base, cnt + 1);
          return cnt === 0 ? base : `${base}_${cnt + 1}`;
        });
        const [arrRows] = await conn.query<mysql.RowDataPacket[]>({
          sql: joinSql,
          rowsAsArray: true,
        });
        const previewRows = (arrRows as unknown as any[][])
          .slice(0, config.limits.maxTracePreviewRows)
          .map((arr) => {
            const obj: Record<string, unknown> = {};
            safeCols.forEach((col, idx) => {
              const v = arr[idx];
              obj[col] = v instanceof Date ? formatDate(v) : v;
            });
            return obj;
          });
        joinRes = {
          count: rawRows.length,
          columns: safeCols,
          rows: previewRows,
          durationMs,
        };
      }

      const multiplied = prevCount > 0 && joinRes.count > prevCount;
      const isFanOut = multiplied && joinCountSoFar >= 2;

      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'JOIN',
        order: stepOrder,
        title: `${joinType} ${targetName}`,
        expression: onExpr ? `${joinType} ${targetName} ON ${onExpr}` : `${joinType} ${targetName}`,
        explanation: isFanOut
          ? `Row count jumped from ${prevCount} → ${joinRes.count}! Because you joined multiple 1-to-many tables, rows are multiplying (JOIN fan-out). Any SUM() or COUNT() right now will be inflated!`
          : multiplied
          ? `Row count expanded from ${prevCount} → ${joinRes.count} because one row on the left matched multiple rows in \`${targetName}\`.`
          : `Joined \`${targetName}\`: row count went from ${prevCount} → ${joinRes.count}.`,
        warning: isFanOut
          ? `Potential JOIN Fan-Out detected (${prevCount} → ${joinRes.count} rows). Pre-aggregate inside CTEs if you sum metrics from multiple child tables.`
          : !onExpr && joinType.toUpperCase().includes('CROSS')
          ? 'No ON condition — this is a Cartesian product multiplying every row!'
          : undefined,
        isFanOut,
        rowCountBefore: prevCount,
        rowCountAfter: joinRes.count,
        columns: joinRes.columns,
        rows: joinRes.rows,
        executedSql: joinSql,
        durationMs: joinRes.durationMs,
      });
      prevCount = joinRes.count;
    }

    // Helper for running safe joined previews where duplicate column names might exist
    async function runJoinedSafe(astPart: any) {
      const s = toSql(astPart);
      try {
        return await runStepQuery(conn, s);
      } catch {
        const start = performance.now();
        const [rawRows, rawFields] = await conn.query<mysql.RowDataPacket[]>(s);
        const durationMs = Number((performance.now() - start).toFixed(2));
        const seen = new Map<string, number>();
        const safeCols = rawFields.map((f) => {
          const base = f.table ? `${f.table}.${f.name}` : f.name;
          const cnt = seen.get(base) || 0;
          seen.set(base, cnt + 1);
          return cnt === 0 ? base : `${base}_${cnt + 1}`;
        });
        const [arrRows] = await conn.query<mysql.RowDataPacket[]>({
          sql: s,
          rowsAsArray: true,
        });
        const previewRows = (arrRows as unknown as any[][])
          .slice(0, config.limits.maxTracePreviewRows)
          .map((arr) => {
            const obj: Record<string, unknown> = {};
            safeCols.forEach((col, idx) => {
              const v = arr[idx];
              obj[col] = v instanceof Date ? formatDate(v) : v;
            });
            return obj;
          });
        return { count: rawRows.length, columns: safeCols, rows: previewRows, durationMs, sql: s };
      }
    }

    // 3. WHERE
    if (ast.where) {
      const whereAst = { ...makeSelectAllFrom(ast.from, withClause), where: ast.where };
      const whereExpr = exprToSql(ast.where);
      const whereSql = toSql(whereAst);
      const res = await runJoinedSafe(whereAst);
      const dropped = Math.max(0, prevCount - res.count);

      // Compute a sample of dropped rows if single base table
      let droppedSample: Record<string, unknown>[] | undefined;
      if (ast.from.length === 1 && dropped > 0) {
        try {
          const negSql = `SELECT * FROM (${fromSql}) AS __all WHERE NOT (${whereExpr}) OR (${whereExpr}) IS NULL LIMIT 5`;
          const [dRows, dFields] = await conn.query<mysql.RowDataPacket[]>(negSql);
          droppedSample = sanitizeRows(dRows, dFields).rows;
        } catch {
          droppedSample = undefined;
        }
      }

      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'WHERE',
        order: stepOrder,
        title: 'WHERE (Filter Rows)',
        expression: `WHERE ${whereExpr}`,
        explanation:
          res.count === 0 && prevCount > 0
            ? `0 of ${prevCount} rows passed! Watch out for SQL three-valued logic traps like \`= NULL\`, \`NOT IN (..., NULL)\`, or impossible date ranges.`
            : `Kept ${res.count} row${res.count === 1 ? '' : 's'} and filtered out ${dropped}. Remember: SELECT aliases do NOT exist yet at this stage!`,
        warning:
          res.count === 0 && prevCount > 0
            ? 'All rows were eliminated by WHERE — check NULL comparisons (= NULL vs IS NULL), NOT IN with NULLs, or date boundaries!'
            : undefined,
        rowCountBefore: prevCount,
        rowCountAfter: res.count,
        columns: res.columns,
        rows: res.rows,
        droppedSample,
        executedSql: whereSql,
        durationMs: res.durationMs,
      });
      prevCount = res.count;
    }

    // 4. GROUP BY
    if (ast.groupby && ast.groupby.columns && ast.groupby.columns.length > 0) {
      const grpCols = ast.groupby.columns;
      const grpExprSql = grpCols.map((g: any) => exprToSql(g)).join(', ');
      const grpPreviewCols = [
        ...grpCols.map((g: any, idx: number) => ({
          expr: g,
          as: `group_key_${idx + 1}`,
        })),
        {
          expr: { type: 'aggr_func', name: 'COUNT', args: { expr: { type: 'star', value: '*' } } },
          as: '__group_row_count',
        },
      ];
      // Use user's own labels if simple column_ref
      grpCols.forEach((g: any, idx: number) => {
        if (g.type === 'column_ref' && g.column) {
          grpPreviewCols[idx].as = g.column;
        }
      });

      const grpAst = {
        ...makeSelectAllFrom(ast.from, withClause),
        columns: grpPreviewCols,
        where: ast.where || null,
        groupby: ast.groupby,
      };
      const grpSql = toSql(grpAst);
      const res = await runStepQuery(conn, grpSql);

      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'GROUP BY',
        order: stepOrder,
        title: 'GROUP BY (Collapse into Buckets)',
        expression: `GROUP BY ${grpExprSql}`,
        explanation: `Collapsed ${prevCount} individual rows into ${res.count} group bucket${res.count === 1 ? '' : 's'}. Only grouped columns and aggregates (SUM, COUNT, MAX...) are deterministic from here on.`,
        rowCountBefore: prevCount,
        rowCountAfter: res.count,
        columns: res.columns,
        rows: res.rows,
        executedSql: grpSql,
        durationMs: res.durationMs,
      });
      prevCount = res.count;
    }

    // 5. HAVING
    if (ast.having) {
      const havingExpr = exprToSql(ast.having);
      const havAst = {
        ...makeSelectAllFrom(ast.from, withClause),
        columns: ast.groupby?.columns
          ? [
              ...ast.groupby.columns.map((g: any) => ({ expr: g, as: null })),
              {
                expr: { type: 'aggr_func', name: 'COUNT', args: { expr: { type: 'star', value: '*' } } },
                as: '__group_row_count',
              },
            ]
          : ast.columns,
        where: ast.where || null,
        groupby: ast.groupby || null,
        having: ast.having,
      };
      const havSql = toSql(havAst);
      try {
        const res = await runStepQuery(conn, havSql);
        const dropped = Math.max(0, prevCount - res.count);
        stepOrder += 1;
        steps.push({
          id: `step-${stepOrder}`,
          clause: 'HAVING',
          order: stepOrder,
          title: 'HAVING (Filter Groups)',
          expression: `HAVING ${havingExpr}`,
          explanation: `Filtered the ${prevCount} groups down to ${res.count} (${dropped} group${dropped === 1 ? '' : 's'} removed). Unlike WHERE, HAVING can inspect aggregate results.`,
          rowCountBefore: prevCount,
          rowCountAfter: res.count,
          columns: res.columns,
          rows: res.rows,
          executedSql: havSql,
          durationMs: res.durationMs,
        });
        prevCount = res.count;
      } catch {
        // HAVING referenced SELECT alias (MySQL extension) — fallback to user's full SELECT columns
        const fallbackAst = { ...ast, distinct: null, orderby: null, limit: null };
        const res = await runStepQuery(conn, toSql(fallbackAst));
        stepOrder += 1;
        steps.push({
          id: `step-${stepOrder}`,
          clause: 'HAVING',
          order: stepOrder,
          title: 'HAVING (Filter Groups)',
          expression: `HAVING ${havingExpr}`,
          explanation: `Filtered groups using HAVING (MySQL allows referencing SELECT aliases here, though standard SQL does not!). Kept ${res.count} group${res.count === 1 ? '' : 's'}.`,
          rowCountBefore: prevCount,
          rowCountAfter: res.count,
          columns: res.columns,
          rows: res.rows,
          executedSql: toSql(fallbackAst),
          durationMs: res.durationMs,
        });
        prevCount = res.count;
      }
    }

    // 6. SELECT (Projections / Window functions / Aliases)
    const selectAst = {
      ...ast,
      distinct: null,
      orderby: null,
      limit: null,
    };
    const selectSql = toSql(selectAst);
    const selectRes = await runStepQuery(conn, selectSql);
    const hasWindow = /\bOVER\s*\(/i.test(stripped);
    stepOrder += 1;
    steps.push({
      id: `step-${stepOrder}`,
      clause: hasWindow ? 'WINDOW' : 'SELECT',
      order: stepOrder,
      title: hasWindow ? 'SELECT + Window Functions (OVER)' : 'SELECT (Project Columns & Aliases)',
      expression: selectSql.split(/\bFROM\b/i)[0].trim(),
      explanation: hasWindow
        ? `Computes expressions, aliases, and window functions (which preserve all ${selectRes.count} rows instead of collapsing them like GROUP BY!).`
        : `Projects only the requested columns (${selectRes.columns.join(', ')}) and computes expressions/aliases across ${selectRes.count} row${selectRes.count === 1 ? '' : 's'}.`,
      rowCountBefore: prevCount,
      rowCountAfter: selectRes.count,
      columns: selectRes.columns,
      rows: selectRes.rows,
      executedSql: selectSql,
      durationMs: selectRes.durationMs,
    });
    prevCount = selectRes.count;

    // 7. DISTINCT
    if (ast.distinct) {
      const distAst = { ...ast, orderby: null, limit: null };
      const distSql = toSql(distAst);
      const distRes = await runStepQuery(conn, distSql);
      const dupes = Math.max(0, prevCount - distRes.count);
      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'DISTINCT',
        order: stepOrder,
        title: 'DISTINCT (Remove Duplicates)',
        expression: 'SELECT DISTINCT ...',
        explanation: `Removed ${dupes} duplicate row${dupes === 1 ? '' : 's'} (${prevCount} → ${distRes.count}). MySQL often uses a temporary table for deduplication.`,
        rowCountBefore: prevCount,
        rowCountAfter: distRes.count,
        columns: distRes.columns,
        rows: distRes.rows,
        executedSql: distSql,
        durationMs: distRes.durationMs,
      });
      prevCount = distRes.count;
    }

    // 8. ORDER BY
    if (ast.orderby && ast.orderby.length > 0) {
      const ordAst = { ...ast, limit: null };
      const ordSql = toSql(ordAst);
      const ordRes = await runStepQuery(conn, ordSql);
      const ordExpr = ast.orderby
        .map((o: any) => `${exprToSql(o.expr)} ${o.type || 'ASC'}`)
        .join(', ');
      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'ORDER BY',
        order: stepOrder,
        title: 'ORDER BY (Sort Result)',
        expression: `ORDER BY ${ordExpr}`,
        explanation: `Sorted ${ordRes.count} row${ordRes.count === 1 ? '' : 's'} by \`${ordExpr}\`. Unlike WHERE, ORDER BY CAN safely reference SELECT aliases!`,
        rowCountBefore: prevCount,
        rowCountAfter: ordRes.count,
        columns: ordRes.columns,
        rows: ordRes.rows,
        executedSql: ordSql,
        durationMs: ordRes.durationMs,
      });
      prevCount = ordRes.count;
    }

    // 9. LIMIT / OFFSET
    if (ast.limit) {
      const limSql = toSql(ast);
      const limRes = await runStepQuery(conn, limSql);
      const limValues = ast.limit.value || [];
      const limDesc =
        ast.limit.seperator === 'offset' && limValues.length === 2
          ? `LIMIT ${limValues[0]?.value} OFFSET ${limValues[1]?.value}`
          : limValues.length === 2
          ? `LIMIT ${limValues[0]?.value}, ${limValues[1]?.value}`
          : `LIMIT ${limValues[0]?.value ?? ''}`;
      stepOrder += 1;
      steps.push({
        id: `step-${stepOrder}`,
        clause: 'LIMIT',
        order: stepOrder,
        title: 'LIMIT (Slice Output Window)',
        expression: limDesc,
        explanation: `Sliced the final output from ${prevCount} row${prevCount === 1 ? '' : 's'} down to ${limRes.count}. Note: without a deterministic ORDER BY tie-breaker, paginated rows can shift between calls!`,
        rowCountBefore: prevCount,
        rowCountAfter: limRes.count,
        columns: limRes.columns,
        rows: limRes.rows,
        executedSql: limSql,
        durationMs: limRes.durationMs,
      });
    }

    return {
      supported: steps.length > 0,
      steps,
      clauseOrderNote:
        'Logical execution order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT/WINDOW → DISTINCT → ORDER BY → LIMIT (though the Cost-Based Optimizer may push WHERE filters down into index lookups!).',
      touchedLayers,
    };
  } catch (err: any) {
    return {
      supported: false,
      reason: `Could not build intermediate step snapshots (${err?.sqlMessage || err?.message}). Your actual query output and EXPLAIN plan remain available.`,
      steps: [],
      clauseOrderNote: 'Logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.',
      touchedLayers,
    };
  }
}
