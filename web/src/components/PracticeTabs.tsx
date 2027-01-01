import React from 'react';
import { Check } from 'lucide-react';

export interface PracticeTabItem {
  id: string;
  label: string;
  difficulty?: 'Warm-up' | 'Practice' | 'Deep dive';
  solved: boolean;
}

interface PracticeTabsProps {
  mainSolved: boolean;
  drills: PracticeTabItem[];
  activeDrillId: string | null; // null = Main task
  onSelect: (drillId: string | null) => void;
}

export const PracticeTabs: React.FC<PracticeTabsProps> = ({
  mainSolved,
  drills,
  activeDrillId,
  onSelect,
}) => {
  if (drills.length === 0) return null;

  const doneCount = (mainSolved ? 1 : 0) + drills.filter((d) => d.solved).length;
  const totalCount = 1 + drills.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-ink-4">
        <span className="font-medium uppercase tracking-wider">Lesson tasks</span>
        <span className="font-mono">
          {doneCount}/{totalCount} done
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
            activeDrillId === null
              ? 'bg-accent-muted border-accent/40 text-ink-1'
              : 'bg-surface-0 border-surface-3 text-ink-3 hover:text-ink-1 hover:bg-surface-2'
          }`}
        >
          {mainSolved && <Check className="w-3 h-3 text-accent shrink-0" />}
          <span>Main task</span>
        </button>

        {drills.map((d, idx) => {
          const active = activeDrillId === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelect(d.id)}
              title={d.difficulty ? `${d.label} (${d.difficulty})` : d.label}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                active
                  ? 'bg-accent-muted border-accent/40 text-ink-1'
                  : 'bg-surface-0 border-surface-3 text-ink-3 hover:text-ink-1 hover:bg-surface-2'
              }`}
            >
              {d.solved && <Check className="w-3 h-3 text-accent shrink-0" />}
              <span>Practice {idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
