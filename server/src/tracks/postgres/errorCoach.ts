import { ErrorDiagnosis } from '../../core/types';

interface PgRawError {
  code?: string;
  message?: string;
  hint?: string;
  detail?: string;
}

export function diagnosePostgresError(err: PgRawError): ErrorDiagnosis {
  const code = err.code || 'UNKNOWN';
  const rawMessage = err.message || 'Unknown PostgreSQL error';

  switch (code) {
    case '42703':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Column does not exist',
        explanation:
          'PostgreSQL could not find that column. Note: double quotes ("name") mean an identifier/column, NOT a string literal! And SELECT aliases cannot be used in WHERE (or GROUP BY / HAVING in strict Postgres).',
        howToFix: [
          'Use single quotes (\'pro\') for text strings — never double quotes.',
          'Check exact column names in the table preview or Tables drawer.',
          'If referencing a SELECT alias inside WHERE, repeat the raw expression or wrap in a CTE.',
        ],
        relatedCommandId: 'pg-select',
      };

    case '42803':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'GROUP BY error',
        explanation:
          'Every selected column must either be inside GROUP BY or wrapped in an aggregate function (COUNT, SUM, MAX, STRING_AGG, etc.).',
        howToFix: [
          'Add the unaggregated column to GROUP BY.',
          'Or use PostgreSQL\'s DISTINCT ON (...) superpower to grab the latest full row per group!',
        ],
        relatedCommandId: 'pg-distinct-on',
      };

    case '42883':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Operator or type mismatch',
        explanation:
          'Unlike MySQL (which silently coerces \'123abc\' to 123!), PostgreSQL is strictly typed. Comparing text to integer or calling an unknown operator fails loudly to prevent silent data bugs.',
        howToFix: [
          'Quote text values with single quotes (e.g., invoice_code = \'0042\').',
          'Or cast explicitly using ::int, ::text, or ::numeric.',
        ],
        relatedCommandId: 'pg-types',
      };

    case '42601':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'SQL syntax error',
        explanation:
          'PostgreSQL\'s parser could not understand the query structure. Note: MySQL commands like SHOW TABLES or GROUP_CONCAT(...) use different syntax in PostgreSQL!',
        howToFix: [
          'Check clause order: SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT.',
          'Use STRING_AGG(col, \', \') instead of MySQL\'s GROUP_CONCAT.',
          'Check for missing commas or unclosed single quotes.',
        ],
        relatedCommandId: 'pg-select',
      };

    case '42P01':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Table does not exist',
        explanation:
          'PostgreSQL could not find that table inside the WorkGrid sandbox.',
        howToFix: [
          'Click Tables in the header to see all available tables (workspaces, members, invoices, events, audit_logs, departments, employees).',
        ],
      };

    case '42702':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Ambiguous column reference',
        explanation:
          'Two or more joined tables contain a column with the same name (like id or created_at).',
        howToFix: ['Prefix the column with its table alias, e.g., w.id or i.status.'],
      };

    case '23505':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Unique constraint violation',
        explanation:
          'A row with that PRIMARY KEY or UNIQUE value already exists.',
        howToFix: [
          'Use INSERT ... ON CONFLICT (...) DO UPDATE SET ... (Postgres upsert syntax).',
        ],
      };

    case '23503':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Foreign key violation',
        explanation:
          'The referenced parent row does not exist or still has dependent child rows.',
        howToFix: ['Check parent IDs before inserting or deleting.'],
      };

    case '22P02':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Invalid input syntax for type',
        explanation:
          'PostgreSQL rejected a value that could not be parsed into the column\'s strict type (like passing non-JSON into JSONB or letters into INTEGER).',
        howToFix: ['Verify literal types match the column definition.'],
      };

    case '57014':
      return {
        code,
        sqlState: code,
        rawMessage,
        title: 'Query exceeded timeout',
        explanation: 'The sandbox stopped this query after 5 seconds to stay responsive.',
        howToFix: ['Add selective WHERE filters or verify JOIN ON conditions.'],
      };

    default:
      return {
        code,
        sqlState: code,
        rawMessage,
        title: `PostgreSQL Error (${code})`,
        explanation: err.hint || err.detail || rawMessage,
        howToFix: ['Inspect the error message above and compare with the syntax card on the left.'],
      };
  }
}
