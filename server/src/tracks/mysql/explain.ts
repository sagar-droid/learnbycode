import mysql from 'mysql2/promise';
import { ExplainNode, ExplainResult } from '../../core/types';

let nodeSeq = 0;
function nextId(prefix: string): string {
  nodeSeq += 1;
  return `${prefix}-${nodeSeq}`;
}

function buildFlags(tableObj: Record<string, any>): ExplainNode['flags'] {
  const flags: ExplainNode['flags'] = [];
  const access = tableObj.access_type as string | undefined;

  if (access === 'const' || access === 'system' || access === 'eq_ref') {
    flags.push({
      label: `access: ${access}`,
      severity: 'good',
      detail: 'Direct primary/unique key lookup — near O(log N) or O(1) B+Tree seek.',
    });
  } else if (access === 'ref' || access === 'range') {
    flags.push({
      label: `access: ${access}`,
      severity: 'good',
      detail: 'Uses an index to locate matching rows without scanning the entire table.',
    });
  } else if (access === 'index') {
    flags.push({
      label: 'Full Index Scan',
      severity: 'warn',
      detail: 'Scans every entry in an index. Often better than a full table scan, but still reads all keys.',
    });
  } else if (access === 'ALL') {
    const rows = Number(tableObj.rows_examined_per_scan || 0);
    flags.push({
      label: 'Full Table Scan (ALL)',
      severity: rows > 50 ? 'bad' : 'warn',
      detail: rows > 50
        ? `Reads all ~${rows} rows in the table without a selective index.`
        : `Scans the full small table (~${rows} rows). For tiny tables, MySQL often prefers ALL over an index lookup.`,
    });
  }

  if (tableObj.using_index) {
    flags.push({
      label: 'Covering Index',
      severity: 'good',
      detail: 'All needed columns live inside the index B+Tree — zero bookmark lookup to the clustered table!',
    });
  }

  if (tableObj.using_filesort) {
    flags.push({
      label: 'Using filesort',
      severity: 'warn',
      detail: 'MySQL had to perform an extra sort pass because the index order did not match ORDER BY.',
    });
  }

  if (tableObj.using_temporary_table) {
    flags.push({
      label: 'Using temporary',
      severity: 'warn',
      detail: 'MySQL created an internal temporary table to resolve GROUP BY, DISTINCT, or UNION.',
    });
  }

  return flags;
}

function parseTableNode(tableObj: Record<string, any>): ExplainNode {
  const costInfo = tableObj.cost_info || {};
  const totalCost =
    Number(costInfo.read_cost || 0) + Number(costInfo.eval_cost || 0);

  return {
    id: nextId('tbl'),
    operation: tableObj.access_type
      ? `Scan ${tableObj.table_name} (${tableObj.access_type})`
      : `Access ${tableObj.table_name}`,
    table: tableObj.table_name,
    accessType: tableObj.access_type,
    possibleKeys: Array.isArray(tableObj.possible_keys) ? tableObj.possible_keys : [],
    chosenKey: tableObj.key ?? null,
    keyLength: tableObj.key_length ?? null,
    rowsExamined: tableObj.rows_examined_per_scan ?? 0,
    rowsProduced: tableObj.rows_produced_per_join ?? undefined,
    filteredPct: tableObj.filtered !== undefined ? Number(tableObj.filtered) : undefined,
    cost: Number.isFinite(totalCost) && totalCost > 0 ? Number(totalCost.toFixed(2)) : undefined,
    usedColumns: Array.isArray(tableObj.used_columns) ? tableObj.used_columns : undefined,
    attachedCondition: tableObj.attached_condition,
    flags: buildFlags(tableObj),
    children: [],
  };
}

function parseBlock(block: Record<string, any>): ExplainNode {
  const children: ExplainNode[] = [];
  const flags: ExplainNode['flags'] = [];

  if (block.ordering_operation) {
    const ord = block.ordering_operation;
    if (ord.using_filesort) {
      flags.push({
        label: 'Using filesort',
        severity: 'warn',
        detail: 'Sorting could not reuse an index order.',
      });
    }
    if (ord.using_temporary_table) {
      flags.push({
        label: 'Using temporary',
        severity: 'warn',
        detail: 'Created an internal temporary table before sorting.',
      });
    }
    const inner = parseBlock(ord);
    return {
      id: nextId('ord'),
      operation: 'Sort (ORDER BY)',
      cost: ord.cost_info?.sort_cost ? Number(ord.cost_info.sort_cost) : undefined,
      flags,
      children: [inner],
    };
  }

  if (block.grouping_operation) {
    const grp = block.grouping_operation;
    if (grp.using_temporary_table) {
      flags.push({
        label: 'Using temporary',
        severity: 'warn',
        detail: 'GROUP BY required a temporary table.',
      });
    }
    if (grp.using_filesort) {
      flags.push({
        label: 'Using filesort',
        severity: 'warn',
        detail: 'GROUP BY sorted rows explicitly.',
      });
    }
    return {
      id: nextId('grp'),
      operation: 'Aggregate (GROUP BY)',
      flags,
      children: [parseBlock(grp)],
    };
  }

  if (block.duplicates_removal) {
    const dup = block.duplicates_removal;
    if (dup.using_temporary_table) {
      flags.push({
        label: 'Using temporary',
        severity: 'warn',
        detail: 'DISTINCT used a temporary table to deduplicate.',
      });
    }
    return {
      id: nextId('dup'),
      operation: 'Deduplicate (DISTINCT)',
      flags,
      children: [parseBlock(dup)],
    };
  }

  if (block.windowing) {
    return {
      id: nextId('win'),
      operation: 'Window Functions (OVER)',
      flags,
      children: [parseBlock(block.windowing)],
    };
  }

  if (block.nested_loop && Array.isArray(block.nested_loop)) {
    for (const item of block.nested_loop) {
      if (item.table) {
        children.push(parseTableNode(item.table));
      } else {
        children.push(parseBlock(item));
      }
    }
    return {
      id: nextId('nl'),
      operation: 'Nested-Loop Join',
      flags: [],
      children,
    };
  }

  if (block.table) {
    return parseTableNode(block.table);
  }

  if (block.union_result) {
    const specs = block.union_result.query_specifications || [];
    return {
      id: nextId('union'),
      operation: block.union_result.table_name
        ? 'UNION (deduplicated)'
        : 'UNION ALL (streaming)',
      flags: block.union_result.using_temporary_table
        ? [{ label: 'Using temporary', severity: 'warn', detail: 'UNION created a temp table to remove duplicates.' }]
        : [],
      children: specs.map((s: any) =>
        s.query_block ? parseBlock(s.query_block) : { id: nextId('q'), operation: 'Branch', flags: [], children: [] }
      ),
    };
  }

  return {
    id: nextId('op'),
    operation: block.message || 'Query Execution',
    flags: [],
    children: [],
  };
}

function collectNodes(node: ExplainNode | undefined, acc: ExplainNode[] = []): ExplainNode[] {
  if (!node) return acc;
  acc.push(node);
  for (const child of node.children) collectNodes(child, acc);
  return acc;
}

export async function runExplain(
  conn: mysql.PoolConnection,
  sql: string
): Promise<ExplainResult> {
  nodeSeq = 0;
  const cleaned = sql.trim().replace(/;+\s*$/, '');
  // Strip leading EXPLAIN if user already typed EXPLAIN
  const targetSql = cleaned.replace(/^EXPLAIN\s+(FORMAT\s*=\s*\w+\s+)?/i, '');

  if (!/^(SELECT|WITH|UPDATE|DELETE|INSERT|TABLE)\b/i.test(targetSql)) {
    return {
      supported: false,
      reason: 'EXPLAIN works on SELECT, WITH (CTE), INSERT, UPDATE, and DELETE queries.',
      summary: 'Not explainable',
      healthScore: 'good',
      insights: [],
    };
  }

  try {
    const [jsonRows] = await conn.query<mysql.RowDataPacket[]>(
      `EXPLAIN FORMAT=JSON ${targetSql}`
    );
    const rawStr = jsonRows[0]?.EXPLAIN as string;
    const rawJson = rawStr ? JSON.parse(rawStr) : {};

    let rawTree: string | undefined;
    try {
      const [treeRows] = await conn.query<mysql.RowDataPacket[]>(
        `EXPLAIN FORMAT=TREE ${targetSql}`
      );
      rawTree = treeRows[0]?.EXPLAIN as string;
    } catch {
      rawTree = undefined;
    }

    const qb = rawJson.query_block;
    const root = qb ? parseBlock(qb) : undefined;
    const allNodes = collectNodes(root);

    const insights: ExplainResult['insights'] = [];
    let healthScore: ExplainResult['healthScore'] = 'good';

    const badScans = allNodes.filter((n) => n.accessType === 'ALL' && (n.rowsExamined || 0) > 50);
    const smallScans = allNodes.filter((n) => n.accessType === 'ALL' && (n.rowsExamined || 0) <= 50);
    const indexScans = allNodes.filter((n) =>
      ['const', 'eq_ref', 'ref', 'range'].includes(n.accessType || '')
    );
    const filesorts = allNodes.filter((n) => n.flags.some((f) => f.label === 'Using filesort'));
    const tempTables = allNodes.filter((n) => n.flags.some((f) => f.label === 'Using temporary'));
    const coverings = allNodes.filter((n) => n.flags.some((f) => f.label === 'Covering Index'));

    if (badScans.length > 0) {
      healthScore = 'bad';
      for (const s of badScans) {
        insights.push({
          severity: 'bad',
          title: `Full Table Scan on \`${s.table}\` (~${s.rowsExamined} rows)`,
          detail:
            'No selective index was used. On a 1M-row production table, this query would hammer disk I/O and the InnoDB Buffer Pool. Check WHERE predicates (watch out for functions like YEAR(col)!) or add a matching index.',
        });
      }
    } else if (smallScans.length > 0) {
      for (const s of smallScans) {
        insights.push({
          severity: 'warn',
          title: `Small table scan on \`${s.table}\` (~${s.rowsExamined} rows)`,
          detail:
            'MySQL chose a full scan because this table is tiny — scanning a single 16KB InnoDB page is cheaper than walking a B+Tree.',
        });
      }
      if (healthScore === 'good' && filesorts.length > 0) healthScore = 'warn';
    }

    if (indexScans.length > 0) {
      insights.push({
        severity: 'good',
        title: `Index lookup active on ${indexScans.map((n) => `\`${n.table}\` (${n.chosenKey || n.accessType})`).join(', ')}`,
        detail: 'The Optimizer used a B+Tree index seek instead of scanning every row.',
      });
    }

    if (coverings.length > 0) {
      insights.push({
        severity: 'good',
        title: `Covering Index hit on ${coverings.map((n) => `\`${n.table}\``).join(', ')}`,
        detail: 'Every requested column was satisfied straight from the secondary index leaf node!',
      });
    }

    if (filesorts.length > 0) {
      if (healthScore === 'good') healthScore = 'warn';
      insights.push({
        severity: 'warn',
        title: 'Extra sort pass (Using filesort)',
        detail:
          'Rows had to be sorted in memory/disk after fetching. Aligning an index with your WHERE + ORDER BY columns can remove this step.',
      });
    }

    if (tempTables.length > 0) {
      if (healthScore === 'good') healthScore = 'warn';
      insights.push({
        severity: 'warn',
        title: 'Internal temporary table created',
        detail:
          'MySQL materialized intermediate results for GROUP BY, DISTINCT, or UNION. Check whether UNION ALL or a matching index avoids it.',
      });
    }

    const totalCost = qb?.cost_info?.query_cost;
    const summary =
      badScans.length > 0
        ? `Full scan detected (cost: ${totalCost ?? 'n/a'})`
        : indexScans.length > 0
        ? `Indexed execution (cost: ${totalCost ?? 'n/a'})`
        : `Estimated cost: ${totalCost ?? 'n/a'}`;

    return {
      supported: true,
      summary,
      healthScore,
      root,
      rawJson,
      rawTree,
      insights,
    };
  } catch (err: any) {
    return {
      supported: false,
      reason: err?.sqlMessage || err?.message || 'Could not run EXPLAIN for this query.',
      summary: 'EXPLAIN unavailable',
      healthScore: 'warn',
      insights: [],
    };
  }
}

export function flattenExplainNodes(result?: ExplainResult): ExplainNode[] {
  return collectNodes(result?.root);
}
