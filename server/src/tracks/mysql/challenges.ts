import { Challenge } from '../../core/types';

export const mysqlChallenges: Challenge[] = [
  // =========================================================================
  // MODULE 0: Start Here — Your First SQL Commands (Zero SQL Needed!)
  // =========================================================================
  {
    id: 'basics-select-all',
    number: 1,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'See Everything in a Table',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Your very first SQL command: SELECT * FROM table.',
    prompt:
      '`SELECT` means "show me", `*` means "every column", and `FROM orders` picks the table. Edit the query to show every row from `products` instead — watch the output update live as you type!',
    realWorldImpact:
      'Every SQL journey starts here: quickly inspecting what lives inside a table before filtering or summarizing it.',
    starterSql: `SELECT * FROM orders;`,
    syntaxBlocks: [
      {
        heading: 'Selecting all columns',
        description: 'Use * after SELECT to show every column and every row in a table.',
        label: 'Select query for all columns',
        code: `SELECT *\nFROM table_name;`,
      },
    ],
    solutionSql: `SELECT * FROM products;`,
    expectedQuery: `SELECT * FROM products;`,
    hints: [
      'Replace `orders` with `products`.',
      'The output table updates automatically as soon as your query is valid!',
    ],
    whyItWorks:
      '`SELECT * FROM table_name` tells MySQL to read all columns and all rows from the chosen table.',
    relatedCommandIds: ['select'],
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    tablesInvolved: ['products', 'orders'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'basics-pick-columns',
    number: 2,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Pick Only the Columns You Need',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'List specific column names separated by commas.',
    prompt:
      'Instead of `*`, list the exact columns you want separated by commas. Change the query to show only `name` and `price` from `products`.',
    realWorldImpact:
      'Real apps almost never use `SELECT *` — asking only for the columns you need makes queries cleaner and faster.',
    starterSql: `SELECT * FROM products;`,
    syntaxBlocks: [
      {
        heading: 'Selecting specific columns',
        description: 'List the exact column names you want separated by commas.',
        label: 'Select query for specific columns',
        code: `SELECT column1, column2, …\nFROM table_name;`,
      },
    ],
    solutionSql: `SELECT name, price FROM products;`,
    expectedQuery: `SELECT name, price FROM products;`,
    hints: [
      'Look at the column headers in the `products` table above.',
      'Replace `*` with `name, price`.',
    ],
    whyItWorks:
      'Listing column names explicitly tells MySQL to project only those fields in the exact order you wrote them.',
    relatedCommandIds: ['select'],
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    tablesInvolved: ['products'],
    assertion: { mode: 'rows', orderMatters: false, requireColumns: ['name', 'price'] },
  },
  {
    id: 'basics-where-equals',
    number: 3,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Filter Rows with WHERE',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Keep only rows matching a condition.',
    prompt:
      '`WHERE` keeps only the rows that match your rule. Right now this shows all orders — add a `WHERE` filter so only orders with `status` equal to `\'shipped\'` appear.',
    realWorldImpact:
      'Almost every real query uses `WHERE` to narrow millions of rows down to the handful your user asked for.',
    starterSql: `SELECT * FROM orders;`,
    syntaxBlocks: [
      {
        heading: 'Filtering rows with WHERE',
        description: 'Keep only the rows that match a condition. Text values go inside single quotes.',
        label: 'Select query with text filter',
        code: `SELECT column1, column2\nFROM table_name\nWHERE column = 'value';`,
      },
    ],
    solutionSql: `SELECT order_code, status, total_amount
FROM orders
WHERE status = 'shipped';`,
    expectedQuery: `SELECT order_code, status, total_amount
FROM orders
WHERE status = 'shipped';`,
    hints: [
      'Text values in SQL always go inside single quotes, like `\'shipped\'`.',
      'Change `\'paid\'` to `\'shipped\'` and watch the table update immediately.',
    ],
    whyItWorks:
      'MySQL checks the `WHERE` condition against every row in `orders` and keeps only the rows where the condition is true.',
    relatedCommandIds: ['where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'basics-where-numbers',
    number: 4,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Compare Numbers with > and <',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Filter numeric columns without quotes.',
    prompt:
      'Numbers do NOT need quotes. Find products whose `price` is greater than `300` — show `name` and `price`.',
    realWorldImpact:
      'Price filters, inventory alerts, and threshold dashboards all rely on `>`, `>=`, `<`, `<=`, and `!=`.',
    starterSql: `SELECT * FROM products;`,
    syntaxBlocks: [
      {
        heading: 'Comparing numbers',
        description: 'Use >, >=, <, <=, =, or != without quotes around numbers.',
        label: 'Select query with numeric filter',
        code: `SELECT column1, column2\nFROM table_name\nWHERE price > 300;`,
      },
    ],
    solutionSql: `SELECT name, price
FROM products
WHERE price > 300;`,
    expectedQuery: `SELECT name, price
FROM products
WHERE price > 300;`,
    hints: [
      'Notice how numbers like `300` have no quotes around them.',
      'Change `100` to `300`.',
    ],
    whyItWorks:
      'Numeric comparisons check each row\'s stored `DECIMAL` value directly without string conversion.',
    relatedCommandIds: ['where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['products'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'basics-and-filter',
    number: 5,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Combine Rules with AND',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Match rows that satisfy two conditions at once.',
    prompt:
      'Use `AND` when **both** rules must be true. Show `order_code`, `status`, and `total_amount` for orders that are `\'paid\'` **AND** have `total_amount >= 500`.',
    realWorldImpact:
      'Search screens and reports combine multiple filters together (`status = \'paid\' AND total_amount >= 500`).',
    starterSql: `SELECT * FROM orders;`,
    syntaxBlocks: [
      {
        heading: 'Combining conditions with AND / OR',
        description: 'AND requires both rules to be true. OR requires at least one rule to be true.',
        label: 'Select query with multiple filters',
        code: `SELECT column1, column2\nFROM table_name\nWHERE condition1 AND condition2;`,
      },
    ],
    solutionSql: `SELECT order_code, status, total_amount
FROM orders
WHERE status = 'paid' AND total_amount >= 500;`,
    expectedQuery: `SELECT order_code, status, total_amount
FROM orders
WHERE status = 'paid' AND total_amount >= 500;`,
    hints: [
      'Add `AND total_amount >= 500` at the end of the `WHERE` line.',
    ],
    whyItWorks:
      '`AND` requires both sides to evaluate to TRUE for a row to pass through to the output.',
    relatedCommandIds: ['where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'basics-order-limit',
    number: 6,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Sort & Take the Top Results',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Combine ORDER BY DESC with LIMIT to build leaderboards.',
    prompt:
      '`ORDER BY` sorts rows (`ASC` = low to high, `DESC` = high to low) and `LIMIT` keeps only the first few. Show the **top 3 most expensive** products (`name`, `price`).',
    realWorldImpact:
      'Leaderboards, recent activity feeds, and pagination all combine `ORDER BY` with `LIMIT`.',
    starterSql: `SELECT * FROM products;`,
    syntaxBlocks: [
      {
        heading: 'Sorting and limiting results',
        description: 'Sort rows with ORDER BY (ASC or DESC), then keep only the first few with LIMIT.',
        label: 'Select query with sorting and limit',
        code: `SELECT column1, column2\nFROM table_name\nORDER BY column DESC\nLIMIT num_rows;`,
      },
    ],
    solutionSql: `SELECT name, price
FROM products
ORDER BY price DESC
LIMIT 3;`,
    expectedQuery: `SELECT name, price
FROM products
ORDER BY price DESC
LIMIT 3;`,
    hints: [
      'Change `ASC` to `DESC` so the highest prices jump to the top.',
      'Change `LIMIT 5` to `LIMIT 3`.',
    ],
    whyItWorks:
      'MySQL sorts the filtered rows first (`ORDER BY`), and only at the very end slices off the top 3 rows (`LIMIT 3`).',
    relatedCommandIds: ['select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['products'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'basics-distinct',
    number: 7,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Remove Duplicates with DISTINCT',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'See the unique values in a column.',
    prompt:
      'Add `DISTINCT` right after `SELECT` to list each unique `country` from `customers` only once (sorted alphabetically).',
    realWorldImpact:
      'Great for populating dropdown menus and quickly discovering what distinct categories or countries exist in a dataset.',
    starterSql: `SELECT * FROM customers;`,
    syntaxBlocks: [
      {
        heading: 'Removing duplicates with DISTINCT',
        description: 'Add DISTINCT right after SELECT to return each unique value only once.',
        label: 'Select query with unique values',
        code: `SELECT DISTINCT column\nFROM table_name\nORDER BY column;`,
      },
    ],
    solutionSql: `SELECT DISTINCT country
FROM customers
ORDER BY country;`,
    expectedQuery: `SELECT DISTINCT country
FROM customers
ORDER BY country;`,
    hints: [
      'Right now `USA` shows up 3 times!',
      'Write `SELECT DISTINCT country` on line 1.',
    ],
    whyItWorks:
      '`DISTINCT` collapses exact duplicate result rows so each unique value appears just once.',
    relatedCommandIds: ['select'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['customers'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'basics-count-sum',
    number: 8,
    module: '0. Start Here — First Commands',
    moduleOrder: 0,
    title: 'Count and Total Rows',
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Summarize a whole table with COUNT(*) and SUM().',
    prompt:
      '`COUNT(*)` counts how many rows match, and `SUM(total_amount)` adds them up. Return `order_count` and `total_revenue` for all `\'paid\'` orders.',
    realWorldImpact:
      'KPI cards on every dashboard — total users, total revenue, orders today — are powered by `COUNT()` and `SUM()`.',
    starterSql: `SELECT * FROM orders;`,
    syntaxBlocks: [
      {
        heading: 'Counting and summing rows',
        description: 'COUNT(*) counts matching rows, SUM(column) adds numbers together, and AS names the column.',
        label: 'Select query with summary functions',
        code: `SELECT\n  COUNT(*) AS total_rows,\n  SUM(amount) AS total_amount\nFROM table_name\nWHERE condition;`,
      },
    ],
    solutionSql: `SELECT
  COUNT(*) AS order_count,
  SUM(total_amount) AS total_revenue
FROM orders
WHERE status = 'paid';`,
    expectedQuery: `SELECT
  COUNT(*) AS order_count,
  SUM(total_amount) AS total_revenue
FROM orders
WHERE status = 'paid';`,
    hints: [
      'Replace `0` with `SUM(total_amount)`.',
      'Watch the single summary row update live as soon as you type it!',
    ],
    whyItWorks:
      'Aggregate functions turn many matching rows into a single summary number.',
    relatedCommandIds: ['group-by'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: false, requireColumns: ['order_count', 'total_revenue'] },
  },

  // =========================================================================
  // MODULE 1: Execution Order & Foundations
  // =========================================================================
  {
    id: 'exec-order-alias',
    number: 9,
    module: '1. Execution Order & Foundations',
    moduleOrder: 1,
    title: 'Fix the WHERE Alias Crash',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Understand why SELECT aliases throw Error 1054 inside WHERE.',
    prompt:
      'A junior developer wrote this query to find paid orders whose net total (after discount) is over 500, sorted highest first. It crashes with Error 1054. Fix it so it returns `order_code` and `net_total`!',
    realWorldImpact:
      'This is the #1 error beginners hit on day one — because SQL reads top-down (SELECT first) but executes bottom-up (FROM → WHERE → GROUP BY → SELECT → ORDER BY).',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT order_code, total_amount - discount_amount AS net_total
FROM orders
WHERE status = 'paid' AND net_total > 500
ORDER BY net_total DESC;`,
    solutionSql: `SELECT order_code, total_amount - discount_amount AS net_total
FROM orders
WHERE status = 'paid' AND (total_amount - discount_amount) > 500
ORDER BY net_total DESC;`,
    expectedQuery: `SELECT order_code, total_amount - discount_amount AS net_total
FROM orders
WHERE status = 'paid' AND (total_amount - discount_amount) > 500
ORDER BY net_total DESC;`,
    hints: [
      'Click "Run" first and read the Error Coach diagnosis!',
      'In WHERE, `net_total` has not been created yet. Repeat the expression `total_amount - discount_amount > 500` inside WHERE (or use a CTE).',
      'Notice that ORDER BY *can* keep using `net_total` because ORDER BY runs after SELECT.',
    ],
    whyItWorks:
      'MySQL evaluates WHERE before SELECT. Therefore SELECT aliases do not exist yet during row filtering. ORDER BY runs AFTER SELECT, which is why `ORDER BY net_total DESC` is completely valid.',
    relatedCommandIds: ['select', 'where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true, requireColumns: ['order_code', 'net_total'] },
  },
  {
    id: 'null-equals-trap',
    number: 10,
    module: '1. Execution Order & Foundations',
    moduleOrder: 1,
    title: 'The "= NULL" Silent Zero-Row Bug',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'See SQL three-valued logic wipe out every single row with zero errors.',
    prompt:
      'Support wants to find every customer missing a phone number (`id`, `full_name`, `email`). The query below runs with NO error — yet returns 0 rows! Fix it.',
    realWorldImpact:
      'Silent logic bugs are far more dangerous than syntax errors: your app ships fine, alerts never fire, and emails never reach affected users.',
    starterSql: `SELECT * FROM customers;`,
    buggySql: `SELECT id, full_name, email
FROM customers
WHERE phone = NULL
ORDER BY id;`,
    solutionSql: `SELECT id, full_name, email
FROM customers
WHERE phone IS NULL
ORDER BY id;`,
    expectedQuery: `SELECT id, full_name, email
FROM customers
WHERE phone IS NULL
ORDER BY id;`,
    hints: [
      'Open the Visual Tracer tab and watch step 2 (WHERE): all 10 rows vanish!',
      'In SQL, `NULL = NULL` evaluates to `UNKNOWN`, not `TRUE`.',
      'Replace `phone = NULL` with `phone IS NULL`.',
    ],
    whyItWorks:
      'NULL means "unknown / absent value". Comparing anything to NULL using `=` or `!=` yields `UNKNOWN`, which WHERE discards. Always test NULLs with `IS NULL`, `IS NOT NULL`, or MySQL\'s null-safe `<=>`.',
    relatedCommandIds: ['null', 'where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['customers'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'empty-vs-null',
    number: 11,
    module: '1. Execution Order & Foundations',
    moduleOrder: 1,
    title: "NULL vs '' vs Literal 'NULL'",
    difficulty: 'Beginner',
    kind: 'build',
    summary: 'Distinguish truly missing data from empty strings and bad CSV imports.',
    prompt:
      'Our `customers` table has dirty `referral_code` values: actual `NULL`, empty string `\'\'`, and even the literal string `\'NULL\'` from a bad CSV import! Return `id`, `full_name`, and `referral_code` for ALL customers who do NOT have a real referral code (sorted by `id`).',
    realWorldImpact:
      'CSV imports and frontend forms frequently insert `\'\'` or `"NULL"` instead of SQL `NULL`. Relying on `IS NULL` alone silently misses them.',
    starterSql: `SELECT * FROM customers;`,
    solutionSql: `SELECT id, full_name, referral_code
FROM customers
WHERE referral_code IS NULL
   OR TRIM(referral_code) = ''
   OR UPPER(TRIM(referral_code)) = 'NULL'
ORDER BY id;`,
    expectedQuery: `SELECT id, full_name, referral_code
FROM customers
WHERE referral_code IS NULL
   OR TRIM(referral_code) = ''
   OR UPPER(TRIM(referral_code)) = 'NULL'
ORDER BY id;`,
    hints: [
      'First run `SELECT id, full_name, referral_code FROM customers;` to inspect the actual values.',
      'Check for `IS NULL`, empty string `\'\'`, AND the literal string `\'NULL\'`!',
    ],
    whyItWorks:
      'Only `NULL` represents absence of a value in SQL. `\'\'` is a 0-length string, and `\'NULL\'` is a 4-character word. Cleaning dirty data requires handling all three cases explicitly.',
    relatedCommandIds: ['null', 'where'],
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    tablesInvolved: ['customers'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'and-or-precedence',
    number: 12,
    module: '1. Execution Order & Foundations',
    moduleOrder: 1,
    title: 'Fix the Multi-Tenant AND/OR Data Leak',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Stop operator precedence from leaking Tenant 2 orders to Tenant 1.',
    prompt:
      'SECURITY BUG! This query is supposed to show `order_code`, `tenant_id`, and `status` for Tenant 1\'s orders that are either `paid` or `pending` (sorted by `order_code`). Right now it is leaking Tenant 2\'s pending orders! Fix it.',
    realWorldImpact:
      'Missing parentheses around `OR` conditions next to `tenant_id = ?` is a real-world multi-tenant security breach vector.',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT order_code, tenant_id, status
FROM orders
WHERE tenant_id = 1 AND status = 'paid' OR status = 'pending'
ORDER BY order_code;`,
    solutionSql: `SELECT order_code, tenant_id, status
FROM orders
WHERE tenant_id = 1 AND status IN ('paid', 'pending')
ORDER BY order_code;`,
    expectedQuery: `SELECT order_code, tenant_id, status
FROM orders
WHERE tenant_id = 1 AND (status = 'paid' OR status = 'pending')
ORDER BY order_code;`,
    hints: [
      'In SQL, `AND` has higher precedence than `OR`. So MySQL reads this as `(tenant_id = 1 AND status = \'paid\') OR status = \'pending\'`.',
      'Wrap the OR condition in parentheses `(...)`, or use `status IN (\'paid\', \'pending\')`.',
    ],
    whyItWorks:
      'Because `AND` binds tighter than `OR`, every `pending` order from Tenant 2 matched the standalone right branch of `OR`. Parentheses or `IN (...)` eliminate the ambiguity cleanly.',
    relatedCommandIds: ['where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },

  // =========================================================================
  // MODULE 2: Filtering, Dates & Strings
  // =========================================================================
  {
    id: 'between-datetime-bug',
    number: 13,
    module: '2. Filtering, Dates & Strings',
    moduleOrder: 2,
    title: 'Missing Revenue on January 31st',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Fix the classic BETWEEN trap on DATETIME columns.',
    prompt:
      'Finance says January 2026 orders are missing two big purchases from January 31st! This query uses `BETWEEN` on a `DATETIME` column. Fix it to capture the ENTIRE month of January 2026 (`order_code`, `total_amount`, `created_at` ordered by `created_at`).',
    realWorldImpact:
      'Monthly revenue reports and billing jobs silently drop the final day of every month when developers pass date strings to `BETWEEN` on `DATETIME` columns.',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT order_code, total_amount, created_at
FROM orders
WHERE created_at BETWEEN '2026-01-01' AND '2026-01-31'
ORDER BY created_at;`,
    solutionSql: `SELECT order_code, total_amount, created_at
FROM orders
WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01'
ORDER BY created_at;`,
    expectedQuery: `SELECT order_code, total_amount, created_at
FROM orders
WHERE created_at >= '2026-01-01' AND created_at < '2026-02-01'
ORDER BY created_at;`,
    hints: [
      'MySQL expands `\'2026-01-31\'` to `\'2026-01-31 00:00:00\'` (midnight at the START of the day).',
      'Orders `ORD-1003` (15:45) and `ORD-1006` (23:55) are dropped!',
      'Use a half-open range: `>= \'2026-01-01\' AND < \'2026-02-01\'`. This also stays index-friendly!',
    ],
    whyItWorks:
      'Half-open intervals (`>= start AND < next_month_start`) capture every microsecond of the month without worrying about `23:59:59` vs `23:59:59.999999`, AND allow InnoDB to perform a fast B+Tree range scan.',
    relatedCommandIds: ['between', 'where'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'implicit-type-cast',
    number: 14,
    module: '2. Filtering, Dates & Strings',
    moduleOrder: 2,
    title: 'Why Does order_code = 0 Match "ORD-1001"?',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Uncover MySQL\'s silent string-to-number coercion trap.',
    prompt:
      'Run the starter query and watch your jaw drop: searching `order_code = 0` matches strings like `\'ORD-1001\'` and `\'VIP-0\'`! Fix it to find ONLY the exact order whose code is `\'0042\'` (`id`, `order_code`, `total_amount`).',
    realWorldImpact:
      'When you compare a `VARCHAR` column to a number, MySQL casts every string row to a floating-point number (turning non-numeric strings into `0`!) AND disables the index on that column.',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT id, order_code, total_amount
FROM orders
WHERE order_code = 0;`,
    solutionSql: `SELECT id, order_code, total_amount
FROM orders
WHERE order_code = '0042';`,
    expectedQuery: `SELECT id, order_code, total_amount
FROM orders
WHERE order_code = '0042';`,
    hints: [
      'Click Run first to see what `WHERE order_code = 0` unexpectedly returns — check the Warnings badge too!',
      'Always compare VARCHAR/CHAR columns against quoted string literals.',
      'Replace `0` with `\'0042\'`.',
    ],
    whyItWorks:
      'MySQL converts strings to numbers during string-vs-number comparisons (`\'ORD-1001\'` → `0`). Quoting the literal (`\'0042\'`) compares string-to-string cleanly and allows index lookups.',
    relatedCommandIds: ['where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'collation-case-sensitivity',
    number: 15,
    module: '2. Filtering, Dates & Strings',
    moduleOrder: 2,
    title: 'Case-Sensitive Email Lookup Mystery',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Experience MySQL\'s default case-insensitive utf8mb4_0900_ai_ci collation.',
    prompt:
      'In our `customers` table, both `alice@shoppulse.io` and `ALICE@SHOPPULSE.IO` exist! Because MySQL\'s default collation is case-insensitive, `WHERE email = \'ALICE@SHOPPULSE.IO\'` returns BOTH rows. Write a query that returns ONLY the exact case-sensitive match (`id`, `full_name`, `email`).',
    realWorldImpact:
      'Case-insensitive collations can break invite tokens, API keys, and case-sensitive slugs — unless you know when to use `BINARY` or `_bin` collation.',
    starterSql: `SELECT * FROM customers;`,
    solutionSql: `SELECT id, full_name, email
FROM customers
WHERE email COLLATE utf8mb4_bin = 'ALICE@SHOPPULSE.IO';`,
    expectedQuery: `SELECT id, full_name, email
FROM customers
WHERE email COLLATE utf8mb4_bin = 'ALICE@SHOPPULSE.IO';`,
    hints: [
      'Run the starter query first to confirm MySQL returns 2 rows for a single uppercase email!',
      'Use `COLLATE utf8mb4_bin` (or `BINARY email = ...`) for exact byte-by-byte case-sensitive comparison.',
    ],
    whyItWorks:
      'MySQL\'s default `utf8mb4_0900_ai_ci` means Accent-Insensitive (`ai`) and Case-Insensitive (`ci`). Applying a binary collation (`utf8mb4_bin` or `utf8mb4_0900_bin`) compares exact character bytes.',
    relatedCommandIds: ['like', 'where'],
    touchedLayers: ['parser', 'executor'],
    tablesInvolved: ['customers'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'like-escape-wildcards',
    number: 16,
    module: '2. Filtering, Dates & Strings',
    moduleOrder: 2,
    title: 'Find the Literal "100%_off" Promo Code',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Escape LIKE wildcards so decoys like 1000XOFF don\'t slip through.',
    prompt:
      'Our `promo_codes` table has decoys like `1000XOFF` and `100A_off`. This query tries to find codes containing the literal substring `100%_off` (`code`, `description`) — but `%` and `_` are acting as wildcards! Fix it using `ESCAPE`.',
    realWorldImpact:
      'Unescaped user search inputs passed straight into `LIKE` match unintended records and can even cause expensive full-table wildcard scans.',
    starterSql: `SELECT * FROM promo_codes;`,
    buggySql: `SELECT code, description
FROM promo_codes
WHERE code LIKE '%100%_off%';`,
    solutionSql: `SELECT code, description
FROM promo_codes
WHERE code LIKE '%100\\%\\_off%' ESCAPE '\\\\';`,
    expectedQuery: `SELECT code, description
FROM promo_codes
WHERE code LIKE '%100\\%\\_off%' ESCAPE '\\\\';`,
    hints: [
      'In SQL `LIKE`, `%` matches any sequence of characters and `_` matches any single character.',
      'Escape both with a custom escape character, e.g., `LIKE \'%100!%!_off%\' ESCAPE \'!\'` (easier than double-backslashes!).',
    ],
    whyItWorks:
      'Using an explicit `ESCAPE` character (like `!` or `\\`) tells MySQL to treat the following `%` or `_` as literal characters rather than wildcards.',
    relatedCommandIds: ['like'],
    touchedLayers: ['parser', 'executor'],
    tablesInvolved: ['promo_codes'],
    assertion: { mode: 'rows', orderMatters: false },
  },

  // =========================================================================
  // MODULE 3: Aggregation & GROUP BY Traps
  // =========================================================================
  {
    id: 'where-vs-having',
    number: 17,
    module: '3. Aggregation & GROUP BY Traps',
    moduleOrder: 3,
    title: 'Fix Invalid Use of Group Function (Error 1111)',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Separate row filtering (WHERE) from bucket filtering (HAVING).',
    prompt:
      'Find customers (`customer_id`, `order_count`, `total_spent`) who have spent more than 1000 across `paid` orders (sorted by `total_spent` DESC). The starter query puts `SUM()` inside `WHERE`, causing Error 1111. Fix it!',
    realWorldImpact:
      'Confusing WHERE and HAVING causes either crashes or huge performance losses (putting non-aggregate filters in HAVING forces grouping extra rows needlessly).',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT customer_id, COUNT(*) AS order_count, SUM(total_amount) AS total_spent
FROM orders
WHERE status = 'paid' AND SUM(total_amount) > 1000
GROUP BY customer_id
ORDER BY total_spent DESC;`,
    solutionSql: `SELECT customer_id, COUNT(*) AS order_count, SUM(total_amount) AS total_spent
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
HAVING SUM(total_amount) > 1000
ORDER BY total_spent DESC;`,
    expectedQuery: `SELECT customer_id, COUNT(*) AS order_count, SUM(total_amount) AS total_spent
FROM orders
WHERE status = 'paid'
GROUP BY customer_id
HAVING SUM(total_amount) > 1000
ORDER BY total_spent DESC;`,
    hints: [
      'Keep `status = \'paid\'` in WHERE so MySQL drops unpaid rows BEFORE grouping.',
      'Move `SUM(total_amount) > 1000` into a `HAVING` clause right after `GROUP BY customer_id`.',
    ],
    whyItWorks:
      'WHERE filters individual rows before buckets are formed; HAVING filters collapsed group buckets after aggregates are computed.',
    relatedCommandIds: ['having', 'group-by'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true, requireColumns: ['customer_id', 'order_count', 'total_spent'] },
  },
  {
    id: 'only-full-group-by',
    number: 18,
    module: '3. Aggregation & GROUP BY Traps',
    moduleOrder: 3,
    title: 'Fix ONLY_FULL_GROUP_BY Properly',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Get each customer\'s LATEST order without disabling sql_mode!',
    prompt:
      'This classic query tries to fetch each customer\'s latest order (`customer_id`, `order_code`, `total_amount`, `created_at`), sorted by `customer_id` — and crashes with Error 1055 (`ONLY_FULL_GROUP_BY`). Fix it properly using a CTE + `ROW_NUMBER()`!',
    realWorldImpact:
      'Many devs Google "disable ONLY_FULL_GROUP_BY" as a hack, which introduces silent bugs where MySQL returns random mismatched `order_code` and `total_amount` values!',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT customer_id, order_code, total_amount, created_at
FROM orders
GROUP BY customer_id
ORDER BY customer_id;`,
    solutionSql: `WITH ranked_orders AS (
  SELECT
    customer_id, order_code, total_amount, created_at,
    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) AS rn
  FROM orders
)
SELECT customer_id, order_code, total_amount, created_at
FROM ranked_orders
WHERE rn = 1
ORDER BY customer_id;`,
    expectedQuery: `WITH ranked_orders AS (
  SELECT
    customer_id, order_code, total_amount, created_at,
    ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) AS rn
  FROM orders
)
SELECT customer_id, order_code, total_amount, created_at
FROM ranked_orders
WHERE rn = 1
ORDER BY customer_id;`,
    hints: [
      'Never disable ONLY_FULL_GROUP_BY! `GROUP BY` collapses rows and cannot guarantee values from the "same" latest row.',
      'Use `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) AS rn` inside a CTE.',
      'Then select `WHERE rn = 1` in the outer query.',
    ],
    whyItWorks:
      'Window ranking preserves full row integrity, guaranteeing `order_code`, `total_amount`, and `created_at` all come from the exact same latest order row.',
    relatedCommandIds: ['group-by', 'window', 'cte'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'count-avg-null-skew',
    number: 19,
    module: '3. Aggregation & GROUP BY Traps',
    moduleOrder: 3,
    title: 'COUNT(*) vs COUNT(rating) & NULL Skew',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Spot how NULL silently changes COUNT and AVG denominators.',
    prompt:
      'Return a single summary row from `products` with: `total_products` (all rows), `rated_products` (non-NULL ratings), `avg_rated_only` (rounded to 2 decimals, NULLs ignored), and `avg_treating_null_as_zero` (rounded to 2 decimals). Notice the huge gap!',
    realWorldImpact:
      'Analytics dashboards routinely over-report averages (ratings, response times, spend) because `AVG(col)` skips `NULL` rows silently.',
    starterSql: `SELECT * FROM products;`,
    solutionSql: `SELECT
  COUNT(*) AS total_products,
  COUNT(rating) AS rated_products,
  ROUND(AVG(rating), 2) AS avg_rated_only,
  ROUND(AVG(COALESCE(rating, 0)), 2) AS avg_treating_null_as_zero
FROM products;`,
    expectedQuery: `SELECT
  COUNT(*) AS total_products,
  COUNT(rating) AS rated_products,
  ROUND(AVG(rating), 2) AS avg_rated_only,
  ROUND(AVG(COALESCE(rating, 0)), 2) AS avg_treating_null_as_zero
FROM products;`,
    hints: [
      '`AVG(rating)` divides by 7 (non-NULL ratings).',
      'Wrap `rating` in `COALESCE(rating, 0)` (or `IFNULL(rating, 0)`) inside `AVG(...)` so all 10 products contribute to the denominator!',
    ],
    whyItWorks:
      'Every SQL aggregate except `COUNT(*)` ignores NULL values. Using `COALESCE(col, 0)` explicitly decides whether missing data should contribute zero to the average.',
    relatedCommandIds: ['null', 'group-by'],
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    tablesInvolved: ['products'],
    assertion: {
      mode: 'rows',
      orderMatters: false,
      requireColumns: ['total_products', 'rated_products', 'avg_rated_only', 'avg_treating_null_as_zero'],
    },
  },
  {
    id: 'conditional-aggregation',
    number: 20,
    module: '3. Aggregation & GROUP BY Traps',
    moduleOrder: 3,
    title: 'Single-Pass Order Status Pivot',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Replace 4 separate queries with conditional aggregation.',
    prompt:
      'Compute a per-tenant summary (`tenant_id`, `paid_count`, `pending_count`, `refunded_count`, `paid_revenue`) from `orders` in a **single query** (sorted by `tenant_id`).',
    realWorldImpact:
      'Junior devs often run 4 separate round-trip queries for dashboard KPIs when one single table scan with `SUM(CASE WHEN ...)` is 4x faster and consistent.',
    starterSql: `SELECT * FROM orders;`,
    solutionSql: `SELECT
  tenant_id,
  SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
  SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) AS refunded_count,
  SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) AS paid_revenue
FROM orders
GROUP BY tenant_id
ORDER BY tenant_id;`,
    expectedQuery: `SELECT
  tenant_id,
  SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
  SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) AS refunded_count,
  SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) AS paid_revenue
FROM orders
GROUP BY tenant_id
ORDER BY tenant_id;`,
    hints: [
      'Use `SUM(CASE WHEN status = \'paid\' THEN 1 ELSE 0 END)` to count matching rows.',
      'For `paid_revenue`, return `total_amount` in the `THEN` branch and `0` in `ELSE`.',
    ],
    whyItWorks:
      'Conditional aggregation evaluates each CASE expression as InnoDB scans each row ONCE, avoiding repeated scans or subqueries.',
    relatedCommandIds: ['group-by'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: {
      mode: 'rows',
      orderMatters: true,
      requireColumns: ['tenant_id', 'paid_count', 'pending_count', 'refunded_count', 'paid_revenue'],
    },
  },

  // =========================================================================
  // MODULE 4: Joins & Relational Traps
  // =========================================================================
  {
    id: 'left-join-where-trap',
    number: 21,
    module: '4. Joins & Relational Traps',
    moduleOrder: 4,
    title: 'The Broken LEFT JOIN That Hides Customers',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Watch WHERE silently convert a LEFT JOIN into an INNER JOIN.',
    prompt:
      'Marketing wants ALL 10 customers (`id`, `full_name`, `paid_orders`) — INCLUDING those with `0` paid orders (like Elena and Noah!). This query accidentally drops customers with zero paid orders. Fix it!',
    realWorldImpact:
      'Filtering a right-table column in WHERE is one of the most frequent silent JOIN bugs in production apps.',
    starterSql: `SELECT * FROM customers;`,
    buggySql: `SELECT c.id, c.full_name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.id, c.full_name
ORDER BY c.id;`,
    solutionSql: `SELECT c.id, c.full_name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.full_name
ORDER BY c.id;`,
    expectedQuery: `SELECT c.id, c.full_name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
GROUP BY c.id, c.full_name
ORDER BY c.id;`,
    hints: [
      'Watch the Visual Tracer! In the JOIN step, all 10 customers are present. In the WHERE step, `o.status = \'paid\'` eliminates rows where `o.status` is NULL!',
      'Move `o.status = \'paid\'` from `WHERE` up into the `LEFT JOIN ... ON` condition.',
    ],
    whyItWorks:
      'Filters inside `ON` control which right-table rows match BEFORE NULL-padding unmatched left rows. Filters inside `WHERE` run AFTER the join and discard NULL-padded rows.',
    relatedCommandIds: ['join', 'where'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['customers', 'orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'join-fanout-inflation',
    number: 22,
    module: '4. Joins & Relational Traps',
    moduleOrder: 4,
    title: 'Catch the 3x Inflated Revenue Bug (JOIN Fan-Out)',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Watch multiple 1-to-many JOINs multiply rows and corrupt financial totals!',
    prompt:
      'URGENT CFO BUG! Alice\'s real total order amount is `2185.00`, yet this report claims `6555.00` (EXACTLY 3x too high because she has 3 support tickets!). Run it, spot the **JOIN Fan-Out warning** in the Visual Tracer, and fix it to return true `id`, `full_name`, `total_spent`, `ticket_count` for all customers (ordered by `id`).',
    realWorldImpact:
      'Multi-table JOIN fan-out silently corrupts billing reports, analytics dashboards, and investor metrics without ever raising a SQL error.',
    starterSql: `SELECT * FROM customers;`,
    buggySql: `SELECT
  c.id,
  c.full_name,
  COALESCE(SUM(o.total_amount), 0) AS total_spent,
  COUNT(t.id) AS ticket_count
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
LEFT JOIN support_tickets t ON t.customer_id = c.id
GROUP BY c.id, c.full_name
ORDER BY c.id;`,
    solutionSql: `WITH order_totals AS (
  SELECT customer_id, SUM(total_amount) AS total_spent
  FROM orders
  GROUP BY customer_id
),
ticket_totals AS (
  SELECT customer_id, COUNT(*) AS ticket_count
  FROM support_tickets
  GROUP BY customer_id
)
SELECT
  c.id,
  c.full_name,
  COALESCE(o.total_spent, 0) AS total_spent,
  COALESCE(t.ticket_count, 0) AS ticket_count
FROM customers c
LEFT JOIN order_totals o ON o.customer_id = c.id
LEFT JOIN ticket_totals t ON t.customer_id = c.id
ORDER BY c.id;`,
    expectedQuery: `WITH order_totals AS (
  SELECT customer_id, SUM(total_amount) AS total_spent
  FROM orders
  GROUP BY customer_id
),
ticket_totals AS (
  SELECT customer_id, COUNT(*) AS ticket_count
  FROM support_tickets
  GROUP BY customer_id
)
SELECT
  c.id,
  c.full_name,
  COALESCE(o.total_spent, 0) AS total_spent,
  COALESCE(t.ticket_count, 0) AS ticket_count
FROM customers c
LEFT JOIN order_totals o ON o.customer_id = c.id
LEFT JOIN ticket_totals t ON t.customer_id = c.id
ORDER BY c.id;`,
    hints: [
      'Click Run and inspect the Visual Tracer! Watch row count explode from 10 → 19 → 30!',
      'Pre-aggregate `orders` in one CTE (`GROUP BY customer_id`) and `support_tickets` in another CTE (`GROUP BY customer_id`).',
      'Then LEFT JOIN both 1-row-per-customer CTEs onto `customers`!',
    ],
    whyItWorks:
      'Joining two independent 1:N tables produces an `N × M` Cartesian product per parent row. Aggregating each child table independently first guarantees a safe 1:1 join back to `customers`.',
    relatedCommandIds: ['join', 'cte', 'group-by'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['customers', 'orders', 'support_tickets'],
    assertion: {
      mode: 'rows',
      orderMatters: true,
      requireColumns: ['id', 'full_name', 'total_spent', 'ticket_count'],
    },
  },
  {
    id: 'not-in-null-trap',
    number: 23,
    module: '4. Joins & Relational Traps',
    moduleOrder: 4,
    title: 'The NOT IN + NULL Black Hole',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Fix a subquery where one NULL employee erases the entire R&D department.',
    prompt:
      'We have an empty department called `R&D` with zero employees. This query runs cleanly — yet returns **0 rows** because one contractor (`Sam Rivera`) has `dept_id = NULL`! Fix it to return all empty departments (`id`, `name`).',
    realWorldImpact:
      'A single nullable foreign key inserted months later can suddenly make an exclusion query return empty results across your entire app.',
    starterSql: `SELECT * FROM departments;`,
    buggySql: `SELECT id, name
FROM departments
WHERE id NOT IN (SELECT dept_id FROM employees);`,
    solutionSql: `SELECT d.id, d.name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);`,
    expectedQuery: `SELECT d.id, d.name
FROM departments d
WHERE NOT EXISTS (
  SELECT 1 FROM employees e WHERE e.dept_id = d.id
);`,
    hints: [
      '`d.id NOT IN (1, 2, 3, NULL)` evaluates to `d.id != 1 AND d.id != 2 AND d.id != 3 AND d.id != NULL`, which is ALWAYS `UNKNOWN`!',
      'Rewrite using `NOT EXISTS (...)` or `LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL`.',
    ],
    whyItWorks:
      '`NOT EXISTS` checks row existence directly using two-valued logic (TRUE/FALSE) rather than comparing against NULL values, making it completely immune to NULLs.',
    relatedCommandIds: ['not-in-exists', 'null'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['departments', 'employees'],
    assertion: { mode: 'rows', orderMatters: false },
  },
  {
    id: 'self-join-hierarchy',
    number: 24,
    module: '4. Joins & Relational Traps',
    moduleOrder: 4,
    title: 'Employee → Manager Org Chart (Self-Join)',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'Join a table to itself without losing top-level leaders.',
    prompt:
      'Return every employee (`employee_name`, `role_title`, `manager_name`) sorted by `e.id`. Use `LEFT JOIN` so department heads with no manager (`NULL`) still appear!',
    realWorldImpact:
      'Self-joins power org charts, comment threads, duplicate detection, and comparing consecutive records.',
    starterSql: `SELECT * FROM employees;`,
    solutionSql: `SELECT
  e.full_name AS employee_name,
  e.role_title,
  m.full_name AS manager_name
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id
ORDER BY e.id;`,
    expectedQuery: `SELECT
  e.full_name AS employee_name,
  e.role_title,
  m.full_name AS manager_name
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id
ORDER BY e.id;`,
    hints: [
      'Alias `employees` twice: `e` for employee, `m` for manager.',
      'Use `LEFT JOIN employees m ON e.manager_id = m.id` so top-level leaders stay in the output.',
    ],
    whyItWorks:
      'SQL treats each alias of the same table as an independent virtual row set during execution, enabling parent-child lookups in a single query.',
    relatedCommandIds: ['join'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['employees'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'union-vs-union-all',
    number: 25,
    module: '4. Joins & Relational Traps',
    moduleOrder: 4,
    title: 'Deduplicate Live & Archived Orders',
    difficulty: 'Beginner',
    kind: 'break-and-fix',
    summary: 'Choose intentionally between UNION (dedup) and UNION ALL (stream).',
    prompt:
      'Order `ORD-1001` exists in BOTH `orders` and `archived_orders`. Return the combined unique list of `order_code`, `status`, and `total_amount` sorted by `order_code` — with zero duplicate rows!',
    realWorldImpact:
      'Using `UNION ALL` accidentally double-counts migrated records, while using `UNION` unnecessarily forces MySQL to build a temp table to deduplicate huge datasets.',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT order_code, status, total_amount FROM orders
UNION ALL
SELECT order_code, status, total_amount FROM archived_orders
ORDER BY order_code;`,
    solutionSql: `SELECT order_code, status, total_amount FROM orders
UNION
SELECT order_code, status, total_amount FROM archived_orders
ORDER BY order_code;`,
    expectedQuery: `SELECT order_code, status, total_amount FROM orders
UNION
SELECT order_code, status, total_amount FROM archived_orders
ORDER BY order_code;`,
    hints: [
      'Notice there are 20 rows right now (`ORD-1001` appears twice!).',
      'Change `UNION ALL` to `UNION` to deduplicate across both branches.',
    ],
    whyItWorks:
      '`UNION` merges results and removes exact duplicate rows (often creating an internal temporary table in MySQL). Check the EXPLAIN tab to compare `UNION` vs `UNION ALL`!',
    relatedCommandIds: ['explain'],
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer'],
    tablesInvolved: ['orders', 'archived_orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },

  // =========================================================================
  // MODULE 5: Modern MySQL (CTEs, Window Functions & JSON)
  // =========================================================================
  {
    id: 'window-ranking-ties',
    number: 26,
    module: '5. Modern MySQL (CTEs, Windows & JSON)',
    moduleOrder: 5,
    title: 'Handle Salary Ties: DENSE_RANK vs ROW_NUMBER',
    difficulty: 'Intermediate',
    kind: 'build',
    summary: 'See how ties differ across ROW_NUMBER, RANK, and DENSE_RANK.',
    prompt:
      'In Engineering, David Park and Zara Ahmed BOTH earn `175000.00`. Return every employee with a `dept_id` (`dept_id`, `full_name`, `salary`, `salary_rank`), using `DENSE_RANK()` ordered by `salary DESC` within each department. Sort final output by `dept_id ASC, salary_rank ASC, full_name ASC`.',
    realWorldImpact:
      'Choosing `ROW_NUMBER()` arbitrarily cuts off tied top performers; `RANK()` skips numbers (`1, 1, 3`); `DENSE_RANK()` produces clean tiers (`1, 1, 2`).',
    starterSql: `SELECT * FROM employees;`,
    solutionSql: `SELECT
  dept_id,
  full_name,
  salary,
  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id ASC, salary_rank ASC, full_name ASC;`,
    expectedQuery: `SELECT
  dept_id,
  full_name,
  salary,
  DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id ASC, salary_rank ASC, full_name ASC;`,
    hints: [
      'Compare the output of `ROW_NUMBER()` (Omar gets rank 4!) vs `RANK()` (Omar gets rank 4!) vs `DENSE_RANK()` (Omar gets rank 3!).',
      'Swap `ROW_NUMBER()` for `DENSE_RANK()`.',
    ],
    whyItWorks:
      'Window ranking assigns positions within each `PARTITION BY` slice without collapsing rows like `GROUP BY`.',
    relatedCommandIds: ['window'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['employees'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'window-rows-vs-range',
    number: 27,
    module: '5. Modern MySQL (CTEs, Windows & JSON)',
    moduleOrder: 5,
    title: 'Fix the Running Total Tie Jump (ROWS vs RANGE)',
    difficulty: 'Advanced',
    kind: 'break-and-fix',
    summary: 'Discover the hidden default frame behavior in SQL window functions.',
    prompt:
      'Orders `ORD-1015` and `VIP-0` happened at the EXACT same second (`2026-02-14 21:05:00`). Because `OVER (ORDER BY created_at)` defaults to `RANGE` frame, the running total jumps twice on both rows! Fix it to accumulate strictly row-by-row (`id`, `order_code`, `created_at`, `total_amount`, `running_total` for `paid` orders ordered by `created_at, id`).',
    realWorldImpact:
      'Ledger balances and cumulative charts look mysteriously wrong whenever two transactions share the same timestamp.',
    starterSql: `SELECT * FROM orders;`,
    buggySql: `SELECT
  id, order_code, created_at, total_amount,
  SUM(total_amount) OVER (ORDER BY created_at) AS running_total
FROM orders
WHERE status = 'paid'
ORDER BY created_at, id;`,
    solutionSql: `SELECT
  id, order_code, created_at, total_amount,
  SUM(total_amount) OVER (
    ORDER BY created_at, id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_total
FROM orders
WHERE status = 'paid'
ORDER BY created_at, id;`,
    expectedQuery: `SELECT
  id, order_code, created_at, total_amount,
  SUM(total_amount) OVER (
    ORDER BY created_at, id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_total
FROM orders
WHERE status = 'paid'
ORDER BY created_at, id;`,
    hints: [
      'Run the starter query and inspect the last two rows around `2026-02-14 21:05:00` — both show the exact same `running_total`!',
      'Add a unique tie-breaker (`id`) to `ORDER BY` AND specify `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.',
    ],
    whyItWorks:
      'Without an explicit frame, SQL defaults to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which lumps together every peer row with the same `ORDER BY` value.',
    relatedCommandIds: ['window'],
    touchedLayers: ['parser', 'optimizer', 'executor'],
    tablesInvolved: ['orders'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'filter-window-cte',
    number: 28,
    module: '5. Modern MySQL (CTEs, Windows & JSON)',
    moduleOrder: 5,
    title: 'Recursive Category Breadcrumbs',
    difficulty: 'Advanced',
    kind: 'build',
    summary: 'Walk arbitrary-depth parent_id trees in a single query.',
    prompt:
      'Using `WITH RECURSIVE`, build the full breadcrumb path for every category in `categories`: return `id`, `name`, and `path` (e.g., `Electronics > Audio > Headphones`), sorted by `path ASC`.',
    realWorldImpact:
      'Instead of firing N+1 recursive queries in application code for nested menus, org charts, or comment threads, one recursive CTE resolves the entire tree cleanly.',
    starterSql: `SELECT * FROM categories;`,
    solutionSql: `WITH RECURSIVE category_tree AS (
  SELECT id, name, parent_id, CAST(name AS CHAR(255)) AS path
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.name, c.parent_id, CONCAT(ct.path, ' > ', c.name)
  FROM categories c
  INNER JOIN category_tree ct ON c.parent_id = ct.id
)
SELECT id, name, path
FROM category_tree
ORDER BY path;`,
    expectedQuery: `WITH RECURSIVE category_tree AS (
  SELECT id, name, parent_id, CAST(name AS CHAR(255)) AS path
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.id, c.name, c.parent_id, CONCAT(ct.path, ' > ', c.name)
  FROM categories c
  INNER JOIN category_tree ct ON c.parent_id = ct.id
)
SELECT id, name, path
FROM category_tree
ORDER BY path;`,
    hints: [
      'Notice the `CAST(name AS CHAR(255))` — MySQL sizes the column width from the anchor query, so without CAST, long paths would truncate or error!',
      'Add `UNION ALL SELECT c.id, c.name, c.parent_id, CONCAT(ct.path, \' > \', c.name) FROM categories c INNER JOIN category_tree ct ON c.parent_id = ct.id`.',
    ],
    whyItWorks:
      'A recursive CTE executes its anchor once, then iteratively joins the previous iteration\'s rows until no new child rows are found.',
    relatedCommandIds: ['cte'],
    touchedLayers: ['parser', 'optimizer', 'executor', 'innodb_buffer'],
    tablesInvolved: ['categories'],
    assertion: { mode: 'rows', orderMatters: true },
  },
  {
    id: 'json-arrow-trap',
    number: 29,
    module: '5. Modern MySQL (CTEs, Windows & JSON)',
    moduleOrder: 5,
    title: 'MySQL JSON -> vs ->> Quoting Trap',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Extract unquoted values cleanly from native MySQL JSON columns.',
    prompt:
      'Return `id`, `full_name`, and unquoted `tier` (e.g., `pro`, NOT `"pro"`) for all customers whose JSON `preferences.tier` is `\'pro\'` (ordered by `id`). Notice how `->` keeps literal JSON double quotes around the string!',
    realWorldImpact:
      'Forgetting the extra `>` causes subtle string-matching failures in SQL comparisons and UI labels rendering `"pro"` with ugly quotes.',
    starterSql: `SELECT * FROM customers;`,
    buggySql: `SELECT id, full_name, preferences -> '$.tier' AS tier
FROM customers
WHERE preferences -> '$.tier' = 'pro'
ORDER BY id;`,
    solutionSql: `SELECT id, full_name, preferences ->> '$.tier' AS tier
FROM customers
WHERE preferences ->> '$.tier' = 'pro'
ORDER BY id;`,
    expectedQuery: `SELECT id, full_name, preferences ->> '$.tier' AS tier
FROM customers
WHERE preferences ->> '$.tier' = 'pro'
ORDER BY id;`,
    hints: [
      'Run the starter query and look at the `tier` column output — it includes literal quotes `"pro"`!',
      'Switch `->` to `->>` (`JSON_UNQUOTE(JSON_EXTRACT(...))`) in both SELECT and WHERE.',
    ],
    whyItWorks:
      'The single arrow `->` returns a JSON type (quoted string), while double arrow `->>` unquotes it into a plain SQL string suitable for display and comparisons.',
    relatedCommandIds: ['json'],
    touchedLayers: ['parser', 'executor', 'innodb_buffer'],
    tablesInvolved: ['customers'],
    assertion: { mode: 'rows', orderMatters: true, requireColumns: ['id', 'full_name', 'tier'] },
  },

  // =========================================================================
  // MODULE 6: Performance & EXPLAIN Lab
  // =========================================================================
  {
    id: 'explain-full-scan',
    number: 30,
    module: '6. Performance & EXPLAIN Lab',
    moduleOrder: 6,
    title: 'Diagnose & Eliminate a Full Table Scan',
    difficulty: 'Intermediate',
    kind: 'break-and-fix',
    summary: 'Add the right B+Tree index and watch EXPLAIN flip from ALL to ref!',
    prompt:
      'Our `activity_log` table has 600 unindexed rows. Run the starter `SELECT` and inspect the **Execution Plan (EXPLAIN)** tab — it shows `type = ALL` (scanning all 600 rows!). Step 1: Run `CREATE INDEX idx_activity_event ON activity_log (event_type);` in the editor. Step 2: Re-run the `SELECT` query below and click **Check Solution**!',
    realWorldImpact:
      'Full table scans turn millisecond queries into 10-second outages as tables grow from thousands to millions of rows.',
    starterSql: `SELECT * FROM activity_log;`,
    buggySql: `-- Step 1: First inspect EXPLAIN on this SELECT!
-- Step 2: Create an index: CREATE INDEX idx_activity_event ON activity_log (event_type);
-- Step 3: Re-run this SELECT and click Check Solution!
SELECT id, customer_id, status, amount, created_at
FROM activity_log
WHERE event_type = 'purchase';`,
    solutionSql: `SELECT id, customer_id, status, amount, created_at
FROM activity_log
WHERE event_type = 'purchase';`,
    expectedQuery: `SELECT id, customer_id, status, amount, created_at
FROM activity_log
WHERE event_type = 'purchase';`,
    hints: [
      'Click Run first and open the "Execution Plan" tab to see `Full Table Scan (ALL)` (~600 rows).',
      'Run: `CREATE INDEX idx_activity_event ON activity_log (event_type);`',
      'Now run the SELECT query again — watch rows examined plummet from ~600 down to ~100!',
    ],
    whyItWorks:
      'With a secondary B+Tree index on `event_type`, InnoDB jumps directly to the matching leaf range (`access: ref`) instead of reading every 16 KB table page.',
    relatedCommandIds: ['explain', 'index'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['activity_log'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'activity_log',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
      },
    },
  },
  {
    id: 'explain-non-sargable',
    number: 31,
    module: '6. Performance & EXPLAIN Lab',
    moduleOrder: 6,
    title: 'Fix the Index-Killing YEAR(created_at) Query',
    difficulty: 'Advanced',
    kind: 'break-and-fix',
    summary: 'Rewrite a non-sargable predicate so MySQL can actually use your index!',
    prompt:
      'Even after adding an index on `created_at` (`CREATE INDEX idx_activity_created ON activity_log (created_at);`), wrapping the column in `YEAR(created_at) = 2026` STILL forces a **Full Table Scan (`type = ALL`)**! Create the index first, then rewrite the `WHERE` clause as a sargable date range so `EXPLAIN` uses `type = range`!',
    realWorldImpact:
      'Functions like `YEAR(col)`, `DATE(col)`, or `LOWER(col)` in WHERE silently disable indexes across production codebases.',
    starterSql: `SELECT * FROM activity_log;`,
    buggySql: `-- Make sure this index exists first:
-- CREATE INDEX idx_activity_created ON activity_log (created_at);
SELECT id, customer_id, event_type, created_at
FROM activity_log
WHERE YEAR(created_at) = 2026;`,
    solutionSql: `SELECT id, customer_id, event_type, created_at
FROM activity_log
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';`,
    expectedQuery: `SELECT id, customer_id, event_type, created_at
FROM activity_log
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';`,
    hints: [
      'First run: `CREATE INDEX idx_activity_created ON activity_log (created_at);`',
      'Then run the starter query with `YEAR(created_at) = 2026` and watch EXPLAIN still say `ALL`!',
      'Rewrite WHERE to: `created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\'`.',
    ],
    whyItWorks:
      'A B+Tree stores raw `created_at` values sorted chronologically — NOT precomputed `YEAR()` values. Rewriting to a range lets the Optimizer jump straight to `2026-01-01` and stop at `2027-01-01`.',
    relatedCommandIds: ['explain', 'index', 'between'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['activity_log'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'activity_log',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
        requireAccessTypes: ['range'],
      },
    },
  },
  {
    id: 'explain-composite-prefix',
    number: 32,
    module: '6. Performance & EXPLAIN Lab',
    moduleOrder: 6,
    title: 'Design a Covering Composite Index',
    difficulty: 'Advanced',
    kind: 'build',
    summary: 'Satisfy WHERE + SELECT straight from a secondary B+Tree leaf node!',
    prompt:
      'This query looks up `amount` for `event_type = \'purchase\'` and `status = \'ok\'` within Jan 2026. Design a composite index on `activity_log` following the **ESR rule** (Equality first, Range next, plus `amount` to cover the SELECT): `CREATE INDEX idx_activity_cover ON activity_log (event_type, status, created_at, amount);`, then run the query and click **Check Solution**!',
    realWorldImpact:
      'A Covering Index lets InnoDB answer the query strictly from the compact secondary index without performing expensive random bookmark lookups into the Clustered Index.',
    starterSql: `SELECT * FROM activity_log;`,
    solutionSql: `SELECT event_type, status, created_at, amount
FROM activity_log
WHERE event_type = 'purchase'
  AND status = 'ok'
  AND created_at >= '2026-01-01'
  AND created_at < '2026-02-01';`,
    expectedQuery: `SELECT event_type, status, created_at, amount
FROM activity_log
WHERE event_type = 'purchase'
  AND status = 'ok'
  AND created_at >= '2026-01-01'
  AND created_at < '2026-02-01';`,
    hints: [
      'Run: `CREATE INDEX idx_activity_cover ON activity_log (event_type, status, created_at, amount);`',
      'Notice the order: `event_type` (=) and `status` (=) come BEFORE the range column `created_at` (>= and <), with `amount` added to cover the SELECT list.',
      'Re-run the SELECT and look for the green **Covering Index** badge inside EXPLAIN!',
    ],
    whyItWorks:
      'Equality predicates come first in a B+Tree composite index so matching rows sit contiguously in sorted `created_at` order. Including `amount` makes the index *covering*, eliminating Clustered Index lookups.',
    relatedCommandIds: ['explain', 'index'],
    touchedLayers: ['parser', 'optimizer', 'innodb_btree'],
    tablesInvolved: ['activity_log'],
    requiresDdlReset: true,
    assertion: {
      mode: 'both',
      orderMatters: false,
      explainChecks: {
        targetTable: 'activity_log',
        forbidAccessTypes: ['ALL'],
        requireKeyUsed: true,
        maxRowsExamined: 50,
      },
    },
  },
];
