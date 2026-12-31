import React from 'react';
import { MySqlLayerId } from '../types';

interface MySqlArchDiagramProps {
  activeLayers: MySqlLayerId[];
}

const LAYERS: {
  id: MySqlLayerId;
  group: 'server' | 'innodb';
  title: string;
  subtitle: string;
}[] = [
  { id: 'connection', group: 'server', title: '1. Connection Layer', subtitle: 'Auth, thread pool, session sql_mode' },
  { id: 'parser', group: 'server', title: '2. Parser & Preprocessor', subtitle: 'SQL syntax → AST → resolve tables & permissions' },
  { id: 'optimizer', group: 'server', title: '3. Cost-Based Optimizer', subtitle: 'Chooses join order, index vs scan (EXPLAIN)' },
  { id: 'executor', group: 'server', title: '4. Execution Engine', subtitle: 'Calls InnoDB Handler API, evaluates HAVING/WINDOW/SORT' },
  { id: 'innodb_buffer', group: 'innodb', title: 'InnoDB Buffer Pool', subtitle: 'In-memory cache of 16 KB data & index pages' },
  { id: 'innodb_btree', group: 'innodb', title: 'B+Tree Indexes', subtitle: 'Clustered PK rows + Secondary index keys' },
  { id: 'innodb_logs', group: 'innodb', title: 'Undo & Redo Logs', subtitle: 'MVCC snapshots, ROLLBACK & crash durability (WAL)' },
];

export const MySqlArchDiagram: React.FC<MySqlArchDiagramProps> = ({ activeLayers }) => {
  const isActive = (id: MySqlLayerId) => activeLayers.includes(id);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-surface-3 bg-surface-0/70 p-3 space-y-2">
        <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-4">
          MySQL Server Layer
        </div>
        {LAYERS.filter((l) => l.group === 'server').map((l) => {
          const active = isActive(l.id);
          return (
            <div
              key={l.id}
              className={`rounded-lg px-3 py-2 border transition ${
                active
                  ? 'border-accent/40 bg-accent-muted/70'
                  : 'border-surface-3 bg-surface-1/60 opacity-45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${active ? 'text-ink-1' : 'text-ink-2'}`}>
                  {l.title}
                </span>
                {active && (
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent/15 text-accent-soft">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-ink-3 mt-0.5">{l.subtitle}</p>
            </div>
          );
        })}
      </div>

      <div className="text-center text-[10px] font-mono text-ink-4">▼ Handler API ▼</div>

      <div className="rounded-xl border border-surface-3 bg-surface-0/70 p-3 space-y-2">
        <div className="text-[10px] uppercase tracking-wider font-semibold text-ink-4">
          Storage Engine (InnoDB)
        </div>
        {LAYERS.filter((l) => l.group === 'innodb').map((l) => {
          const active = isActive(l.id);
          return (
            <div
              key={l.id}
              className={`rounded-lg px-3 py-2 border transition ${
                active
                  ? 'border-accent/40 bg-accent-muted/70'
                  : 'border-surface-3 bg-surface-1/60 opacity-45'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${active ? 'text-ink-1' : 'text-ink-2'}`}>
                  {l.title}
                </span>
                {active && (
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-accent/15 text-accent-soft">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-ink-3 mt-0.5">{l.subtitle}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
