import React from 'react';
import { AlertCircle, ArrowRight, BookOpen, Play, X } from 'lucide-react';
import { CommandReference, MySqlLayerId } from '../types';
import { MySqlArchDiagram } from './MySqlArchDiagram';

interface InternalsDrawerProps {
  open: boolean;
  onClose: () => void;
  command: CommandReference | null;
  allCommands: CommandReference[];
  activeLayers: MySqlLayerId[];
  onSelectCommand: (cmd: CommandReference | null) => void;
  onTryExample: (sql: string) => void;
  onSelectChallengeById: (challengeId: string) => void;
}

export const InternalsDrawer: React.FC<InternalsDrawerProps> = ({
  open,
  onClose,
  command,
  allCommands,
  activeLayers,
  onSelectCommand,
  onTryExample,
  onSelectChallengeById,
}) => {
  if (!open) return null;

  const shownLayers = command ? command.touchedLayers : activeLayers;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-1 border-l border-surface-3 shadow-2xl flex flex-col h-full">
        <div className="shrink-0 h-14 px-6 border-b border-surface-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-accent shrink-0" />
            <h3 className="text-sm font-semibold text-ink-1 truncate">
              {command ? command.name : 'How MySQL Works'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-2 text-ink-3 hover:text-ink-1 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {command ? (
            <>
              <button
                onClick={() => onSelectCommand(null)}
                className="text-xs text-ink-3 hover:text-ink-2 transition"
              >
                ← Back to all topics
              </button>

              <div className="space-y-2">
                <p className="text-[15px] text-ink-2 leading-relaxed">{command.summary}</p>
                <p className="text-[13px] text-ink-3 leading-relaxed">{command.whyItWorks}</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-ink-3">Example</span>
                  <button
                    onClick={() => {
                      onTryExample(command.example);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:text-ink-1 transition"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    Try it live
                  </button>
                </div>
                <pre className="text-[13px] font-mono text-ink-2 bg-surface-code border border-surface-3 rounded-xl p-4 overflow-x-auto leading-relaxed">
                  {command.example}
                </pre>
              </div>

              {command.gotchas.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-ink-3">Watch out for</div>
                  {command.gotchas.map((g, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-surface-3 bg-surface-2/60 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-1">
                        <AlertCircle className="w-3.5 h-3.5 text-danger-icon shrink-0" />
                        {g.title}
                      </div>
                      <p className="text-xs text-ink-2 leading-relaxed">{g.detail}</p>
                      {g.challengeId && (
                        <button
                          onClick={() => {
                            onSelectChallengeById(g.challengeId!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft hover:underline pt-0.5"
                        >
                          Practice this <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-surface-3 bg-surface-0/70 p-4 space-y-1">
                <div className="text-xs font-medium text-ink-3">
                  In PostgreSQL (coming later)
                </div>
                <p className="text-xs text-ink-2 leading-relaxed">{command.postgresNote}</p>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <p className="text-[13px] text-ink-2 leading-relaxed">
                Every time you press <strong className="text-ink-1">Run</strong>, your query travels through these MySQL layers. Pick a command below to learn what happens inside:
              </p>

              <div className="flex flex-wrap gap-2">
                {allCommands.map((cmd) => (
                  <button
                    key={cmd.id}
                    onClick={() => onSelectCommand(cmd)}
                    className="px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-xs font-mono text-ink-2 transition"
                  >
                    {cmd.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-surface-3">
            <div className="text-xs font-medium text-ink-3">Layers used inside MySQL</div>
            <MySqlArchDiagram activeLayers={shownLayers} />
          </div>
        </div>
      </div>
    </div>
  );
};
