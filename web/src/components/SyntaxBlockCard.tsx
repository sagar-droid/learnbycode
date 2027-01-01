import React from 'react';
import { SyntaxBlock } from '../types';

const SQL_KEYWORDS = new Set([
  'SELECT',
  'FROM',
  'WHERE',
  'AND',
  'OR',
  'NOT',
  'IN',
  'IS',
  'NULL',
  'AS',
  'DISTINCT',
  'ORDER',
  'BY',
  'ASC',
  'DESC',
  'LIMIT',
  'OFFSET',
  'GROUP',
  'HAVING',
  'JOIN',
  'INNER',
  'LEFT',
  'RIGHT',
  'CROSS',
  'ON',
  'UNION',
  'ALL',
  'WITH',
  'RECURSIVE',
  'OVER',
  'PARTITION',
  'ROWS',
  'RANGE',
  'BETWEEN',
  'UNBOUNDED',
  'PRECEDING',
  'CURRENT',
  'ROW',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'EXISTS',
  'LIKE',
  'ESCAPE',
  'CREATE',
  'INDEX',
  'INSERT',
  'INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE',
  'ALTER',
  'TABLE',
  'ADD',
  'DROP',
  'DEFAULT',
  'RENAME',
  'TO',
  'EXPLAIN',
  'FORMAT',
  'COLLATE',
  'DUPLICATE',
  'KEY',
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'COALESCE',
  'IFNULL',
  'ROW_NUMBER',
  'DENSE_RANK',
  'RANK',
  'ILIKE',
  'FILTER',
  'STRING_AGG',
  'GROUP_CONCAT',
  'EXTRACT',
  'USING',
  'GIN',
  'BTREE',
  'ARRAY',
  'ANY',
  'JSONB',
  'TEXT',
  'DATE',
  'YEAR',
  'MONTH',
  'INTERVAL',
  'CURRENT_DATE',
  'NOW',
  'GENERATED',
  'ALWAYS',
  'IDENTITY',
  'RETURNING',
  'CONFLICT',
  'DO',
  'NOTHING',
  'LATERAL',
  'MATERIALIZED',
]);

function highlightLine(line: string): React.ReactNode[] {
  // Split preserving whitespace, punctuation, and PostgreSQL operators (->>, ->, @>, ::)
  const tokens = line.split(/(\s+|[,();]|->>|->|@>|::)/g);
  return tokens.map((tok, i) => {
    if (!tok) return null;
    if (/^\s+$/.test(tok) || /^[,();]$/.test(tok)) {
      return <span key={i} className="text-ink-4">{tok}</span>;
    }
    if (tok === '->>' || tok === '->' || tok === '@>' || tok === '::') {
      return (
        <span key={i} className="text-accent font-semibold">
          {tok}
        </span>
      );
    }
    if (SQL_KEYWORDS.has(tok.toUpperCase()) && tok === tok.toUpperCase()) {
      return (
        <span key={i} className="text-accent-soft font-medium">
          {tok}
        </span>
      );
    }
    if (/^['"].*['"]$/.test(tok)) {
      return (
        <span key={i} className="text-ink-2">
          {tok}
        </span>
      );
    }
    if (tok.startsWith('--')) {
      return (
        <span key={i} className="text-ink-4 italic">
          {tok}
        </span>
      );
    }
    return (
      <span key={i} className="text-ink-2 italic">
        {tok}
      </span>
    );
  });
}

interface SyntaxBlockCardProps {
  block: SyntaxBlock;
}

export const SyntaxBlockCard: React.FC<SyntaxBlockCardProps> = ({ block }) => {
  return (
    <div className="space-y-2.5">
      <div className="border-l-2 border-surface-4 pl-3 py-0.5">
        <h3 className="text-sm font-semibold text-ink-1">{block.heading}</h3>
      </div>

      {block.description && (
        <p className="text-[13.5px] text-ink-3 leading-relaxed">
          {block.description}
        </p>
      )}

      <div className="rounded-xl border border-surface-3 bg-surface-code px-4 py-3 space-y-2">
        <div className="text-[11px] font-medium text-ink-4">
          {block.label}
        </div>
        <pre className="font-mono text-[13px] leading-[1.65] overflow-x-auto whitespace-pre">
          {block.code.split('\n').map((line, idx) => (
            <div key={idx}>{highlightLine(line)}</div>
          ))}
        </pre>
      </div>
    </div>
  );
};
