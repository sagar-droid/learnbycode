import React, { useMemo } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { Challenge } from '../types';

interface LessonsDrawerProps {
  open: boolean;
  onClose: () => void;
  challenges: Challenge[];
  activeChallengeId: string | null;
  solvedIds: Set<string>;
  onSelectChallenge: (ch: Challenge) => void;
}

export const LessonsDrawer: React.FC<LessonsDrawerProps> = ({
  open,
  onClose,
  challenges,
  activeChallengeId,
  solvedIds,
  onSelectChallenge,
}) => {
  const modules = useMemo(() => {
    const map = new Map<string, Challenge[]>();
    for (const c of challenges) {
      const list = map.get(c.module) || [];
      list.push(c);
      map.set(c.module, list);
    }
    return Array.from(map.entries());
  }, [challenges]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md bg-surface-1 border-r border-surface-3 shadow-2xl flex flex-col h-full">
        <div className="shrink-0 h-14 px-6 border-b border-surface-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink-1">SQL Lessons</h2>
            <p className="text-[11px] text-ink-3">
              {solvedIds.size} of {challenges.length} completed
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-2 text-ink-3 hover:text-ink-1 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {modules.map(([modName, list]) => (
            <div key={modName} className="space-y-2">
              <div className="px-1 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink-2">
                  {modName.replace(/^\d+\.\s*/, '')}
                </h3>
                <span className="text-[11px] text-ink-4">
                  {list.filter((c) => solvedIds.has(c.id)).length}/{list.length}
                </span>
              </div>

              <div className="space-y-1">
                {list.map((ch) => {
                  const active = ch.id === activeChallengeId;
                  const solved = solvedIds.has(ch.id);
                  return (
                    <button
                      key={ch.id}
                      onClick={() => {
                        onSelectChallenge(ch);
                        onClose();
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-start gap-3 ${
                        active
                          ? 'bg-accent-muted/75 border border-accent/30'
                          : 'hover:bg-surface-2 border border-transparent'
                      }`}
                    >
                      {solved ? (
                        <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-surface-2 text-[11px] font-mono text-ink-3 flex items-center justify-center shrink-0 mt-0.5">
                          {ch.number}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className={`text-sm font-medium ${active ? 'text-ink-1' : 'text-ink-2'}`}>
                          {ch.title}
                        </div>
                        <p className="text-xs text-ink-3 mt-0.5 leading-snug line-clamp-1">
                          {ch.summary}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
