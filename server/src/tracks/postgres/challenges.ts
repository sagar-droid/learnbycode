import { Challenge } from '../../core/types';

export const postgresChallenges: Challenge[] = [
  // =========================================================================
  // MODULE 0: Start Here — Postgres Basics
  // =========================================================================
  {
    id: 'pg-basics-select-all',
    number: 1,
    module: '0. Start Here — Postgres Basics',
    moduleOrder: 0,
    title: 'Explore Workspaces (SELECT *)',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Your first query on real PostgreSQL 17.',
    prompt:
      'Switch the query to show every row from `members` instead of `workspaces`. Watch the table update live as you type!',
    realWorldImpact: 'Every database exploration begins by inspecting what columns and rows live inside a table.',
    starterSql: `SELECT * FROM workspaces;`,
    syntaxBlocks: [
      {
        heading: 'Selecting all rows',
        description: 'SELECT * returns every column from the chosen table.',
        label: 'PostgreSQL syntax',
        code: `SELECT *\nFROM table_name;`,
      },
    ],
    context: {
      background:
        'Every database query starts by choosing a table and deciding which columns to read. Before you filter, join, or aggregate anything, you normally peek at a table with `SELECT *` to see its real column names and sample values.',
      syntaxBreakdown: [
        { token: 'SELECT *', meaning: '`SELECT` asks PostgreSQL to return data; `*` is shorthand for "all columns" in the table.' },
        { token: 'FROM members', meaning: 'Chooses which table to read rows from (`members` in our `WorkGrid` database).' },
        { token: ';', meaning: 'Marks the end of the SQL statement. Optional in single queries, required when chaining multiple statements.' },
      ],
      whenToUse: [
        'Use `SELECT *` while exploring a new table or debugging inside a sandbox.',
        'In production apps, list explicit columns (`SELECT id, email`) so adding large columns later does not slow down queries.',
      ],
      whyThisWay:
        'SQL is **declarative** — you describe *what* table and columns you want, not *how* to loop over disk blocks. PostgreSQL\'s planner chooses the fastest way to fetch those rows for you.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL: SHOW TABLES;\n-- Postgres: SELECT table_name FROM information_schema.tables;`,
        text: '`SELECT * FROM table_name;` works identically in both! The biggest early surprise in Postgres is table metadata: instead of `SHOW TABLES` or `DESC table`, Postgres uses `\\dt` / `\\d` in `psql` or queries `information_schema`.',
      },
    },
    solutionSql: `SELECT * FROM members;`,
    practice: [
      {
        id: 'pg-basics-select-all-p1',
        title: 'Pick Specific Columns',
        difficulty: 'Warm-up',
        prompt: 'Instead of `*`, return only `name`, `plan`, and `region` from `workspaces` (sorted by `id`).',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT name, plan, region FROM workspaces ORDER BY id;`,
        expectedQuery: `SELECT name, plan, region FROM workspaces ORDER BY id;`,
        hint: 'Replace `*` with `name, plan, region` and add `ORDER BY id`.',
        takeaway: 'Listing explicit columns keeps payloads smaller and avoids breaking code when new columns are added.',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-basics-select-all-p2',
        title: 'Filter Enterprise Workspaces',
        difficulty: 'Practice',
        prompt: 'Return `id`, `name`, and `region` from `workspaces` where `plan = \'enterprise\'` (sorted by `id`).',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT id, name, region FROM workspaces WHERE plan = 'enterprise' ORDER BY id;`,
        expectedQuery: `SELECT id, name, region FROM workspaces WHERE plan = 'enterprise' ORDER BY id;`,
        hint: 'Add `WHERE plan = \'enterprise\'` before `ORDER BY id`.',
        takeaway: '`WHERE` uses single quotes (`\'...\`) for text values — double quotes in PostgreSQL mean column or table names!',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT * FROM members;`,
    hints: ['Replace `workspaces` with `members`.'],
    whyItWorks: '`SELECT * FROM members` reads all rows and columns from `members` in PostgreSQL 17.',
    relatedCommandIds: ['pg-select'],
    touchedLayers: ['connection', 'parser', 'executor'],
    tablesInvolved: ['members', 'workspaces'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'pg-basics-ilike',
    number: 2,
    module: '0. Start Here — Postgres Basics',
    moduleOrder: 0,
    title: 'Case-Insensitive Search with ILIKE',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'PostgreSQL LIKE is case-sensitive — learn ILIKE!',
    prompt:
      'In PostgreSQL, `LIKE` is **case-sensitive** (unlike MySQL!). Find every member whose `email` contains `northstar` regardless of capitalization (`full_name`, `email`, sorted by `id`).',
    realWorldImpact: 'Developers migrating from MySQL get surprised when `WHERE email LIKE \'%northstar%\'` misses `LUCAS@NORTHSTAR.EU`!',
    starterSql: `SELECT * FROM members;`,
    syntaxBlocks: [
      {
        heading: 'Case-insensitive matching (ILIKE)',
        description: 'Use ILIKE instead of LIKE whenever uppercase/lowercase should not matter.',
        label: 'ILIKE syntax',
        code: `SELECT column1, column2\nFROM table_name\nWHERE email ILIKE '%text%';`,
      },
    ],
    context: {
      background:
        'Real users type emails and names with inconsistent capitalization — `Alice@AcmeLabs.io` vs `clara@northstar.eu` vs `LUCAS@NORTHSTAR.EU`. Pattern matching lets you search inside a string, but PostgreSQL treats `A` and `a` as **different characters** unless you explicitly ask for case-insensitive matching.',
      syntaxBreakdown: [
        { token: 'ILIKE', meaning: 'PostgreSQL\'s **I**nsensitive `LIKE` operator — matches patterns while ignoring upper/lowercase.' },
        { token: '%northstar%', meaning: '`%` is a wildcard meaning "zero or more characters before or after". So this matches `northstar` anywhere in the email.' },
        { token: 'WHERE', meaning: 'Filters rows before returning them — only rows where the condition evaluates to `TRUE` appear.' },
        { token: 'ORDER BY id', meaning: 'Sorts matching rows from lowest `id` to highest so the output order is predictable.' },
      ],
      whenToUse: [
        'Use `ILIKE` for user-facing search boxes, email lookups, or filtering messy imported text.',
        'Note: leading wildcards (`\'%text%\'`) cannot use a standard B-Tree index; for huge search tables, use a trigram (`pg_trgm`) GIN index or `LOWER(email)` functional index.',
      ],
      whyThisWay:
        'PostgreSQL defaults to deterministic byte/codepoint string comparison so exact matches stay fast, predictable across locales, and safely indexable. That makes case-insensitivity an explicit opt-in (`ILIKE` or `LOWER()`) instead of a hidden table setting.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL (matches both northstar & NORTHSTAR):\nWHERE email LIKE '%northstar%'\n\n-- Postgres (LIKE is case-sensitive! Use ILIKE):\nWHERE email ILIKE '%northstar%'`,
        text: 'In MySQL, default collation (`utf8mb4_0900_ai_ci`) makes `LIKE` and `=` **case-insensitive** automatically. In PostgreSQL, `LIKE` is **case-sensitive** — so `LIKE \'%northstar%\'` silently misses `LUCAS@NORTHSTAR.EU`!',
      },
    },
    solutionSql: `SELECT full_name, email
FROM members
WHERE email ILIKE '%northstar%'
ORDER BY id;`,
    practice: [
      {
        id: 'pg-basics-ilike-p1',
        title: 'Prove LIKE Is Case-Sensitive',
        difficulty: 'Warm-up',
        prompt: 'Run a case-sensitive `LIKE` search for `email LIKE \'%northstar%\'` returning `full_name, email` (notice how `LUCAS@NORTHSTAR.EU` is missing!).',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT full_name, email FROM members WHERE email LIKE '%northstar%' ORDER BY id;`,
        expectedQuery: `SELECT full_name, email FROM members WHERE email LIKE '%northstar%' ORDER BY id;`,
        hint: 'Use `LIKE` (not `ILIKE`) with `\'%northstar%\'`.',
        takeaway: 'Seeing `LIKE` miss uppercase emails firsthand is why Postgres devs reach for `ILIKE` immediately.',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-basics-ilike-p2',
        title: 'Prefix Match with ILIKE',
        difficulty: 'Practice',
        prompt: 'Find all members whose `email` **ends with** `.io` (case-insensitive) — return `full_name, email` sorted by `id`.',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT full_name, email FROM members WHERE email ILIKE '%.io' ORDER BY id;`,
        expectedQuery: `SELECT full_name, email FROM members WHERE email ILIKE '%.io' ORDER BY id;`,
        hint: 'Put `%` only at the **start**: `WHERE email ILIKE \'%.io\'`.',
        takeaway: 'Putting `%` only at the start (`%.io`) matches suffixes cleanly — and can even be indexed with `REVERSE(email)`!',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT full_name, email
FROM members
WHERE email ILIKE '%northstar%'
ORDER BY id;`,
    hints: ['Use `WHERE email ILIKE \'%northstar%\'`.'],
    whyItWorks: '`ILIKE` matches patterns case-insensitively in PostgreSQL, catching both `clara@northstar.eu` and `LUCAS@NORTHSTAR.EU`.',
    relatedCommandIds: ['pg-select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['members'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'pg-strict-typing',
    number: 3,
    module: '0. Start Here — Postgres Basics',
    moduleOrder: 0,
    title: 'Strict Types (Text ≠ Integer)',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'See why PostgreSQL refuses silent string-to-number coercion.',
    prompt:
      'Unlike MySQL (which silently converts strings to `0`), PostgreSQL throws an error when comparing `invoice_code` (TEXT) to `42` (INT). Return `id`, `invoice_code`, and `amount` for invoice `\'0042\'`!',
    realWorldImpact: 'Strict typing catches real production bugs immediately instead of returning wrong matches.',
    starterSql: `SELECT * FROM invoices;`,
    buggySql: `SELECT id, invoice_code, amount
FROM invoices
WHERE invoice_code = 42;`,
    syntaxBlocks: [
      {
        heading: 'Quote string literals',
        description: 'PostgreSQL requires single quotes around text values — never bare numbers for text columns.',
        label: 'Strict comparison syntax',
        code: `SELECT id, invoice_code, amount\nFROM invoices\nWHERE invoice_code = '0042';`,
      },
    ],
    context: {
      background:
        '`invoice_code` looks like a number, but it stores leading zeros (`\'0042\'`), so it is defined as a **`TEXT`** column. If you accidentally pass a bare integer (`42`), PostgreSQL refuses to guess whether you meant string comparison or numeric conversion and immediately raises error `42883`.',
      syntaxBreakdown: [
        { token: "'0042'", meaning: 'Single quotes create a **text literal**. Leading zeros are preserved — `\'0042\'` is NOT the same string as `\'42\'`.' },
        { token: '42', meaning: 'Without quotes, `42` is an **integer**. PostgreSQL has no built-in `text = integer` operator.' },
        { token: '::type', meaning: 'If you ever *do* want to convert a type explicitly in Postgres, use `value::text` or `CAST(value AS text)`.' },
      ],
      whenToUse: [
        'Always quote string columns (invoice codes, ZIP codes, phone numbers, IDs stored as text) even if they contain only digits.',
        'Store identifiers with meaningful leading zeros as `TEXT`, never `INT`, because integers strip leading zeros.',
      ],
      whyThisWay:
        'PostgreSQL prioritizes **correctness over convenience**. Implicit coercion can silently match the wrong rows (e.g., turning `\'abc\'` into `0`!) and stops the optimizer from using an index on `invoice_code`. Failing loudly catches the bug before it reaches production.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL silently converts '0042' -> 42 and matches!\n-- Worse: 'abc' converts to 0 and matches WHERE code = 0!\nWHERE invoice_code = 42`,
        text: 'MySQL is famously permissive and silently coerces strings to numbers on comparison. PostgreSQL **refuses** mixed-type comparisons (`ERROR 42883: operator does not exist: text = integer`). Fix the quote or cast explicitly.',
      },
    },
    solutionSql: `SELECT id, invoice_code, amount
FROM invoices
WHERE invoice_code = '0042';`,
    practice: [
      {
        id: 'pg-strict-typing-p1',
        title: 'Explicit Type Cast with ::text',
        difficulty: 'Warm-up',
        prompt: 'Return `id, invoice_code, amount` for `amount = 1200` and include a formatted text column `amount::text AS amount_text` (sorted by `id`).',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT id, invoice_code, amount, amount::text AS amount_text FROM invoices WHERE amount = 1200 ORDER BY id;`,
        expectedQuery: `SELECT id, invoice_code, amount, amount::text AS amount_text FROM invoices WHERE amount = 1200 ORDER BY id;`,
        hint: 'Add `amount::text AS amount_text` to your `SELECT` list.',
        takeaway: 'PostgreSQL\'s `::type` cast makes conversions explicit and readable without silent guessing.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'invoice_code', 'amount', 'amount_text'] },
      },
      {
        id: 'pg-strict-typing-p2',
        title: 'Filter Numeric Thresholds Cleanly',
        difficulty: 'Practice',
        prompt: 'Return `invoice_code, status, amount` from `invoices` where `amount > 1000` (sorted by `amount DESC, id ASC`).',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT invoice_code, status, amount FROM invoices WHERE amount > 1000 ORDER BY amount DESC, id ASC;`,
        expectedQuery: `SELECT invoice_code, status, amount FROM invoices WHERE amount > 1000 ORDER BY amount DESC, id ASC;`,
        hint: 'Keep `1000` unquoted because `amount` is `NUMERIC`.',
        takeaway: '`NUMERIC` stores exact decimal money values with no floating-point rounding surprises.',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT id, invoice_code, amount
FROM invoices
WHERE invoice_code = '0042';`,
    hints: ['Wrap `0042` in single quotes: `WHERE invoice_code = \'0042\'`.'],
    whyItWorks: 'Matching `TEXT` to `TEXT` satisfies PostgreSQL\'s strict type system and allows index lookups.',
    relatedCommandIds: ['pg-types'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['invoices'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'pg-order-limit',
    number: 4,
    module: '0. Start Here — Postgres Basics',
    moduleOrder: 0,
    title: 'Top Invoices (ORDER BY & LIMIT)',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Sort largest invoices first and keep only the top 3.',
    prompt:
      'Return the **top 3 largest `paid` invoices** (`invoice_code`, `amount`) sorted by `amount DESC`, with tie-breaker `id ASC`.',
    realWorldImpact: 'Standard SQL pagination uses `LIMIT n OFFSET m` — PostgreSQL does not accept MySQL\'s `LIMIT m, n` shorthand.',
    starterSql: `SELECT * FROM invoices;`,
    syntaxBlocks: [
      {
        heading: 'Sorting and limiting',
        description: 'Filter first with WHERE, sort with ORDER BY DESC, then slice with LIMIT.',
        label: 'ORDER BY & LIMIT syntax',
        code: `SELECT col1, col2\nFROM table_name\nWHERE status = 'paid'\nORDER BY amount DESC, id ASC\nLIMIT 3;`,
      },
    ],
    context: {
      background:
        'Tables have **no guaranteed row order**. Whenever you ask for "the top 3 largest invoices" or "page 2 of results", you must first filter out rows you don\'t want (`WHERE`), sort the remaining rows (`ORDER BY`), and only then cut off the list (`LIMIT`).',
      syntaxBreakdown: [
        { token: 'ORDER BY amount DESC', meaning: 'Sorts highest `amount` first (`DESC` = descending; default is `ASC` = lowest first).' },
        { token: ', id ASC', meaning: '**Tie-breaker** column. If two invoices have the exact same amount, smaller `id` always wins.' },
        { token: 'LIMIT 3', meaning: 'Keeps only the first 3 rows *after* sorting. You can add `OFFSET n` to skip the first `n` rows.' },
      ],
      whenToUse: [
        'Use `ORDER BY ... LIMIT` for leaderboards, recent activity feeds, and "top N" summaries.',
        'Always include a unique tie-breaker (like `id`) whenever paginating, or tied rows can jump between pages!',
      ],
      whyThisWay:
        'Internally, PostgreSQL evaluates `WHERE` → `ORDER BY` → `LIMIT` in that logical sequence. If you wrote `LIMIT` without `ORDER BY`, PostgreSQL would just return whichever 3 rows happened to sit first in memory/heap pages.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL shorthand (NOT valid in Postgres):\nLIMIT 10, 5  -- skip 10, take 5\n\n-- Postgres (standard SQL):\nLIMIT 5 OFFSET 10`,
        text: 'Both support `LIMIT n OFFSET m`, which is safer and reads more clearly. MySQL\'s reversed `LIMIT offset, count` syntax throws a syntax error in PostgreSQL.',
      },
    },
    solutionSql: `SELECT invoice_code, amount
FROM invoices
WHERE status = 'paid'
ORDER BY amount DESC, id ASC
LIMIT 3;`,
    practice: [
      {
        id: 'pg-order-limit-p1',
        title: 'Page 2 with OFFSET',
        difficulty: 'Warm-up',
        prompt: 'Fetch **page 2** of `paid` invoices (2 rows per page): return `invoice_code, amount` ordered by `amount DESC, id ASC` using `LIMIT 2 OFFSET 2`.',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT invoice_code, amount FROM invoices WHERE status = 'paid' ORDER BY amount DESC, id ASC LIMIT 2 OFFSET 2;`,
        expectedQuery: `SELECT invoice_code, amount FROM invoices WHERE status = 'paid' ORDER BY amount DESC, id ASC LIMIT 2 OFFSET 2;`,
        hint: 'Remember: Postgres uses `LIMIT 2 OFFSET 2` (NOT `LIMIT 2, 2`).',
        takeaway: 'Standard `LIMIT n OFFSET m` prevents accidentally swapping the two numbers like MySQL\'s shorthand.',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-order-limit-p2',
        title: 'NULLS LAST When Sorting',
        difficulty: 'Deep dive',
        prompt: 'PostgreSQL puts `NULL`s **first** on `DESC` sorts! List `full_name, phone` from `members` sorted by `phone DESC NULLS LAST, id ASC`.',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT full_name, phone FROM members ORDER BY phone DESC NULLS LAST, id ASC;`,
        expectedQuery: `SELECT full_name, phone FROM members ORDER BY phone DESC NULLS LAST, id ASC;`,
        hint: 'Write `ORDER BY phone DESC NULLS LAST, id ASC`.',
        takeaway: 'Unlike MySQL (where `NULL`s sort last on `DESC`), Postgres sorts `NULL`s **first** on `DESC` — add `NULLS LAST` whenever needed!',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT invoice_code, amount
FROM invoices
WHERE status = 'paid'
ORDER BY amount DESC, id ASC
LIMIT 3;`,
    hints: ['Filter `WHERE status = \'paid\'`, sort `ORDER BY amount DESC, id ASC`, add `LIMIT 3`.'],
    whyItWorks: 'Adding a unique tie-breaker (`id ASC`) ensures deterministic top-N results.',
    relatedCommandIds: ['pg-select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['invoices'],
    assertion: { mode: 'rows', orderMatters: true },
  },

  // =========================================================================
  // MODULE 1: Postgres Strings, Arrays & JSONB
  // =========================================================================
  {
    id: 'pg-string-agg',
    number: 5,
    module: '1. Strings, Arrays & JSONB',
    moduleOrder: 1,
    title: 'Combine Names with STRING_AGG',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'PostgreSQL\'s clean replacement for MySQL\'s GROUP_CONCAT.',
    prompt:
      'List each `workspace_id` along with all member names sorted alphabetically and joined by `\', \'` as `team_members` (ordered by `workspace_id`).',
    realWorldImpact: 'Reports and admin tables frequently collapse child labels into a single comma-separated cell.',
    starterSql: `SELECT * FROM members;`,
    syntaxBlocks: [
      {
        heading: 'STRING_AGG (vs GROUP_CONCAT)',
        description: 'Joins non-NULL values inside each GROUP BY bucket using a custom delimiter.',
        label: 'STRING_AGG syntax',
        code: `SELECT\n  workspace_id,\n  STRING_AGG(full_name, ', ' ORDER BY full_name) AS team_members\nFROM members\nGROUP BY workspace_id;`,
      },
    ],
    context: {
      background:
        'Normally `GROUP BY` collapses rows into a number (`COUNT`, `SUM`, `AVG`). Sometimes you want to keep the actual **text values** inside each group and glue them into one readable string — like `"Alice Carter, David Park"` on a single summary row per workspace.',
      syntaxBreakdown: [
        { token: 'STRING_AGG(expr, sep)', meaning: 'First argument is the text column to join; second argument (`\', \'`) is the **required** separator between items.' },
        { token: 'ORDER BY full_name', meaning: 'Controls the order names appear *inside* each joined string (independent of the outer query\'s `ORDER BY`).' },
        { token: 'GROUP BY workspace_id', meaning: 'Groups members sharing the same `workspace_id` into one output row.' },
        { token: 'AS team_members', meaning: 'Gives the generated column a clean name (alias) instead of `string_agg`.' },
      ],
      whenToUse: [
        'Use `STRING_AGG` for CSV-style summaries, admin dashboards, or human-readable tag lists.',
        'Avoid it if your app expects structured JSON/arrays to loop over — prefer `ARRAY_AGG(full_name)` or `JSON_AGG(...)` instead.',
      ],
      whyThisWay:
        'PostgreSQL puts the separator explicitly as the second argument and lets you write standard `ORDER BY` right inside the aggregate call. `NULL` values are skipped automatically, and unlike MySQL there is no tiny default byte cap that silently chops off long lists.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL:\nGROUP_CONCAT(full_name ORDER BY full_name SEPARATOR ', ')\n\n-- Postgres:\nSTRING_AGG(full_name, ', ' ORDER BY full_name)`,
        text: 'MySQL\'s `GROUP_CONCAT` silently **truncates at 1024 bytes** by default (`group_concat_max_len`)! PostgreSQL\'s `STRING_AGG` has no hidden truncation limit — and requires you to explicitly pass the delimiter.',
      },
    },
    solutionSql: `SELECT
  workspace_id,
  STRING_AGG(full_name, ', ' ORDER BY full_name) AS team_members
FROM members
GROUP BY workspace_id
ORDER BY workspace_id;`,
    practice: [
      {
        id: 'pg-string-agg-p1',
        title: 'Custom Separator & Role List',
        difficulty: 'Warm-up',
        prompt: 'List each `workspace_id` and its distinct `role` values joined by `\' | \'` sorted alphabetically as `roles` (ordered by `workspace_id`).',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT workspace_id, STRING_AGG(DISTINCT role, ' | ' ORDER BY role) AS roles FROM members GROUP BY workspace_id ORDER BY workspace_id;`,
        expectedQuery: `SELECT workspace_id, STRING_AGG(DISTINCT role, ' | ' ORDER BY role) AS roles FROM members GROUP BY workspace_id ORDER BY workspace_id;`,
        hint: 'Put `DISTINCT role` inside `STRING_AGG(DISTINCT role, \' | \' ORDER BY role)`.',
        takeaway: '`STRING_AGG(DISTINCT ...)` deduplicates values cleanly inside each group.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['workspace_id', 'roles'] },
      },
      {
        id: 'pg-string-agg-p2',
        title: 'Filter Groups with HAVING',
        difficulty: 'Practice',
        prompt: 'Return `workspace_id` and `team_members` (`STRING_AGG(full_name, \', \' ORDER BY full_name)`) **only** for workspaces with **2 or more** members (ordered by `workspace_id`).',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT workspace_id, STRING_AGG(full_name, ', ' ORDER BY full_name) AS team_members FROM members GROUP BY workspace_id HAVING COUNT(*) >= 2 ORDER BY workspace_id;`,
        expectedQuery: `SELECT workspace_id, STRING_AGG(full_name, ', ' ORDER BY full_name) AS team_members FROM members GROUP BY workspace_id HAVING COUNT(*) >= 2 ORDER BY workspace_id;`,
        hint: 'Add `HAVING COUNT(*) >= 2` right after `GROUP BY workspace_id`.',
        takeaway: 'Use `HAVING` (never `WHERE`) to filter groups based on aggregates like `COUNT(*) >= 2`.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['workspace_id', 'team_members'] },
      },
    ],
    expectedQuery: `SELECT
  workspace_id,
  STRING_AGG(full_name, ', ' ORDER BY full_name) AS team_members
FROM members
GROUP BY workspace_id
ORDER BY workspace_id;`,
    hints: ['Use `STRING_AGG(full_name, \', \' ORDER BY full_name) AS team_members`.'],
    whyItWorks: '`STRING_AGG` aggregates text values safely with no arbitrary 1024-byte default truncation limit.',
    relatedCommandIds: ['pg-string-agg'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['members'],
    assertion: { mode: 'rows', orderMatters: true, requireColumns: ['workspace_id', 'team_members'] },
  },
  {
    id: 'pg-arrays-any',
    number: 6,
    module: '1. Strings, Arrays & JSONB',
    moduleOrder: 1,
    title: 'Query Native TEXT[] Arrays',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Filter PostgreSQL array columns using ANY() or @>.',
    prompt:
      'The `members.tags` column is a real PostgreSQL `TEXT[]` array! Find every member whose `tags` contains `\'billing\'` (`id`, `full_name`, `tags`, ordered by `id`).',
    realWorldImpact: 'Native arrays simplify labels, permissions, and feature flags without extra join tables when cardinality is small.',
    starterSql: `SELECT * FROM members;`,
    syntaxBlocks: [
      {
        heading: 'Checking array membership',
        description: 'Use = ANY(array_col) or the GIN-indexable containment operator @>.',
        label: 'Array filter syntax',
        code: `SELECT id, full_name, tags\nFROM members\nWHERE 'billing' = ANY(tags);`,
      },
    ],
    context: {
      background:
        'In many databases you can only store one value per cell — so storing user tags like `["founder", "billing", "admin"]` forces you to either create a separate join table or hack it with comma-separated strings (`LIKE \'%billing%\'`). PostgreSQL lets a column hold a **real typed array** (`TEXT[]`, `INT[]`, etc.) right inside the row.',
      syntaxBreakdown: [
        { token: 'TEXT[]', meaning: 'A column type meaning "list of text strings" — e.g. `{"founder","billing"}`.' },
        { token: "'billing' = ANY(tags)", meaning: 'Checks if `\'billing\'` equals **at least one** element inside the `tags` array.' },
        { token: "ARRAY['billing']", meaning: 'Alternative syntax: `tags @> ARRAY[\'billing\']` checks "does `tags` contain all elements on the right?" (and uses a **GIN index**!).' },
      ],
      whenToUse: [
        'Use native arrays for small, flat sets of labels, roles, or feature flags that rarely need extra metadata per tag.',
        'Use a proper join table (`member_tags`) instead if you need foreign keys, descriptions per tag, or millions of tags on one row.',
      ],
      whyThisWay:
        'Because `tags` is a genuine typed array (not a dumb comma string), PostgreSQL knows element boundaries cleanly: searching for `\'bill\'` will NOT accidentally match `\'billing\'`!',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL (no native array column type — people use JSON or FIND_IN_SET):\nWHERE FIND_IN_SET('billing', tags_csv) > 0\n\n-- Postgres (first-class TEXT[] array):\nWHERE 'billing' = ANY(tags)`,
        text: 'MySQL has **no native array type**. Developers either store JSON arrays (`JSON_CONTAINS`) or comma-separated strings (`FIND_IN_SET`). PostgreSQL supports typed arrays natively with `ANY()`, `@>`, `UNNEST()`, and GIN indexes.',
      },
    },
    solutionSql: `SELECT id, full_name, tags
FROM members
WHERE 'billing' = ANY(tags)
ORDER BY id;`,
    practice: [
      {
        id: 'pg-arrays-any-p1',
        title: 'Match Multiple Tags with @>',
        difficulty: 'Warm-up',
        prompt: 'Use the **containment operator `@>`** to find members whose `tags` contain **BOTH** `\'billing\'` AND `\'admin\'` (`id, full_name, tags`, sorted by `id`).',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT id, full_name, tags FROM members WHERE tags @> ARRAY['billing', 'admin'] ORDER BY id;`,
        expectedQuery: `SELECT id, full_name, tags FROM members WHERE tags @> ARRAY['billing', 'admin'] ORDER BY id;`,
        hint: 'Write `WHERE tags @> ARRAY[\'billing\', \'admin\']`.',
        takeaway: '`@>` checks "contains ALL elements on the right" — and unlike `ANY()`, it can use a GIN index!',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-arrays-any-p2',
        title: 'Expand Arrays with UNNEST',
        difficulty: 'Deep dive',
        prompt: 'Count how many members hold each tag: return `tag` (`UNNEST(tags)`) and `member_count` (`COUNT(*)`), ordered by `member_count DESC, tag ASC`.',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT UNNEST(tags) AS tag, COUNT(*) AS member_count FROM members GROUP BY tag ORDER BY member_count DESC, tag ASC;`,
        expectedQuery: `SELECT UNNEST(tags) AS tag, COUNT(*) AS member_count FROM members GROUP BY tag ORDER BY member_count DESC, tag ASC;`,
        hint: 'Select `UNNEST(tags) AS tag, COUNT(*) AS member_count` and `GROUP BY tag`.',
        takeaway: '`UNNEST()` explodes an array into rows so you can group, join, and count individual tags effortlessly.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['tag', 'member_count'] },
      },
    ],
    expectedQuery: `SELECT id, full_name, tags
FROM members
WHERE 'billing' = ANY(tags)
ORDER BY id;`,
    hints: ['Write `WHERE \'billing\' = ANY(tags)` (or `tags @> ARRAY[\'billing\']`).'],
    whyItWorks: 'PostgreSQL evaluates array membership natively and can even index arrays with GIN for instant lookups.',
    relatedCommandIds: ['pg-arrays'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['members'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'pg-jsonb-query',
    number: 7,
    module: '1. Strings, Arrays & JSONB',
    moduleOrder: 1,
    title: 'Extract & Filter JSONB Data',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Use ->> to unquote JSONB text and @> for containment.',
    prompt:
      'Find all workspaces where `metadata` has `sso: true` (using `@>`) and return `id`, `name`, and unquoted `industry` (`metadata ->> \'industry\'`), sorted by `id`.',
    realWorldImpact: 'JSONB lets you combine flexible nested metadata with full SQL querying and fast GIN indexing.',
    starterSql: `SELECT * FROM workspaces;`,
    syntaxBlocks: [
      {
        heading: 'Querying JSONB columns',
        description: '->> extracts a plain text string. @> checks whether the JSONB contains a subset.',
        label: 'JSONB syntax',
        code: `SELECT name, metadata ->> 'industry' AS industry\nFROM workspaces\nWHERE metadata @> '{"sso": true}'::jsonb;`,
      },
    ],
    context: {
      background:
        'Look at the `metadata` column in the `workspaces` table below: each workspace stores flexible settings like `{"sso": true, "seats": 45, "industry": "fintech"}`. **JSONB** ("JSON Binary") lets you store semi-structured data like that inside a normal SQL table, while still filtering and indexing keys blazingly fast.',
      syntaxBreakdown: [
        { token: '->', meaning: 'Extracts a JSON field **still wrapped as JSON** (so `metadata -> \'industry\'` returns `"fintech"` *with quotes*!).' },
        { token: '->>', meaning: 'Extracts a JSON field as **plain unquoted `TEXT`** (so `metadata ->> \'industry\'` returns `fintech`). Use this for display and text filters.' },
        { token: '@>', meaning: 'The **containment operator**: "does the left JSONB contain this key/value subset?" Fast and indexable with **GIN**.' },
        { token: '::jsonb', meaning: 'PostgreSQL\'s shorthand **type cast** — converts the quoted string `\'{"sso": true}\'` into a real `JSONB` value (same as `CAST(... AS jsonb)`).' },
      ],
      whenToUse: [
        'Use `JSONB` for flexible, optional, or per-tenant settings (preferences, webhook payloads, feature flags) whose keys change often.',
        'Keep core business fields that you join, sum, or constrain (like `plan`, `amount`, `workspace_id`) in regular typed columns so you get foreign keys, strict types, and smaller storage.',
      ],
      whyThisWay:
        'PostgreSQL offers both `JSON` (stores raw text, re-parses on every read) and **`JSONB`** (parses once into a decomposed binary tree on write). Because `JSONB` is pre-parsed, reading keys and checking `@>` containment is dramatically faster — and PostgreSQL can build a **GIN index** right on top of its keys and values.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL:\nSELECT JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.industry')) -- or metadata->>'$.industry'\nWHERE JSON_CONTAINS(metadata, '{"sso": true}')\n\n-- Postgres (no '$.' path prefix for top-level keys!):\nSELECT metadata ->> 'industry'\nWHERE metadata @> '{"sso": true}'::jsonb`,
        text: 'Notice the big syntax difference! MySQL uses JSONPath (`\'$.industry\'`) and `JSON_CONTAINS(...)`. PostgreSQL uses direct key operators (`->`, `->>`, `@>`) and **`::jsonb`** casts — and `metadata` in Postgres can be indexed directly with **GIN** (no generated virtual columns required!).',
      },
    },
    solutionSql: `SELECT id, name, metadata ->> 'industry' AS industry
FROM workspaces
WHERE metadata @> '{"sso": true}'::jsonb
ORDER BY id;`,
    practice: [
      {
        id: 'pg-jsonb-query-p1',
        title: 'Cast Extracted JSONB to Integer',
        difficulty: 'Warm-up',
        prompt: 'Find workspaces with **at least 18 seats** (`(metadata ->> \'seats\')::int >= 18`): return `id, name, (metadata ->> \'seats\')::int AS seats` ordered by `seats DESC`.',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT id, name, (metadata ->> 'seats')::int AS seats FROM workspaces WHERE (metadata ->> 'seats')::int >= 18 ORDER BY seats DESC;`,
        expectedQuery: `SELECT id, name, (metadata ->> 'seats')::int AS seats FROM workspaces WHERE (metadata ->> 'seats')::int >= 18 ORDER BY seats DESC;`,
        hint: 'Because `->>` returns `TEXT`, wrap it in `(metadata ->> \'seats\')::int` before comparing `>= 18`.',
        takeaway: 'Text sorts alphabetically (`\'4\' > \'18\'`), so always cast `->>` numbers to `::int` or `::numeric`!',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'name', 'seats'] },
      },
      {
        id: 'pg-jsonb-query-p2',
        title: 'Check Missing Keys with ? Operator',
        difficulty: 'Deep dive',
        prompt: 'Notice `Solo Studio` has no `industry` key! Use `NOT (metadata ? \'industry\')` to return `id, name` of workspaces **missing** the `industry` key.',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT id, name FROM workspaces WHERE NOT (metadata ? 'industry');`,
        expectedQuery: `SELECT id, name FROM workspaces WHERE NOT (metadata ? 'industry');`,
        hint: 'Write `WHERE NOT (metadata ? \'industry\')` — `?` checks if a top-level key exists in JSONB.',
        takeaway: '`?` distinguishes a **missing key** from a key explicitly set to `null` or empty string.',
        assertion: { mode: 'rows', orderMatters: false },
      },
      {
        id: 'pg-jsonb-query-p3',
        title: 'Filter Events by JSONB Status',
        difficulty: 'Practice',
        prompt: 'In `events`, find all rows where `payload @> \'{"status": 500}\'::jsonb` and return `id, event_name, payload ->> \'endpoint\' AS endpoint`.',
        starterSql: `SELECT * FROM events;`,
        solutionSql: `SELECT id, event_name, payload ->> 'endpoint' AS endpoint FROM events WHERE payload @> '{"status": 500}'::jsonb;`,
        expectedQuery: `SELECT id, event_name, payload ->> 'endpoint' AS endpoint FROM events WHERE payload @> '{"status": 500}'::jsonb;`,
        hint: 'Use `payload @> \'{"status": 500}\'::jsonb` in `WHERE` and `payload ->> \'endpoint\'` in `SELECT`.',
        takeaway: 'Combining `@>` (for GIN-friendly filtering) with `->>` (for display) is the gold-standard JSONB pattern.',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['id', 'event_name', 'endpoint'] },
      },
    ],
    expectedQuery: `SELECT id, name, metadata ->> 'industry' AS industry
FROM workspaces
WHERE metadata @> '{"sso": true}'::jsonb
ORDER BY id;`,
    hints: ['Use `metadata ->> \'industry\' AS industry` and `WHERE metadata @> \'{"sso": true}\'::jsonb`.'],
    whyItWorks: 'JSONB stores parsed binary key/value pairs, so `@>` containment is fast and directly indexable with GIN.',
    relatedCommandIds: ['pg-jsonb'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['workspaces'],
    assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'name', 'industry'] },
  },
  {
    id: 'pg-filter-aggregate',
    number: 8,
    module: '1. Strings, Arrays & JSONB',
    moduleOrder: 1,
    title: 'Clean Pivots with FILTER (WHERE ...)',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Replace verbose CASE WHEN aggregates with Postgres FILTER.',
    prompt:
      'Return a single summary row from `invoices` with `paid_count`, `open_count`, and `paid_total` using PostgreSQL\'s **`FILTER (WHERE ...)`** syntax!',
    realWorldImpact: 'Dashboard summaries read like plain English and scan the table once.',
    starterSql: `SELECT * FROM invoices;`,
    syntaxBlocks: [
      {
        heading: 'FILTER (WHERE ...) on aggregates',
        description: 'Applies a condition to one specific aggregate inside a single query pass.',
        label: 'FILTER syntax',
        code: `SELECT\n  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,\n  SUM(amount) FILTER (WHERE status = 'paid') AS paid_total\nFROM invoices;`,
      },
    ],
    context: {
      background:
        'Dashboards often need several metrics from the **same table** side by side: "how many paid invoices, how many open invoices, and what is the paid revenue total?" Without `FILTER`, you\'d either run 3 separate queries or wrap every aggregate in verbose `CASE WHEN ... THEN ... ELSE NULL END` boilerplate.',
      syntaxBreakdown: [
        { token: 'COUNT(*)', meaning: 'Counts matching rows inside the group (here, the entire `invoices` table).' },
        { token: 'FILTER (WHERE ...)', meaning: 'Feeds **only the rows matching this condition** into that single aggregate — other columns in the same `SELECT` are unaffected!' },
        { token: 'SUM(amount) FILTER (...)', meaning: 'Adds `amount` only for rows where `status = \'paid\'`, returning `NULL` if zero rows match (wrap in `COALESCE(..., 0)` if you want `0`).' },
      ],
      whenToUse: [
        'Use `FILTER (WHERE ...)` whenever you build pivot-style counts, totals, or conversion rates across statuses in one pass.',
        'Use a normal top-level `WHERE` clause if you want to filter **every** column in the entire query.',
      ],
      whyThisWay:
        '`FILTER (WHERE ...)` is actually **standard SQL** (SQL:2003), and PostgreSQL implements it cleanly so the engine scans the `invoices` table just **once** while updating multiple counters/sums in memory simultaneously.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL (no FILTER clause — uses CASE WHEN or SUM(cond)):\nSELECT SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count\nFROM invoices;\n\n-- Postgres (clean standard SQL):\nSELECT COUNT(*) FILTER (WHERE status = 'paid') AS paid_count\nFROM invoices;`,
        text: 'MySQL does **not** support `FILTER (WHERE ...)`, so MySQL developers rely on `SUM(status = \'paid\')` or `COUNT(CASE WHEN ... END)`. In PostgreSQL, `FILTER` is clearer, avoids `boolean → int` tricks, and works with `SUM`, `AVG`, `ARRAY_AGG`, and `STRING_AGG` too!',
      },
    },
    solutionSql: `SELECT
  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,
  COUNT(*) FILTER (WHERE status = 'open') AS open_count,
  SUM(amount) FILTER (WHERE status = 'paid') AS paid_total
FROM invoices;`,
    practice: [
      {
        id: 'pg-filter-aggregate-p1',
        title: 'Per-Workspace Invoice Breakdown',
        difficulty: 'Warm-up',
        prompt: 'Group `invoices` by `workspace_id` and return `paid_count` and `open_count` per workspace (ordered by `workspace_id`).',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT workspace_id, COUNT(*) FILTER (WHERE status = 'paid') AS paid_count, COUNT(*) FILTER (WHERE status = 'open') AS open_count FROM invoices GROUP BY workspace_id ORDER BY workspace_id;`,
        expectedQuery: `SELECT workspace_id, COUNT(*) FILTER (WHERE status = 'paid') AS paid_count, COUNT(*) FILTER (WHERE status = 'open') AS open_count FROM invoices GROUP BY workspace_id ORDER BY workspace_id;`,
        hint: 'Add `GROUP BY workspace_id ORDER BY workspace_id` alongside your two `FILTER` counts.',
        takeaway: '`FILTER (WHERE ...)` turns a vertical list of statuses into clean dashboard columns in a single scan.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['workspace_id', 'paid_count', 'open_count'] },
      },
      {
        id: 'pg-filter-aggregate-p2',
        title: 'Handle Empty Groups with COALESCE',
        difficulty: 'Deep dive',
        prompt: '`SUM(...) FILTER (...)` returns `NULL` when zero rows match! Return `workspace_id` and `open_total` (`COALESCE(SUM(amount) FILTER (WHERE status = \'open\'), 0)`) sorted by `workspace_id`.',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT workspace_id, COALESCE(SUM(amount) FILTER (WHERE status = 'open'), 0) AS open_total FROM invoices GROUP BY workspace_id ORDER BY workspace_id;`,
        expectedQuery: `SELECT workspace_id, COALESCE(SUM(amount) FILTER (WHERE status = 'open'), 0) AS open_total FROM invoices GROUP BY workspace_id ORDER BY workspace_id;`,
        hint: 'Wrap `SUM(amount) FILTER (WHERE status = \'open\')` inside `COALESCE(..., 0)`.',
        takeaway: '`COUNT(*) FILTER (...)` returns `0` for no matches, whereas `SUM(...) FILTER (...)` returns `NULL` — wrap with `COALESCE`!',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['workspace_id', 'open_total'] },
      },
    ],
    expectedQuery: `SELECT
  COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,
  COUNT(*) FILTER (WHERE status = 'open') AS open_count,
  SUM(amount) FILTER (WHERE status = 'paid') AS paid_total
FROM invoices;`,
    hints: ['Add `COUNT(*) FILTER (WHERE status = \'open\') AS open_count`.'],
    whyItWorks: '`FILTER (WHERE ...)` keeps conditional aggregation super concise compared to nested `CASE WHEN` expressions.',
    relatedCommandIds: ['pg-filter'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['invoices'],
    assertion: { mode: 'rows', orderMatters: false, requireColumns: ['paid_count', 'open_count', 'paid_total'] },
  },

  // =========================================================================
  // MODULE 2: Joins, CTEs & Postgres Superpowers
  // =========================================================================
  {
    id: 'pg-left-join-trap',
    number: 9,
    module: '2. Joins, CTEs & Superpowers',
    moduleOrder: 2,
    title: 'Keep Empty Workspaces (LEFT JOIN Trap)',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Spot how WHERE on a right table hides Solo Studio.',
    prompt:
      'Return ALL 6 workspaces (`id`, `name`, `owner_count`) — including `Solo Studio` with `0` owners! Move the `role = \'owner\'` filter from `WHERE` into `ON`.',
    realWorldImpact: 'Same silent bug exists in both MySQL and PostgreSQL.',
    starterSql: `SELECT * FROM workspaces;`,
    buggySql: `SELECT w.id, w.name, COUNT(m.id) AS owner_count
FROM workspaces w
LEFT JOIN members m ON m.workspace_id = w.id
WHERE m.role = 'owner'
GROUP BY w.id, w.name
ORDER BY w.id;`,
    syntaxBlocks: [
      {
        heading: 'Filtering inside ON vs WHERE',
        description: 'Put right-table filters inside LEFT JOIN ... ON so unmatched rows stay with 0/NULL.',
        label: 'Safe LEFT JOIN syntax',
        code: `SELECT w.id, w.name, COUNT(m.id)\nFROM workspaces w\nLEFT JOIN members m\n  ON m.workspace_id = w.id AND m.role = 'owner'\nGROUP BY w.id, w.name;`,
      },
    ],
    context: {
      background:
        'A **`LEFT JOIN`** promises to keep **every row** from the left table (`workspaces`), filling missing matches on the right (`members`) with `NULL`. This is one of the most common SQL bugs in the world: putting `WHERE m.role = \'owner\'` *after* the join silently throws away those `NULL` rows — turning your `LEFT JOIN` back into an `INNER JOIN`!',
      syntaxBreakdown: [
        { token: 'LEFT JOIN members m', meaning: 'Keeps all 6 workspaces even if they have zero matching members (`Solo Studio`).' },
        { token: 'ON ... AND m.role = \'owner\'', meaning: 'Filters `members` **during the match step** — unmatched workspaces stay alive with `NULL` member columns.' },
        { token: 'COUNT(m.id)', meaning: 'Counts only **non-NULL** `m.id` values! So `Solo Studio` gets **`0`** instead of `1` (which `COUNT(*)` would mistakenly return!).' },
        { token: 'GROUP BY w.id, w.name', meaning: 'Collapses joined rows back to one row per workspace.' },
      ],
      whenToUse: [
        'Put conditions on the **optional (right) table** inside `ON` whenever you want to keep unmatched left rows with `0` or `NULL`.',
        'Put conditions inside `WHERE` only when you intentionally want to discard rows that failed the condition (including unmatched left rows).',
      ],
      whyThisWay:
        'SQL evaluates `FROM / JOIN ... ON` **before** `WHERE`. During `ON`, `Solo Studio` gets paired with `NULL` member values; then `WHERE m.role = \'owner\'` checks `NULL = \'owner\'`, gets `UNKNOWN` (not `TRUE`), and deletes `Solo Studio`!',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- Both MySQL & Postgres have the exact same WHERE vs ON trap!\n-- Also: Postgres strictly requires GROUP BY w.id, w.name\n-- (non-aggregated SELECT columns must appear in GROUP BY).`,
        text: 'The `LEFT JOIN ... WHERE` bug behaves **identically** in MySQL and PostgreSQL. Note that PostgreSQL also enforces strict `GROUP BY` rules (similar to MySQL 8\'s `ONLY_FULL_GROUP_BY`) — though grouping by primary key `w.id` lets Postgres recognize functional dependency on `w.name`.',
      },
    },
    solutionSql: `SELECT w.id, w.name, COUNT(m.id) AS owner_count
FROM workspaces w
LEFT JOIN members m ON m.workspace_id = w.id AND m.role = 'owner'
GROUP BY w.id, w.name
ORDER BY w.id;`,
    practice: [
      {
        id: 'pg-left-join-trap-p1',
        title: 'Find Workspaces with Zero Members',
        difficulty: 'Warm-up',
        prompt: 'Use `LEFT JOIN` and `WHERE m.id IS NULL` to return `w.id, w.name` for workspaces that have **no members at all**.',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT w.id, w.name FROM workspaces w LEFT JOIN members m ON m.workspace_id = w.id WHERE m.id IS NULL;`,
        expectedQuery: `SELECT w.id, w.name FROM workspaces w LEFT JOIN members m ON m.workspace_id = w.id WHERE m.id IS NULL;`,
        hint: 'When a `LEFT JOIN` finds no match on the right, every column of `m` is `NULL` — filter `WHERE m.id IS NULL`.',
        takeaway: 'The `LEFT JOIN ... WHERE right.id IS NULL` pattern is a clean way to spot orphan or empty records.',
        assertion: { mode: 'rows', orderMatters: false },
      },
      {
        id: 'pg-left-join-trap-p2',
        title: 'Total Paid Spend per Workspace',
        difficulty: 'Practice',
        prompt: 'Keep ALL 6 workspaces (`w.id, w.name`) and compute `paid_total` (`COALESCE(SUM(i.amount), 0)`) by filtering `i.status = \'paid\'` inside the `LEFT JOIN ... ON` clause (sorted by `w.id`).',
        starterSql: `SELECT * FROM workspaces;`,
        solutionSql: `SELECT w.id, w.name, COALESCE(SUM(i.amount), 0) AS paid_total FROM workspaces w LEFT JOIN invoices i ON i.workspace_id = w.id AND i.status = 'paid' GROUP BY w.id, w.name ORDER BY w.id;`,
        expectedQuery: `SELECT w.id, w.name, COALESCE(SUM(i.amount), 0) AS paid_total FROM workspaces w LEFT JOIN invoices i ON i.workspace_id = w.id AND i.status = 'paid' GROUP BY w.id, w.name ORDER BY w.id;`,
        hint: 'Put `AND i.status = \'paid\'` in `ON` and wrap `SUM(i.amount)` in `COALESCE(..., 0)`.',
        takeaway: 'Never forget `COALESCE` when summing across a `LEFT JOIN` — unmatched rows otherwise show `NULL` instead of `0`.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'name', 'paid_total'] },
      },
    ],
    expectedQuery: `SELECT w.id, w.name, COUNT(m.id) AS owner_count
FROM workspaces w
LEFT JOIN members m ON m.workspace_id = w.id AND m.role = 'owner'
GROUP BY w.id, w.name
ORDER BY w.id;`,
    hints: ['Move `AND m.role = \'owner\'` onto the `LEFT JOIN ... ON` line.'],
    whyItWorks: 'Filtering inside `ON` preserves unmatched workspaces before `COUNT(m.id)` counts `0` owners.',
    relatedCommandIds: ['pg-select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['workspaces', 'members'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'pg-not-in-null',
    number: 10,
    module: '2. Joins, CTEs & Superpowers',
    moduleOrder: 2,
    title: 'Fix the NOT IN + NULL Trap',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Find the empty Security department safely with NOT EXISTS.',
    prompt:
      'Because `Sam Rivera` has `dept_id = NULL`, `NOT IN (SELECT dept_id FROM employees)` returns **0 rows**! Fix it using `NOT EXISTS` to return `id` and `name` for empty departments.',
    realWorldImpact: 'SQL three-valued logic hits PostgreSQL, MySQL, SQL Server, and Oracle identically.',
    starterSql: `SELECT * FROM departments;`,
    buggySql: `SELECT id, name
FROM departments
WHERE id NOT IN (SELECT dept_id FROM employees);`,
    syntaxBlocks: [
      {
        heading: 'Safe anti-join with NOT EXISTS',
        description: 'NOT EXISTS is completely immune to NULL values in the subquery.',
        label: 'NOT EXISTS syntax',
        code: `SELECT d.id, d.name\nFROM departments d\nWHERE NOT EXISTS (\n  SELECT 1 FROM employees e WHERE e.dept_id = d.id\n);`,
      },
    ],
    context: {
      background:
        'Finding "parents with zero children" (like departments with no employees) is called an **anti-join**. Most beginners naturally reach for `NOT IN (subquery)`, which looks fine until a single `NULL` sneaks into the subquery — like contractor `Sam Rivera` having `dept_id = NULL` — causing the entire query to return **0 rows** silently!',
      syntaxBreakdown: [
        { token: 'NOT EXISTS (...)', meaning: 'Returns `TRUE` only if the inner subquery produces **zero matching rows** for the current department `d`.' },
        { token: 'SELECT 1', meaning: 'Convention for `EXISTS` — PostgreSQL doesn\'t care *what* columns the subquery selects, only whether at least one row exists.' },
        { token: 'WHERE e.dept_id = d.id', meaning: 'Correlates each employee back to the outer department row. A `NULL` `dept_id` simply fails to match any `d.id` — it never poisons the result.' },
      ],
      whenToUse: [
        'Always prefer `NOT EXISTS` (or `LEFT JOIN ... WHERE right.id IS NULL`) over `NOT IN (subquery)` whenever the column could ever be `NULL`.',
        'Only use `NOT IN` with hardcoded literal lists like `WHERE status NOT IN (\'paid\', \'void\')` (and ensure no `NULL` is in the list!).',
      ],
      whyThisWay:
        'SQL uses **three-valued logic**: `TRUE`, `FALSE`, and `UNKNOWN` (`NULL`). `id NOT IN (1, 2, NULL)` expands to `id <> 1 AND id <> 2 AND id <> NULL`. Since `id <> NULL` is always `UNKNOWN`, the whole `AND` chain becomes `UNKNOWN` — so `WHERE` returns **nothing**!',
      compareNote: {
        label: 'Coming from MySQL?',
        text: 'This is a **universal SQL law** — `NOT IN` + `NULL` breaks identically in MySQL, PostgreSQL, SQL Server, and Oracle! PostgreSQL\'s planner recognizes `NOT EXISTS` and executes it as a fast **Hash Anti Join** (or index lookup) under the hood.',
      },
    },
    solutionSql: `SELECT d.id, d.name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);`,
    practice: [
      {
        id: 'pg-not-in-null-p1',
        title: 'Find Departments WITH Employees (EXISTS)',
        difficulty: 'Warm-up',
        prompt: 'Flip `NOT EXISTS` to `EXISTS` to return `d.id, d.name` for departments that have **at least 1 employee** (sorted by `d.id`).',
        starterSql: `SELECT * FROM departments;`,
        solutionSql: `SELECT d.id, d.name FROM departments d WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id) ORDER BY d.id;`,
        expectedQuery: `SELECT d.id, d.name FROM departments d WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id) ORDER BY d.id;`,
        hint: 'Remove `NOT` before `EXISTS` and add `ORDER BY d.id`.',
        takeaway: '`EXISTS` stops scanning as soon as it finds the **first** match — often faster than `JOIN` + `DISTINCT`!',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-not-in-null-p2',
        title: 'Find the Unassigned Contractor (IS NULL)',
        difficulty: 'Practice',
        prompt: 'Return `id, full_name, title` from `employees` for anyone with **no department assigned** (`dept_id IS NULL`).',
        starterSql: `SELECT * FROM employees;`,
        solutionSql: `SELECT id, full_name, title FROM employees WHERE dept_id IS NULL;`,
        expectedQuery: `SELECT id, full_name, title FROM employees WHERE dept_id IS NULL;`,
        hint: 'Use `IS NULL` (never `= NULL` — comparing anything to `NULL` with `=` returns `UNKNOWN`!).',
        takeaway: 'Spotting `NULL` foreign keys with `IS NULL` helps you catch the exact rows that break `NOT IN`.',
        assertion: { mode: 'rows', orderMatters: false },
      },
    ],
    expectedQuery: `SELECT d.id, d.name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);`,
    hints: ['Use `NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id)`.'],
    whyItWorks: '`NOT EXISTS` evaluates pure TRUE/FALSE row existence rather than comparing against `NULL`.',
    relatedCommandIds: ['pg-select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['departments', 'employees'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'pg-distinct-on',
    number: 11,
    module: '2. Joins, CTEs & Superpowers',
    moduleOrder: 2,
    title: 'Latest Invoice per Workspace (DISTINCT ON)',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Use PostgreSQL\'s beloved DISTINCT ON shortcut!',
    prompt:
      'Return the **single latest invoice** per workspace (`workspace_id`, `invoice_code`, `amount`, `issued_at`) sorted by `workspace_id ASC` using **`DISTINCT ON (workspace_id)`**.',
    realWorldImpact: 'Replaces a bulky CTE + `ROW_NUMBER()` subquery with one super readable query.',
    starterSql: `SELECT * FROM invoices;`,
    syntaxBlocks: [
      {
        heading: 'DISTINCT ON',
        description: 'Keeps only the first row per group according to ORDER BY.',
        label: 'DISTINCT ON syntax',
        code: `SELECT DISTINCT ON (workspace_id)\n  workspace_id, invoice_code, amount, issued_at\nFROM invoices\nORDER BY workspace_id, issued_at DESC;`,
      },
    ],
    context: {
      background:
        'A classic real-world query is **"greatest-N-per-group"**: give me the single *most recent* invoice (along with its `invoice_code`, `amount`, and `issued_at`) for every workspace. Plain `GROUP BY` can only give you `MAX(issued_at)` — not the matching `invoice_code`! **`DISTINCT ON`** is PostgreSQL\'s super clean shortcut that returns the *entire winning row* per group.',
      syntaxBreakdown: [
        { token: 'DISTINCT ON (workspace_id)', meaning: 'Tells PostgreSQL: "emit **only the first row** for each unique `workspace_id`, then skip the rest of that workspace\'s rows."' },
        { token: 'ORDER BY workspace_id', meaning: '**Mandatory rule:** the leftmost expression(s) in `ORDER BY` must match the column(s) inside `DISTINCT ON (...)`.' },
        { token: ', issued_at DESC', meaning: 'Controls *which* row comes first inside each workspace — `DESC` puts the newest invoice first so it wins!' },
      ],
      whenToUse: [
        'Use `DISTINCT ON` when you want exactly **1** winning row per group (latest login, newest invoice, cheapest vendor) with minimal boilerplate.',
        'Use `ROW_NUMBER() OVER (...)` instead if you need the **top 2 or top 3** per group, or if your SQL must stay portable to MySQL / SQL Server.',
      ],
      whyThisWay:
        'Once PostgreSQL sorts rows by `(workspace_id, issued_at DESC)`, all rows for a workspace sit right next to each other with the newest row on top. Emitting the first row of each group and ignoring duplicates takes a single linear pass — and can even use an index on `(workspace_id, issued_at DESC)` directly.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL (no DISTINCT ON — requires CTE + ROW_NUMBER()):\nWITH ranked AS (\n  SELECT *, ROW_NUMBER() OVER (PARTITION BY workspace_id ORDER BY issued_at DESC) AS rn\n  FROM invoices\n)\nSELECT workspace_id, invoice_code, amount, issued_at FROM ranked WHERE rn = 1;`,
        text: 'MySQL does **not** have `DISTINCT ON` (you must write a CTE/subquery with `ROW_NUMBER()`). `DISTINCT ON` is a PostgreSQL extension that developers immediately fall in love with!',
      },
    },
    solutionSql: `SELECT DISTINCT ON (workspace_id)
  workspace_id, invoice_code, amount, issued_at
FROM invoices
ORDER BY workspace_id, issued_at DESC;`,
    practice: [
      {
        id: 'pg-distinct-on-p1',
        title: 'Highest-Paid Employee per Department',
        difficulty: 'Warm-up',
        prompt: 'Using `DISTINCT ON (dept_id)`, return the **highest-paid employee** (`dept_id, full_name, salary`) for each non-NULL department, sorted by `dept_id ASC`.',
        starterSql: `SELECT * FROM employees;`,
        solutionSql: `SELECT DISTINCT ON (dept_id) dept_id, full_name, salary FROM employees WHERE dept_id IS NOT NULL ORDER BY dept_id, salary DESC, id ASC;`,
        expectedQuery: `SELECT DISTINCT ON (dept_id) dept_id, full_name, salary FROM employees WHERE dept_id IS NOT NULL ORDER BY dept_id, salary DESC, id ASC;`,
        hint: 'Filter `WHERE dept_id IS NOT NULL`, then `ORDER BY dept_id, salary DESC, id ASC`.',
        takeaway: '`DISTINCT ON` makes any "winner per category" query readable at a glance.',
        assertion: { mode: 'rows', orderMatters: true },
      },
      {
        id: 'pg-distinct-on-p2',
        title: 'Earliest Member per Workspace',
        difficulty: 'Practice',
        prompt: 'Find the **first person who joined** each workspace: return `workspace_id, full_name, joined_at` using `DISTINCT ON (workspace_id)` sorted by `workspace_id ASC`.',
        starterSql: `SELECT * FROM members;`,
        solutionSql: `SELECT DISTINCT ON (workspace_id) workspace_id, full_name, joined_at FROM members ORDER BY workspace_id, joined_at ASC;`,
        expectedQuery: `SELECT DISTINCT ON (workspace_id) workspace_id, full_name, joined_at FROM members ORDER BY workspace_id, joined_at ASC;`,
        hint: 'Change `DESC` to `ASC` on `joined_at` to keep the **earliest** row per workspace.',
        takeaway: 'Flipping `DESC` to `ASC` turns "latest per group" into "first-ever per group" cleanly.',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT DISTINCT ON (workspace_id)
  workspace_id, invoice_code, amount, issued_at
FROM invoices
ORDER BY workspace_id, issued_at DESC;`,
    hints: ['The first column in `ORDER BY` must match `DISTINCT ON (workspace_id)`.'],
    whyItWorks: 'PostgreSQL sorts rows by `(workspace_id, issued_at DESC)` and emits the first full row of each workspace.',
    relatedCommandIds: ['pg-distinct-on'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['invoices'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'pg-window-rank',
    number: 12,
    module: '2. Joins, CTEs & Superpowers',
    moduleOrder: 2,
    title: 'Salary Ranking with DENSE_RANK()',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Rank tied salaries cleanly per department.',
    prompt:
      'Return `dept_id`, `full_name`, `salary`, and `salary_rank` using `DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)` for employees with a non-NULL `dept_id` (ordered by `dept_id, salary_rank, full_name`).',
    realWorldImpact: 'Window functions keep every employee row intact while computing per-department ranks.',
    starterSql: `SELECT * FROM employees;`,
    syntaxBlocks: [
      {
        heading: 'Window ranking (DENSE_RANK)',
        description: 'Handles ties cleanly without skipping rank numbers (1, 2, 2, 3).',
        label: 'DENSE_RANK syntax',
        code: `SELECT\n  dept_id, full_name, salary,\n  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank\nFROM employees\nWHERE dept_id IS NOT NULL;`,
      },
    ],
    context: {
      background:
        '`GROUP BY` squashes all employees in a department into **one summary row**. What if you want to keep **every employee row visible** AND label each person with their rank inside their own department (#1 highest paid, #2, etc.)? That is exactly what **window functions** (`OVER (...)`) do.',
      syntaxBreakdown: [
        { token: 'DENSE_RANK()', meaning: 'Assigns ranks `1, 2, 2, 3` when two people tie for 2nd place (no gap after ties!).' },
        { token: 'OVER (...)', meaning: 'Turns the function into a **window function** — computes across a slice of rows *without collapsing them*.' },
        { token: 'PARTITION BY dept_id', meaning: 'Resets the ranking back to `1` inside each department (just like grouping, but keeps all rows).' },
        { token: 'ORDER BY salary DESC', meaning: 'Defines who gets rank `1` inside each department (highest salary first).' },
      ],
      whenToUse: [
        'Use `DENSE_RANK()` when tied values should share the same rank without gaps (e.g., "top 3 distinct salary tiers").',
        'Use `ROW_NUMBER()` when you need strictly unique sequential numbers (`1, 2, 3, 4`) for pagination or deduplication; use `RANK()` for Olympics-style gaps (`1, 2, 2, 4`).',
      ],
      whyThisWay:
        'Window functions run **after** `WHERE`, `GROUP BY`, and `HAVING`, but **before** the final `ORDER BY` and `LIMIT`. That lets you filter out invalid rows (`WHERE dept_id IS NOT NULL`) first, then rank only the remaining employees inside each department window.',
      compareNote: {
        label: 'Coming from MySQL?',
        text: 'Window functions (`ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`) use the **exact same ANSI SQL syntax** in MySQL 8+ and PostgreSQL! PostgreSQL has supported window functions since 8.4 and also allows named `WINDOW w AS (...)` definitions and `FILTER (WHERE ...)` on aggregates over windows.',
      },
    },
    solutionSql: `SELECT
  dept_id,
  full_name,
  salary,
  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id, salary_rank, full_name;`,
    practice: [
      {
        id: 'pg-window-rank-p1',
        title: 'Compare RANK vs DENSE_RANK on Ties',
        difficulty: 'Warm-up',
        prompt: 'Look at `Platform` (dept 1) where `Elena` and `Noah` tie at `180000`. Return `dept_id, full_name, salary`, `RANK() ... AS rnk`, and `DENSE_RANK() ... AS drnk` for `dept_id = 1` (ordered by `salary DESC, full_name`).',
        starterSql: `SELECT * FROM employees;`,
        solutionSql: `SELECT dept_id, full_name, salary, RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS drnk FROM employees WHERE dept_id = 1 ORDER BY salary DESC, full_name;`,
        expectedQuery: `SELECT dept_id, full_name, salary, RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS drnk FROM employees WHERE dept_id = 1 ORDER BY salary DESC, full_name;`,
        hint: 'Add both `RANK() OVER (...) AS rnk` and `DENSE_RANK() OVER (...) AS drnk` with `WHERE dept_id = 1`.',
        takeaway: 'Seeing `1, 2, 2` side by side helps you pick between `RANK()` (skips numbers) and `DENSE_RANK()` (no gaps).',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['dept_id', 'full_name', 'salary', 'rnk', 'drnk'] },
      },
      {
        id: 'pg-window-rank-p2',
        title: 'Running Total of Paid Invoices',
        difficulty: 'Deep dive',
        prompt: 'Calculate a running revenue total across `paid` invoices: return `id, invoice_code, amount`, and `SUM(amount) OVER (ORDER BY issued_at, id) AS running_total` ordered by `issued_at, id`.',
        starterSql: `SELECT * FROM invoices;`,
        solutionSql: `SELECT id, invoice_code, amount, SUM(amount) OVER (ORDER BY issued_at, id) AS running_total FROM invoices WHERE status = 'paid' ORDER BY issued_at, id;`,
        expectedQuery: `SELECT id, invoice_code, amount, SUM(amount) OVER (ORDER BY issued_at, id) AS running_total FROM invoices WHERE status = 'paid' ORDER BY issued_at, id;`,
        hint: 'Use `SUM(amount) OVER (ORDER BY issued_at, id) AS running_total` with `WHERE status = \'paid\'`.',
        takeaway: 'Adding `ORDER BY` inside `SUM(...) OVER (...)` transforms a plain total into a cumulative running sum!',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'invoice_code', 'amount', 'running_total'] },
      },
    ],
    expectedQuery: `SELECT
  dept_id,
  full_name,
  salary,
  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id, salary_rank, full_name;`,
    hints: ['Include `WHERE dept_id IS NOT NULL` and `ORDER BY dept_id, salary_rank, full_name`.'],
    whyItWorks: '`PARTITION BY dept_id` restarts ranking inside every department independently.',
    relatedCommandIds: ['pg-distinct-on'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['employees'],
    assertion: { mode: 'rows', orderMatters: true },
  },

  // =========================================================================
  // MODULE 3: Performance, B-Tree & GIN Indexes
  // =========================================================================
  {
    id: 'pg-explain-seq-scan',
    number: 13,
    module: '3. Performance & GIN Indexes',
    moduleOrder: 3,
    title: 'Eliminate a Seq Scan with B-Tree',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Add an index on audit_logs(action) and inspect Speed.',
    prompt:
      '`audit_logs` has 2,000 unindexed rows. Run `CREATE INDEX idx_audit_action ON audit_logs (action);` (click **Run**), then run the SELECT for `action = \'api_error\'` and check **Speed**!',
    realWorldImpact: 'Sequential scans turn quick lookups into major bottlenecks as tables grow past millions of rows.',
    starterSql: `SELECT * FROM audit_logs;`,
    buggySql: `SELECT id, workspace_id, severity, created_at
FROM audit_logs
WHERE action = 'api_error';`,
    syntaxBlocks: [
      {
        heading: 'Creating a B-Tree index',
        description: 'Run the CREATE INDEX command first (click Run), then check your SELECT query.',
        label: 'CREATE INDEX syntax',
        code: `CREATE INDEX idx_audit_action\nON audit_logs (action);`,
      },
    ],
    context: {
      background:
        'Without an index, finding `action = \'api_error\'` forces PostgreSQL to perform a **`Seq Scan`** (Sequential Scan) — literally reading **every single one** of the 2,000 rows in `audit_logs` from start to finish and checking the `WHERE` condition on each row. A **B-Tree index** acts like the sorted index in the back of a textbook, pointing straight to the matching rows.',
      syntaxBreakdown: [
        { token: 'CREATE INDEX name', meaning: 'Creates a separate sorted lookup structure on disk and names it (`idx_audit_action`).' },
        { token: 'ON audit_logs (action)', meaning: 'Builds the default **B-Tree** index keyed by the `action` column of `audit_logs`.' },
        { token: 'Bitmap Heap Scan', meaning: 'What you\'ll see in **Speed**: Postgres gathers matching row locations from `idx_audit_action` first, then reads only those table pages.' },
      ],
      whenToUse: [
        'Index columns that appear frequently in `WHERE`, `JOIN ... ON`, or `ORDER BY` on large tables.',
        'Don\'t blindly index every column — every `INSERT` / `UPDATE` / `DELETE` must update all indexes too, slowing down writes.',
      ],
      whyThisWay:
        'PostgreSQL stores table rows in an unordered **heap** (unlike MySQL InnoDB\'s clustered primary key table). A B-Tree index stores `(action_value → row location)` in sorted order, so finding `\'api_error\'` takes `O(log N)` hops instead of scanning the entire heap.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL EXPLAIN calls a full scan: type = ALL\n-- Postgres EXPLAIN calls it:     Seq Scan\n\n-- Postgres production tip (avoids locking writes):\nCREATE INDEX CONCURRENTLY idx_name ON table (col);`,
        text: 'Both use **B-Tree** indexes by default (`EXPLAIN` in Postgres uses `Seq Scan` instead of MySQL\'s `ALL`, and `Bitmap Heap Scan` / `Index Scan` instead of `range`/`ref`). In Postgres production DBs, remember `CREATE INDEX CONCURRENTLY` so writes aren\'t blocked while building!',
      },
    },
    solutionSql: `SELECT id, workspace_id, severity, created_at
FROM audit_logs
WHERE action = 'api_error';`,
    practice: [
      {
        id: 'pg-explain-seq-scan-p1',
        title: 'Measure Row Count by Action',
        difficulty: 'Warm-up',
        prompt: 'Before deciding what to index, check **data selectivity**! Group `audit_logs` by `action` and return `action, COUNT(*) AS row_count` sorted by `row_count DESC`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT action, COUNT(*) AS row_count FROM audit_logs GROUP BY action ORDER BY row_count DESC;`,
        expectedQuery: `SELECT action, COUNT(*) AS row_count FROM audit_logs GROUP BY action ORDER BY row_count DESC;`,
        hint: 'Group by `action` and sort `ORDER BY row_count DESC`.',
        takeaway: 'Indexes help most when a filter matches a **small fraction** of rows (high selectivity).',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['action', 'row_count'] },
      },
      {
        id: 'pg-explain-seq-scan-p2',
        title: 'Count Unique Values (Cardinality)',
        difficulty: 'Practice',
        prompt: 'Check the cardinality of `action`, `severity`, and `workspace_id` in one query: `COUNT(DISTINCT action) AS actions, COUNT(DISTINCT severity) AS severities, COUNT(DISTINCT workspace_id) AS workspaces`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT COUNT(DISTINCT action) AS actions, COUNT(DISTINCT severity) AS severities, COUNT(DISTINCT workspace_id) AS workspaces FROM audit_logs;`,
        expectedQuery: `SELECT COUNT(DISTINCT action) AS actions, COUNT(DISTINCT severity) AS severities, COUNT(DISTINCT workspace_id) AS workspaces FROM audit_logs;`,
        hint: 'Use `COUNT(DISTINCT column)` for all three columns.',
        takeaway: 'Low-cardinality columns (like 3 severities) rarely benefit from a standalone B-Tree index — combine them in a composite index instead.',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['actions', 'severities', 'workspaces'] },
      },
    ],
    expectedQuery: `SELECT id, workspace_id, severity, created_at
FROM audit_logs
WHERE action = 'api_error';`,
    hints: [
      'First run `CREATE INDEX idx_audit_action ON audit_logs (action);` (click Run).',
      'Then run the SELECT query for `WHERE action = \'api_error\'` and click Check Answer!',
    ],
    whyItWorks: 'PostgreSQL switches from `Seq Scan` (~2,000 rows) to an index lookup targeting only matching rows.',
    relatedCommandIds: ['pg-gin-index'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['audit_logs'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'audit_logs',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
      },
    },
  },
  {
    id: 'pg-explain-extract',
    number: 14,
    module: '3. Performance & GIN Indexes',
    moduleOrder: 3,
    title: 'Fix Non-Sargable EXTRACT(YEAR ...)',
    difficulty: 'Advanced',
    kind: 'break-and-fix',
    summary: 'Rewrite a function filter into a clean range so B-Tree works!',
    prompt:
      'Create an index `CREATE INDEX idx_audit_created ON audit_logs (created_at);` first. Notice `EXTRACT(YEAR FROM created_at) = 2026` STILL triggers a `Seq Scan`! Rewrite it as a half-open range (`>=` and `<`).',
    realWorldImpact: 'Wrapping indexed columns in functions disables B-Tree indexes in BOTH PostgreSQL and MySQL.',
    starterSql: `SELECT * FROM audit_logs;`,
    buggySql: `SELECT id, workspace_id, action, created_at
FROM audit_logs
WHERE EXTRACT(YEAR FROM created_at) = 2026;`,
    syntaxBlocks: [
      {
        heading: 'Index-friendly date range',
        description: 'Compare the raw timestamp column directly instead of calling EXTRACT().',
        label: 'Sargable range syntax',
        code: `CREATE INDEX idx_audit_created ON audit_logs (created_at);\n\nWHERE created_at >= '2026-01-01'\n  AND created_at < '2027-01-01';`,
      },
    ],
    context: {
      background:
        'One of the sneakiest performance traps in SQL is creating an index on `created_at` and then **accidentally disabling it** by wrapping the column inside a function like `EXTRACT(YEAR FROM created_at) = 2026`. Rewriting that filter as a direct **half-open range** (`>= start AND < next_year`) makes it **sargable** ("Search ARGument ABLE") so PostgreSQL can jump straight into your B-Tree index.',
      syntaxBreakdown: [
        { token: 'EXTRACT(YEAR FROM col)', meaning: 'Calls a function on **every row** to pull out the year — hides the raw timestamp value from the B-Tree index!' },
        { token: ">= '2026-01-01'", meaning: 'Includes the very first microsecond of 2026 (`2026-01-01 00:00:00`).' },
        { token: "< '2027-01-01'", meaning: 'Excludes 2027 while keeping **every** timestamp on Dec 31, 2026 (even `23:59:59.999999` — safer than `BETWEEN`!).' },
      ],
      whenToUse: [
        'Always filter indexed `DATE` / `TIMESTAMPTZ` columns using `>= start AND < end` instead of `EXTRACT(...)`, `DATE_TRUNC(...)`, or `TO_CHAR(...)`.',
        'Avoid `BETWEEN \'2026-01-01\' AND \'2026-12-31\'` for timestamps — it silently misses rows on Dec 31 after `00:00:00`!',
      ],
      whyThisWay:
        'The B-Tree index stores **sorted raw timestamps** (`2024-03-11`, `2025-07-02`, `2026-01-01`…), *not* precomputed years. When you ask for `EXTRACT(YEAR FROM created_at) = 2026`, PostgreSQL can\'t binary-search a function result — so it falls back to `Seq Scan` and runs `EXTRACT()` on all 2,000 rows.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL trap:    WHERE YEAR(created_at) = 2026\n-- Postgres trap: WHERE EXTRACT(YEAR FROM created_at) = 2026\n\n-- Best fix in BOTH databases:\nWHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'`,
        text: 'Same exact trap as MySQL\'s `YEAR(created_at) = 2026`! PostgreSQL also lets you build **expression indexes** (`CREATE INDEX ON audit_logs (EXTRACT(YEAR FROM created_at))`) when a rewrite isn\'t possible — though a plain range query is almost always cleaner.',
      },
    },
    solutionSql: `SELECT id, workspace_id, action, created_at
FROM audit_logs
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';`,
    practice: [
      {
        id: 'pg-explain-extract-p1',
        title: 'Sargable Single-Month Range',
        difficulty: 'Warm-up',
        prompt: 'Write an index-friendly range for **January 2026 only** (avoid `EXTRACT`): return `COUNT(*) AS jan_count` from `audit_logs`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT COUNT(*) AS jan_count FROM audit_logs WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01';`,
        expectedQuery: `SELECT COUNT(*) AS jan_count FROM audit_logs WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01';`,
        hint: 'Use `>= \'2026-01-01\' AND < \'2026-02-01\'` so every microsecond of Jan 31 is included!',
        takeaway: 'Half-open intervals (`>= start AND < next_month`) eliminate leap-year and `23:59:59` edge-case bugs completely.',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['jan_count'] },
      },
      {
        id: 'pg-explain-extract-p2',
        title: 'Compare Row Counts Across Years',
        difficulty: 'Practice',
        prompt: 'Using `FILTER (WHERE ...)` with sargable ranges, count rows for `2024`, `2025`, and `2026` (`y2024, y2025, y2026`) in one scan of `audit_logs`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT COUNT(*) FILTER (WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01') AS y2024, COUNT(*) FILTER (WHERE created_at >= '2025-01-01' AND created_at < '2026-01-01') AS y2025, COUNT(*) FILTER (WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01') AS y2026 FROM audit_logs;`,
        expectedQuery: `SELECT COUNT(*) FILTER (WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01') AS y2024, COUNT(*) FILTER (WHERE created_at >= '2025-01-01' AND created_at < '2026-01-01') AS y2025, COUNT(*) FILTER (WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01') AS y2026 FROM audit_logs;`,
        hint: 'Write three `COUNT(*) FILTER (WHERE created_at >= ... AND created_at < ...)` expressions.',
        takeaway: 'Notice how `2026` is only ~10% of the table — which is why Postgres gladly switches from `Seq Scan` to your B-Tree index!',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['y2024', 'y2025', 'y2026'] },
      },
    ],
    expectedQuery: `SELECT id, workspace_id, action, created_at
FROM audit_logs
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';`,
    hints: [
      'Create `idx_audit_created` first (click Run).',
      'Then replace `EXTRACT(YEAR FROM created_at) = 2026` with `created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\'`.',
    ],
    whyItWorks: 'The B-Tree stores raw timestamps in order, so a direct range lets PostgreSQL jump straight to 2026.',
    relatedCommandIds: ['pg-gin-index'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['audit_logs'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'audit_logs',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
      },
    },
  },
  {
    id: 'pg-gin-jsonb',
    number: 15,
    module: '3. Performance & GIN Indexes',
    moduleOrder: 3,
    title: 'Index JSONB with a GIN Index',
    difficulty: 'Advanced',
    kind: 'build',
    summary: 'PostgreSQL\'s signature superpower for fast JSONB @> queries!',
    prompt:
      'Run `CREATE INDEX idx_audit_payload_gin ON audit_logs USING gin (payload);` (click **Run**), then query `SELECT id, action, payload FROM audit_logs WHERE payload @> \'{"status": 500}\'::jsonb;` and watch PostgreSQL use your **GIN index**!',
    realWorldImpact: 'GIN indexes make arbitrary nested JSONB containment filters blazingly fast in production.',
    starterSql: `SELECT * FROM audit_logs;`,
    syntaxBlocks: [
      {
        heading: 'Creating a GIN index for JSONB',
        description: 'GIN indexes every key/value inside JSONB so @> containment avoids Seq Scan.',
        label: 'GIN index syntax',
        code: `CREATE INDEX idx_audit_payload_gin\nON audit_logs USING gin (payload);\n\nSELECT id, action, payload\nFROM audit_logs\nWHERE payload @> '{"status": 500}'::jsonb;`,
      },
    ],
    context: {
      background:
        'A normal B-Tree index can only sort a column **as one whole value** — it has no idea what nested keys live *inside* a `JSONB` object like `{"source": "api", "status": 500, "retry": true}`. **GIN** ("Generalized Inverted Index") solves this by indexing **every key and value inside the JSONB** so `@>` containment queries stay lightning fast even on millions of rows.',
      syntaxBreakdown: [
        { token: 'USING gin (payload)', meaning: 'Tells PostgreSQL to build a **GIN inverted index** instead of the default B-Tree index.' },
        { token: "payload @> '{\"status\": 500}'::jsonb", meaning: 'Checks whether the JSONB document contains `"status": 500` anywhere at the top level (even if extra keys exist).' },
        { token: 'Bitmap Index Scan', meaning: 'GIN finds the exact row IDs matching `"status": 500` in the inverted index, then fetches only those heap pages.' },
      ],
      whenToUse: [
        'Use **GIN** indexes for `JSONB` columns queried with `@>`, `?`, `?|`, `?&`, as well as `TEXT[]` arrays and full-text search (`tsvector`).',
        'Note: a GIN index does NOT speed up `payload ->> \'status\' = \'500\'` directly — for single-key equality like that, you\'d either rewrite with `@>` or use a B-Tree expression index on `(payload ->> \'status\')`.',
      ],
      whyThisWay:
        'Think of GIN like a **book\'s reverse glossary**: instead of mapping `row → JSON document`, it maps `key/value token → list of rows containing it` (e.g., `"status": 500 → [row 14, row 52, …]`). That makes containment checks almost instant, at the tradeoff of slightly larger index size and slower writes.',
      compareNote: {
        label: 'Coming from MySQL?',
        code: `-- MySQL (cannot index raw JSON directly):\nALTER TABLE audit_logs\n  ADD status INT AS (payload->>'$.status') VIRTUAL,\n  ADD INDEX idx_status (status);\n\n-- Postgres (1 line, indexes ALL nested keys natively!):\nCREATE INDEX idx_audit_payload_gin ON audit_logs USING gin (payload);`,
        text: 'This is one of PostgreSQL\'s **biggest superpowers over MySQL**. In MySQL, indexing JSON requires creating a separate generated virtual column per field (or multi-valued index for arrays). Postgres indexes the entire `JSONB` structure natively with a single `USING gin` line!',
      },
    },
    solutionSql: `SELECT id, action, payload
FROM audit_logs
WHERE payload @> '{"status": 500}'::jsonb;`,
    practice: [
      {
        id: 'pg-gin-jsonb-p1',
        title: 'Multi-Key JSONB Containment',
        difficulty: 'Warm-up',
        prompt: 'Count how many `audit_logs` rows match **both** `"status": 500` **and** `"source": "api"` inside `payload` (`api_500_count`) using a single `@>` operator.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT COUNT(*) AS api_500_count FROM audit_logs WHERE payload @> '{"status": 500, "source": "api"}'::jsonb;`,
        expectedQuery: `SELECT COUNT(*) AS api_500_count FROM audit_logs WHERE payload @> '{"status": 500, "source": "api"}'::jsonb;`,
        hint: 'Combine both keys in one object: `WHERE payload @> \'{"status": 500, "source": "api"}\'::jsonb`.',
        takeaway: 'One GIN index handles arbitrary combinations of keys inside `@>` — no separate composite index per pair needed!',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['api_500_count'] },
      },
      {
        id: 'pg-gin-jsonb-p2',
        title: 'Group Logs by JSONB Field',
        difficulty: 'Practice',
        prompt: 'Count `audit_logs` by `payload ->> \'source\' AS source` (`COUNT(*) AS log_count`) ordered by `log_count DESC, source ASC`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT payload ->> 'source' AS source, COUNT(*) AS log_count FROM audit_logs GROUP BY source ORDER BY log_count DESC, source ASC;`,
        expectedQuery: `SELECT payload ->> 'source' AS source, COUNT(*) AS log_count FROM audit_logs GROUP BY source ORDER BY log_count DESC, source ASC;`,
        hint: 'Select `payload ->> \'source\' AS source, COUNT(*) AS log_count` and `GROUP BY source`.',
        takeaway: 'You can group, sort, and aggregate straight on extracted JSONB text fields just like ordinary columns.',
        assertion: { mode: 'rows', orderMatters: true, requireColumns: ['source', 'log_count'] },
      },
    ],
    expectedQuery: `SELECT id, action, payload
FROM audit_logs
WHERE payload @> '{"status": 500}'::jsonb;`,
    hints: [
      'First run `CREATE INDEX idx_audit_payload_gin ON audit_logs USING gin (payload);`.',
      'Then run the SELECT with `WHERE payload @> \'{"status": 500}\'::jsonb`.',
    ],
    whyItWorks: 'Unlike B-Tree, GIN creates an inverted index over every nested JSONB key and value.',
    relatedCommandIds: ['pg-gin-index', 'pg-jsonb'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['audit_logs'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'audit_logs',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
      },
    },
  },
  {
    id: 'pg-composite-index',
    number: 16,
    module: '3. Performance & GIN Indexes',
    moduleOrder: 3,
    title: 'Composite Index (Equality + Range)',
    difficulty: 'Advanced',
    kind: 'build',
    summary: 'Follow the ESR rule on PostgreSQL B-Tree composite indexes.',
    prompt:
      'Create a composite index on `(action, severity, created_at)`: `CREATE INDEX idx_audit_esr ON audit_logs (action, severity, created_at);` (click **Run**), then select `id, action, severity, created_at` for `action = \'api_error\'`, `severity = \'error\'`, and `created_at >= \'2026-01-01\'`!',
    realWorldImpact: 'Putting equality columns before range columns lets Postgres narrow to a tiny sorted slice immediately.',
    starterSql: `SELECT * FROM audit_logs;`,
    syntaxBlocks: [
      {
        heading: 'Composite B-Tree index',
        description: 'Equality columns first (action, severity), range column last (created_at).',
        label: 'Composite index syntax',
        code: `CREATE INDEX idx_audit_esr\nON audit_logs (action, severity, created_at);`,
      },
    ],
    context: {
      background:
        'Real queries rarely filter by just **one** column — here we filter by `action = \'api_error\'`, `severity = \'error\'`, AND `created_at >= \'2026-01-01\'`. A **composite (multi-column) index** combines them into one sorted B-Tree — and the **order of columns** determines whether it flies or stalls.',
      syntaxBreakdown: [
        { token: '(action, severity, created_at)', meaning: 'Sorts entries **left to right**: first by `action`, then ties by `severity`, then ties by `created_at`.' },
        { token: 'Equality first', meaning: '`action = ...` and `severity = ...` pinpoint a single exact slice of the B-Tree.' },
        { token: 'Range last', meaning: '`created_at >= ...` sits *after* equality columns so all matching timestamps are **contiguous** and scanned in one sweep.' },
      ],
      whenToUse: [
        'Follow the **ESR rule** (**E**quality → **S**ort → **R**ange) when ordering columns in a composite B-Tree index.',
        'Remember the **leftmost prefix rule**: an index on `(action, severity, created_at)` also helps queries filtering only `action`, or `(action, severity)` — but usually NOT `severity` alone!',
      ],
      whyThisWay:
        'Imagine a phone book sorted by `(LastName, FirstName, City)`. If you know exact `LastName` and `FirstName`, all matching cities sit together in one tight spot. If you put the **range column first** (`created_at >= \'2026-01-01\'`), matching `api_error` rows are scattered across *every* timestamp in 2026 — forcing far more index scanning!',
      compareNote: {
        label: 'Coming from MySQL?',
        text: 'Composite B-Tree column ordering (**ESR rule** & leftmost prefix) works the **exact same way** in MySQL InnoDB and PostgreSQL! One bonus in Postgres: **partial indexes** (`WHERE severity = \'error\'`) let you keep the index tiny when you only ever query a rare subset of rows.',
      },
    },
    solutionSql: `SELECT id, action, severity, created_at
FROM audit_logs
WHERE action = 'api_error'
  AND severity = 'error'
  AND created_at >= '2026-01-01';`,
    practice: [
      {
        id: 'pg-composite-index-p1',
        title: 'Leftmost Prefix Slice',
        difficulty: 'Warm-up',
        prompt: 'Count rows matching the first two columns of `(action, severity, created_at)`: `action = \'api_error\'` and `severity = \'error\'` (`err_count`).',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT COUNT(*) AS err_count FROM audit_logs WHERE action = 'api_error' AND severity = 'error';`,
        expectedQuery: `SELECT COUNT(*) AS err_count FROM audit_logs WHERE action = 'api_error' AND severity = 'error';`,
        hint: 'Filter `WHERE action = \'api_error\' AND severity = \'error\'`.',
        takeaway: 'One composite index `(action, severity, created_at)` serves both 2-column and 3-column prefix lookups!',
        assertion: { mode: 'rows', orderMatters: false, requireColumns: ['err_count'] },
      },
      {
        id: 'pg-composite-index-p2',
        title: 'Latest 5 Critical API Errors',
        difficulty: 'Deep dive',
        prompt: 'Return the **5 most recent** `api_error` logs with `severity = \'error\'` (`id, workspace_id, created_at`), sorted by `created_at DESC LIMIT 5`.',
        starterSql: `SELECT * FROM audit_logs;`,
        solutionSql: `SELECT id, workspace_id, created_at FROM audit_logs WHERE action = 'api_error' AND severity = 'error' ORDER BY created_at DESC LIMIT 5;`,
        expectedQuery: `SELECT id, workspace_id, created_at FROM audit_logs WHERE action = 'api_error' AND severity = 'error' ORDER BY created_at DESC LIMIT 5;`,
        hint: 'Add `ORDER BY created_at DESC LIMIT 5` — PostgreSQL walks the composite index backwards!',
        takeaway: 'A B-Tree index sorted by `(action, severity, created_at)` can satisfy `ORDER BY created_at DESC LIMIT 5` with zero extra sort!',
        assertion: { mode: 'rows', orderMatters: true },
      },
    ],
    expectedQuery: `SELECT id, action, severity, created_at
FROM audit_logs
WHERE action = 'api_error'
  AND severity = 'error'
  AND created_at >= '2026-01-01';`,
    hints: [
      'First run `CREATE INDEX idx_audit_esr ON audit_logs (action, severity, created_at);`.',
      'Then run the SELECT query filtering by `action`, `severity`, and `created_at`.',
    ],
    whyItWorks: 'Composite B-Trees sort by left-to-right columns, keeping matching `(action, severity)` rows contiguous by date.',
    relatedCommandIds: ['pg-gin-index'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['audit_logs'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'audit_logs',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
      },
    },
  },
];
