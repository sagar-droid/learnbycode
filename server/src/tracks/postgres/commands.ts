import { CommandReference } from '../../core/types';

export const postgresCommands: CommandReference[] = [
  {
    id: 'pg-select',
    name: 'SELECT & ILIKE',
    category: 'Querying',
    summary: 'Projects columns cleanly — and remember PostgreSQL LIKE is case-sensitive by default (use ILIKE!).',
    syntax: 'SELECT col1, col2\nFROM table_name\nWHERE email ILIKE \'%pattern%\';',
    example: `SELECT full_name, email FROM members WHERE email ILIKE '%northstar%';`,
    whyItWorks:
      'PostgreSQL compares text strictly by exact character case unless you use ILIKE (case-insensitive LIKE) or CITEXT.',
    touchedLayers: ['connection', 'parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: 'Double quotes mean column names, NOT strings',
        detail: 'Use single quotes (\'pro\') for text values; double quotes ("pro") look for a column named pro.',
      },
    ],
    postgresNote: 'In MySQL, default utf8mb4_0900_ai_ci makes = and LIKE case-insensitive automatically.',
  },
  {
    id: 'pg-types',
    name: 'Strict Typing & :: Casts',
    category: 'Filtering',
    summary: 'PostgreSQL refuses to silently coerce mismatched types like text = integer.',
    syntax: "WHERE invoice_code = '0042'\n-- or explicit cast:\nSELECT '42'::int, amount::numeric;",
    example: `SELECT id, invoice_code, amount FROM invoices WHERE invoice_code = '0042';`,
    whyItWorks:
      'Strict typing catches bugs immediately instead of silently matching strings to 0.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: 'Comparing TEXT to INT throws Error 42883',
        detail: 'Always quote string identifiers like \'0042\'.',
      },
    ],
    postgresNote: 'MySQL silently casts \'ORD-1001\' to 0 when compared against 0.',
  },
  {
    id: 'pg-string-agg',
    name: 'STRING_AGG',
    category: 'Aggregation',
    summary: 'Joins grouped row values into one comma-separated string.',
    syntax: "SELECT dept_id, STRING_AGG(full_name, ', ' ORDER BY full_name)\nFROM employees\nGROUP BY dept_id;",
    example: `SELECT workspace_id, STRING_AGG(full_name, ', ' ORDER BY full_name) AS team\nFROM members\nGROUP BY workspace_id;`,
    whyItWorks:
      'Combines multiple values per group without truncation limits like MySQL\'s default 1024-byte group_concat_max_len.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [],
    postgresNote: 'In MySQL, this is written GROUP_CONCAT(col ORDER BY col SEPARATOR \', \').',
  },
  {
    id: 'pg-filter',
    name: 'FILTER (WHERE ...)',
    category: 'Aggregation',
    summary: 'Cleaner, readable alternative to SUM(CASE WHEN ... THEN 1 ELSE 0 END).',
    syntax: "SELECT\n  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count\nFROM invoices;",
    example: `SELECT\n  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,\n  COUNT(*) FILTER (WHERE status = 'open') AS open_count\nFROM invoices;`,
    whyItWorks:
      'Each aggregate evaluates its own FILTER clause during a single table pass.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [],
    postgresNote: 'MySQL does not support FILTER (WHERE ...) yet — use SUM(CASE WHEN ...).',
  },
  {
    id: 'pg-arrays',
    name: 'TEXT[] Arrays & ANY()',
    category: 'Modern SQL',
    summary: 'Store and query real typed arrays directly inside a table column.',
    syntax: "WHERE 'sql' = ANY(tags)\n-- or containment (GIN-indexable!):\nWHERE tags @> ARRAY['billing'];",
    example: `SELECT full_name, tags FROM members WHERE 'billing' = ANY(tags);`,
    whyItWorks:
      'PostgreSQL has native array types and operators (@>, &&, ANY) that can even be accelerated with GIN indexes.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [],
    postgresNote: 'MySQL has no native TEXT[] array column type (it uses JSON arrays instead).',
  },
  {
    id: 'pg-jsonb',
    name: 'JSONB (->>, @>, ?)',
    category: 'Modern SQL',
    summary: 'Binary JSON storage supporting containment (@>) and fast GIN indexes.',
    syntax: "metadata ->> 'industry'       -- plain text\nmetadata @> '{\"sso\": true}'  -- containment (GIN!)\nmetadata ? 'industry'         -- key exists",
    example: `SELECT name, metadata ->> 'industry' AS industry\nFROM workspaces\nWHERE metadata @> '{"sso": true}'::jsonb;`,
    whyItWorks:
      'JSONB stores decomposed binary keys, making repeated key access and GIN index containment lookups dramatically faster than plain JSON text.',
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_btree'],
    gotchas: [],
    postgresNote: 'MySQL uses path strings like metadata ->> \'$.industry\' and virtual generated columns for JSON indexing.',
  },
  {
    id: 'pg-distinct-on',
    name: 'DISTINCT ON',
    category: 'Modern SQL',
    summary: 'Grab the first/latest full row per group in one clean query.',
    syntax: 'SELECT DISTINCT ON (workspace_id)\n  workspace_id, invoice_code, amount, issued_at\nFROM invoices\nORDER BY workspace_id, issued_at DESC;',
    example: `SELECT DISTINCT ON (workspace_id)\n  workspace_id, invoice_code, amount, issued_at\nFROM invoices\nORDER BY workspace_id, issued_at DESC;`,
    whyItWorks:
      'The leftmost ORDER BY columns must match DISTINCT ON; Postgres emits the very first row for each group.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [],
    postgresNote: 'MySQL has no DISTINCT ON — use a CTE with ROW_NUMBER() OVER (PARTITION BY ...).',
  },
  {
    id: 'pg-gin-index',
    name: 'GIN & B-Tree Indexes',
    category: 'Performance',
    summary: 'Use B-Tree for equality/ranges and GIN for JSONB @> and arrays!',
    syntax: 'CREATE INDEX idx_audit_action ON audit_logs (action);\nCREATE INDEX idx_audit_payload_gin ON audit_logs USING gin (payload);',
    example: `CREATE INDEX idx_audit_payload_gin ON audit_logs USING gin (payload);`,
    whyItWorks:
      'GIN (Generalized Inverted Index) indexes every individual key/value inside JSONB or array columns so @> avoids a full Seq Scan.',
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    gotchas: [],
    postgresNote: 'MySQL InnoDB uses B+Tree indexes (plus generated columns for JSON keys) instead of native GIN indexes.',
  },
];
