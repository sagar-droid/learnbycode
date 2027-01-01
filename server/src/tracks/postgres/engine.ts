import { Client, Pool } from 'pg';
import {
  Challenge,
  ColumnInfo,
  ExecutionBundle,
  IndexInfo,
  QueryEngine,
  QueryResult,
  TablePreview,
  TableSchema,
  VerificationResult,
} from '../../core/types';
import { config } from '../../config';
import { AUDIT_LOG_ROW_COUNT, clonePostgresTemplateToSandbox, seedPostgresTemplateDatabase } from './seed';
import { diagnosePostgresError } from './errorCoach';
import { runPostgresExplain } from './explain';
import { tracePostgresSelect } from './tracer';
import { verifyChallengeResult } from '../mysql/verifier';

const TABLE_DESCRIPTIONS: Record<string, string> = {
  workspaces: 'SaaS organizations with JSONB metadata and plan tiers.',
  members: 'Users with mixed email casing (for ILIKE), TEXT[] tags, and NULL phones.',
  subscriptions: 'Active and trialing billing plans.',
  invoices: 'Billing history with multiple invoices per workspace (for DISTINCT ON).',
  events: 'Product telemetry with native JSONB payloads.',
  departments: 'Includes empty department Security (for NOT IN vs NOT EXISTS).',
  employees: 'Includes salary ties and a contractor with NULL dept_id.',
  audit_logs: '2,000 unindexed rows with JSONB payloads for B-Tree & GIN index labs.',
};

const BLOCKED_PATTERNS: { regex: RegExp; reason: string }[] = [
  { regex: /\b(DROP\s+DATABASE|CREATE\s+DATABASE|ALTER\s+DATABASE)\b/i, reason: 'Database-level DDL is disabled inside the sandbox. Use Reset practice database instead.' },
  { regex: /\b(CREATE\s+ROLE|CREATE\s+USER|ALTER\s+ROLE|DROP\s+ROLE|GRANT|REVOKE)\b/i, reason: 'Role and privilege commands are disabled inside the sandbox.' },
  { regex: /\b(COPY\s+.*\s+(?:FROM|TO)\s+PROGRAM|PG_READ_FILE|PG_LS_DIR|PG_SLEEP)\b/i, reason: 'System/filesystem/sleep functions are blocked inside the sandbox.' },
  { regex: /\blbc_(workgrid_tpl|pg_sb_)/i, reason: 'Direct access to other sandbox databases is blocked.' },
];

function sanitizeSessionId(sessionId: string): string {
  const safe = (sessionId || 'default').replace(/[^a-zA-Z0-9]/g, '').slice(0, 20).toLowerCase();
  return `${config.postgres.sandboxPrefix}${safe || 'default'}`;
}

function classifyStatement(sql: string): QueryResult['statementType'] {
  const clean = sql.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  const first = clean.split(/\s+/)[0]?.toUpperCase() || '';
  if (first === 'SELECT' || first === 'WITH' || first === 'TABLE') return 'SELECT';
  if (first === 'EXPLAIN') return 'EXPLAIN';
  if (first === 'SHOW') return 'SHOW';
  if (first === 'INSERT') return 'INSERT';
  if (first === 'UPDATE') return 'UPDATE';
  if (first === 'DELETE') return 'DELETE';
  if (['CREATE', 'ALTER', 'DROP', 'TRUNCATE', 'ANALYZE'].includes(first)) return 'DDL';
  return 'OTHER';
}

function formatPgVal(v: unknown): unknown {
  if (v instanceof Date) return v.toISOString().replace('T', ' ').slice(0, 19);
  return v;
}

export class PostgresQueryEngine implements QueryEngine {
  private adminPool: Pool;
  private initializedSandboxes = new Set<string>();

  constructor() {
    this.adminPool = new Pool({
      host: config.postgres.host,
      port: config.postgres.port,
      user: config.postgres.user,
      password: config.postgres.password,
      database: 'postgres',
      max: 8,
    });
  }

  private createClient(database: string): Client {
    return new Client({
      host: config.postgres.host,
      port: config.postgres.port,
      user: config.postgres.user,
      password: config.postgres.password,
      database,
    });
  }

  async initTemplate(): Promise<void> {
    const exists = await this.adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      config.postgres.templateDb,
    ]);
    if (exists.rowCount === 0) {
      await seedPostgresTemplateDatabase();
      return;
    }
    const client = this.createClient(config.postgres.templateDb);
    await client.connect();
    try {
      const cnt = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public'`
      );
      if (Number(cnt.rows[0]?.cnt || 0) < 7) {
        await client.end();
        await seedPostgresTemplateDatabase();
        return;
      }
      const auditCnt = await client.query(`SELECT COUNT(*)::int AS cnt FROM audit_logs`);
      if (Number(auditCnt.rows[0]?.cnt || 0) !== AUDIT_LOG_ROW_COUNT) {
        await client.end();
        await seedPostgresTemplateDatabase();
        return;
      }
    } finally {
      try {
        await client.end();
      } catch {
        // already closed
      }
    }
  }

  async ensureSandbox(sessionId: string): Promise<string> {
    const dbName = sanitizeSessionId(sessionId);
    if (this.initializedSandboxes.has(dbName)) return dbName;

    const exists = await this.adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      dbName,
    ]);
    if (exists.rowCount === 0) {
      await clonePostgresTemplateToSandbox(this.adminPool, dbName);
    }
    this.initializedSandboxes.add(dbName);
    return dbName;
  }

  async resetSandbox(sessionId: string): Promise<string> {
    const dbName = sanitizeSessionId(sessionId);
    await clonePostgresTemplateToSandbox(this.adminPool, dbName);
    this.initializedSandboxes.add(dbName);
    return dbName;
  }

  async getSchema(sessionId: string): Promise<TableSchema[]> {
    const dbName = await this.ensureSandbox(sessionId);
    const client = this.createClient(dbName);
    await client.connect();
    try {
      const tblRes = await client.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`
      );
      const colRes = await client.query(
        `SELECT table_name, column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
         WHERE table_schema = 'public'
         ORDER BY table_name, ordinal_position`
      );
      const pkRes = await client.query(
        `SELECT tc.table_name, kcu.column_name
         FROM information_schema.table_constraints tc
         JOIN information_schema.key_column_usage kcu
           ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
         WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = 'public'`
      );
      const pkSet = new Set(pkRes.rows.map((r) => `${r.table_name}.${r.column_name}`));

      const fkRes = await client.query(
        `SELECT tc.table_name, kcu.column_name, ccu.table_name AS ref_table, ccu.column_name AS ref_col
         FROM information_schema.table_constraints tc
         JOIN information_schema.key_column_usage kcu
           ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
         JOIN information_schema.constraint_column_usage ccu
           ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
         WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`
      );
      const fkMap = new Map<string, { table: string; column: string }>();
      for (const fk of fkRes.rows) {
        fkMap.set(`${fk.table_name}.${fk.column_name}`, {
          table: fk.ref_table,
          column: fk.ref_col,
        });
      }

      const idxRes = await client.query(
        `SELECT tablename, indexname, indexdef FROM pg_indexes WHERE schemaname = 'public' ORDER BY tablename, indexname`
      );

      const schema: TableSchema[] = [];
      for (const t of tblRes.rows) {
        const name = t.table_name as string;
        const cntRes = await client.query(`SELECT COUNT(*)::int AS cnt FROM "${name}"`);
        const columns: ColumnInfo[] = colRes.rows
          .filter((c) => c.table_name === name)
          .map((c) => ({
            name: c.column_name,
            type: c.data_type,
            nullable: c.is_nullable === 'YES',
            key: pkSet.has(`${name}.${c.column_name}`) ? 'PRI' : '',
            defaultValue: c.column_default,
            extra: '',
            references: fkMap.get(`${name}.${c.column_name}`),
          }));

        const indexes: IndexInfo[] = idxRes.rows
          .filter((ix) => ix.tablename === name)
          .map((ix) => ({
            name: ix.indexname,
            unique: String(ix.indexdef).includes('UNIQUE INDEX'),
            columns: [],
            type: String(ix.indexdef).includes('USING gin') ? 'GIN' : 'BTREE',
          }));

        schema.push({
          name,
          rowCount: Number(cntRes.rows[0]?.cnt || 0),
          engine: 'PostgreSQL 17',
          description: TABLE_DESCRIPTIONS[name],
          columns,
          indexes,
        });
      }
      return schema;
    } finally {
      await client.end();
    }
  }

  async previewTable(sessionId: string, tableName: string, limit = 12): Promise<TablePreview> {
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) throw new Error('Invalid table name');
    const dbName = await this.ensureSandbox(sessionId);
    const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 50);
    const client = this.createClient(dbName);
    await client.connect();
    try {
      const exists = await client.query(
        `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1`,
        [tableName]
      );
      if (exists.rowCount === 0) throw new Error(`Table "${tableName}" not found`);

      const cntRes = await client.query(`SELECT COUNT(*)::int AS cnt FROM "${tableName}"`);
      const res = await client.query(`SELECT * FROM "${tableName}" LIMIT $1`, [safeLimit]);
      const columns = res.fields.map((f) => f.name);
      const rows = res.rows.map((r) => {
        const obj: Record<string, unknown> = {};
        for (const c of columns) obj[c] = formatPgVal(r[c]);
        return obj;
      });
      return {
        table: tableName,
        columns,
        rows,
        totalRows: Number(cntRes.rows[0]?.cnt || 0),
      };
    } finally {
      await client.end();
    }
  }

  private validateSql(sql: string): string | null {
    const trimmed = sql.trim();
    if (!trimmed) return 'Please enter a SQL query.';
    if (trimmed.length > config.limits.maxSqlLength) return 'Query too long.';
    for (const rule of BLOCKED_PATTERNS) {
      if (rule.regex.test(trimmed)) return rule.reason;
    }
    return null;
  }

  private async runOnDb(
    dbName: string,
    sql: string,
    options?: { includeTrace?: boolean; includeExplain?: boolean }
  ): Promise<ExecutionBundle> {
    const trimmed = sql.trim().replace(/;+\s*$/, '');
    const statementType = classifyStatement(trimmed);
    const touchedLayers: ('connection' | 'parser' | 'optimizer' | 'executor' | 'innodb_buffer' | 'innodb_btree' | 'innodb_logs')[] =
      ['connection', 'parser', 'optimizer', 'executor', 'innodb_buffer', 'innodb_btree'];

    const vErr = this.validateSql(trimmed);
    if (vErr) {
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
            rawMessage: vErr,
            title: 'Blocked by sandbox policy',
            explanation: vErr,
            howToFix: ['Stay within your isolated WorkGrid sandbox tables.'],
          },
        },
      };
    }

    const client = this.createClient(dbName);
    await client.connect();
    try {
      await client.query(`SET statement_timeout = ${config.limits.queryTimeoutMs};`);
      const start = performance.now();
      const res = await client.query(trimmed);
      const durationMs = Number((performance.now() - start).toFixed(2));

      const columns = res.fields ? res.fields.map((f) => f.name) : [];
      const totalRows = res.rows ? res.rows.length : 0;
      const truncated = totalRows > config.limits.maxRowsReturned;
      const rows = (res.rows || []).slice(0, config.limits.maxRowsReturned).map((r) => {
        const obj: Record<string, unknown> = {};
        for (const c of columns) obj[c] = formatPgVal(r[c]);
        return obj;
      });

      const query: QueryResult = {
        sql: trimmed,
        statementType,
        columns,
        rows,
        rowCount: rows.length,
        totalRows,
        truncated,
        affectedRows: res.rowCount ?? undefined,
        durationMs,
        warnings: [],
      };

      let trace = undefined;
      if (options?.includeTrace !== false && statementType === 'SELECT') {
        trace = await tracePostgresSelect(client, trimmed);
      }

      let explain = undefined;
      if (options?.includeExplain !== false && ['SELECT', 'EXPLAIN', 'UPDATE', 'DELETE'].includes(statementType)) {
        explain = await runPostgresExplain(client, trimmed);
      }

      return { query, trace, explain, touchedLayers };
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
          error: diagnosePostgresError(err),
        },
      };
    } finally {
      await client.end();
    }
  }

  async execute(
    sessionId: string,
    sql: string,
    options?: { includeTrace?: boolean; includeExplain?: boolean }
  ): Promise<ExecutionBundle> {
    const dbName = await this.ensureSandbox(sessionId);
    return this.runOnDb(dbName, sql, options);
  }

  async executeOnTemplate(sql: string): Promise<QueryResult> {
    const bundle = await this.runOnDb(config.postgres.templateDb, sql, {
      includeTrace: false,
      includeExplain: false,
    });
    return bundle.query;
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
              label: 'SQL executes cleanly in PostgreSQL 17',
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
    const verification = verifyChallengeResult(challenge, bundle, expectedResult, 'PostgreSQL 17');
    return { bundle, verification };
  }
}
