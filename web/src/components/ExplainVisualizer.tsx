import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Code2, Info } from 'lucide-react';
import { ExplainNode, ExplainResult } from '../types';

interface ExplainVisualizerProps {
  explain?: ExplainResult;
}

const toneStyle = {
  good: 'bg-accent-muted/70 border-accent/25 text-ink-2',
  warn: 'bg-surface-2 border-surface-4 text-ink-2',
  bad: 'bg-danger-bg border-danger-border text-danger-text',
};

const NodeCard: React.FC<{ node: ExplainNode; depth?: number }> = ({ node, depth = 0 }) => (
  <div className={depth > 0 ? 'ml-6 pl-4 border-l border-surface-4 relative mt-2.5' : ''}>
    <div className="rounded-xl border border-surface-3 bg-surface-1 p-3.5 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-ink-1">{node.operation}</span>
        {node.rowsExamined !== undefined && (
          <span className="text-xs text-ink-3">
            checked <strong className="text-ink-1 font-mono">{node.rowsExamined}</strong> rows
          </span>
        )}
      </div>

      {node.table && (
        <div className="text-xs text-ink-3">
          Index used:{' '}
          {node.chosenKey ? (
            <span className="font-mono text-accent-soft">{node.chosenKey}</span>
          ) : (
            <span className="text-danger-text">None (read whole table)</span>
          )}
        </div>
      )}

      {node.flags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {node.flags.map((f, i) => (
            <span
              key={i}
              title={f.detail}
              className={`text-[11px] px-2 py-0.5 rounded-md border ${toneStyle[f.severity]}`}
            >
              {f.label}
            </span>
          ))}
        </div>
      )}
    </div>

    {node.children.length > 0 && (
      <div>
        {node.children.map((child) => (
          <NodeCard key={child.id} node={child} depth={depth + 1} />
        ))}
      </div>
    )}
  </div>
);

export const ExplainVisualizer: React.FC<ExplainVisualizerProps> = ({ explain }) => {
  const [showRaw, setShowRaw] = useState(false);

  if (!explain || !explain.supported) {
    return (
      <div className="p-8 text-sm text-ink-3">
        {explain?.reason || 'Run a query to see how fast MySQL runs it.'}
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`px-3 py-1 rounded-full border text-xs font-semibold ${toneStyle[explain.healthScore]}`}
        >
          {explain.healthScore === 'good'
            ? 'Fast & indexed'
            : explain.healthScore === 'warn'
            ? 'Can be improved'
            : 'Slow full scan'}
        </span>

        <button
          onClick={() => setShowRaw((s) => !s)}
          className="inline-flex items-center gap-1.5 text-xs text-ink-3 hover:text-ink-2 transition"
        >
          <Code2 className="w-3.5 h-3.5" />
          {showRaw ? 'Simple view' : 'Show raw EXPLAIN'}
        </button>
      </div>

      {explain.insights.length > 0 && (
        <div className="space-y-2.5">
          {explain.insights.map((ins, idx) => {
            const Icon =
              ins.severity === 'good'
                ? CheckCircle2
                : ins.severity === 'warn'
                ? Info
                : AlertCircle;
            return (
              <div
                key={idx}
                className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-[13px] ${toneStyle[ins.severity]}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{ins.title}</div>
                  <p className="opacity-85 mt-0.5 leading-relaxed">{ins.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showRaw ? (
        <div className="space-y-3">
          {explain.rawTree && (
            <pre className="p-4 rounded-xl bg-surface-code border border-surface-3 text-xs font-mono text-ink-2 overflow-x-auto">
              {explain.rawTree}
            </pre>
          )}
          <pre className="p-4 rounded-xl bg-surface-code border border-surface-3 text-xs font-mono text-ink-2 overflow-x-auto max-h-80">
            {JSON.stringify(explain.rawJson, null, 2)}
          </pre>
        </div>
      ) : explain.root ? (
        <div className="space-y-2">
          <div className="text-xs text-ink-4">How MySQL searched the tables</div>
          <NodeCard node={explain.root} />
        </div>
      ) : null}
    </div>
  );
};
