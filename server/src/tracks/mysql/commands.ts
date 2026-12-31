import { CommandReference } from '../../core/types';

export const mysqlCommands: CommandReference[] = [
  {
    id: 'select',
    name: 'SELECT',
    category: 'Querying',
    summary: 'Projects the final columns, expressions, and aliases returned to the client.',
    syntax: 'SELECT [DISTINCT] expr1 AS alias1, expr2\nFROM table_name\nWHERE condition\nORDER BY expr\nLIMIT n;',
    example: `SELECT order_code, total_amount, total_amount - discount_amount AS net_total\nFROM orders\nWHERE status = 'paid';`,
    whyItWorks:
      'Even though you write SELECT first, MySQL executes it almost LAST in logical order: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT/WINDOW → DISTINCT → ORDER BY → LIMIT. Only after rows are joined, filtered, and grouped does the Execution Engine evaluate SELECT expressions and attach column aliases.',
    touchedLayers: ['connection', 'parser', 'optimizer', 'executor', 'innodb_buffer'],
    gotchas: [
      {
        title: 'Aliases do not exist inside WHERE',
        detail: 'Writing WHERE net_total > 500 throws Error 1054 because WHERE runs before SELECT.',
        challengeId: 'exec-order-alias',
      },
      {
        title: 'SELECT * breaks Covering Indexes',
        detail: 'Fetching unnecessary columns forces InnoDB to do extra Clustered Index lookups (bookmark lookups) and wastes network/RAM.',
      },
    ],
    postgresNote: 'Core syntax is identical, though PostgreSQL strictly forbids SELECT aliases in GROUP BY and HAVING too (MySQL permits aliases there as an extension).',
  },
  {
    id: 'where',
    name: 'WHERE',
    category: 'Filtering',
    summary: 'Filters individual rows BEFORE grouping or column projection.',
    syntax: 'SELECT ...\nFROM table_name\nWHERE col = value AND (other_col > 10 OR flag = 1);',
    example: `SELECT id, order_code, total_amount\nFROM orders\nWHERE tenant_id = 1 AND (status = 'paid' OR status = 'shipped');`,
    whyItWorks:
      'The Cost-Based Optimizer pushes WHERE predicates as close to InnoDB as possible (index condition pushdown). If a predicate is "sargable" (plain column on one side, e.g. created_at >= ...), InnoDB seeks directly inside a B+Tree instead of reading every row in the table.',
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer', 'innodb_btree'],
    gotchas: [
      {
        title: 'AND binds tighter than OR',
        detail: 'Without parentheses, A AND B OR C parses as (A AND B) OR C — a notorious multi-tenant data leak bug!',
        challengeId: 'and-or-precedence',
      },
      {
        title: 'Wrapping indexed columns in functions kills indexes',
        detail: 'WHERE YEAR(created_at) = 2026 forces InnoDB to compute YEAR() on every row (Full Table Scan). Use a range instead!',
        challengeId: 'explain-non-sargable',
      },
    ],
    postgresNote: 'Nearly identical; PostgreSQL is stricter about implicit type casts (e.g. comparing text to integer fails loudly instead of silently coercing strings to 0).',
  },
  {
    id: 'null',
    name: 'NULL & Three-Valued Logic',
    category: 'Filtering',
    summary: 'Represents the absence of a value — NOT zero, NOT empty string "".',
    syntax: 'WHERE col IS NULL\nWHERE col IS NOT NULL\nWHERE col <=> other_col  -- MySQL null-safe equals\nSELECT COALESCE(col, \'fallback\');',
    example: `SELECT full_name, phone\nFROM customers\nWHERE phone IS NULL;`,
    whyItWorks:
      'SQL uses three-valued logic: TRUE, FALSE, and UNKNOWN. Any standard comparison (=, !=, <, >) involving NULL returns UNKNOWN, which WHERE treats as "drop this row". MySQL provides IS NULL and the spaceship operator (<=>) to safely test NULLs.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: '= NULL always returns 0 rows',
        detail: 'Even if every row is NULL, WHERE phone = NULL evaluates to UNKNOWN and filters out everything.',
        challengeId: 'null-equals-trap',
      },
      {
        title: 'Empty string "" and "NULL" text are real values',
        detail: 'IS NULL ignores "" and literal string \'NULL\'. COUNT(col) skips NULL but counts "".',
        challengeId: 'empty-vs-null',
      },
    ],
    postgresNote: 'PostgreSQL uses IS [NOT] DISTINCT FROM instead of MySQL\'s <=> null-safe equals operator.',
  },
  {
    id: 'between',
    name: 'BETWEEN & Dates',
    category: 'Filtering',
    summary: 'Checks inclusive ranges (a >= low AND a <= high) — dangerous on DATETIME!',
    syntax: 'WHERE col BETWEEN low AND high  -- inclusive on BOTH ends!\n-- Prefer half-open ranges for DATETIME:\nWHERE created_at >= \'2026-01-01\' AND created_at < \'2026-02-01\';',
    example: `SELECT id, order_code, created_at\nFROM orders\nWHERE created_at >= '2026-01-01' AND created_at < '2026-02-01';`,
    whyItWorks:
      'When you compare a DATETIME column to a date string like \'2026-01-31\', MySQL silently pads it to \'2026-01-31 00:00:00\'. Any row at 00:00:01 through 23:59:59 is strictly greater than midnight and gets silently dropped.',
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    gotchas: [
      {
        title: 'Missing the entire last day of the month',
        detail: 'BETWEEN \'2026-01-01\' AND \'2026-01-31\' drops 99.99% of Jan 31 orders!',
        challengeId: 'between-datetime-bug',
      },
    ],
    postgresNote: 'Same BETWEEN datetime trap exists in PostgreSQL too! Half-open intervals (>= start AND < next_start) are universally safer.',
  },
  {
    id: 'like',
    name: 'LIKE & Wildcards',
    category: 'Filtering',
    summary: 'Matches string patterns where % means any sequence and _ means any single char.',
    syntax: 'WHERE code LIKE \'100\\%\\_off\' ESCAPE \'\\\\\';',
    example: `SELECT code, description\nFROM promo_codes\nWHERE code LIKE '%\\%%' ESCAPE '\\\\';`,
    whyItWorks:
      'Leading wildcards (LIKE \'%abc\') prevent InnoDB from walking the B+Tree alphabetically because the prefix is unknown, forcing a full scan. Trailing wildcards (LIKE \'abc%\') can still perform a fast range seek. Collation determines case sensitivity (utf8mb4_0900_ai_ci is case- and accent-insensitive).',
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    gotchas: [
      {
        title: 'Unescaped % and _ match decoys',
        detail: 'Searching LIKE \'%100%_off%\' matches \'1000XOFF\' and \'100A_off\' too!',
        challengeId: 'like-escape-wildcards',
      },
      {
        title: 'Case-insensitive equality surprises',
        detail: 'Under MySQL\'s default utf8mb4_0900_ai_ci collation, \'alice@x.com\' = \'ALICE@X.COM\' is TRUE!',
        challengeId: 'collation-case-sensitivity',
      },
    ],
    postgresNote: 'PostgreSQL LIKE is case-sensitive by default; use ILIKE for case-insensitive matching.',
  },
  {
    id: 'group-by',
    name: 'GROUP BY',
    category: 'Aggregation',
    summary: 'Collapses rows sharing the same key values into summary buckets.',
    syntax: 'SELECT col, COUNT(*), SUM(amount)\nFROM table_name\nGROUP BY col;',
    example: `SELECT status, COUNT(*) AS order_count, SUM(total_amount) AS gross_revenue\nFROM orders\nGROUP BY status;`,
    whyItWorks:
      'After WHERE filters individual rows, MySQL buckets remaining rows by the GROUP BY keys (using an index scan if ordered by the keys, or an internal temporary table otherwise). Each bucket then emits exactly one row.',
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer'],
    gotchas: [
      {
        title: 'ONLY_FULL_GROUP_BY rejects ambiguous columns',
        detail: 'Selecting a column not in GROUP BY and not wrapped in an aggregate throws Error 1055 in MySQL 8.4.',
        challengeId: 'only-full-group-by',
      },
      {
        title: 'AVG() and COUNT(col) ignore NULLs',
        detail: 'AVG(rating) divides only by rated items, not total products!',
        challengeId: 'count-avg-null-skew',
      },
    ],
    postgresNote: 'Both MySQL 8.4 and PostgreSQL enforce strict functional dependency rules similar to ONLY_FULL_GROUP_BY.',
  },
  {
    id: 'having',
    name: 'HAVING',
    category: 'Aggregation',
    summary: 'Filters whole summary buckets AFTER GROUP BY and aggregate calculation.',
    syntax: 'SELECT customer_id, SUM(total_amount) AS spent\nFROM orders\nWHERE status = \'paid\'\nGROUP BY customer_id\nHAVING SUM(total_amount) >= 1000;',
    example: `SELECT customer_id, COUNT(*) AS paid_orders, SUM(total_amount) AS total_spent\nFROM orders\nWHERE status = 'paid'\nGROUP BY customer_id\nHAVING COUNT(*) >= 2;`,
    whyItWorks:
      'WHERE runs row-by-row before buckets exist; HAVING runs group-by-group after aggregates like SUM() and COUNT() are computed. Always put individual row filters in WHERE so InnoDB discards rows early.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: 'Putting SUM() inside WHERE fails with Error 1111',
        detail: 'Rows aren\'t grouped yet when WHERE runs.',
        challengeId: 'where-vs-having',
      },
    ],
    postgresNote: 'PostgreSQL strictly forbids referencing SELECT aliases inside HAVING (MySQL allows it as an extension).',
  },
  {
    id: 'join',
    name: 'INNER & LEFT JOIN',
    category: 'Joins',
    summary: 'Combines rows across related tables by matching ON conditions.',
    syntax: 'SELECT c.full_name, o.order_code\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id AND o.status = \'paid\';',
    example: `SELECT c.full_name, COUNT(o.id) AS paid_orders\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'\nGROUP BY c.id, c.full_name;`,
    whyItWorks:
      'MySQL 8.4 primarily uses Nested-Loop Joins (walking each outer row and probing the inner table\'s index) or Block/Hash Joins when no index exists. For LEFT JOIN, unmatched left rows are preserved with NULLs filled in for every right-table column.',
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer', 'innodb_btree'],
    gotchas: [
      {
        title: 'Right-table filter in WHERE breaks LEFT JOIN',
        detail: 'WHERE o.status = \'paid\' throws away the NULL-padded unmatched rows, silently turning LEFT JOIN into INNER JOIN!',
        challengeId: 'left-join-where-trap',
      },
      {
        title: 'Multi-table JOIN Fan-Out inflates SUM/COUNT',
        detail: 'Joining two separate 1:N tables at once multiplies rows (N × M). Pre-aggregate in CTEs first!',
        challengeId: 'join-fanout-inflation',
      },
    ],
    postgresNote: 'PostgreSQL also supports FULL OUTER JOIN natively, whereas MySQL emulates FULL OUTER JOIN via LEFT JOIN UNION RIGHT JOIN.',
  },
  {
    id: 'not-in-exists',
    name: 'NOT IN vs NOT EXISTS',
    category: 'Joins',
    summary: 'Find rows in table A that have no matching row in table B (anti-join).',
    syntax: 'SELECT d.*\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e WHERE e.dept_id = d.id\n);',
    example: `SELECT d.id, d.name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e WHERE e.dept_id = d.id\n);`,
    whyItWorks:
      'x NOT IN (1, 2, NULL) expands to x != 1 AND x != 2 AND x != NULL. Because x != NULL is UNKNOWN, the entire expression becomes UNKNOWN for every single row — returning an empty set! NOT EXISTS and LEFT JOIN ... WHERE right.id IS NULL are immune to NULLs.',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: 'The NOT IN + NULL black hole',
        detail: 'One single NULL row in the subquery wipes out the entire result set silently.',
        challengeId: 'not-in-null-trap',
      },
    ],
    postgresNote: 'Same SQL three-valued logic trap exists identically in PostgreSQL, Oracle, and SQL Server.',
  },
  {
    id: 'cte',
    name: 'WITH (CTEs) & Recursive CTEs',
    category: 'Modern SQL',
    summary: 'Creates readable, modular temporary result sets — including hierarchical tree walks.',
    syntax: 'WITH cte_name AS (\n  SELECT ...\n)\nSELECT * FROM cte_name;',
    example: `WITH RECURSIVE tree AS (\n  SELECT id, name, parent_id, CAST(name AS CHAR(255)) AS path\n  FROM categories WHERE parent_id IS NULL\n  UNION ALL\n  SELECT c.id, c.name, c.parent_id, CONCAT(t.path, ' > ', c.name)\n  FROM categories c JOIN tree t ON c.parent_id = t.id\n)\nSELECT id, path FROM tree;`,
    whyItWorks:
      'MySQL 8.0+ can merge (inline) simple CTEs into the main query plan, or materialize them when referenced multiple times. Recursive CTEs repeatedly run the recursive member until zero new rows are produced (guarded by cte_max_recursion_depth).',
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer'],
    gotchas: [
      {
        title: 'Use CTEs to filter Window Functions',
        detail: 'Because WHERE runs before window functions, wrap ROW_NUMBER() in a CTE and filter in the outer SELECT.',
        challengeId: 'filter-window-cte',
      },
    ],
    postgresNote: 'PostgreSQL 12+ also defaults to inlining non-recursive CTEs and offers MATERIALIZED / NOT MATERIALIZED hints.',
  },
  {
    id: 'window',
    name: 'Window Functions (OVER)',
    category: 'Modern SQL',
    summary: 'Performs aggregations, rankings, or running totals WITHOUT collapsing rows.',
    syntax: 'SELECT name, salary,\n  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk\nFROM employees;',
    example: `SELECT id, created_at, total_amount,\n  SUM(total_amount) OVER (\n    ORDER BY created_at, id\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n  ) AS running_total\nFROM orders\nWHERE status = 'paid';`,
    whyItWorks:
      'Window functions execute after GROUP BY and HAVING but before ORDER BY and LIMIT. Each row retains its identity while peeking across its defined partition and frame (ROWS vs RANGE).',
    touchedLayers: ['parser', 'optimizer', 'executor'],
    gotchas: [
      {
        title: 'Default frame is RANGE, not ROWS!',
        detail: 'With ORDER BY alone, tied timestamps are summed together in one jump. Specify ROWS BETWEEN ... for row-by-row running totals.',
        challengeId: 'window-rows-vs-range',
      },
      {
        title: 'ROW_NUMBER vs RANK vs DENSE_RANK',
        detail: 'On tied values, ROW_NUMBER gives unique numbers (1,2,3), RANK skips (1,1,3), DENSE_RANK does not skip (1,1,2).',
        challengeId: 'window-ranking-ties',
      },
    ],
    postgresNote: 'Nearly identical standard SQL syntax; PostgreSQL also supports EXCLUDE clauses and custom frame options.',
  },
  {
    id: 'json',
    name: 'JSON Operators (-> and ->>)',
    category: 'Modern SQL',
    summary: 'Extracts structured fields stored inside MySQL native JSON columns.',
    syntax: "col -> '$.path'   -- returns JSON value (strings stay quoted!)\ncol ->> '$.path'  -- unquotes to plain SQL string",
    example: `SELECT full_name, preferences ->> '$.tier' AS tier\nFROM customers\nWHERE preferences ->> '$.tier' = 'pro';`,
    whyItWorks:
      'MySQL stores JSON in an optimized binary format inside InnoDB (not raw text), enabling fast key lookup. The single arrow (->) preserves JSON quoting ("pro"), whereas double arrow (->>) unquotes it to plain text (pro).',
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    gotchas: [
      {
        title: 'Comparing JSON -> output directly to strings',
        detail: 'preferences -> \'$.tier\' returns \'"pro"\' with literal double quotes (MySQL 8 may coerce differently depending on collation). Always use ->> for plain comparisons!',
        challengeId: 'json-arrow-trap',
      },
    ],
    postgresNote: 'PostgreSQL uses JSONB with GIN indexing and identical -> / ->> semantics for keys (using ->\'key\' instead of \'$.key\').',
  },
  {
    id: 'explain',
    name: 'EXPLAIN & Query Plans',
    category: 'Performance',
    summary: 'Reveals the exact execution plan the MySQL Cost-Based Optimizer selected.',
    syntax: 'EXPLAIN SELECT ...;\nEXPLAIN FORMAT=JSON SELECT ...;\nEXPLAIN FORMAT=TREE SELECT ...;\nEXPLAIN ANALYZE SELECT ...;',
    example: `EXPLAIN SELECT * FROM activity_log WHERE event_type = 'purchase';`,
    whyItWorks:
      'The Optimizer weighs page I/O estimates, table statistics (mysql.innodb_index_stats), and selectivity to choose access paths: const / eq_ref (best) → ref → range → index → ALL (worst: Full Table Scan).',
    touchedLayers: ['parser', 'optimizer'],
    gotchas: [
      {
        title: 'Watch for type = ALL, Using filesort, Using temporary',
        detail: 'These three signals indicate full scans, extra sort passes, or internal temp tables.',
        challengeId: 'explain-full-scan',
      },
    ],
    postgresNote: 'PostgreSQL uses EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) and shows actual heap buffer hits/reads.',
  },
  {
    id: 'index',
    name: 'CREATE INDEX (B+Tree)',
    category: 'Performance',
    summary: 'Builds a sorted InnoDB secondary B+Tree index for fast lookups, ranges, and sorting.',
    syntax: 'CREATE INDEX idx_name ON table_name (col1, col2, col3);',
    example: `CREATE INDEX idx_activity_event_created\nON activity_log (event_type, created_at);`,
    whyItWorks:
      'InnoDB organizes indexes as balanced B+Trees mapped to 16 KB pages. Secondary index leaf nodes store (indexed_columns, primary_key). A composite index (a, b, c) is sorted by a first, then b within identical a, then c within identical (a, b).',
    touchedLayers: ['parser', 'executor', 'innodb_btree', 'innodb_logs'],
    gotchas: [
      {
        title: 'Leftmost Prefix Rule & ESR ordering',
        detail: 'An index (a, b) speeds up WHERE a = ... and WHERE a = ... AND b = ..., NOT WHERE b = ... alone! Put Equality columns first, Sort/Range columns after.',
        challengeId: 'explain-composite-prefix',
      },
    ],
    postgresNote: 'PostgreSQL indexes point to physical heap tuple IDs (ctid) rather than the primary key, and also supports GIN, GiST, BRIN, and partial indexes.',
  },
  {
    id: 'insert',
    name: 'INSERT / UPDATE / DELETE',
    category: 'DML & DDL',
    summary: 'Modifies rows safely inside InnoDB with ACID durability via Undo & Redo logs.',
    syntax: 'INSERT INTO tbl (col1, col2) VALUES (v1, v2)\nON DUPLICATE KEY UPDATE col2 = new.col2;\n\nUPDATE tbl SET col = val WHERE id = 1;',
    example: `UPDATE promo_codes SET is_active = 1 WHERE code = 'SAVE10';`,
    whyItWorks:
      'Every InnoDB write records the OLD row version in the Undo Log (for ROLLBACK and MVCC snapshot readers), writes changes to pages in the Buffer Pool, and appends changes to the Redo Log (Write-Ahead Logging) before COMMIT returns for crash safety.',
    touchedLayers: ['connection', 'parser', 'optimizer', 'executor', 'innodb_buffer', 'innodb_btree', 'innodb_logs'],
    gotchas: [
      {
        title: 'Never run UPDATE/DELETE without checking WHERE first',
        detail: 'Test your WHERE clause as a SELECT first so you confirm the exact rows affected before mutating data.',
      },
    ],
    postgresNote: 'PostgreSQL uses INSERT ... ON CONFLICT (...) DO UPDATE SET ... instead of ON DUPLICATE KEY UPDATE.',
  },
];
