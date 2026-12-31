import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import { config } from '../../config';

function generateActivityLogRows(count = 600): [number, string, string, number, string][] {
  const events = ['page_view', 'add_to_cart', 'checkout_start', 'purchase', 'refund', 'login'];
  const statuses = ['ok', 'ok', 'ok', 'ok', 'retry', 'failed'];
  const rows: [number, string, string, number, string][] = [];

  // Deterministic pseudo-random generator so every user sees identical data
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < count; i++) {
    const customerId = 1 + Math.floor(rand() * 10);
    const eventType = events[Math.floor(rand() * events.length)];
    const status = statuses[Math.floor(rand() * statuses.length)];
    const amount = eventType === 'purchase' || eventType === 'refund'
      ? Number((25 + rand() * 900).toFixed(2))
      : 0;
    // Spread dates across 2024, 2025, and Jan-Feb 2026
    const year = i % 10 === 0 ? 2026 : i % 3 === 0 ? 2025 : 2024;
    const month = year === 2026 ? 1 + (i % 2) : 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);
    const hour = Math.floor(rand() * 24);
    const min = Math.floor(rand() * 60);
    const pad = (n: number) => String(n).padStart(2, '0');
    const createdAt = `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(min)}:00`;
    rows.push([customerId, eventType, status, amount, createdAt]);
  }
  return rows;
}

export async function seedTemplateDatabase(): Promise<void> {
  const conn = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    multipleStatements: true,
  });

  try {
    const db = config.mysql.templateDb;
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;`
    );
    await conn.query(`USE \`${db}\`;`);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await conn.query(schemaSql);

    // Seed 600 activity_log rows deterministically for EXPLAIN & index labs
    const rows = generateActivityLogRows(600);
    await conn.query(
      'INSERT INTO activity_log (customer_id, event_type, status, amount, created_at) VALUES ?',
      [rows]
    );
  } finally {
    await conn.end();
  }
}

export async function cloneTemplateToSandbox(
  pool: mysql.Pool,
  sandboxDb: string
): Promise<void> {
  const tpl = config.mysql.templateDb;
  const conn = await pool.getConnection();
  try {
    await conn.query(`DROP DATABASE IF EXISTS \`${sandboxDb}\`;`);
    await conn.query(
      `CREATE DATABASE \`${sandboxDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;`
    );

    const [tableRows] = await conn.query<mysql.RowDataPacket[]>(
      `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'`,
      [tpl]
    );

    await conn.query('SET FOREIGN_KEY_CHECKS = 0;');
    for (const r of tableRows) {
      const table = r.TABLE_NAME as string;
      const [createRows] = await conn.query<mysql.RowDataPacket[]>(
        `SHOW CREATE TABLE \`${tpl}\`.\`${table}\``
      );
      const createSql = createRows[0]['Create Table'] as string;
      // Rewrite references inside CREATE TABLE to target sandboxDb so FKs stay sandbox-local
      await conn.query(`USE \`${sandboxDb}\`;`);
      await conn.query(createSql);
      await conn.query(
        `INSERT INTO \`${sandboxDb}\`.\`${table}\` SELECT * FROM \`${tpl}\`.\`${table}\`;`
      );
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1;');
  } finally {
    conn.release();
  }
}
