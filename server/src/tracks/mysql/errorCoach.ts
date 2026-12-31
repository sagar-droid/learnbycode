import { ErrorDiagnosis } from '../../core/types';

interface MySqlRawError {
  errno?: number;
  code?: string;
  sqlState?: string;
  sqlMessage?: string;
  message?: string;
}

export function diagnoseMySqlError(err: MySqlRawError): ErrorDiagnosis {
  const code = err.errno ?? err.code ?? 'UNKNOWN';
  const rawMessage = err.sqlMessage || err.message || 'Unknown database error';

  switch (err.errno) {
    case 1054: {
      const isWhere = rawMessage.toLowerCase().includes('where clause');
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: isWhere
          ? 'Column or alias not visible in WHERE'
          : 'Unknown column referenced',
        explanation: isWhere
          ? 'MySQL executes WHERE logically BEFORE SELECT. If you used a column alias defined in SELECT inside your WHERE clause, that alias does not exist yet when MySQL filters rows. (Or the column name may simply be misspelled.)'
          : 'The column name does not exist in any table listed in your FROM/JOIN clauses. Check for typos, missing table aliases, or quoting mistakes.',
        howToFix: isWhere
          ? [
              'Repeat the raw expression in WHERE instead of the SELECT alias (e.g., WHERE price * 0.9 < 100).',
              'Or wrap the query in a CTE (WITH cte AS (...)) and filter by the alias in the outer query.',
              'If you are filtering on an aggregate like SUM(...) or COUNT(...), move it to HAVING.',
            ]
          : [
              'Inspect the Schema Explorer on the left to verify exact column names.',
              'If joining tables, prefix columns with their table alias (e.g., c.email).',
            ],
        relatedCommandId: isWhere ? 'where' : 'select',
        relatedChallengeId: isWhere ? 'exec-order-alias' : undefined,
      };
    }

    case 1055:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'ONLY_FULL_GROUP_BY violation',
        explanation:
          'You selected a column that is neither inside GROUP BY nor wrapped in an aggregate function (SUM, MAX, COUNT, etc.). Modern MySQL (5.7.5+ / 8.4) rejects this because it would have to pick an arbitrary, unpredictable value from the collapsed group.',
        howToFix: [
          'Add the non-aggregated column to GROUP BY (only if you genuinely want separate groups).',
          'Wrap it in an aggregate function like MAX(), MIN(), or SUM().',
          'To grab the full "latest" or "highest" row per group, use a CTE with ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...).',
        ],
        relatedCommandId: 'group-by',
        relatedChallengeId: 'only-full-group-by',
      };

    case 1064:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'SQL syntax error',
        explanation:
          'MySQL\'s Parser could not turn your query into a valid Abstract Syntax Tree (AST). Look closely at the token RIGHT BEFORE the spot MySQL mentions.',
        howToFix: [
          'Check clause order: SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT.',
          'Check for missing/trailing commas, unclosed quotes, or missing parentheses.',
          'Wrap reserved keywords (like `order`, `key`, `status` if conflicting) in backticks (`).',
        ],
        relatedCommandId: 'select',
      };

    case 1052:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Ambiguous column name',
        explanation:
          'Two or more tables in your FROM/JOIN clauses have a column with the exact same name (often `id`, `status`, or `created_at`). MySQL refuses to guess which table you meant.',
        howToFix: [
          'Qualify the column with a table name or alias, e.g., o.id or c.created_at.',
        ],
        relatedCommandId: 'join',
      };

    case 1111:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Invalid use of aggregate function',
        explanation:
          'Aggregate functions like SUM(), COUNT(), AVG(), MAX(), and MIN() cannot be used in WHERE (or ON) clauses because rows haven\'t been grouped yet when WHERE runs.',
        howToFix: [
          'Move aggregate conditions into HAVING (which runs after GROUP BY).',
          'Keep individual row conditions inside WHERE for better performance.',
        ],
        relatedCommandId: 'having',
        relatedChallengeId: 'where-vs-having',
      };

    case 1146:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Table does not exist',
        explanation:
          'MySQL checked the current sandbox schema and could not find the table name you referenced.',
        howToFix: [
          'Check the Schema Explorer sidebar or run SHOW TABLES; to list available tables.',
          'Double-check singular vs plural names (e.g., `orders`, `customers`, `order_items`).',
        ],
      };

    case 1062:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Duplicate key violation',
        explanation:
          'InnoDB blocked this write because a row with that PRIMARY KEY or UNIQUE index value already exists.',
        howToFix: [
          'Use INSERT ... ON DUPLICATE KEY UPDATE if you intend to upsert.',
          'Or use a unique value / check existing rows first.',
        ],
        relatedCommandId: 'insert',
      };

    case 1242:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Subquery returned more than 1 row',
        explanation:
          'You compared a single value using `=`, `<`, or `>` against a subquery that returned multiple rows.',
        howToFix: [
          'Use IN (...) instead of = (...) if matching any of multiple values.',
          'Or constrain the subquery to return a single row (e.g., MAX(), MIN(), or LIMIT 1).',
        ],
      };

    case 1451:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Foreign key prevents delete/update',
        explanation:
          'Another table holds a foreign key pointing to this parent row with ON DELETE RESTRICT. Deleting it would leave orphaned child records.',
        howToFix: [
          'Delete or reassign dependent child rows first, or use a soft-delete column like is_active = 0.',
        ],
      };

    case 1452:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Foreign key parent row missing',
        explanation:
          'You tried to insert or update a foreign key value that does not exist in the referenced parent table.',
        howToFix: [
          'Verify the parent ID exists before inserting the child row.',
        ],
      };

    case 1213:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'InnoDB Deadlock detected',
        explanation:
          'Two transactions locked rows in opposite orders and waited on each other forever. InnoDB automatically rolled back the smaller transaction to break the cycle.',
        howToFix: [
          'Always acquire locks / update rows in a consistent order (e.g., sorted by primary key).',
          'Keep transactions short and add retry logic in application code.',
        ],
      };

    case 3024:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: 'Query exceeded maximum execution time',
        explanation:
          'The sandbox aborted this query because it exceeded the safety timeout.',
        howToFix: [
          'Avoid accidental Cartesian joins (check your JOIN ON conditions).',
          'Add selective WHERE filters or an index on filtered columns.',
        ],
        relatedCommandId: 'explain',
      };

    default:
      return {
        code,
        sqlState: err.sqlState,
        rawMessage,
        title: `MySQL Error ${code}`,
        explanation:
          'MySQL returned an error while parsing, optimizing, or executing your statement.',
        howToFix: [
          'Read the raw MySQL message carefully to pinpoint the exact clause or identifier.',
          'Try running EXPLAIN on SELECT queries or checking table schemas in the sidebar.',
        ],
      };
  }
}
