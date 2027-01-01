import fs from 'fs';
import path from 'path';
import { Client, Pool } from 'pg';
import { config } from '../../config';

export const AUDIT_LOG_ROW_COUNT = 2000;

function generateAuditLogRows(count = AUDIT_LOG_ROW_COUNT): {
  workspace_id: number;
  action: string;
  severity: string;
  payload: string;
  created_at: string;
}[] {
  const actions = ['login', 'query_run', 'export_csv', 'api_error', 'role_change', 'webhook_fail'];
  const severities = ['info', 'info', 'info', 'warn', 'error'];
  const sources = ['web', 'api', 'cli', 'cron'];
  const rows = [];

  let seed = 987654321;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < count; i++) {
    const workspace_id = 1 + Math.floor(rand() * 6);
    const action = actions[Math.floor(rand() * actions.length)];
    const severity = severities[Math.floor(rand() * severities.length)];
    const source = sources[Math.floor(rand() * sources.length)];
    const status = action === 'api_error' && severity === 'error' ? 500 : 200;
    const year = i % 10 === 0 ? 2026 : i % 3 === 0 ? 2025 : 2024;
    const month = year === 2026 ? 1 + (i % 2) : 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);
    const hour = Math.floor(rand() * 24);
    const min = Math.floor(rand() * 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    const created_at = `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(min)}:00+00`;
    rows.push({
      workspace_id,
      action,
      severity,
      payload: JSON.stringify({ source, status, retry: i % 7 === 0 }),
      created_at,
    });
  }
  return rows;
}

export async function seedPostgresTemplateDatabase(): Promise<void> {
  const adminClient = new Client({
    host: config.postgres.host,
    port: config.postgres.port,
    user: config.postgres.user,
    password: config.postgres.password,
    database: 'postgres',
  });

  await adminClient.connect();
  try {
    const db = config.postgres.templateDb;
    const exists = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [db]);
    if (exists.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${db}";`);
    }
  } finally {
    await adminClient.end();
  }

  const tplClient = new Client({
    host: config.postgres.host,
    port: config.postgres.port,
    user: config.postgres.user,
    password: config.postgres.password,
    database: config.postgres.templateDb,
  });

  await tplClient.connect();
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await tplClient.query(schemaSql);

    // Insert audit_logs rows deterministically in batches
    await tplClient.query('TRUNCATE TABLE audit_logs RESTART IDENTITY;');
    const rows = generateAuditLogRows(AUDIT_LOG_ROW_COUNT);
    const values: unknown[] = [];
    const placeholders = rows.map((r, i) => {
      const base = i * 5;
      values.push(r.workspace_id, r.action, r.severity, r.payload, r.created_at);
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}::jsonb, $${base + 5}::timestamptz)`;
    });
    await tplClient.query(
      `INSERT INTO audit_logs (workspace_id, action, severity, payload, created_at) VALUES ${placeholders.join(',')};`,
      values
    );
    await tplClient.query('ANALYZE;');
  } finally {
    await tplClient.end();
  }
}

export async function clonePostgresTemplateToSandbox(
  adminPool: Pool,
  sandboxDb: string
): Promise<void> {
  // Drop any existing sessions on sandboxDb before recreating
  await adminPool.query(
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()`,
    [sandboxDb]
  );
  await adminPool.query(`DROP DATABASE IF EXISTS "${sandboxDb}";`);
  await adminPool.query(`CREATE DATABASE "${sandboxDb}";`);

  // Recreate schema + data cleanly using template schema.sql + COPY-like INSERT from tpl
  const sbClient = new Client({
    host: config.postgres.host,
    port: config.postgres.port,
    user: config.postgres.user,
    password: config.postgres.password,
    database: sandboxDb,
  });
  await sbClient.connect();
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await sbClient.query(schemaSql);

    const rows = generateAuditLogRows(AUDIT_LOG_ROW_COUNT);
    const values: unknown[] = [];
    const placeholders = rows.map((r, i) => {
      const base = i * 5;
      values.push(r.workspace_id, r.action, r.severity, r.payload, r.created_at);
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}::jsonb, $${base + 5}::timestamptz)`;
    });
    await sbClient.query(
      `INSERT INTO audit_logs (workspace_id, action, severity, payload, created_at) VALUES ${placeholders.join(',')};`,
      values
    );
    await sbClient.query('ANALYZE;');
  } finally {
    await sbClient.end();
  }
}
