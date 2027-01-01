import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Table2,
  XCircle,
} from 'lucide-react';
import { Challenge, CommandReference, SyntaxBlock, VerificationResult } from '../types';
import { InlineTablePreview } from './InlineTablePreview';
import { SyntaxBlockCard } from './SyntaxBlockCard';
import {
  ComparisonCallout,
  LessonBackgroundBlock,
  SyntaxBreakdownList,
  WhenAndWhyBlock,
} from './LessonContextCard';
import { PracticeTabs } from './PracticeTabs';

interface LessonGuideProps {
  challenge: Challenge | null;
  challengeIndex: number;
  totalChallenges: number;
  commands: CommandReference[];
  trackId?: string;
  verification: VerificationResult | null;
  solved: boolean;
  activeDrillId: string | null;
  drillSolvedIds: Set<string>;
  onSelectDrill: (drillId: string | null) => void;
  onApplySql: (sql: string) => void;
  onPreviewTable: (tableName: string) => void;
  onOpenCommand: (commandId: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenLessons: () => void;
}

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
          className="px-1.5 py-0.5 rounded-md bg-surface-2 border border-surface-3 font-mono text-[13px] text-ink-2 whitespace-nowrap"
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

export const LessonGuide: React.FC<LessonGuideProps> = ({
  challenge,
  challengeIndex,
  totalChallenges,
  commands,
  trackId = 'mysql-8.4',
  verification,
  solved,
  activeDrillId,
  drillSolvedIds,
  onSelectDrill,
  onApplySql,
  onPreviewTable,
  onOpenCommand,
  onPrev,
  onNext,
  onOpenLessons,
}) => {
  const [hintsOpen, setHintsOpen] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    setHintsOpen(0);
    setShowSolution(false);
  }, [challenge?.id, activeDrillId]);

  // Show custom per-lesson syntax blocks if defined, otherwise build clean cards from related commands
  const syntaxBlocks = useMemo<SyntaxBlock[]>(() => {
    if (!challenge) return [];
    if (challenge.syntaxBlocks && challenge.syntaxBlocks.length > 0) {
      return challenge.syntaxBlocks;
    }
    return challenge.relatedCommandIds
      .slice(0, 2)
      .map((id) => commands.find((c) => c.id === id))
      .filter((c): c is CommandReference => Boolean(c))
      .map((cmd) => ({
        heading: cmd.name,
        description: cmd.summary,
        label: `${cmd.name} syntax`,
        code: cmd.syntax,
      }));
  }, [challenge, commands]);

  if (!challenge) {
    return (
      <section className="flex flex-col h-full bg-surface-1 border-r border-surface-3">
        <div className="flex-1 overflow-y-auto p-7 space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-accent-soft bg-accent-muted border border-accent/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Free Playground
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight text-ink-1">
              Try any SQL query
            </h1>
            <p className="text-[15px] leading-relaxed text-ink-2">
              This is your safe practice database (<strong className="text-ink-1">ShopPulse</strong>). Experiment freely with{' '}
              <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px] text-ink-2">SELECT</code>,{' '}
              <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px] text-ink-2">JOIN</code>,{' '}
              <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px] text-ink-2">UPDATE</code>, or{' '}
              <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px] text-ink-2">CREATE INDEX</code>{' '}
              and click <strong className="text-ink-1">How it ran</strong> to watch each step unfold.
            </p>
          </div>

          <div className="pt-2 space-y-2.5">
            <div className="text-xs font-medium text-ink-3">
              Quick tables to peek at
            </div>
            <div className="flex flex-wrap gap-2">
              {['customers', 'orders', 'products', 'support_tickets', 'employees', 'departments'].map((t) => (
                <button
                  key={t}
                  onClick={() => onPreviewTable(t)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-xs font-mono text-ink-2 transition"
                >
                  <Table2 className="w-3.5 h-3.5 text-ink-3" />
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={onOpenLessons}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-soft text-accent-fg font-semibold text-sm transition"
          >
            Start guided lessons
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    );
  }

  const friendlyModule = challenge.module.replace(/^\d+\.\s*/, '');
  const drills = challenge.practice || [];
  const activeDrill = activeDrillId
    ? drills.find((d) => d.id === activeDrillId) || null
    : null;
  const activeTitle = activeDrill ? activeDrill.title : challenge.title;
  const activePrompt = activeDrill ? activeDrill.prompt : challenge.prompt;
  const activeBuggySql = activeDrill ? activeDrill.buggySql : challenge.buggySql;
  const activeStarterSql = activeDrill ? activeDrill.starterSql : challenge.starterSql;
  const activeSolutionSql = activeDrill ? activeDrill.solutionSql : challenge.solutionSql;
  const activeHints = activeDrill ? [activeDrill.hint] : challenge.hints;
  const activeSolved = activeDrill ? drillSolvedIds.has(activeDrill.id) : solved;
  const nextDrillIdx = activeDrill
    ? drills.findIndex((d) => d.id === activeDrill.id) + 1
    : 0;
  const nextDrill = drills[nextDrillIdx] || null;

  return (
    <section className="flex flex-col h-full bg-surface-1 border-r border-surface-3 min-h-0">
      <div className="flex-1 overflow-y-auto px-7 py-6 space-y-6">
        {/* Quiet breadcrumb */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-ink-3">
            <span className="font-mono text-ink-2">
              Lesson {challengeIndex + 1} of {totalChallenges}
            </span>
            <span className="text-surface-4">•</span>
            <span>{friendlyModule}</span>
          </div>
          {activeSolved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              Done
            </span>
          )}
        </div>

        {/* In-lesson progressive practice tabs */}
        {drills.length > 0 && (
          <PracticeTabs
            mainSolved={solved}
            drills={drills.map((d) => ({
              id: d.id,
              label: d.title,
              difficulty: d.difficulty,
              solved: drillSolvedIds.has(d.id),
            }))}
            activeDrillId={activeDrill?.id || null}
            onSelect={onSelectDrill}
          />
        )}

        {/* Title + short goal */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-ink-3">
            {activeDrill
              ? `${activeDrill.difficulty} • Extra practice`
              : challenge.kind === 'break-and-fix'
              ? 'Fix a real bug'
              : 'Your task'}
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-ink-1 leading-snug">
            {activeTitle}
          </h1>
          <p className="text-[14.5px] leading-[1.68] text-ink-2">
            {renderRichText(activePrompt)}
          </p>
        </div>

        {/* Plain-English concept intro before syntax */}
        {challenge.context?.background && (
          <LessonBackgroundBlock background={challenge.context.background} />
        )}

        {/* Verification feedback (appears only after checking) */}
        {verification && (
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              verification.passed
                ? 'border-accent/35 bg-accent-muted/70'
                : 'border-danger-border bg-danger-bg'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {verification.passed ? (
                <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-danger-icon shrink-0" />
              )}
              <span className={verification.passed ? 'text-ink-1' : 'text-danger-text'}>
                {verification.passed
                  ? 'Nice work — that solved it.'
                  : 'Not quite yet — check the clue below.'}
              </span>
            </div>

            {!verification.passed && (
              <ul className="space-y-1.5 text-[13px] text-ink-2">
                {verification.checks
                  .filter((c) => !c.passed)
                  .map((c, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {c.detail}
                    </li>
                  ))}
              </ul>
            )}

            {verification.passed && verification.explanation && (
              <p className="text-[13px] text-ink-2 leading-relaxed">
                {renderRichText(verification.explanation)}
              </p>
            )}

            {verification.passed && nextDrill ? (
              <button
                onClick={() => onSelectDrill(nextDrill.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-xs transition"
              >
                Next: Practice {nextDrillIdx + 1}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              verification.passed && challengeIndex < totalChallenges - 1 && (
                <button
                  onClick={onNext}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-xs transition"
                >
                  Next lesson
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>
        )}

        {/* SQLBolt-style syntax template cards with descriptions! */}
        {syntaxBlocks.length > 0 && (
          <div className="space-y-5 pt-1">
            {syntaxBlocks.map((block, idx) => (
              <SyntaxBlockCard key={idx} block={block} />
            ))}
          </div>
        )}

        {/* Token-by-token syntax breakdown */}
        {challenge.context?.syntaxBreakdown && challenge.context.syntaxBreakdown.length > 0 && (
          <SyntaxBreakdownList items={challenge.context.syntaxBreakdown} />
        )}

        {/* Coming from MySQL / cross-engine mental model note */}
        {challenge.context?.compareNote && (
          <ComparisonCallout note={challenge.context.compareNote} />
        )}

        {/* Optional Buggy Query card for Break & Fix lessons */}
        {activeBuggySql && (
          <div className="rounded-xl border border-danger-border bg-danger-bg p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-danger-text">
                Buggy query to investigate
              </span>
              <button
                onClick={() => onApplySql(activeBuggySql)}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink-1 transition"
              >
                <Play className="w-3 h-3 fill-current text-accent" />
                Load into editor
              </button>
            </div>
            <pre className="font-mono text-[12px] text-ink-2 overflow-x-auto leading-relaxed">
              {activeBuggySql}
            </pre>
          </div>
        )}

        {/* Inline live table preview (SQLBolt style) */}
        {challenge.tablesInvolved.length > 0 && (
          <InlineTablePreview tables={challenge.tablesInvolved} trackId={trackId} />
        )}

        {/* When to use this & Why it works this way */}
        {challenge.context && (
          <WhenAndWhyBlock
            whenToUse={challenge.context.whenToUse}
            whyThisWay={challenge.context.whyThisWay}
          />
        )}

        {/* Quiet expandable "Why does this matter?" note */}
        <details className="group rounded-xl border border-surface-3 bg-surface-0/60 open:bg-surface-2/40 transition">
          <summary className="px-4 py-3 text-xs font-medium text-ink-2 cursor-pointer select-none list-none flex items-center justify-between">
            <span>Why does this matter?</span>
            <span className="text-ink-4 group-open:rotate-90 transition-transform">›</span>
          </summary>
          <div className="px-4 pb-3.5 text-[13px] text-ink-3 leading-relaxed space-y-2.5">
            <p>{renderRichText(challenge.realWorldImpact)}</p>
            {challenge.relatedCommandIds.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1">
                {challenge.relatedCommandIds.map((cid) => (
                  <button
                    key={cid}
                    onClick={() => onOpenCommand(cid)}
                    className="inline-flex items-center gap-1.5 text-xs text-accent-soft hover:text-ink-1 transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Read about <span className="font-mono">{cid}</span> →
                  </button>
                ))}
              </div>
            )}
          </div>
        </details>

        {/* Hints & Solution */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            {hintsOpen < activeHints.length && (
              <button
                onClick={() => setHintsOpen((h) => h + 1)}
                className="inline-flex items-center gap-1.5 text-accent-soft hover:text-ink-1 font-medium transition"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {hintsOpen === 0
                  ? 'Need a hint?'
                  : `Show next hint (${hintsOpen}/${activeHints.length})`}
              </button>
            )}
            <button
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 text-ink-3 hover:text-ink-2 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              {showSolution ? 'Hide answer' : 'Show answer'}
            </button>
            <button
              onClick={() => onApplySql(activeStarterSql)}
              className="inline-flex items-center gap-1.5 text-ink-3 hover:text-ink-2 transition"
            >
              <RotateCcw className="w-3 h-3" />
              Reset query
            </button>
          </div>

          {hintsOpen > 0 && (
            <div className="space-y-2">
              {activeHints.slice(0, hintsOpen).map((hint, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-accent-muted/50 border border-accent/20 px-4 py-3 text-[13px] text-ink-2 leading-relaxed"
                >
                  <span className="font-semibold text-accent-soft mr-1.5">
                    Hint {idx + 1}:
                  </span>
                  {renderRichText(hint)}
                </div>
              ))}
            </div>
          )}

          {showSolution && (
            <div className="rounded-xl bg-surface-code border border-surface-3 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-3">Working answer</span>
                <button
                  onClick={() => onApplySql(activeSolutionSql)}
                  className="text-xs font-medium text-accent-soft hover:text-ink-1 transition"
                >
                  Put in editor →
                </button>
              </div>
              <pre className="text-[13px] font-mono text-ink-2 overflow-x-auto leading-relaxed">
                {activeSolutionSql}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Calm Footer Navigation */}
      <div className="shrink-0 h-14 px-6 border-t border-surface-3 flex items-center justify-between bg-surface-0/50">
        <button
          onClick={onPrev}
          disabled={challengeIndex <= 0}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink-1 disabled:opacity-30 disabled:pointer-events-none transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Previous
        </button>

        <button
          onClick={onOpenLessons}
          className="text-xs text-ink-3 hover:text-ink-2 transition"
        >
          All lessons
        </button>

        <button
          onClick={onNext}
          disabled={challengeIndex >= totalChallenges - 1}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink-1 disabled:opacity-30 disabled:pointer-events-none transition"
        >
          Next
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
