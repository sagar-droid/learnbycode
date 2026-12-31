import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gauge,
  GitCompare,
  Layers,
  Play,
  Table2,
} from 'lucide-react';
import { ErrorDiagnosis, ExecutionBundle } from '../types';
import { VisualTracer } from './VisualTracer';
import { ExplainVisualizer } from './ExplainVisualizer';

export type OutputTab = 'results' | 'tracer' | 'explain' | 'diff';

interface ResultsPaneProps {
  /** Last successful execution result — stays visible in the table even while current SQL has an error! */
  displayBundle: ExecutionBundle | null;
  /** Latest error (if current SQL is incomplete/invalid), shown in a small non-destructive strip above the table */
  liveError: ErrorDiagnosis | null;
  /** Optional quiet notice (e.g. "Click Run to apply UPDATE/CREATE INDEX changes") */
  statusNotice?: string | null;
  running: boolean;
  onOpenCommand: (commandId: string) => void;
}

function formatCellValue(val: unknown) {
  if (val === null || val === undefined) {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-mono bg-surface-2 text-ink-4 italic">
        empty (NULL)
      </span>
    );
  }
  if (val === '') {
    return (
      <span className="inline-block px-1.5 py-0.5 rounded text-[11px] font-mono bg-surface-2 text-ink-2 border border-surface-3">
        ""
      </span>
    );
  }
  if (typeof val === 'object') {
    return <span className="text-ink-2">{JSON.stringify(val)}</span>;
  }
  return <span>{String(val)}</span>;
}

export const ResultsPane: React.FC<ResultsPaneProps> = ({
  displayBundle,
  liveError,
  statusNotice,
  running,
  onOpenCommand,
}) => {
  const [tab, setTab] = useState<OutputTab>('results');
  const [errorExpanded, setErrorExpanded] = useState(false);

  useEffect(() => {
    setErrorExpanded(false);
  }, [liveError?.rawMessage]);

  useEffect(() => {
    if (!displayBundle) return;
    if (displayBundle.query.mutationDiff && displayBundle.query.mutationDiff.rows.length > 0) {
      setTab('diff');
    } else if (displayBundle.query.statementType === 'EXPLAIN') {
      setTab('explain');
    }
  }, [displayBundle]);

  const query = displayBundle?.query;
  const fanOutAlert = displayBundle?.trace?.steps.some((s) => s.isFanOut);
  const badExplain = displayBundle?.explain?.healthScore === 'bad';
  const hasDiff = Boolean(query?.mutationDiff);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface-0">
      {/* Calm Output Tab Bar */}
      <div className="shrink-0 h-11 border-b border-surface-3 bg-surface-1 px-4 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          {[
            { id: 'results' as const, label: 'Output', icon: Table2, alert: false },
            { id: 'tracer' as const, label: 'How it ran', icon: Layers, alert: Boolean(fanOutAlert) },
            ...(displayBundle?.explain?.supported || badExplain
              ? [{ id: 'explain' as const, label: 'Speed', icon: Gauge, alert: Boolean(badExplain) }]
              : []),
            ...(hasDiff
              ? [{ id: 'diff' as const, label: 'Changes', icon: GitCompare, alert: false }]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition ${
                  active
                    ? 'bg-surface-2 text-ink-1 border border-surface-3'
                    : 'text-ink-3 hover:text-ink-2 hover:bg-surface-2/50 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-accent' : ''}`} />
                {item.label}
                {item.alert && (
                  <span className="w-1.5 h-1.5 rounded-full bg-danger-icon" title="Attention recommended" />
                )}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-ink-4 shrink-0 whitespace-nowrap flex items-center gap-2">
          {running && (
            <span className="inline-flex items-center gap-1.5 text-ink-3">
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              updating…
            </span>
          )}
          {!running && query && (
            <span>
              {query.columns.length > 0 && (
                <span>
                  {query.rowCount} {query.rowCount === 1 ? 'row' : 'rows'} •{' '}
                </span>
              )}
              <span className="font-mono">{query.durationMs} ms</span>
            </span>
          )}
        </div>
      </div>

      {/* Small, calm error strip — NEVER wipes out the table below! */}
      {liveError && (
        <div className="shrink-0 border-b border-danger-border bg-danger-bg px-4 py-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <AlertCircle className="w-3.5 h-3.5 text-danger-icon shrink-0" />
              <span className="font-medium text-danger-text shrink-0">
                {liveError.title}
              </span>
              <span className="text-ink-3 truncate font-mono text-[11px]">
                {liveError.rawMessage}
              </span>
            </div>
            <button
              onClick={() => setErrorExpanded((e) => !e)}
              className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 hover:text-ink-1 transition"
            >
              {errorExpanded ? 'Hide' : 'Why?'}
              {errorExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {errorExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-danger-border space-y-2 text-xs text-ink-2 max-w-2xl">
              <p className="leading-relaxed">{liveError.explanation}</p>
              <ul className="list-disc pl-4 space-y-1 text-ink-3">
                {liveError.howToFix.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
              {liveError.relatedCommandId && (
                <button
                  onClick={() => onOpenCommand(liveError.relatedCommandId!)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft hover:text-ink-1 transition pt-0.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read about <span className="font-mono">{liveError.relatedCommandId}</span> →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Calm write-statement hint strip (when user types INSERT/UPDATE/DELETE/CREATE INDEX) */}
      {!liveError && statusNotice && (
        <div className="shrink-0 border-b border-surface-3 bg-surface-1/70 px-4 py-1.5 text-xs text-ink-3">
          {statusNotice}
        </div>
      )}

      {/* Body: always keeps the last valid table visible while you type! */}
      <div className="flex-1 min-h-0 overflow-hidden relative">
        {tab === 'results' && (
          <div className="h-full overflow-auto">
            {!query ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="max-w-sm space-y-3">
                  <div className="w-9 h-9 rounded-2xl bg-surface-2 border border-surface-3 flex items-center justify-center mx-auto">
                    <Play className="w-3.5 h-3.5 text-accent fill-current ml-0.5" />
                  </div>
                  <p className="text-[13px] text-ink-3 leading-relaxed">
                    Start typing a valid <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-ink-2">SELECT</code> query above — results update live here automatically.
                  </p>
                </div>
              </div>
            ) : query.columns.length === 0 ? (
              <div className="p-6 max-w-xl">
                <div className="rounded-2xl border border-accent/25 bg-accent-muted/60 p-5 text-sm text-ink-1 space-y-1">
                  <div className="font-semibold">Done</div>
                  <p className="text-ink-2 text-[13px]">
                    {query.affectedRows !== undefined
                      ? `${query.affectedRows} row(s) updated cleanly.`
                      : 'Statement ran successfully.'}
                  </p>
                </div>
              </div>
            ) : query.rows.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-medium text-ink-2">
                  No rows matched your query.
                </p>
                {displayBundle?.trace?.supported && (
                  <button
                    onClick={() => setTab('tracer')}
                    className="text-xs font-medium text-accent-soft hover:underline"
                  >
                    Click “How it ran” to see where the rows went →
                  </button>
                )}
              </div>
            ) : (
              <table
                className={`w-full border-collapse text-left text-[13px] transition-opacity duration-150 ${
                  liveError ? 'opacity-70' : 'opacity-100'
                }`}
              >
                <thead className="sticky top-0 bg-surface-1 z-10 border-b border-surface-3">
                  <tr>
                    {query.columns.map((col) => (
                      <th
                        key={col}
                        className="px-4 py-2.5 text-xs font-medium text-ink-3 whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-3/60 font-mono text-[12.5px]">
                  {query.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-surface-1/70 transition">
                      {query.columns.map((col) => (
                        <td
                          key={col}
                          className="px-4 py-2.5 text-ink-2 whitespace-nowrap"
                        >
                          {formatCellValue(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'tracer' && <VisualTracer trace={displayBundle?.trace} />}
        {tab === 'explain' && <ExplainVisualizer explain={displayBundle?.explain} />}

        {tab === 'diff' && query?.mutationDiff && (
          <div className="h-full overflow-auto p-5 space-y-3">
            <div className="text-xs text-ink-3">
              Table <strong className="text-ink-1 font-mono">{query.mutationDiff.table}</strong>:{' '}
              <span className="text-accent-soft">{query.mutationDiff.addedCount} added</span>,{' '}
              <span className="text-ink-2">{query.mutationDiff.modifiedCount} changed</span>,{' '}
              <span className="text-danger-text">{query.mutationDiff.removedCount} removed</span>
            </div>

            <div className="space-y-2">
              {query.mutationDiff.rows.map((d, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-3.5 text-xs font-mono ${
                    d.kind === 'removed'
                      ? 'border-danger-border bg-danger-bg text-danger-text'
                      : 'border-surface-3 bg-surface-1 text-ink-2'
                  }`}
                >
                  <div className="uppercase text-[10px] font-semibold mb-1 text-ink-3">
                    {d.kind}
                  </div>
                  {d.kind === 'modified' && d.previousRow && d.changedColumns ? (
                    d.changedColumns.map((col) => (
                      <div key={col}>
                        <span className="text-ink-3">{col}:</span>{' '}
                        <span className="line-through opacity-60">{String(d.previousRow![col])}</span>{' '}
                        → <strong className="text-ink-1">{String(d.row[col])}</strong>
                      </div>
                    ))
                  ) : (
                    <div className="overflow-x-auto text-ink-2">
                      {JSON.stringify(d.row)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
