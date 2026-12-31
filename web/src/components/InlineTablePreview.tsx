import React, { useEffect, useState } from 'react';
import { Loader2, Table2 } from 'lucide-react';
import { api } from '../api/client';
import { TablePreview } from '../types';

interface InlineTablePreviewProps {
  tables: string[];
  trackId?: string;
}

function formatCell(val: unknown): React.ReactNode {
  if (val === null || val === undefined) {
    return <span className="text-ink-4 italic">NULL</span>;
  }
  if (val === '') {
    return <span className="text-ink-4">""</span>;
  }
  if (typeof val === 'object') {
    const text = JSON.stringify(val);
    return (
      <span title={text}>
        {text.length > 26 ? `${text.slice(0, 26)}…` : text}
      </span>
    );
  }
  const str = String(val);
  // Shorten full ISO-like timestamps slightly for visual scannability in preview while preserving hover title
  return (
    <span title={str}>
      {str.length > 24 ? `${str.slice(0, 24)}…` : str}
    </span>
  );
}

export const InlineTablePreview: React.FC<InlineTablePreviewProps> = ({
  tables,
  trackId = 'mysql-8.4',
}) => {
  const [selectedTable, setSelectedTable] = useState<string>(tables[0] || '');
  const [preview, setPreview] = useState<TablePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const tablesKey = tables.join(',');

  useEffect(() => {
    setSelectedTable(tables[0] || '');
    setShowAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablesKey]);

  useEffect(() => {
    if (!selectedTable) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .previewTable(trackId, selectedTable, showAll ? 50 : 10)
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || 'Could not load table preview');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTable, trackId, showAll]);

  if (tables.length === 0) return null;

  return (
    <div className="rounded-xl border border-surface-3 bg-surface-code overflow-hidden">
      {/* Compact Header — SQLBolt style "Table: orders" */}
      <div className="px-3.5 py-2 border-b border-surface-3 bg-surface-1 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <Table2 className="w-3.5 h-3.5 text-ink-3 shrink-0" />
          <span className="text-xs text-ink-3">Table:</span>
          {tables.length === 1 ? (
            <span className="text-xs font-mono font-semibold text-ink-1">
              {selectedTable}
            </span>
          ) : (
            <div className="flex items-center gap-1">
              {tables.map((tbl) => {
                const active = tbl === selectedTable;
                return (
                  <button
                    key={tbl}
                    onClick={() => {
                      setSelectedTable(tbl);
                      setShowAll(false);
                    }}
                    className={`px-2 py-0.5 rounded-md text-xs font-mono transition ${
                      active
                        ? 'bg-accent-muted text-ink-1 border border-accent/35 font-medium'
                        : 'text-ink-3 hover:text-ink-2 hover:bg-surface-2 border border-transparent'
                    }`}
                  >
                    {tbl}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {preview && !loading && (
          <div className="flex items-center gap-2 text-[11px] text-ink-4 shrink-0">
            <span>
              {preview.rows.length < preview.totalRows
                ? `${preview.rows.length} of ${preview.totalRows} rows`
                : `${preview.totalRows} rows`}
            </span>
            {preview.totalRows > 10 && preview.rows.length <= 50 && (
              <button
                onClick={() => setShowAll((s) => !s)}
                className="text-accent-soft hover:text-ink-1 transition font-medium"
              >
                {showAll ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Clean Compact Grid */}
      <div className="overflow-x-auto max-h-60 overflow-y-auto">
        {loading && !preview ? (
          <div className="p-5 flex items-center justify-center gap-2 text-xs text-ink-3">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
            Loading rows…
          </div>
        ) : error ? (
          <div className="p-4 text-xs text-danger-text">{error}</div>
        ) : preview ? (
          <table className="w-full border-collapse text-left text-[11.5px] font-mono">
            <thead className="sticky top-0 bg-surface-2 z-10 border-b border-surface-3">
              <tr>
                {preview.columns.map((col) => (
                  <th
                    key={col}
                    className="px-2.5 py-1.5 font-semibold text-ink-2 whitespace-nowrap border-r border-surface-3/40 last:border-r-0"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-3/40">
              {preview.rows.map((row, idx) => (
                <tr
                  key={idx}
                  className={idx % 2 === 1 ? 'bg-surface-1/45' : 'bg-transparent'}
                >
                  {preview.columns.map((col) => (
                    <td
                      key={col}
                      className="px-2.5 py-1.5 text-ink-2 whitespace-nowrap border-r border-surface-3/30 last:border-r-0"
                    >
                      {formatCell(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </div>
  );
};
