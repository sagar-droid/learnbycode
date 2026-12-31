import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { TraceResult } from '../types';

interface VisualTracerProps {
  trace?: TraceResult;
}

const FRIENDLY_LABELS: Record<string, string> = {
  CTE: 'Prepare helper',
  FROM: 'Load table',
  JOIN: 'Combine table',
  WHERE: 'Filter rows',
  'GROUP BY': 'Group rows',
  HAVING: 'Filter groups',
  WINDOW: 'Calculate ranks',
  SELECT: 'Pick columns',
  DISTINCT: 'Remove dupes',
  'ORDER BY': 'Sort rows',
  LIMIT: 'Take top rows',
};

function renderCell(val: unknown) {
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
    return <span className="font-mono text-ink-2">{JSON.stringify(val)}</span>;
  }
  return <span>{String(val)}</span>;
}

export const VisualTracer: React.FC<VisualTracerProps> = ({ trace }) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
  }, [trace]);

  if (!trace) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-center text-sm text-ink-3">
        Run a <code className="mx-1.5 px-1.5 py-0.5 rounded bg-surface-2 font-mono text-ink-2">SELECT</code> query to see each step unfold.
      </div>
    );
  }

  if (!trace.supported || trace.steps.length === 0) {
    return (
      <div className="p-6 max-w-xl">
        <div className="rounded-2xl border border-surface-3 bg-surface-1 p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-accent shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-ink-1">
              Step preview isn't available for this query
            </div>
            <p className="text-sm text-ink-3 leading-relaxed">{trace.reason}</p>
          </div>
        </div>
      </div>
    );
  }

  const current = trace.steps[Math.min(stepIdx, trace.steps.length - 1)];

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="shrink-0 px-5 py-3.5 border-b border-surface-3 bg-surface-1/60 flex items-center gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-1 pb-0.5">
          {trace.steps.map((step, idx) => {
            const active = idx === stepIdx;
            const friendly = FRIENDLY_LABELS[step.clause] || step.clause;
            return (
              <React.Fragment key={step.id}>
                <button
                  onClick={() => setStepIdx(idx)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition flex items-center gap-2 ${
                    active
                      ? step.isFanOut
                        ? 'bg-danger-bg text-danger-text border border-danger-border'
                        : 'bg-accent-muted text-ink-1 border border-accent/40'
                      : 'bg-surface-2/70 text-ink-3 hover:text-ink-2 hover:bg-surface-2 border border-transparent'
                  }`}
                >
                  <span>
                    {idx + 1}. {friendly}
                  </span>
                  <span className="text-[11px] font-mono opacity-75">
                    {step.rowCountAfter}
                  </span>
                </button>
                {idx < trace.steps.length - 1 && (
                  <ArrowRight className="w-3 h-3 text-surface-4 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={stepIdx === 0}
            className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 disabled:opacity-30 transition"
            aria-label="Previous step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setStepIdx((i) => Math.min(trace.steps.length - 1, i + 1))}
            disabled={stepIdx === trace.steps.length - 1}
            className="p-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 disabled:opacity-30 transition"
            aria-label="Next step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="shrink-0 px-5 py-4 border-b border-surface-3 bg-surface-0 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-ink-1">
            Step {current.order}: {FRIENDLY_LABELS[current.clause] || current.clause}{' '}
            <span className="font-mono text-xs text-ink-4 font-normal ml-1">
              ({current.clause})
            </span>
          </h4>
          {current.order > 1 && (
            <span className="text-xs font-mono text-ink-3">
              {current.rowCountBefore} →{' '}
              <strong className={current.isFanOut ? 'text-danger-text' : 'text-accent-soft'}>
                {current.rowCountAfter} rows
              </strong>
            </span>
          )}
        </div>

        <p className="text-[13px] text-ink-2 leading-relaxed max-w-3xl">
          {current.explanation}
        </p>

        {current.warning && (
          <div className="rounded-xl border border-danger-border bg-danger-bg px-3.5 py-2.5 flex items-start gap-2.5 text-[13px] text-danger-text max-w-3xl">
            <AlertTriangle className="w-4 h-4 text-danger-icon shrink-0 mt-0.5" />
            <span>{current.warning}</span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        {current.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-3">
            No rows left after this step.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="sticky top-0 bg-surface-1 z-10 border-b border-surface-3">
              <tr>
                {current.columns.map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2.5 text-xs font-medium text-ink-3 whitespace-nowrap"
                  >
                    {col === '__group_row_count' ? 'rows in group' : col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-3/60 font-mono text-[12.5px]">
              {current.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-surface-1/70 transition">
                  {current.columns.map((col) => (
                    <td key={col} className="px-4 py-2.5 whitespace-nowrap text-ink-2">
                      {renderCell(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {current.droppedSample && current.droppedSample.length > 0 && (
          <div className="border-t border-surface-3 bg-surface-1/50 p-4 space-y-2">
            <div className="text-xs font-medium text-ink-3">
              Example rows filtered out at this step:
            </div>
            <div className="overflow-x-auto rounded-lg border border-surface-3">
              <table className="w-full text-left text-xs font-mono">
                <tbody className="divide-y divide-surface-3/60 text-ink-4 line-through">
                  {current.droppedSample.map((row, i) => (
                    <tr key={i}>
                      {current.columns.map((col) => (
                        <td key={col} className="px-3 py-2 whitespace-nowrap">
                          {renderCell(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
