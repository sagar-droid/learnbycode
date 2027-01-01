import React from 'react';
import { ArrowLeftRight, Check, Compass, HelpCircle } from 'lucide-react';
import { ComparisonNote, SyntaxBreakdownItem } from '../types';

function renderRichText(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-ink-1">
          {renderRichText(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-surface-2 border border-surface-3 font-mono text-[12px] text-ink-2 whitespace-nowrap"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic text-ink-1">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export const LessonBackgroundBlock: React.FC<{ background: string }> = ({ background }) => (
  <div className="rounded-xl border border-surface-3 bg-surface-0/70 px-4 py-3.5 space-y-1.5">
    <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-4">
      The concept
    </div>
    <p className="text-[13.5px] leading-[1.68] text-ink-2">
      {renderRichText(background)}
    </p>
  </div>
);

export const SyntaxBreakdownList: React.FC<{ items: SyntaxBreakdownItem[] }> = ({ items }) => {
  if (!items || items.length === 0) return null;
  return (
    <div className="rounded-xl border border-surface-3 bg-surface-0/50 divide-y divide-surface-3/70 overflow-hidden">
      <div className="px-3.5 py-2 bg-surface-2/50 text-[11px] font-semibold uppercase tracking-wider text-ink-4">
        What each piece means
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
          <code className="font-mono text-[12px] font-medium text-accent-soft bg-accent-muted/70 border border-accent/20 px-2 py-0.5 rounded-md shrink-0 self-start">
            {item.token}
          </code>
          <span className="text-[13px] text-ink-2 leading-relaxed">
            {renderRichText(item.meaning)}
          </span>
        </div>
      ))}
    </div>
  );
};

export const ComparisonCallout: React.FC<{ note: ComparisonNote }> = ({ note }) => (
  <div className="rounded-xl border border-accent/25 bg-accent-muted/45 px-4 py-3.5 space-y-2">
    <div className="flex items-center gap-2 text-xs font-semibold text-accent-soft">
      <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
      <span>{renderRichText(note.label)}</span>
    </div>
    {note.code && (
      <pre className="font-mono text-[12px] text-ink-2 bg-surface-code border border-surface-3 rounded-lg px-3 py-2 overflow-x-auto leading-relaxed">
        {note.code}
      </pre>
    )}
    <p className="text-[13px] text-ink-2 leading-relaxed">
      {renderRichText(note.text)}
    </p>
  </div>
);

export const WhenAndWhyBlock: React.FC<{
  whenToUse: string[];
  whyThisWay: string;
}> = ({ whenToUse, whyThisWay }) => (
  <div className="space-y-3 pt-1">
    {whenToUse.length > 0 && (
      <div className="rounded-xl border border-surface-3 bg-surface-0/50 px-4 py-3.5 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-4">
          <Compass className="w-3.5 h-3.5 text-ink-3" />
          <span>When to use this</span>
        </div>
        <ul className="space-y-1.5">
          {whenToUse.map((point, idx) => (
            <li key={idx} className="flex items-start gap-2 text-[13px] text-ink-2 leading-relaxed">
              <Check className="w-3.5 h-3.5 text-accent shrink-0 mt-1" />
              <span>{renderRichText(point)}</span>
            </li>
          ))}
        </ul>
      </div>
    )}

    {whyThisWay && (
      <div className="rounded-xl border border-surface-3 bg-surface-0/50 px-4 py-3.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-4">
          <HelpCircle className="w-3.5 h-3.5 text-ink-3" />
          <span>Why it works this way</span>
        </div>
        <p className="text-[13px] text-ink-2 leading-relaxed">
          {renderRichText(whyThisWay)}
        </p>
      </div>
    )}
  </div>
);
