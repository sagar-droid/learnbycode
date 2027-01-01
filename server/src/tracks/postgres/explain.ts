import { Client } from 'pg';
import { ExplainNode, ExplainResult } from '../../core/types';

let seq = 0;
const nextId = (p: string) => `${p}-${++seq}`;

function mapAccessType(nodeType: string): string | undefined {
  switch (nodeType) {
    case 'Seq Scan':
      return 'ALL'; // normalized so verifier & UI treat Seq Scan consistently!
    case 'Index Scan':
      return 'ref';
    case 'Index Only Scan':
      return 'const';
    case 'Bitmap Index Scan':
    case 'Bitmap Heap Scan':
      return 'range';
    default:
      return undefined;
  }
}

function parsePlanNode(p: Record<string, any>): ExplainNode {
  const nodeType = String(p['Node Type'] || 'Step');
  const table = p['Relation Name'] as string | undefined;
  const indexName = p['Index Name'] as string | undefined;
  const planRows = Number(p['Plan Rows'] ?? 0);
  const actualRows = p['Actual Rows'] !== undefined ? Number(p['Actual Rows']) : undefined;
  const totalCost = Number(p['Total Cost'] ?? 0);
  const filter = (p['Filter'] || p['Index Cond'] || p['Recheck Cond']) as string | undefined;

  const flags: ExplainNode['flags'] = [];
  if (nodeType === 'Seq Scan') {
    flags.push({
      label: 'Seq Scan (Full Table Scan)',
      severity: planRows > 50 ? 'bad' : 'warn',
      detail:
        planRows > 50
          ? `Reads all ~${planRows} rows sequentially without using an index.`
          : `Small table (~${planRows} rows) — PostgreSQL prefers a sequential read over an index lookup.`,
    });
  } else if (nodeType === 'Index Only Scan') {
    flags.push({
      label: 'Index Only Scan (Covering)',
      severity: 'good',
      detail: 'All needed columns were satisfied right from the index!',
    });
  } else if (nodeType === 'Index Scan' || nodeType === 'Bitmap Heap Scan' || nodeType === 'Bitmap Index Scan') {
    flags.push({
      label: nodeType,
      severity: 'good',
      detail: indexName ? `Used index ${indexName}.` : 'Used an index lookup.',
    });
  }

  if (nodeType === 'Sort' && p['Sort Method'] && String(p['Sort Method']).includes('external')) {
    flags.push({
      label: 'Disk sort spill',
      severity: 'warn',
      detail: 'Sort spilled to disk; consider an index matching ORDER BY.',
    });
  }

  const children = Array.isArray(p['Plans']) ? p['Plans'].map((child: any) => parsePlanNode(child)) : [];

  let resolvedKey: string | null = indexName ?? null;
  if (!resolvedKey && nodeType === 'Bitmap Heap Scan') {
    const findChildKey = (nodes: ExplainNode[]): string | null => {
      for (const n of nodes) {
        if (n.chosenKey) return n.chosenKey;
        const nested = findChildKey(n.children);
        if (nested) return nested;
      }
      return null;
    };
    resolvedKey = findChildKey(children);
  }

  return {
    id: nextId('pg'),
    operation: table ? `${nodeType} on ${table}` : nodeType,
    table,
    accessType: mapAccessType(nodeType),
    chosenKey: resolvedKey,
    rowsExamined: actualRows ?? planRows,
    cost: Number.isFinite(totalCost) && totalCost > 0 ? Number(totalCost.toFixed(2)) : undefined,
    attachedCondition: filter,
    flags,
    children,
  };
}

function collectNodes(node: ExplainNode | undefined, acc: ExplainNode[] = []): ExplainNode[] {
  if (!node) return acc;
  acc.push(node);
  for (const ch of node.children) collectNodes(ch, acc);
  return acc;
}

export async function runPostgresExplain(client: Client, sql: string): Promise<ExplainResult> {
  seq = 0;
  const cleaned = sql.trim().replace(/;+\s*$/, '');
  const targetSql = cleaned.replace(/^EXPLAIN\s*(?:\([^)]*\))?\s*/i, '');

  if (!/^(SELECT|WITH|INSERT|UPDATE|DELETE)\b/i.test(targetSql)) {
    return {
      supported: false,
      reason: 'EXPLAIN works on SELECT, WITH, INSERT, UPDATE, and DELETE queries.',
      summary: 'Not explainable',
      healthScore: 'good',
      insights: [],
    };
  }

  try {
    const res = await client.query(`EXPLAIN (FORMAT JSON) ${targetSql}`);
    const planArr = res.rows[0]?.['QUERY PLAN'];
    const planRoot = Array.isArray(planArr) ? planArr[0]?.Plan : undefined;
    const root = planRoot ? parsePlanNode(planRoot) : undefined;
    const nodes = collectNodes(root);

    let rawTree: string | undefined;
    try {
      const treeRes = await client.query(`EXPLAIN ${targetSql}`);
      rawTree = treeRes.rows.map((r) => r['QUERY PLAN']).join('\n');
    } catch {
      rawTree = undefined;
    }

    const insights: ExplainResult['insights'] = [];
    let healthScore: ExplainResult['healthScore'] = 'good';

    const badSeq = nodes.filter((n) => n.operation.startsWith('Seq Scan') && (n.rowsExamined || 0) > 50);
    const idxScans = nodes.filter(
      (n) =>
        n.operation.startsWith('Index Scan') ||
        n.operation.startsWith('Index Only Scan') ||
        n.operation.startsWith('Bitmap')
    );

    if (badSeq.length > 0) {
      healthScore = 'bad';
      for (const s of badSeq) {
        insights.push({
          severity: 'bad',
          title: `${s.operation} (~${s.rowsExamined} rows)`,
          detail:
            'PostgreSQL read the whole table sequentially. Add a B-Tree index (or GIN index for JSONB @> / arrays!) or rewrite non-sargable expressions like EXTRACT(YEAR FROM created_at).',
        });
      }
    }

    if (idxScans.length > 0) {
      insights.push({
        severity: 'good',
        title: `Index active: ${idxScans.map((n) => n.chosenKey || n.operation).join(', ')}`,
        detail: 'PostgreSQL jumped straight to matching rows via its index.',
      });
    }

    return {
      supported: true,
      summary:
        badSeq.length > 0
          ? `Seq Scan detected (cost: ${root?.cost ?? 'n/a'})`
          : idxScans.length > 0
          ? `Indexed plan (cost: ${root?.cost ?? 'n/a'})`
          : `Estimated cost: ${root?.cost ?? 'n/a'}`,
      healthScore,
      root,
      rawJson: planArr,
      rawTree,
      insights,
    };
  } catch (err: any) {
    return {
      supported: false,
      reason: err?.message || 'Could not run EXPLAIN.',
      summary: 'EXPLAIN unavailable',
      healthScore: 'warn',
      insights: [],
    };
  }
}
