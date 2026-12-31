import mysql from 'mysql2/promise';
import {
  Challenge,
  ColumnInfo,
  DiffRow,
  ExecutionBundle,
  IndexInfo,
  MutationDiff,
  QueryEngine,
  QueryResult,
  TablePreview,
  TableSchema,
  VerificationResult,
} from '../../core/types';
import { config } from '../../config';
import { cloneTemplateToSandbox, seedTemplateDatabase } from './seed';
import { diagnoseMySqlError } from './errorCoach';
import { detectTouchedLayers, traceSelectQuery } from './tracer';
import { runExplain } from './explain';
import { verifyChallengeResult } from './verifier';

const TABLE_DESCRIPTIONS: Record<string, string> = {
  customers: 'Multi-tenant users with intentional NULL/empty/casing/JSON quirks.',
  categories: '3-level self-referencing tree (parent_id) for hierarchy queries.',
  products: 'Catalog with DECIMAL pricing, NULL ratings, and JSON tags.',
  orders: 'Transactions with end-of-month timestamps, ties, and numeric-looking codes.',
  archived_orders: 'Historical orders containing 1 duplicate row for UNION tests.',
  order_items: 'Line items linking orders and products.',
  support_tickets: '1-to-many tickets per customer (triggers JOIN fan-out with orders!).',
  promo_codes: 'Includes literal 100%_off and SUMMER_2026 for LIKE escaping.',
  departments: 'Includes empty dept R&D (no employees).',
  employees: 'Includes manager_id tree, salary ties, and dept_id = NULL contractor.',
  activity_log: '600 unindexed event rows for EXPLAIN & index optimization labs.',
};

const BLOCKED_PATTERNS: { regex: RegExp; reason: string }[] = [
  { regex: /\b(DROP\s+DATABASE|CREATE\s+DATABASE|ALTER\s+DATABASE)\b/i, reason: 'Database-level DDL is disabled inside the sandbox. Use Reset Sandbox to restore your tables.' },
  { regex: /\b(CREATE\s+USER|ALTER\s+USER|DROP\s+USER|GRANT|REVOKE|SET\s+PASSWORD)\b/i, reason: 'Account and privilege commands are disabled inside the sandbox.' },
  { regex: /\b(INTO\s+OUTFILE|INTO\s+DUMPFILE|LOAD\s+DATA|LOAD_FILE\s*\()/i, reason: 'Filesystem read/write operations are blocked inside the sandbox.' },
  { regex: /\b(SHUTDOWN|RESET\s+MASTER|FLUSH\s+PRIVILEGES|INSTALL\s+PLUGIN)\b/i, reason: 'Server administration statements are blocked inside the sandbox.' },
  { regex: /\b(SLEEP\s*\(|BENCHMARK\s*\()/i, reason: 'Busy-wait functions like SLEEP() and BENCHMARK() are blocked.' },
  { regex: /\bUSE\s+[`"]?\w+[`"]?/i, reason: 'Switching databases with USE is disabled — your session is locked to its isolated ShopPulse sandbox.' },
  { regex: /\b(mysql|performance_schema|sys)\s*\./i, reason: 'Cross-database access to system schemas is blocked inside the sandbox.' },
  { regex: /\blbc_(shoppulse_tpl|sb_)/i, reason: 'Direct access to other sandbox or template databases is blocked.' },
];

function sanitizeSessionId(sessionId: string): string {
  const safe = (sessionId || 'default').replace(/[^a-zA-Z0-9]/g, '').slice(0, 20).toLowerCase();
  return `${config.mysql.sandboxPrefix}${safe || 'default'}`;
}

function classifyStatement(sql: string): QueryResult['statementType'] {
  const clean = sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const first = clean.split(/\s+/)[0]?.toUpperCase() || '';
  if (first === 'SELECT' || first === 'WITH' || first === 'TABLE') return 'SELECT';
  if (first === 'EXPLAIN') return 'EXPLAIN';
  if (first === 'SHOW') return 'SHOW';
  if (first === 'DESCRIBE' || first === 'DESC') return 'DESCRIBE';
  if (first === 'INSERT' || first === 'REPLACE') return 'INSERT';
  if (first === 'UPDATE') return 'UPDATE';
  if (first === 'DELETE') return 'DELETE';
  if (['CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'RENAME'].includes(first)) return 'DDL';
  return 'OTHER';
}

function formatDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function normalizeRows(
  rows: mysql.RowDataPacket[],
  fields: mysql.FieldPacket[]
): { columns: string[]; rows: Record<string, unknown>[]; totalRows: number; truncated: boolean } {
  const columns = fields.map((f) => f.name);
  const totalRows = rows.length;
  const truncated = totalRows > config.limits.maxRowsReturned;
  const sliced = rows.slice(0, config.limits.maxRowsReturned).map((r) => {
    const out: Record<string, unknown> = {};
    for (const c of columns) {
      const v = r[c];
      out[c] = v instanceof Date ? formatDate(v) : v;
    }
    return out;
  });
  return { columns, rows: sliced, totalRows, truncated };
}

function detectTargetTable(sql: string, stmtType: QueryResult['statementType']): string | null {
  const s = sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (stmtType === 'INSERT') {
    const m = s.match(/^(?:INSERT|REPLACE)\s+(?:IGNORE\s+)?(?:INTO\s+)?[`"]?(\w+)[`"]?/i);
    return m ? m[1] : null;
  }
  if (stmtType === 'UPDATE') {
    const m = s.match(/^UPDATE\s+(?:IGNORE\s+)?[`"]?(\w+)[`"]?/i);
    return m ? m[1] : null;
  }
  if (stmtType === 'DELETE') {
    const m = s.match(/^DELETE\s+FROM\s+[`"]?(\w+)[`"]?/i);
    return m ? m[1] : null;
  }
  return null;
}

async function snapshotTable(
  conn: mysql.PoolConnection,
  table: string
): Promise<{ pkCols: string[]; map: Map<string, Record<string, unknown>> } | null> {
  try {
    const [pkRows] = await conn.query<mysql.RowDataPacket[]>(
      `SHOW KEYS FROM \`${table}\` WHERE Key_name = 'PRIMARY'`
    );
    const pkCols = pkRows.map((r) => r.Column_name as string);
    if (pkCols.length === 0) return null;

    const [rows, fields] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT * FROM \`${table}\` LIMIT 300`
    );
    const norm = normalizeRows(rows, fields);
    const map = new Map<string, Record<string, unknown>>();
    for (const row of norm.rows) {
      const key = pkCols.map((c) => String(row[c])).join('|');
      map.set(key, row);
    }
    return { pkCols, map };
  } catch {
    return null;
  }
}

function computeDiff(
  table: string,
  before: Map<string, Record<string, unknown>>,
  after: Map<string, Record<string, unknown>>
): MutationDiff {
  const rows: DiffRow[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let modifiedCount = 0;

  for (const [key, afterRow] of after.entries()) {
    if (!before.has(key)) {
      addedCount += 1;
      rows.push({ kind: 'added', row: afterRow });
    } else {
      const prevRow = before.get(key)!;
      const changed: string[] = [];
      for (const col of Object.keys(afterRow)) {
        if (JSON.stringify(prevRow[col]) !== JSON.stringify(afterRow[col])) {
          changed.push(col);
        }
      }
      if (changed.length > 0) {
        modifiedCount += 1;
        rows.push({ kind: 'modified', row: afterRow, previousRow: prevRow, changedColumns: changed });
      }
    }
  }

  for (const [key, prevRow] of before.entries()) {
    if (!after.has(key)) {
      removedCount += 1;
      rows.push({ kind: 'removed', row: prevRow });
    }
  }

  return {
    table,
    addedCount,
    removedCount,
    modifiedCount,
    rows: rows.slice(0, 50),
  };
}

export class MySqlQueryEngine implements QueryEngine {
  private pool: mysql.Pool;
  private initializedSandboxes = new Set<string>();

  constructor() {
    this.pool = mysql.createPool({
      host: config.mysql.host,
      port: config.mysql.port,
      user: config.mysql.user,
      password: config.mysql.password,
      waitForConnections: true,
      connectionLimit: 12,
      queueLimit: 50,
      dateStrings: false,
      decimalNumbers: false,
      multipleStatements: false,
    });
  }

  async initTemplate(): Promise<void> {
    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      `SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [config.mysql.templateDb]
    );
    if (rows.length === 0) {
      await seedTemplateDatabase();
    } else {
      // Ensure tables exist
      const [tables] = await this.pool.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?`,
        [config.mysql.templateDb]
      );
      if (Number(tables[0]?.cnt || 0) < 10) {
        await seedTemplateDatabase();
      }
    }
  }

  async ensureSandbox(sessionId: string): Promise<string> {
    const dbName = sanitizeSessionId(sessionId);
    if (this.initializedSandboxes.has(dbName)) return dbName;

    const [rows] = await this.pool.query<mysql.RowDataPacket[]>(
      `SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [dbName]
    );
    if (rows.length === 0) {
      await cloneTemplateToSandbox(this.pool, dbName);
    }
    this.initializedSandboxes.add(dbName);
    return dbName;
  }

  async resetSandbox(sessionId: string): Promise<string> {
    const dbName = sanitizeSessionId(sessionId);
    await cloneTemplateToSandbox(this.pool, dbName);
    this.initializedSandboxes.add(dbName);
    return dbName;
  }

  async getSchema(sessionId: string): Promise<TableSchema[]> {
    const dbName = await this.ensureSandbox(sessionId);
    const conn = await this.pool.getConnection();
    try {
      const [tableRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`,
        [dbName]
      );

      const [fkRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
         FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL`,
        [dbName]
      );
      const fkMap = new Map<string, { table: string; column: string }>();
      for (const fk of fkRows) {
        fkMap.set(`${fk.TABLE_NAME}.${fk.COLUMN_NAME}`, {
          table: fk.REFERENCED_TABLE_NAME,
          column: fk.REFERENCED_COLUMN_NAME,
        });
      }

      const [colRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_KEY, COLUMN_DEFAULT, EXTRA
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME, ORDINAL_POSITION`,
        [dbName]
      );

      const [idxRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, COLUMN_NAME, SEQ_IN_INDEX, INDEX_TYPE
         FROM information_schema.STATISTICS
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX`,
        [dbName]
      );

      const result: TableSchema[] = [];
      for (const t of tableRows) {
        const tableName = t.TABLE_NAME as string;
        const [cntRes] = await conn.query<mysql.RowDataPacket[]>(
          `SELECT COUNT(*) AS cnt FROM \`${dbName}\`.\`${tableName}\``
        );
        const columns: ColumnInfo[] = colRows
          .filter((c) => c.TABLE_NAME === tableName)
          .map((c) => ({
            name: c.COLUMN_NAME,
            type: c.COLUMN_TYPE,
            nullable: c.IS_NULLABLE === 'YES',
            key: c.COLUMN_KEY || '',
            defaultValue: c.COLUMN_DEFAULT,
            extra: c.EXTRA || '',
            references: fkMap.get(`${tableName}.${c.COLUMN_NAME}`),
          }));

        const idxGrouped = new Map<string, IndexInfo>();
        for (const ix of idxRows.filter((i) => i.TABLE_NAME === tableName)) {
          const existing = idxGrouped.get(ix.INDEX_NAME);
          if (existing) {
            existing.columns.push(ix.COLUMN_NAME);
          } else {
            idxGrouped.set(ix.INDEX_NAME, {
              name: ix.INDEX_NAME,
              unique: Number(ix.NON_UNIQUE) === 0,
              columns: [ix.COLUMN_NAME],
              type: ix.INDEX_TYPE,
            });
          }
        }

        result.push({
          name: tableName,
          rowCount: Number(cntRes[0]?.cnt || 0),
          engine: t.ENGINE || 'InnoDB',
          description: TABLE_DESCRIPTIONS[tableName],
          columns,
          indexes: Array.from(idxGrouped.values()),
        });
      }

      return result;
    } finally {
      conn.release();
    }
  }

  private validateSql(sql: string): string | null {
    const trimmed = sql.trim();
    if (!trimmed) return 'Please enter a SQL query to execute.';
    if (trimmed.length > config.limits.maxSqlLength) {
      return `Query exceeds max length (${config.limits.maxSqlLength} characters).`;
    }
    for (const rule of BLOCKED_PATTERNS) {
      if (rule.regex.test(trimmed)) return rule.reason;
    }
    return null;
  }

  private async runOnDatabase(
    dbName: string,
    sql: string,
    options?: { includeTrace?: boolean; includeExplain?: boolean }
  ): Promise<ExecutionBundle> {
    const trimmed = sql.trim().replace(/;+\s*$/, '');
    const touchedLayers = detectTouchedLayers(trimmed);
    const statementType = classifyStatement(trimmed);

    const validationError = this.validateSql(trimmed);
    if (validationError) {
      return {
        touchedLayers: ['connection', 'parser'],
        query: {
          sql: trimmed,
          statementType,
          columns: [],
          rows: [],
          rowCount: 0,
          durationMs: 0,
          warnings: [],
          error: {
            code: 'SANDBOX_BLOCKED',
            rawMessage: validationError,
            title: 'Statement blocked by sandbox policy',
            explanation: validationError,
            howToFix: [
              'Stay within your isolated ShopPulse sandbox tables.',
              'Use the Reset Sandbox button to restore tables cleanly.',
            ],
          },
        },
      };
    }

    const conn = await this.pool.getConnection();
    try {
      await conn.query(`USE \`${dbName}\`;`);
      await conn.query(
        `SET SESSION max_execution_time = ${config.limits.queryTimeoutMs};`
      );
      await conn.query(
        `SET SESSION sql_mode = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';`
      );

      // Snapshot before DML for Mutation Diff
      let targetTable: string | null = null;
      let beforeSnap: Awaited<ReturnType<typeof snapshotTable>> = null;
      if (['INSERT', 'UPDATE', 'DELETE'].includes(statementType)) {
        targetTable = detectTargetTable(trimmed, statementType);
        if (targetTable) {
          beforeSnap = await snapshotTable(conn, targetTable);
        }
      }

      const start = performance.now();
      const [rawResult, fields] = await conn.query(trimmed);
      const durationMs = Number((performance.now() - start).toFixed(2));

      // Capture MySQL warnings
      let warnings: string[] = [];
      try {
        const [warnRows] = await conn.query<mysql.RowDataPacket[]>('SHOW WARNINGS');
        warnings = warnRows.map((w) => `[${w.Level} ${w.Code}] ${w.Message}`);
      } catch {
        warnings = [];
      }

      let queryResult: QueryResult;
      if (Array.isArray(rawResult) && Array.isArray(fields)) {
        const norm = normalizeRows(rawResult as mysql.RowDataPacket[], fields);
        queryResult = {
          sql: trimmed,
          statementType,
          columns: norm.columns,
          rows: norm.rows,
          rowCount: norm.rows.length,
          totalRows: norm.totalRows,
          truncated: norm.truncated,
          durationMs,
          warnings,
        };
      } else {
        const header = rawResult as mysql.ResultSetHeader;
        let mutationDiff: MutationDiff | undefined;
        if (targetTable && beforeSnap) {
          const afterSnap = await snapshotTable(conn, targetTable);
          if (afterSnap) {
            mutationDiff = computeDiff(targetTable, beforeSnap.map, afterSnap.map);
          }
        }
        queryResult = {
          sql: trimmed,
          statementType,
          columns: [],
          rows: [],
          rowCount: 0,
          affectedRows: header?.affectedRows ?? 0,
          durationMs,
          warnings,
          mutationDiff,
        };
      }

      let trace = undefined;
      if (options?.includeTrace !== false && statementType === 'SELECT') {
        trace = await traceSelectQuery(conn, trimmed);
      }

      let explain = undefined;
      if (options?.includeExplain !== false && (statementType === 'SELECT' || statementType === 'EXPLAIN' || statementType === 'UPDATE' || statementType === 'DELETE')) {
        explain = await runExplain(conn, trimmed);
      }

      return {
        query: queryResult,
        trace,
        explain,
        touchedLayers,
      };
    } catch (err: any) {
      return {
        touchedLayers,
        query: {
          sql: trimmed,
          statementType,
          columns: [],
          rows: [],
          rowCount: 0,
          durationMs: 0,
          warnings: [],
          error: diagnoseMySqlError(err),
        },
      };
    } finally {
      conn.release();
    }
  }

  async execute(
    sessionId: string,
    sql: string,
    options?: { includeTrace?: boolean; includeExplain?: boolean }
  ): Promise<ExecutionBundle> {
    const dbName = await this.ensureSandbox(sessionId);
    return this.runOnDatabase(dbName, sql, options);
  }

  async executeOnTemplate(sql: string): Promise<QueryResult> {
    const bundle = await this.runOnDatabase(config.mysql.templateDb, sql, {
      includeTrace: false,
      includeExplain: false,
    });
    return bundle.query;
  }

  async previewTable(
    sessionId: string,
    tableName: string,
    limit = 12
  ): Promise<TablePreview> {
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new Error('Invalid table name');
    }
    const dbName = await this.ensureSandbox(sessionId);
    const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 50);
    const conn = await this.pool.getConnection();
    try {
      const [existsRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND TABLE_TYPE = 'BASE TABLE'`,
        [dbName, tableName]
      );
      if (existsRows.length === 0) {
        throw new Error(`Table "${tableName}" not found`);
      }

      const [cntRows] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM \`${dbName}\`.\`${tableName}\``
      );
      const totalRows = Number(cntRows[0]?.cnt || 0);

      const [rows, fields] = await conn.query<mysql.RowDataPacket[]>(
        `SELECT * FROM \`${dbName}\`.\`${tableName}\` LIMIT ?`,
        [safeLimit]
      );
      const norm = normalizeRows(rows, fields);
      return {
        table: tableName,
        columns: norm.columns,
        rows: norm.rows,
        totalRows,
      };
    } finally {
      conn.release();
    }
  }

  async verifyChallenge(
    sessionId: string,
    challenge: Challenge,
    userSql: string
  ): Promise<{ bundle: ExecutionBundle; verification: VerificationResult }> {
    const bundle = await this.execute(sessionId, userSql, {
      includeTrace: true,
      includeExplain: true,
    });

    if (bundle.query.error) {
      return {
        bundle,
        verification: {
          passed: false,
          headline: `Query failed: ${bundle.query.error.title}`,
          checks: [
            {
              label: 'SQL executes cleanly in MySQL 8.4',
              passed: false,
              detail: bundle.query.error.rawMessage,
            },
          ],
        },
      };
    }

    let expectedResult: QueryResult | undefined;
    if (challenge.expectedQuery) {
      expectedResult = await this.executeOnTemplate(challenge.expectedQuery);
    }

    const verification = verifyChallengeResult(challenge, bundle, expectedResult);
    return { bundle, verification };
  }
}
