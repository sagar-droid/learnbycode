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
    context: {
      background:
        'Every SQL session begins by picking a table and asking to see what is inside it. Before you filter, sort, or calculate totals, `SELECT *` lets you inspect real column names, data formats, and sample rows in one quick command.',
      syntaxBreakdown: [
        { token: 'SELECT *', meaning: '`SELECT` asks MySQL to return data; `*` is shorthand for "every column in the table."' },
        { token: 'FROM products', meaning: 'Tells MySQL which table to read rows from (`products` in our ShopPulse store).' },
        { token: ';', meaning: 'Ends the SQL statement. Required whenever you run multiple statements together.' },
      ],
      whenToUse: [
        'Use `SELECT *` when exploring an unfamiliar table or checking a small sample during debugging.',
        'Avoid `SELECT *` in production app queries — fetching unused columns wastes network, memory, and disk I/O.',
      ],
      whyThisWay:
        'SQL is **declarative**: you tell MySQL *what* data you want, not *how* to loop through disk pages. MySQL parses the query and asks InnoDB to read the table pages from the Buffer Pool (or disk) and stream rows back.',
      compareNote: {
        label: 'Mental model',
        code: `-- Read the table like a spreadsheet:\nSELECT * FROM products;`,
        text: 'Think of a table as a single spreadsheet tab: `FROM products` opens the tab, and `SELECT *` shows every column and every row on it.',
      },
    },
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
    context: {
      background:
        'Most tables store dozens of columns — internal timestamps, JSON blobs, or long descriptions — that your screen does not need. Listing explicit column names (called **projection**) returns a cleaner result and protects your app from accidentally pulling heavy extra data later.',
      syntaxBreakdown: [
        { token: 'name, price', meaning: 'Comma-separated list of the exact columns to return, in the exact left-to-right order you want.' },
        { token: 'FROM products', meaning: 'Names the table supplying those columns.' },
      ],
      whenToUse: [
        'Use explicit column lists in all production queries, API responses, and reports.',
        'Keep `SELECT *` only for quick ad-hoc exploration in a sandbox or SQL console.',
      ],
      whyThisWay:
        'InnoDB stores full rows inside its **clustered B+Tree** (sorted by primary key), so reading fewer columns does not always shrink disk reads by itself — unless a **covering secondary index** holds only those requested columns. Either way, MySQL transfers far fewer bytes over the wire to your app.',
      compareNote: {
        label: 'Common mistake',
        code: `-- Wrong (missing comma aliases name as price!):\nSELECT name price FROM products;\n\n-- Right:\nSELECT name, price FROM products;`,
        text: 'Forgetting the comma between two column names is valid SQL — MySQL treats the second word as an **alias** for the first column and silently drops the second column!',
      },
    },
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
    context: {
      background:
        'Real tables hold millions of rows, yet a user screen usually needs only a slice — like shipped orders or one customer\'s profile. The `WHERE` clause acts like a bouncer, testing each row against a rule and keeping only rows where the rule is `TRUE`.',
      syntaxBreakdown: [
        { token: 'WHERE', meaning: 'Introduces the row-filtering condition evaluated before columns are returned.' },
        { token: '=', meaning: 'Equality check (single `=`, not `==` like in JavaScript or Python).' },
        { token: '\'shipped\'', meaning: 'A text (string) literal wrapped in single quotes so MySQL knows it is data, not a column name.' },
      ],
      whenToUse: [
        'Use `WHERE` whenever you want to narrow down rows before sorting, grouping, or returning results.',
        'Always quote string values with single quotes `\'...\'` — avoid unquoted words or double quotes (ANSI mode treats `"` as identifiers).',
      ],
      whyThisWay:
        'In MySQL 8.4, the default collation is `utf8mb4_0900_ai_ci` (**a**ccent-**i**nsensitive, **c**ase-**i**nsensitive), so `status = \'shipped\'` also matches `\'SHIPPED\'`. If an index exists on `status`, the Optimizer can jump directly to matching entries instead of checking every row.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- MySQL (default collation):\nWHERE status = 'shipped'   -- matches 'SHIPPED' too\n\n-- PostgreSQL:\nWHERE status = 'shipped'   -- exact case only`,
        text: 'Both databases use single quotes for text and a single `=` for equality, but PostgreSQL compares text **case-sensitively** by default while MySQL\'s default collation ignores case.',
      },
    },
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
    context: {
      background:
        'Filtering text checks exact matches, but business rules constantly ask range questions: "which items cost more than 300?" or "which orders are under budget?" SQL supports standard math comparison operators directly on numeric columns.',
      syntaxBreakdown: [
        { token: '>', meaning: 'Strictly greater than (`300.00` itself is **excluded**; use `>=` to include it).' },
        { token: '300', meaning: 'A numeric literal — written bare with **no quotes** so MySQL compares numbers as numbers.' },
        { token: '!= / <>', meaning: 'Both mean "not equal to." `<>` is the strict ANSI SQL standard; `!=` is widely supported too.' },
      ],
      whenToUse: [
        'Use `>`, `>=`, `<`, and `<=` on `INT`, `DECIMAL`, or date/time columns for thresholds and ranges.',
        'Match the literal type to the column type — never wrap numbers in quotes like `\'300\'` or omit quotes on text columns.',
      ],
      whyThisWay:
        'Money columns like `price` use fixed-point `DECIMAL`, not binary floating-point `FLOAT`/`DOUBLE`. Comparing bare numbers lets MySQL perform exact base-10 comparisons with zero rounding surprises (unlike `0.1 + 0.2 != 0.3` in floats).',
      compareNote: {
        label: 'Boundary check',
        code: `WHERE price > 300   -- excludes 300.00\nWHERE price >= 300  -- includes 300.00`,
        text: 'Off-by-one bugs usually happen right at the boundary. Always ask: should an item priced at exactly `300.00` pass the filter or not?',
      },
    },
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
    context: {
      background:
        'A single condition rarely answers a real question. Dashboards and search bars usually filter on several rules at once — such as orders that are both **paid** and **above a minimum total**. `AND` narrows your results by requiring every rule to pass together.',
      syntaxBreakdown: [
        { token: 'AND', meaning: 'Logical conjunction: a row survives only when the left rule **and** the right rule are both `TRUE`.' },
        { token: '>=', meaning: 'Greater than or equal to — includes orders whose `total_amount` is exactly `500.00`.' },
        { token: 'status = \'paid\'', meaning: 'First condition, checking a text column with single quotes.' },
      ],
      whenToUse: [
        'Use `AND` when every filter must hold at the same time (each `AND` typically shrinks the result set).',
        'Use `OR` when any one condition is enough — and always wrap `OR` branches in parentheses `(...)` when mixing with `AND`.',
      ],
      whyThisWay:
        'MySQL\'s Optimizer inspects all `AND` conditions together and picks the **most selective** rule (or a composite index covering both columns) to skip as many rows as possible early in execution.',
      compareNote: {
        label: 'Mental model',
        code: `TRUE  AND TRUE    -> TRUE    (kept)\nTRUE  AND FALSE   -> FALSE   (dropped)\nTRUE  AND UNKNOWN -> UNKNOWN (dropped)`,
        text: '`AND` acts like a series of locked doors: a row must unlock every single door to appear in your output. If any check is `FALSE` or `UNKNOWN`, the row is filtered out.',
      },
    },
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
    context: {
      background:
        'SQL tables have **no guaranteed row order** — MySQL can return rows in whichever order is cheapest to read. Whenever a user expects "top 3," "newest first," or "page 1," you must explicitly sort with `ORDER BY` and slice the output with `LIMIT`.',
      syntaxBreakdown: [
        { token: 'ORDER BY price', meaning: 'Sorts the result rows based on the `price` column.' },
        { token: 'DESC', meaning: 'Descending order (highest to lowest). Omit it or write `ASC` for lowest to highest.' },
        { token: 'LIMIT 3', meaning: 'Stops and returns only the first 3 rows after sorting.' },
      ],
      whenToUse: [
        'Use `ORDER BY ... DESC LIMIT N` for leaderboards, recent feeds, and "most expensive" queries.',
        'Always add a unique tie-breaker (like `, id ASC`) in production pagination so tied rows never jump between pages.',
      ],
      whyThisWay:
        'MySQL logically sorts *before* limiting. When a matching index exists on the `ORDER BY` column, InnoDB can read just the first 3 entries directly; without one, MySQL runs an in-memory priority-queue **filesort** that tracks only the top 3 rows instead of sorting everything.',
      compareNote: {
        label: 'Common mistake',
        code: `-- Unpredictable! Which 3 rows do you get?\nSELECT name, price FROM products LIMIT 3;`,
        text: '`LIMIT` without `ORDER BY` returns whichever 3 rows MySQL happens to read first — not the cheapest or newest. Always pair `LIMIT` with `ORDER BY`.',
      },
    },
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
    context: {
      background:
        'In a `customers` table, several people can live in the same country, so `SELECT country` repeats `USA` multiple times. Adding `DISTINCT` deduplicates the result rows so you get a clean list of unique values — ideal for filter dropdowns or quick data audits.',
      syntaxBreakdown: [
        { token: 'DISTINCT', meaning: 'Placed right after `SELECT`; removes duplicate rows across **all** selected columns combined.' },
        { token: 'country', meaning: 'The column whose unique values you want to list.' },
        { token: 'ORDER BY country', meaning: 'Sorts the unique countries alphabetically (default is `ASC`).' },
      ],
      whenToUse: [
        'Use `DISTINCT` to list unique values in a column or unique combinations like `SELECT DISTINCT country, city`.',
        'Do **not** slap `DISTINCT` onto a broken `JOIN` just to hide duplicate rows — fix the join condition or aggregate properly instead.',
      ],
      whyThisWay:
        'Because `DISTINCT` applies to the entire projected row (not a single column), MySQL evaluates `SELECT` expressions first, then deduplicates using an index scan, a sort, or an internal temporary table.',
      compareNote: {
        label: 'Common mistake',
        code: `-- DISTINCT applies to (country, full_name) together,\n-- NOT just country!\nSELECT DISTINCT country, full_name FROM customers;`,
        text: 'Putting `DISTINCT` before two columns deduplicates **pairs**, so `USA` still repeats for every customer with a different name. To summarize per country, use `GROUP BY country`.',
      },
    },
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
    context: {
      background:
        'Often you do not want to read every individual order — you want a single KPI number like "how many paid orders?" or "how much revenue?" **Aggregate functions** collapse many matching rows down into one summary value.',
      syntaxBreakdown: [
        { token: 'COUNT(*)', meaning: 'Counts every row that passes `WHERE`, regardless of whether any column contains `NULL`.' },
        { token: 'SUM(total_amount)', meaning: 'Adds up all non-`NULL` values in `total_amount` across the matching rows.' },
        { token: 'AS order_count', meaning: 'Gives the calculated column a readable header name (an **alias**).' },
      ],
      whenToUse: [
        'Use `COUNT(*)`, `SUM()`, `AVG()`, `MIN()`, and `MAX()` for KPI cards, totals, and reports.',
        'If 0 rows match `WHERE`, `COUNT(*)` returns `0`, whereas `SUM()` returns `NULL` — wrap `SUM()` in `COALESCE(SUM(...), 0)` when your app expects zero.',
      ],
      whyThisWay:
        'MySQL filters rows with `WHERE` first, then streams only the surviving rows through running accumulator counters in memory. Without a `GROUP BY` clause, all matching rows belong to one single implicit group.',
      compareNote: {
        label: 'Mental model',
        code: `-- Many paid orders flow in  --->  1 summary row comes out\n-- order_count | total_revenue`,
        text: 'Aggregates work like a funnel: many detailed rows enter from `FROM` / `WHERE`, and one summary row comes out of `SELECT`.',
      },
    },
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
    context: {
      background:
        'Even though you **write** `SELECT` at the top of a query, SQL does **not** run top-to-bottom. MySQL resolves `FROM` and `WHERE` before it ever computes column aliases in `SELECT`, which is why referencing `net_total` inside `WHERE` triggers **Error 1054 (Unknown column)**.',
      syntaxBreakdown: [
        { token: 'AS net_total', meaning: 'Creates a column alias **during the `SELECT` phase** — too late for `WHERE` to see it.' },
        { token: '(total_amount - discount_amount)', meaning: 'Repeating the raw expression inside `WHERE` works because both real table columns already exist during `FROM`.' },
        { token: 'ORDER BY net_total DESC', meaning: 'Valid! `ORDER BY` executes **after** `SELECT`, so the alias exists by then.' },
      ],
      whenToUse: [
        'Repeat the expression in `WHERE`, or wrap the calculation in a CTE (`WITH calc AS (...)`) when the formula is long and you want to reference it by name cleanly.',
        'Keep the logical order in mind: `FROM` → `JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `WINDOW` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`.',
      ],
      whyThisWay:
        'SQL engines filter rows *before* projecting expressions so they do not waste CPU calculating derived columns for rows that will be thrown away. That also keeps scoping rules predictable across every clause.',
      compareNote: {
        label: 'MySQL vs PostgreSQL',
        code: `-- Neither allows SELECT aliases in WHERE!\n-- MySQL extension: allows aliases in GROUP BY, HAVING, ORDER BY\n-- PostgreSQL / ANSI SQL: allows aliases only in ORDER BY`,
        text: 'MySQL lets you reuse a `SELECT` alias in `GROUP BY` and `HAVING` as a convenience extension, but **never** in `WHERE`. For portable SQL that works everywhere, only rely on aliases in `ORDER BY`.',
      },
    },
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
    context: {
      background:
        'In SQL, `NULL` is **not** a value like `0` or `""` — it means "missing or unknown." Because an unknown value cannot be proven equal to another unknown value, `phone = NULL` never evaluates to `TRUE`, so MySQL quietly drops every single row with zero error.',
      syntaxBreakdown: [
        { token: 'IS NULL', meaning: 'The dedicated check for missing values; returns `TRUE` when the column has no value, `FALSE` otherwise.' },
        { token: 'IS NOT NULL', meaning: 'Opposite check; returns `TRUE` only when a value is actually present.' },
        { token: '= NULL', meaning: 'Always evaluates to `UNKNOWN` (not `TRUE` or `FALSE`), which `WHERE` discards.' },
      ],
      whenToUse: [
        'Always use `IS NULL` or `IS NOT NULL` to test for missing values in `WHERE`, `ON`, or `CASE` expressions.',
        'When comparing two nullable columns where `NULL` should equal `NULL`, use MySQL\'s null-safe operator `a <=> b`.',
      ],
      whyThisWay:
        'SQL uses **three-valued logic**: every condition resolves to `TRUE`, `FALSE`, or `UNKNOWN`. `WHERE` keeps only `TRUE` rows. Treating `NULL = NULL` as `UNKNOWN` stops two unrelated missing fields (say, two unrecorded phone numbers) from falsely "matching" each other.',
      compareNote: {
        label: 'MySQL vs PostgreSQL',
        code: `-- MySQL null-safe equals:\nWHERE phone <=> other_phone\n\n-- PostgreSQL / ANSI SQL:\nWHERE phone IS NOT DISTINCT FROM other_phone`,
        text: '`IS NULL` and `IS NOT NULL` work identically everywhere. For null-safe column-to-column equality, MySQL provides the compact `<=>` operator ("spaceship" operator).',
      },
    },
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
    context: {
      background:
        'Real-world tables rarely have clean missing data. Frontend forms often submit an empty string `""` (or whitespace `"  "`), and hasty CSV imports often write the literal 4-letter text `\'NULL\'` instead of a true SQL `NULL`. Checking only `IS NULL` misses those disguised blanks.',
      syntaxBreakdown: [
        { token: 'IS NULL', meaning: 'Catches true SQL `NULL` (absent value).' },
        { token: 'TRIM(referral_code) = \'\'', meaning: 'Removes leading/trailing spaces and catches empty or space-only strings.' },
        { token: 'UPPER(TRIM(...)) = \'NULL\'', meaning: 'Normalizes whitespace and case to catch fake literal text like `\'NULL\'` or `\' null \'`.' },
        { token: 'OR', meaning: 'Keeps a row if **any** of the three missing-data checks matches.' },
      ],
      whenToUse: [
        'Use defensive checks like this when auditing dirty imports, legacy columns, or user-submitted text fields.',
        'Better long-term fix: normalize empty strings to real `NULL` on write (and add validation or `CHECK` constraints) so queries stay simple and indexable.',
      ],
      whyThisWay:
        'To MySQL, `NULL`, `""`, and `\'NULL\'` are completely different: `NULL` is an absence flag stored in the InnoDB row null bitmap, `""` is a 0-byte `VARCHAR`, and `\'NULL\'` is 4 ASCII characters (`N-U-L-L`).',
      compareNote: {
        label: 'Handy shortcut',
        code: `-- NULLIF turns '' into NULL cleanly:\nNULLIF(TRIM(referral_code), '') IS NULL`,
        text: '`NULLIF(a, b)` returns `NULL` when `a = b`, letting you collapse `NULL` and blank strings into one check. You still need a separate check for literal `\'NULL\'`.',
      },
    },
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
    context: {
      background:
        'In SQL (just like `×` binds tighter than `+` in arithmetic), **`AND` has higher precedence than `OR`**. Without parentheses, `A AND B OR C` is secretly read as `(A AND B) OR C` — letting the `OR` branch completely bypass your `tenant_id = 1` guard!',
      syntaxBreakdown: [
        { token: '(status = \'paid\' OR status = \'pending\')', meaning: 'Parentheses force MySQL to evaluate the `OR` group **first**, keeping `tenant_id = 1` mandatory for both statuses.' },
        { token: 'IN (\'paid\', \'pending\')', meaning: 'Cleaner shorthand for matching one column against multiple values — no precedence trap possible.' },
        { token: 'AND', meaning: 'Evaluated **before** `OR` unless parentheses override it.' },
      ],
      whenToUse: [
        'Use `IN (...)` whenever checking the same column against a list of allowed values.',
        'Whenever you mix `AND` and `OR` in the same `WHERE` clause, **always** add explicit parentheses — even if you think precedence already matches.',
      ],
      whyThisWay:
        'MySQL\'s parser follows the ANSI SQL precedence table (`NOT` > `AND` > `OR`). It builds the expression tree `(tenant_id = 1 AND status = \'paid\') OR (status = \'pending\')`, which matches every pending order from *every* tenant.',
      compareNote: {
        label: 'Security check',
        code: `-- LEAKS Tenant 2 pending orders!\nWHERE tenant_id = 1 AND status = 'paid' OR status = 'pending'\n\n-- Safe:\nWHERE tenant_id = 1 AND status IN ('paid', 'pending')`,
        text: 'Never rely on mental precedence for authorization filters like `tenant_id` or `user_id`. Using `IN (...)` or explicit parentheses eliminates an entire class of data-leak bugs.',
      },
    },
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
    context: {
      background:
        '`BETWEEN` is **inclusive on both ends** (`>= low AND <= high`). That feels natural for whole dates — until your column is a `DATETIME` with hours, minutes, and seconds. MySQL expands `\'2026-01-31\'` to midnight (`\'2026-01-31 00:00:00\'`), silently chopping off the final 23 hours and 59 minutes of the month!',
      syntaxBreakdown: [
        { token: '>= \'2026-01-01\'', meaning: 'Includes everything from the very start of January 1 (`00:00:00`).' },
        { token: '< \'2026-02-01\'', meaning: 'Stops right before midnight of February 1 — capturing `23:59:59` and even `23:59:59.999999`.' },
        { token: 'BETWEEN a AND b', meaning: 'Shorthand for `col >= a AND col <= b` — dangerous on `DATETIME`/`TIMESTAMP` endpoints.' },
      ],
      whenToUse: [
        'Always use **half-open intervals** (`>= start AND < next_start`) for `DATETIME` and `TIMESTAMP` columns.',
        'Save `BETWEEN` for pure `DATE` columns (no time part) or discrete integers where both endpoints are exact.',
      ],
      whyThisWay:
        'Using `\'2026-01-31 23:59:59\'` still breaks if a column is `DATETIME(6)` (microsecond precision). A half-open range `< \'2026-02-01\'` works at **every** precision and keeps the raw `created_at` column bare so InnoDB can execute a fast B+Tree range scan.',
      compareNote: {
        label: 'Common mistake',
        code: `-- Drops Jan 31 after 00:00:00:\nWHERE created_at BETWEEN '2026-01-01' AND '2026-01-31'\n\n-- Safe at every precision & index-friendly:\nWHERE created_at >= '2026-01-01' AND created_at < '2026-02-01'`,
        text: 'Avoid fixing this with `WHERE DATE(created_at) BETWEEN ...` — wrapping `created_at` in `DATE()` prevents MySQL from using an index on `created_at`!',
      },
    },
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
    context: {
      background:
        'Unlike stricter databases, MySQL tries to be "helpful" when you compare a text column (`VARCHAR`) to a number. It silently converts **both sides to floating-point numbers** — so `\'ORD-1001\'` has no leading digits and converts to `0`, suddenly matching `WHERE order_code = 0`!',
      syntaxBreakdown: [
        { token: 'order_code = 0', meaning: 'String vs number triggers implicit conversion: `\'ORD-1001\'` → `0`, `\'0042\'` → `42`, `\'12abc\'` → `12`.' },
        { token: 'order_code = \'0042\'', meaning: 'String vs string: compares exact characters with no numeric casting and preserves leading zeros.' },
      ],
      whenToUse: [
        'Always match literal types to the column definition: quote strings (`\'0042\'`), leave integers/decimals unquoted (`42`).',
        'Check `SHOW WARNINGS` (or the Warnings badge) whenever a query returns surprisingly many rows — MySQL often emits warning 1292 (`Truncated incorrect DOUBLE value`).',
      ],
      whyThisWay:
        'Because MySQL converts **every row\'s** `order_code` to a `DOUBLE` at runtime instead of converting `0` to `\'0\'` (since `\'0\'`, `\'00\'`, and `\'000\'` all mean zero numerically), the Optimizer **cannot** look up the string in a B+Tree index and falls back to scanning the whole table.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- MySQL: silently matches 'ORD-1001', 'VIP-0', etc.!\nWHERE order_code = 0\n\n-- PostgreSQL: immediately throws an error:\n-- ERROR: operator does not exist: character varying = integer`,
        text: 'PostgreSQL refuses to guess between text and numbers and fails loudly. In MySQL, silent coercion can both return wrong rows **and** kill index performance.',
      },
    },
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
    context: {
      background:
        'In MySQL, **collation** defines the rules for comparing and sorting text — including whether `A` equals `a` and whether `é` equals `e`. Because MySQL 8.4 defaults to `utf8mb4_0900_ai_ci` (case-insensitive), a plain `=` check treats `alice@shoppulse.io` and `ALICE@SHOPPULSE.IO` as identical.',
      syntaxBreakdown: [
        { token: 'COLLATE utf8mb4_bin', meaning: 'Overrides the comparison rule for this expression to compare exact character bytes (case- and accent-sensitive).' },
        { token: 'utf8mb4_0900_ai_ci', meaning: 'MySQL 8.4\'s default collation: **utf8mb4** (full Unicode incl. emoji), **0900** (Unicode 9.0), **ai** (accent-insensitive), **ci** (case-insensitive).' },
        { token: 'utf8mb4_0900_bin', meaning: 'Modern binary collation in MySQL 8.0+ / 8.4 — fast and consistent without legacy trailing-space padding quirks.' },
      ],
      whenToUse: [
        'Use a binary collation (`COLLATE utf8mb4_0900_bin` or `utf8mb4_bin`) for case-sensitive tokens, invite codes, URL slugs, or audit lookups.',
        'If a column should **always** be case-sensitive (like API keys or short URLs), set the collation on the column definition so indexes stay directly usable.',
      ],
      whyThisWay:
        'A B+Tree index is physically sorted using the **column\'s** collation. Applying `COLLATE utf8mb4_bin` in `WHERE` forces MySQL to re-evaluate comparisons under different ordering rules, which can prevent a normal index lookup unless the column or index uses that same collation.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- MySQL default: case-INSENSITIVE (= matches 'alice' & 'ALICE')\n-- To force case-sensitive in MySQL:\nWHERE email COLLATE utf8mb4_bin = 'ALICE@SHOPPULSE.IO'`,
        text: 'This is the exact mirror image of PostgreSQL! Postgres defaults to **case-sensitive** comparisons (so you opt *into* ignoring case with `ILIKE`), while MySQL defaults to **case-insensitive** (so you opt *into* exact case with `_bin` collation).',
      },
    },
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
    context: {
      background:
        'Inside a `LIKE` pattern, `%` and `_` are **wildcards** — not ordinary punctuation. That works great when you want flexible matching, but breaks whenever you search for real text that literally contains a percent sign (`100%`) or an underscore (`_off`).',
      syntaxBreakdown: [
        { token: '%', meaning: 'Wildcard matching **zero or more** of any character.' },
        { token: '_', meaning: 'Wildcard matching **any single** character (so `_off` matches `Aoff`, `Xoff`, or `_off`).' },
        { token: 'ESCAPE \'!\'', meaning: 'Declares a custom escape character so `!%` and `!_` mean literal `%` and `_` (far cleaner than double-escaping backslashes!).' },
      ],
      whenToUse: [
        'Always escape user-provided `%`, `_`, and the escape character itself before passing text into a `LIKE` query.',
        'Prefer a custom escape character like `ESCAPE \'!\'` in hand-written SQL so you do not fight MySQL\'s string-literal backslash parsing.',
      ],
      whyThisWay:
        'In MySQL, `\\` is **both** the string-literal escape character (interpreted while parsing quotes) **and** the default `LIKE` escape character. That is why escaping a literal `%` with backslash needs doubled backslashes inside raw SQL strings — unless you pick `ESCAPE \'!\'`.',
      compareNote: {
        label: 'Cleaner alternative',
        code: `-- Harder to read (double-escaped backslash):\nWHERE code LIKE '%100\\\\%\\\\_off%' ESCAPE '\\\\\\\\'\n\n-- Easier to read (custom escape char):\nWHERE code LIKE '%100!%!_off%' ESCAPE '!'`,
        text: 'Both forms mean the exact same thing to the `LIKE` engine, and `ESCAPE \'!\'` works identically in MySQL and PostgreSQL without backslash headaches.',
      },
    },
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
    context: {
      background:
        'When you group rows with `GROUP BY`, filtering can happen at **two different moments**: before grouping (individual rows) or after grouping (summarized buckets). Putting an aggregate like `SUM(total_amount)` inside `WHERE` triggers **Error 1111 (Invalid use of group function)** because groups do not exist yet!',
      syntaxBreakdown: [
        { token: 'WHERE status = \'paid\'', meaning: 'Filters individual order rows **before** grouping — dropping unpaid rows early saves CPU and memory.' },
        { token: 'GROUP BY customer_id', meaning: 'Collapses all surviving orders for the same customer into one bucket.' },
        { token: 'HAVING SUM(total_amount) > 1000', meaning: 'Filters **whole customer buckets** after `SUM()` has been computed for each group.' },
      ],
      whenToUse: [
        'Put **row-level** filters (like `status = \'paid\'` or date ranges) in `WHERE` so MySQL can use indexes and group fewer rows.',
        'Put **aggregate** filters (like `SUM(...) > 1000` or `COUNT(*) >= 3`) in `HAVING`.',
      ],
      whyThisWay:
        'Because MySQL executes `WHERE` → `GROUP BY` → `HAVING`, a bucket\'s total literally does not exist during `WHERE`. Conversely, pushing non-aggregate filters into `HAVING` forces MySQL to group useless rows first and discard them afterward — wasting memory and bypassing indexes.',
      compareNote: {
        label: 'Mental model',
        code: `WHERE  -> throws out bad ingredients before cooking\nHAVING -> throws out finished plates after cooking`,
        text: 'If a condition does not mention an aggregate function (`SUM`, `COUNT`, `AVG`, `MIN`, `MAX`), it almost always belongs in `WHERE`.',
      },
    },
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
    context: {
      background:
        'When you `GROUP BY customer_id`, MySQL merges multiple orders into a single row — so what should `order_code` or `total_amount` be if that customer has 4 different orders? With `sql_mode=ONLY_FULL_GROUP_BY` (enabled by default in MySQL 8.4), MySQL throws **Error 1055** to stop you from accidentally getting mismatched values from different rows.',
      syntaxBreakdown: [
        { token: 'WITH ranked_orders AS (...)', meaning: 'A Common Table Expression (CTE) — a named temporary result that keeps the outer query clean and readable.' },
        { token: 'ROW_NUMBER() OVER (...)', meaning: 'Numbers each row `1, 2, 3...` without collapsing rows like `GROUP BY` does.' },
        { token: 'PARTITION BY customer_id', meaning: 'Restarts the numbering back at `1` for each separate customer.' },
        { token: 'ORDER BY created_at DESC, id DESC', meaning: 'Puts the newest order at `rn = 1`, using `id DESC` to break exact timestamp ties deterministically.' },
      ],
      whenToUse: [
        'Use `ROW_NUMBER()` in a CTE whenever you need the **entire winning row** per group ("latest order," "highest-paid employee," "most recent login").',
        'Use `GROUP BY` only when you genuinely want summary math (`SUM`, `COUNT`, `MAX`) — and **never** disable `ONLY_FULL_GROUP_BY` globally to silence Error 1055.',
      ],
      whyThisWay:
        'Without `ONLY_FULL_GROUP_BY`, MySQL is allowed to pick *any* arbitrary value for ungrouped columns — often pulling `created_at` from one order and `order_code` from another. MySQL 8.4 enforces SQL-standard functional dependency rules so every returned column genuinely matches the group.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- Works in PostgreSQL only (not MySQL!):\nSELECT DISTINCT ON (customer_id) customer_id, order_code, total_amount\nFROM orders\nORDER BY customer_id, created_at DESC, id DESC;`,
        text: 'The CTE + `ROW_NUMBER()` pattern works identically in MySQL 8.4 **and** PostgreSQL 17. PostgreSQL also offers `DISTINCT ON` as a shorter syntax for the exact same task.',
      },
    },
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
    context: {
      background:
        'Missing values (`NULL`) behave very differently inside aggregate functions than `0` does. `AVG(rating)` silently skips unrated products when calculating the denominator — making your average look higher than it would if unrated items counted as zero.',
      syntaxBreakdown: [
        { token: 'COUNT(*)', meaning: 'Counts **every row** in the group, even if every column on that row is `NULL`.' },
        { token: 'COUNT(rating)', meaning: 'Counts only rows where `rating` is **not `NULL`**.' },
        { token: 'COALESCE(rating, 0)', meaning: 'Returns the first non-`NULL` argument — turning missing ratings into `0` before `AVG()` runs.' },
        { token: 'ROUND(..., 2)', meaning: 'Rounds the resulting average to 2 decimal places for clean display.' },
      ],
      whenToUse: [
        'Leave `NULL` as `NULL` when "missing" truly means "not applicable / not yet rated" (you usually do **not** want unrated products dragging down a star rating!).',
        'Use `COALESCE(col, 0)` when "missing" means "zero activity" (like zero dollars spent or zero tickets opened).',
      ],
      whyThisWay:
        'By ANSI SQL rule, every standard aggregate function except `COUNT(*)` — including `SUM()`, `AVG()`, `MIN()`, `MAX()`, `COUNT(col)`, and MySQL\'s `GROUP_CONCAT()` — ignores `NULL` inputs entirely so missing measurements do not corrupt statistics.',
      compareNote: {
        label: 'MySQL vs PostgreSQL',
        code: `-- MySQL shorthand for 2 args (standard COALESCE works in both!):\nIFNULL(rating, 0)\n\n-- String aggregation across groups:\n-- MySQL:      GROUP_CONCAT(name SEPARATOR ', ')\n-- PostgreSQL: STRING_AGG(name, ', ')`,
        text: '`IFNULL(a, b)` is a MySQL-only shortcut for two-argument `COALESCE(a, b)`. Similarly, when combining strings per group, MySQL uses `GROUP_CONCAT()` where Postgres uses `STRING_AGG()` — both ignore `NULL`s.',
      },
    },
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
    context: {
      background:
        'Dashboard cards often need several counts and sums from the same table side by side (paid vs pending vs refunded). Running 4 separate queries wastes round trips and can show inconsistent numbers if new orders arrive between queries. **Conditional aggregation** computes all of them in a single pass.',
      syntaxBreakdown: [
        { token: 'CASE WHEN status = \'paid\' THEN 1 ELSE 0 END', meaning: 'An inline `if/else` per row: emits `1` for paid orders and `0` for every other status.' },
        { token: 'SUM(...)', meaning: 'Adds up those `1`s and `0`s per tenant — effectively counting only rows matching the condition.' },
        { token: 'THEN total_amount ELSE 0', meaning: 'Sums revenue only for paid orders while contributing `0` for unpaid rows.' },
      ],
      whenToUse: [
        'Use `SUM(CASE WHEN ... THEN ... ELSE 0 END)` to pivot multiple status counts or segmented totals into columns in one scan.',
        'For dynamic, unknown numbers of columns (like one column per arbitrary date), pivot in your application code rather than hardcoding endless `CASE` branches.',
      ],
      whyThisWay:
        'As InnoDB scans `orders` **once**, MySQL updates all 4 group accumulators in memory for each row simultaneously. That avoids 3 extra scans, 3 network round trips, and snapshot drift between separate queries.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- PostgreSQL shorthand (not supported in MySQL 8.4):\nCOUNT(*) FILTER (WHERE status = 'paid') AS paid_count\n\n-- Works everywhere (MySQL + PostgreSQL):\nSUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid_count`,
        text: 'MySQL 8.4 does not support Postgres\'s `FILTER (WHERE ...)` aggregate clause. `SUM(CASE WHEN ...)` is the portable standard — note `ELSE 0` returns `0` (not `NULL`) when a tenant has zero matching orders.',
      },
    },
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
    context: {
      background:
        'A `LEFT JOIN` promises to keep **every** row from the left table (`customers`), filling in `NULL` when there is no matching row on the right (`orders`). Filtering a right-table column in `WHERE` accidentally breaks that promise — because `NULL = \'paid\'` is `UNKNOWN`, so `WHERE` deletes all those unmatched customers!',
      syntaxBreakdown: [
        { token: 'LEFT JOIN orders o', meaning: 'Keeps every customer even when they have zero matching rows in `orders`.' },
        { token: 'ON o.customer_id = c.id AND o.status = \'paid\'', meaning: 'Decides which orders match **before** `NULL`-padding, so customers with zero paid orders still survive with `o.*` set to `NULL`.' },
        { token: 'COUNT(o.id)', meaning: 'Counts only non-`NULL` order IDs, producing `0` for customers with no paid orders (whereas `COUNT(*)` would wrongly return `1`!).' },
      ],
      whenToUse: [
        'Put conditions on the **right** (optional) table inside `ON` whenever you want to keep unmatched left rows.',
        'Put conditions on the **left** table (or intentional `WHERE o.id IS NULL` anti-join checks) inside `WHERE`.',
      ],
      whyThisWay:
        'SQL executes `FROM` / `LEFT JOIN ... ON` first, producing the `NULL`-padded rows for unmatched customers. Only **afterward** does `WHERE` run — and testing `o.status = \'paid\'` against a `NULL`-padded row rejects it, silently turning your `LEFT JOIN` into an `INNER JOIN`.',
      compareNote: {
        label: 'Double trap to watch',
        code: `-- Wrong: counts the NULL-padded customer row as 1!\nCOUNT(*) AS paid_orders\n\n-- Right: ignores NULL, returns 0 for unmatched customers!\nCOUNT(o.id) AS paid_orders`,
        text: 'Even after moving `o.status = \'paid\'` into `ON`, make sure you use `COUNT(o.id)` (not `COUNT(*)`) so customers with zero paid orders show `0`, not `1`.',
      },
    },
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
    context: {
      background:
        'Joining one table (`customers`) to **two** separate one-to-many child tables (`orders` and `support_tickets`) multiplies rows together. If Alice has 3 orders and 3 tickets, MySQL creates `3 × 3 = 9` combined rows for Alice — silently tripling `SUM(o.total_amount)` with zero error message!',
      syntaxBreakdown: [
        { token: 'WITH order_totals AS (...)', meaning: 'Pre-aggregates `orders` down to **exactly 1 row per customer** before joining.' },
        { token: 'ticket_totals AS (...)', meaning: 'Pre-aggregates `support_tickets` down to **exactly 1 row per customer** independently.' },
        { token: 'COALESCE(o.total_spent, 0)', meaning: 'Turns `NULL` (customers with zero orders or zero tickets) cleanly into `0`.' },
      ],
      whenToUse: [
        'Whenever you need metrics from two or more independent child tables (orders + tickets, views + purchases), **aggregate each child first** in its own CTE or subquery before joining.',
        'Always sanity-check `COUNT(*)` before and after adding a `JOIN` — unexpected row growth is the #1 sign of fan-out.',
      ],
      whyThisWay:
        'Relational joins match every qualifying pair of rows. When two independent `1:N` relationships are joined at the same grain, each parent produces an `N × M` **Cartesian product** — so every order is summed once per support ticket, and every ticket is counted once per order.',
      compareNote: {
        label: 'Mental model',
        code: `-- Fan-out (1:N × 1:M): 1 customer -> 3 orders × 3 tickets = 9 rows!\n-- Pre-aggregated (1:1): 1 customer -> 1 order_total + 1 ticket_total = 1 row`,
        text: 'Think of grain (what one row represents). Joining two summary tables that share the exact same grain (`customer_id` unique in both) makes row multiplication mathematically impossible.',
      },
    },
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
    context: {
      background:
        'Finding "rows with no match in another table" (an **anti-join**) is one of SQL\'s most famous traps. If you write `id NOT IN (SELECT dept_id FROM employees)` and even **one** employee has `dept_id = NULL`, SQL three-valued logic turns the entire check into `UNKNOWN` and returns **0 rows**!',
      syntaxBreakdown: [
        { token: 'NOT EXISTS (...)', meaning: 'Checks whether **any** matching row exists for `d.id`; returns strict two-valued `TRUE` or `FALSE` — completely immune to `NULL`s.' },
        { token: 'SELECT 1', meaning: 'Standard convention inside `EXISTS` — MySQL only cares whether a row matches, not what columns are listed.' },
        { token: 'WHERE e.dept_id = d.id', meaning: 'Correlates each employee row to the current department row `d.id`.' },
      ],
      whenToUse: [
        'Always prefer `NOT EXISTS (...)` (or `LEFT JOIN ... WHERE child.id IS NULL`) over `NOT IN (subquery)` whenever the subquery column could ever be `NULL`.',
        'Static non-null lists like `status NOT IN (\'cancelled\', \'refunded\')` are safe — the trap only bites when a `NULL` can enter the list.',
      ],
      whyThisWay:
        '`d.id NOT IN (1, 2, 3, NULL)` expands to `d.id != 1 AND d.id != 2 AND d.id != 3 AND d.id != NULL`. Because `d.id != NULL` is always `UNKNOWN`, and `TRUE AND UNKNOWN` is `UNKNOWN`, **every** department fails the `WHERE` filter. MySQL 8.4\'s Optimizer also transforms `NOT EXISTS` into an efficient hash/index **anti-join**.',
      compareNote: {
        label: 'Equivalent alternative',
        code: `-- Also NULL-safe (LEFT JOIN anti-join):\nSELECT d.id, d.name\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.id\nWHERE e.id IS NULL;`,
        text: 'Both `NOT EXISTS` and `LEFT JOIN ... WHERE e.id IS NULL` handle `NULL`s safely. `NOT EXISTS` often reads more clearly and lets the Optimizer stop scanning after the first matching employee.',
      },
    },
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
    context: {
      background:
        'Hierarchies like org charts store both employees and their managers inside the **same** `employees` table (each row has a `manager_id` pointing to another row\'s `id`). A **self-join** lets you match each employee row to their manager row by listing the table twice under two different aliases.',
      syntaxBreakdown: [
        { token: 'FROM employees e', meaning: 'First copy of the table, aliased `e`, representing the **employee**.' },
        { token: 'LEFT JOIN employees m', meaning: 'Second virtual copy, aliased `m`, representing the **manager**. `LEFT JOIN` keeps top-level leaders whose `manager_id` is `NULL`.' },
        { token: 'ON e.manager_id = m.id', meaning: 'Links each employee\'s foreign key (`manager_id`) to their manager\'s primary key (`id`).' },
      ],
      whenToUse: [
        'Use a self-join for 1-level parent/child lookups (employee → manager), finding duplicates inside one table, or comparing two rows in the same table.',
        'When you need **arbitrary depth** (manager → director → VP → CEO), switch to a `WITH RECURSIVE` CTE instead of chaining endless self-joins.',
      ],
      whyThisWay:
        'SQL treats each table alias (`e` and `m`) as a completely independent row stream during execution, so you **must** qualify every column with its alias (`e.full_name`, `m.full_name`) to avoid ambiguous-column errors (Error 1052).',
      compareNote: {
        label: 'Common mistake',
        code: `-- Drops the CEO / department heads with manager_id IS NULL!\nINNER JOIN employees m ON e.manager_id = m.id\n\n-- Keeps everyone:\nLEFT JOIN employees m ON e.manager_id = m.id`,
        text: 'Using `INNER JOIN` on a self-referencing hierarchy silently hides every root node (anyone with no manager). Default to `LEFT JOIN` unless you explicitly want to exclude leaders.',
      },
    },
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
    context: {
      background:
        'When combining rows vertically from two tables with the same shape (like live `orders` and `archived_orders`), SQL gives you two operators: `UNION` removes exact duplicate rows, while `UNION ALL` stacks every row from both queries as-is.',
      syntaxBreakdown: [
        { token: 'UNION', meaning: 'Combines both result sets and **deduplicates** exact matching rows (so `ORD-1001` appears only once).' },
        { token: 'UNION ALL', meaning: 'Combines both result sets with **zero deduplication** — faster, but preserves overlapping rows.' },
        { token: 'ORDER BY order_code', meaning: 'Placed once at the very end; sorts the **combined** result of both branches.' },
      ],
      whenToUse: [
        'Default to **`UNION ALL`** whenever you already know the branches cannot overlap (or duplicates are intentional) — it avoids expensive dedup work.',
        'Use **`UNION`** when overlapping records must be collapsed into unique rows.',
      ],
      whyThisWay:
        'To guarantee zero duplicates across `UNION`, MySQL materializes rows into an internal temporary table with a unique check (or sorts/deduplicates them). `UNION ALL` skips that buffer entirely and streams rows straight to the client.',
      compareNote: {
        label: 'Shape rule',
        code: `-- Both SELECT branches must have the SAME column count!\nSELECT order_code, status, total_amount FROM orders\nUNION\nSELECT order_code, status, total_amount FROM archived_orders;`,
        text: 'If branch 1 returns 3 columns and branch 2 returns 4, MySQL throws Error 1222. The final column names always come from the **first** `SELECT` branch.',
      },
    },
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
    context: {
      background:
        'Sometimes you want to rank rows *within* each department — without collapsing each department down to a single row like `GROUP BY` does. **Window functions** calculate rankings across a "window" of related rows while keeping every individual employee row intact.',
      syntaxBreakdown: [
        { token: 'DENSE_RANK()', meaning: 'Assigns the same rank to tied salaries and does **not** skip the next number (`1, 1, 2`).' },
        { token: 'OVER (...)', meaning: 'Marks the function as a **window function** instead of a collapsing aggregate.' },
        { token: 'PARTITION BY dept_id', meaning: 'Splits rows into separate department windows so rankings reset at `1` for each department.' },
        { token: 'ORDER BY salary DESC', meaning: 'Determines ranking order inside each partition (highest salary gets rank `1`).' },
      ],
      whenToUse: [
        'Use `DENSE_RANK()` for clean leaderboard tiers where ties share a spot and no rank numbers are skipped (`1, 1, 2`).',
        'Use `RANK()` for competition standings that leave gaps (`1, 1, 3`), or `ROW_NUMBER()` when you need strictly unique positions (`1, 2, 3`) such as picking exactly 1 winner.',
      ],
      whyThisWay:
        'MySQL 8.0+ / 8.4 computes window functions **after** `FROM`, `WHERE`, `GROUP BY`, and `HAVING`, but **before** `SELECT` finishes and `ORDER BY` sorts the final output. That means you cannot filter `WHERE salary_rank = 1` directly — wrap the query in a CTE first.',
      compareNote: {
        label: 'Tie comparison (175k, 175k, 140k)',
        code: `ROW_NUMBER() -> 1, 2, 3   (breaks tie arbitrarily)\nRANK()       -> 1, 1, 3   (skips rank 2)\nDENSE_RANK() -> 1, 1, 2   (no gaps)`,
        text: 'Picking the wrong ranking function is subtle because it only shows up when two rows tie. Always test your query with tied values!',
      },
    },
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
    context: {
      background:
        'Most developers assume `SUM(total_amount) OVER (ORDER BY created_at)` adds one row at a time. Surprise: whenever you add `ORDER BY` inside `OVER (...)` without naming a frame, SQL secretly defaults to **`RANGE`** — which lumps together every row sharing the exact same timestamp and makes the running total jump in unison!',
      syntaxBreakdown: [
        { token: 'ROWS BETWEEN ...', meaning: 'Defines a **physical row frame** — counts exact individual rows regardless of tied values.' },
        { token: 'UNBOUNDED PRECEDING AND CURRENT ROW', meaning: 'Includes every row from the start of the partition up through **this exact row**.' },
        { token: 'ORDER BY created_at, id', meaning: 'Adds `id` as a unique tie-breaker so rows with identical timestamps always accumulate in a deterministic order.' },
      ],
      whenToUse: [
        'Always write `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` plus a unique tie-breaker (`id`) for running totals and ledger balances.',
        'Use `RANGE` intentionally only when you *want* peer rows sharing the same timestamp or date to share the exact same cumulative total (or for calendar offsets like `INTERVAL 7 DAY PRECEDING`).',
      ],
      whyThisWay:
        'By ANSI SQL specification, adding `ORDER BY` to a window clause sets the default frame to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. MySQL follows the standard strictly — grouping all peer rows that match the `ORDER BY` key together before computing the sum.',
      compareNote: {
        label: 'Mental model',
        code: `RANGE (default): sums "up to this value"  -> ties jump together!\nROWS (explicit): sums "up to this row"    -> strict 1-by-1 ledger`,
        text: 'Without a unique tie-breaker like `id`, even `ROWS` can flip two tied rows between executions. Always pair `ROWS` with a deterministic sort key.',
      },
    },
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
    context: {
      background:
        'Self-joins only walk a fixed number of levels — if your category tree can be 2, 5, or 10 levels deep, you need recursion. A **recursive CTE (`WITH RECURSIVE`)** starts at the root categories (`parent_id IS NULL`) and keeps joining child categories level by level until the entire tree is resolved in one query.',
      syntaxBreakdown: [
        { token: 'WITH RECURSIVE category_tree AS', meaning: 'Allows the CTE to reference its own name inside its definition.' },
        { token: 'CAST(name AS CHAR(255)) AS path', meaning: 'Anchor query: seeds root rows and **reserves enough character width** so concatenated paths do not truncate!' },
        { token: 'UNION ALL', meaning: 'Separates the anchor (run once) from the recursive step (repeated until 0 new rows match).' },
        { token: 'CONCAT(ct.path, \' > \', c.name)', meaning: 'Appends each child category\'s name onto its parent\'s breadcrumb path.' },
      ],
      whenToUse: [
        'Use `WITH RECURSIVE` for nested category breadcrumbs, org charts, folder trees, or bill-of-materials hierarchies.',
        'Avoid unbounded recursion on cyclic graphs (like friend networks) without tracking visited IDs — MySQL stops at `cte_max_recursion_depth` (default `1000`) and throws Error 3636.',
      ],
      whyThisWay:
        'MySQL locks the output column data types and max lengths from the **anchor `SELECT` alone** — never expanding them during later iterations. Without `CAST(name AS CHAR(255))`, a short root name like `Books` would silently truncate or fail with **Error 1406 (Data too long)** as soon as a child path gets concatenated.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- MySQL: needs CAST so path won't truncate!\nCAST(name AS CHAR(255)) AS path\n\n-- PostgreSQL: TEXT has no fixed length cap\nname::text AS path`,
        text: 'Both databases use the same `WITH RECURSIVE` syntax, but MySQL requires an explicit width cast (and uses `CONCAT()` instead of `||` unless `PIPES_AS_CONCAT` SQL mode is enabled).',
      },
    },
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
    context: {
      background:
        'MySQL stores native binary `JSON` columns so you can read nested fields like `preferences.tier` directly in SQL. The catch is that MySQL has **two** arrow operators: `->` returns JSON (keeping literal double quotes around strings like `"pro"`), whereas `->>` unquotes it into plain SQL text (`pro`).',
      syntaxBreakdown: [
        { token: '-> \'$.tier\'', meaning: 'Shorthand for `JSON_EXTRACT(preferences, \'$.tier\')` — returns a **JSON value** (strings keep surrounding `"` quotes).' },
        { token: '->> \'$.tier\'', meaning: 'Shorthand for `JSON_UNQUOTE(JSON_EXTRACT(...))` — returns a plain **unquoted text** string.' },
        { token: '\'$.tier\'', meaning: 'JSONPath expression: `$` means the root JSON document, and `.tier` selects the `tier` key.' },
      ],
      whenToUse: [
        'Use **`->>`** almost every time you display a string field in UI output or compare it to a normal SQL string (`= \'pro\'`).',
        'Use **`->`** when passing a nested JSON object/array to another JSON function like `JSON_CONTAINS()` or `JSON_LENGTH()`.',
      ],
      whyThisWay:
        'MySQL stores `JSON` internally in a parsed binary format (not raw text), so `->` preserves JSON type info — including quotes to distinguish string `"123"` from number `123` or `null`. `->>` explicitly unwraps that JSON scalar into a regular SQL `LONGTEXT` value.',
      compareNote: {
        label: 'In PostgreSQL',
        code: `-- MySQL uses JSONPath ('$.tier'):\npreferences ->> '$.tier'\n\n-- PostgreSQL uses bare key names ('tier'):\npreferences ->> 'tier'`,
        text: 'Both MySQL and PostgreSQL share the exact same `->` (JSON) vs `->>` (unquoted text) convention! Only the path syntax after the arrow differs.',
      },
    },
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
    context: {
      background:
        'When a table is small, every query feels instant — even if MySQL reads every single row on disk. Adding a B+Tree **index** on the filtered column is like adding a book\'s back-of-the-book index: instead of flipping through all 600 rows (`type = ALL`), InnoDB jumps straight to the matching entries (`type = ref`).',
      syntaxBreakdown: [
        { token: 'CREATE INDEX idx_activity_event', meaning: 'Creates a named secondary B+Tree index stored alongside the table.' },
        { token: 'ON activity_log (event_type)', meaning: 'Sorts index leaf nodes by `event_type` so lookups for `\'purchase\'` are contiguous.' },
        { token: 'type = ALL vs ref', meaning: 'In `EXPLAIN`, `ALL` means a full table scan; `ref` means an efficient non-unique index lookup.' },
      ],
      whenToUse: [
        'Add indexes to high-read columns used frequently in `WHERE`, `JOIN ... ON`, or `ORDER BY` — especially when a filter matches a small fraction of rows.',
        'Do **not** index every column blindly: each extra index slows down `INSERT` / `UPDATE` / `DELETE` writes and consumes RAM in the InnoDB Buffer Pool.',
      ],
      whyThisWay:
        'InnoDB organizes secondary indexes as balanced **B+Trees** whose leaf nodes store `(indexed_column, primary_key)`. Finding `event_type = \'purchase\'` takes only a few tree hops (`O(log N)`) to locate matching primary keys, instead of scanning every 16 KB table page.',
      compareNote: {
        label: 'EXPLAIN health ladder',
        code: `Best  -> const / eq_ref   (1 exact row via PK or UNIQUE)\nGood  -> ref / range      (matching slice via index)\nBad   -> ALL              (full table scan — every row!)`,
        text: 'Whenever you see `type = ALL` on a large table in `EXPLAIN`, check whether a missing index (or an index-killing expression) is forcing a full scan.',
      },
    },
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
    context: {
      background:
        'Adding an index is only half the battle — you also have to write `WHERE` so MySQL can **use** it! A condition is called **sargable** (**S**earch **ARG**ument-**ABLE**) when the indexed column stands alone on one side of the operator. Wrapping it in `YEAR(created_at)` forces MySQL to run the function on every single row, killing the index.',
      syntaxBreakdown: [
        { token: 'YEAR(created_at) = 2026', meaning: '**Non-sargable**: hides `created_at` inside a function, so InnoDB cannot seek in the B+Tree (`type = ALL`).' },
        { token: 'created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\'', meaning: '**Sargable** half-open range: leaves `created_at` bare so InnoDB jumps straight to the start and stop keys (`type = range`).' },
      ],
      whenToUse: [
        'Move calculations, casts, and functions (`YEAR()`, `DATE()`, `LOWER()`, `+ 1`) **off** the indexed column and onto the literal value side whenever possible.',
        'If you truly must query an expression frequently (like `MONTH(created_at)` across all years), MySQL 8.0+ / 8.4 supports **functional indexes**: `ON tbl ((MONTH(created_at)))`.',
      ],
      whyThisWay:
        'An InnoDB B+Tree on `created_at` stores raw chronological timestamps in sorted order — **not** precomputed `YEAR()` values. Because the Optimizer cannot invert arbitrary functions into a sorted key range, it gives up on the index and scans the entire table.',
      compareNote: {
        label: 'Other common index killers',
        code: `-- Bad (non-sargable):        -- Good (sargable):\nWHERE YEAR(ts) = 2026          WHERE ts >= '2026-01-01' AND ts < '2027-01-01'\nWHERE DATE(ts) = '2026-01-15'  WHERE ts >= '2026-01-15' AND ts < '2026-01-16'\nWHERE id + 1 = 50              WHERE id = 49`,
        text: 'The same rule applies to leading-wildcard `LIKE \'%foo\'` and implicit type mismatches (`varchar_col = 0`). Keep the indexed column bare!',
      },
    },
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
    context: {
      background:
        'When a query filters on **multiple** columns at once, a single **composite index** outperforms separate single-column indexes — if the columns are listed in the right order! Following the **ESR rule** (**E**quality, **S**ort, **R**ange) and appending any extra `SELECT` column creates a **covering index** that answers the entire query straight from the index.',
      syntaxBreakdown: [
        { token: '(event_type, status, ...)', meaning: '**Equality columns first**: both `event_type = \'purchase\'` and `status = \'ok\'` pin the search to one contiguous slice of the B+Tree.' },
        { token: '(..., created_at, ...)', meaning: '**Range column after equality**: inside that slice, rows are already sorted chronologically for `>= ... AND < ...`.' },
        { token: '(..., amount)', meaning: 'Appends the remaining `SELECT` column so InnoDB never has to jump back to the main table (**Covering Index**).' },
      ],
      whenToUse: [
        'Order composite index columns by the **leftmost prefix rule** and **ESR**: exact `=` filters first, then `ORDER BY` (if possible), then range filters (`>`, `<`, `BETWEEN`).',
        'Append 1–2 small columns at the end only for hot queries where avoiding table lookups gives a measurable win.',
      ],
      whyThisWay:
        'Because a composite B+Tree sorts by column 1, then column 2, then column 3, putting a range column (`created_at`) **before** `status` scatters `status = \'ok\'` rows throughout the range. Putting equality first keeps matches contiguous, and including `amount` lets MySQL report **`Using index`** (covering) with zero random clustered-index bookmark lookups.',
      compareNote: {
        label: 'Leftmost prefix rule',
        code: `-- Index: (event_type, status, created_at, amount)\n-- Uses index: WHERE event_type = ...\n-- Uses index: WHERE event_type = ... AND status = ...\n-- Uses index: WHERE event_type = ... AND status = ... AND created_at >= ...\n-- CANNOT seek: WHERE status = ...  (skips leftmost column!)`,
        text: 'A composite index works like a phonebook sorted by `(LastName, FirstName)`: you can look up by LastName alone, or LastName + FirstName — never by FirstName alone.',
      },
    },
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
