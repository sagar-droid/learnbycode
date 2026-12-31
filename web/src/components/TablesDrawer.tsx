import React from 'react';
import { KeyRound, Link2, Play, Table2, X } from 'lucide-react';
import { TableSchema } from '../types';

interface TablesDrawerProps {
  open: boolean;
  onClose: () => void;
  schema: TableSchema[];
  onPreviewTable: (tableName: string) => void;
}

export const TablesDrawer: React.FC<TablesDrawerProps> = ({
  open,
  onClose,
  schema,
  onPreviewTable,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-1 border-l border-surface-3 shadow-2xl flex flex-col h-full">
        <div className="shrink-0 h-14 px-6 border-b border-surface-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink-1">Practice Database Tables</h2>
            <p className="text-[11px] text-ink-3">
              ShopPulse • {schema.length} tables ready to query
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-2 text-ink-3 hover:text-ink-1 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {schema.map((tbl) => (
            <div
              key={tbl.name}
              className="rounded-xl border border-surface-3 bg-surface-0/70 overflow-hidden"
            >
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Table2 className="w-4 h-4 text-ink-3 shrink-0" />
                    <span className="font-mono text-sm font-semibold text-ink-1">
                      {tbl.name}
                    </span>
                    <span className="text-[11px] text-ink-4">
                      {tbl.rowCount} rows
                    </span>
                  </div>
                  {tbl.description && (
                    <p className="text-xs text-ink-3 mt-1 leading-snug">
                      {tbl.description}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => {
                    onPreviewTable(tbl.name);
                    onClose();
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 text-xs text-accent-soft font-medium transition"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Peek
                </button>
              </div>

              <div className="border-t border-surface-3/80 px-4 py-2.5 space-y-1.5">
                {tbl.columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-ink-2 truncate">
                      {col.key === 'PRI' ? (
                        <KeyRound className="w-3 h-3 text-ink-3 shrink-0" />
                      ) : col.references ? (
                        <Link2 className="w-3 h-3 text-accent shrink-0" />
                      ) : (
                        <span className="w-3 shrink-0" />
                      )}
                      {col.name}
                    </span>
                    <span className="text-[11px] text-ink-4 shrink-0">
                      {col.key === 'PRI'
                        ? 'ID'
                        : col.references
                        ? `→ ${col.references.table}`
                        : col.nullable
                        ? 'optional'
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
