import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  List,
  Moon,
  RotateCcw,
  Sun,
  Terminal,
  Undo2,
  X,
} from 'lucide-react';
import { ThemeMode } from './SqlEditor';
import { SyntaxBlockCard } from './SyntaxBlockCard';
import {
  ComparisonCallout,
  LessonBackgroundBlock,
  SyntaxBreakdownList,
  WhenAndWhyBlock,
} from './LessonContextCard';
import { PracticeTabs } from './PracticeTabs';
import {
  TerminalState,
  createBaseFilesystem,
  runTerminalCommand,
} from '../tracks/terminal/terminalEngine';
import { TerminalVisualizer } from '../tracks/terminal/TerminalVisualizer';
import { TerminalLesson, terminalLessons } from '../tracks/terminal/terminalChallenges';

interface TerminalWorkbenchProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  initialLessonId: string | null;
  solvedIds: Set<string>;
  onMarkSolved: (lessonId: string) => void;
  onLessonChange?: (lessonId: string | null) => void;
  onGoHome: () => void;
  onOpenIntro: () => void;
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
          className="px-1.5 py-0.5 rounded-md bg-surface-2 border border-surface-3 font-mono text-[12.5px] text-ink-2 whitespace-nowrap"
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

export const TerminalWorkbench: React.FC<TerminalWorkbenchProps> = ({
  theme,
  onToggleTheme,
  initialLessonId,
  solvedIds,
  onMarkSolved,
  onLessonChange,
  onGoHome,
  onOpenIntro,
}) => {
  const [lessonId, setLessonId] = useState<string | null>(initialLessonId);
  const lessonIndex = terminalLessons.findIndex((l) => l.id === lessonId);
  const activeLesson: TerminalLesson | null =
    lessonIndex >= 0 ? terminalLessons[lessonIndex] : null;
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [drillSolvedIds, setDrillSolvedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('lbc_term_drills_v1');
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });
  const activeDrill = activeDrillId
    ? activeLesson?.practice?.find((p) => p.id === activeDrillId) || null
    : null;

  const [termState, setTermState] = useState<TerminalState>(() =>
    activeLesson ? activeLesson.setup() : createBaseFilesystem()
  );
  const [undoStack, setUndoStack] = useState<TerminalState[]>([]);
  const [commandInput, setCommandInput] = useState('');
  const [cmdHistoryIdx, setCmdHistoryIdx] = useState(-1);
  const [typedCommands, setTypedCommands] = useState<string[]>([]);
  const [hintsOpen, setHintsOpen] = useState(0);
  const [lessonsOpen, setLessonsOpen] = useState(false);

  const termEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLessonId(initialLessonId);
  }, [initialLessonId]);

  useEffect(() => {
    setActiveDrillId(null);
    setTermState(activeLesson ? activeLesson.setup() : createBaseFilesystem());
    setUndoStack([]);
    setHintsOpen(0);
    setCommandInput('');
  }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      localStorage.setItem('lbc_term_drills_v1', JSON.stringify(Array.from(drillSolvedIds)));
    } catch {
      // ignore
    }
  }, [drillSolvedIds]);

  useEffect(() => {
    termEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [termState.history.length]);

  const checkStatus = activeDrill
    ? activeDrill.check(termState)
    : activeLesson
    ? activeLesson.check(termState)
    : null;

  useEffect(() => {
    if (!checkStatus?.passed) return;
    if (activeDrill) {
      if (!drillSolvedIds.has(activeDrill.id)) {
        setDrillSolvedIds((prev) => {
          const next = new Set(prev);
          next.add(activeDrill.id);
          return next;
        });
      }
    } else if (activeLesson && !solvedIds.has(activeLesson.id)) {
      onMarkSolved(activeLesson.id);
    }
  }, [activeLesson, activeDrill, checkStatus?.passed, solvedIds, drillSolvedIds, onMarkSolved]);

  const execute = (cmdRaw: string) => {
    const cmd = cmdRaw.trim();
    if (!cmd) return;
    setUndoStack((prev) => [...prev.slice(-20), termState]);
    setTermState(runTerminalCommand(termState, cmd));
    setTypedCommands((prev) => [cmd, ...prev.slice(0, 30)]);
    setCmdHistoryIdx(-1);
    setCommandInput('');
    inputRef.current?.focus();
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    setTermState(undoStack[undoStack.length - 1]);
    setUndoStack((prev) => prev.slice(0, -1));
  };

  const handleReset = () => {
    setUndoStack([]);
    setTermState(
      activeDrill
        ? activeDrill.setup()
        : activeLesson
        ? activeLesson.setup()
        : createBaseFilesystem()
    );
    setCommandInput('');
  };

  const handleSelectDrill = (drillId: string | null) => {
    if (!activeLesson) return;
    setActiveDrillId(drillId);
    setUndoStack([]);
    setHintsOpen(0);
    setCommandInput('');
    const drill = drillId ? activeLesson.practice?.find((p) => p.id === drillId) : null;
    setTermState(drill ? drill.setup() : activeLesson.setup());
  };

  const handleSelectLesson = (l: TerminalLesson) => {
    setLessonId(l.id);
    setLessonsOpen(false);
    if (onLessonChange) onLessonChange(l.id);
  };

  const shortCwd = termState.cwd.replace(/^\/home\/learner/, '~') || '/';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-surface-0 text-ink-1">
      <header className="h-14 shrink-0 border-b border-surface-3 bg-surface-1 px-5 flex items-center justify-between gap-4 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onGoHome}
            className="flex items-center gap-2.5 focus:outline-none"
            title="Back to Home"
          >
            <div className="w-8 h-8 rounded-lg bg-accent-muted border border-accent/25 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-accent-soft" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-ink-1">
              LearnByCode
            </span>
          </button>
          <span className="text-surface-4 hidden sm:inline">•</span>
          <button
            onClick={onOpenIntro}
            className="text-xs text-ink-3 hover:text-ink-1 hidden sm:inline transition"
          >
            Terminal Intro
          </button>
        </div>

        <button
          onClick={() => setLessonsOpen(true)}
          className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 border border-surface-3 transition max-w-md min-w-0"
        >
          <List className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="text-xs text-ink-1 font-medium truncate">
            {activeLesson
              ? `${activeLesson.number}/${terminalLessons.length}  ${activeLesson.title}`
              : 'Free Linux Sandbox'}
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setLessonsOpen(true)}
            className="md:hidden px-3 py-1.5 rounded-lg bg-surface-2 text-xs font-medium text-ink-1"
          >
            Lessons
          </button>
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-xs text-ink-2 disabled:opacity-40 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-xs text-ink-2 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-3 hover:text-ink-1 transition"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left: Calm Lesson Guide */}
        <section className="lg:w-[40%] lg:min-w-[360px] lg:max-w-[500px] h-[38%] lg:h-full bg-surface-1 border-r border-surface-3 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-7 py-6 space-y-5">
            {activeLesson ? (
              <>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-3">
                  <span className="font-mono">
                    Lesson {activeLesson.number} of {terminalLessons.length}
                  </span>
                  {(activeDrill ? drillSolvedIds.has(activeDrill.id) : solvedIds.has(activeLesson.id)) && (
                    <span className="inline-flex items-center gap-1 text-accent-soft font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                      Done
                    </span>
                  )}
                </div>

                {activeLesson.practice && activeLesson.practice.length > 0 && (
                  <PracticeTabs
                    mainSolved={solvedIds.has(activeLesson.id)}
                    drills={activeLesson.practice.map((d) => ({
                      id: d.id,
                      label: d.title,
                      difficulty: d.difficulty,
                      solved: drillSolvedIds.has(d.id),
                    }))}
                    activeDrillId={activeDrill?.id || null}
                    onSelect={handleSelectDrill}
                  />
                )}

                <div className="space-y-2.5">
                  {activeDrill && (
                    <div className="text-[11px] font-medium uppercase tracking-wider text-ink-3">
                      {activeDrill.difficulty} • Extra practice
                    </div>
                  )}
                  <h1 className="text-[22px] font-semibold tracking-tight text-ink-1 leading-snug">
                    {activeDrill ? activeDrill.title : activeLesson.title}
                  </h1>
                  <p className="text-[14.5px] leading-[1.68] text-ink-2">
                    {renderRichText(activeDrill ? activeDrill.prompt : activeLesson.prompt)}
                  </p>
                </div>

                {activeLesson.context?.background && (
                  <LessonBackgroundBlock background={activeLesson.context.background} />
                )}

                {checkStatus?.passed && (() => {
                  const drills = activeLesson.practice || [];
                  const nextDrillIdx = activeDrill
                    ? drills.findIndex((d) => d.id === activeDrill.id) + 1
                    : 0;
                  const nextDrill = drills[nextDrillIdx] || null;
                  return (
                    <div className="rounded-2xl border border-accent/35 bg-accent-muted/70 p-4 space-y-2.5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-ink-1">
                        <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                        {checkStatus.feedback}
                      </div>
                      <p className="text-[13px] text-ink-2 leading-relaxed">
                        {renderRichText(activeDrill ? activeDrill.takeaway : activeLesson.whyItWorks)}
                      </p>
                      {nextDrill ? (
                        <button
                          onClick={() => handleSelectDrill(nextDrill.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-xs transition"
                        >
                          Next: Practice {nextDrillIdx + 1}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        lessonIndex < terminalLessons.length - 1 && (
                          <button
                            onClick={() => handleSelectLesson(terminalLessons[lessonIndex + 1])}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-xs transition"
                          >
                            Next lesson
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  );
                })()}

                {activeLesson.syntaxBlocks.map((block, i) => (
                  <SyntaxBlockCard key={i} block={block} />
                ))}

                {activeLesson.context?.syntaxBreakdown && activeLesson.context.syntaxBreakdown.length > 0 && (
                  <SyntaxBreakdownList items={activeLesson.context.syntaxBreakdown} />
                )}

                {activeLesson.context?.compareNote && (
                  <ComparisonCallout note={activeLesson.context.compareNote} />
                )}

                <div className="space-y-2">
                  <div className="text-xs text-ink-4">
                    Click to try a command (or type it in the shell):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeDrill ? activeDrill.quickCommands : activeLesson.quickCommands).map((qc) => (
                      <button
                        key={qc}
                        onClick={() => execute(qc)}
                        className="px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 font-mono text-[11.5px] text-accent-soft transition"
                      >
                        $ {qc}
                      </button>
                    ))}
                  </div>
                </div>

                {activeLesson.context && (
                  <WhenAndWhyBlock
                    whenToUse={activeLesson.context.whenToUse}
                    whyThisWay={activeLesson.context.whyThisWay}
                  />
                )}

                {!checkStatus?.passed && (activeDrill ? [activeDrill.hint] : activeLesson.hints).length > 0 && (
                  <div className="space-y-2 pt-1">
                    {hintsOpen < (activeDrill ? 1 : activeLesson.hints.length) && (
                      <button
                        onClick={() => setHintsOpen((h) => h + 1)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft hover:text-ink-1 transition"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        Need a hint?
                      </button>
                    )}
                    {(activeDrill ? [activeDrill.hint] : activeLesson.hints).slice(0, hintsOpen).map((hint, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-accent-muted/50 border border-accent/20 px-4 py-2.5 text-[13px] text-ink-2"
                      >
                        {renderRichText(hint)}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-5">
                <h1 className="text-2xl font-semibold text-ink-1">Free Linux Sandbox</h1>
                <p className="text-[14.5px] text-ink-2 leading-relaxed">
                  Explore freely! Try <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">ls -la</code>, <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">tree</code>, <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">cat</code>, <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">grep</code>, pipes (<code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">|</code>), <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">find</code>, and <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-xs">chmod</code>.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'tree',
                    'cd projects/shoppulse',
                    'ls -la',
                    'cat logs/app.log | grep -i error | wc -l',
                    'find . -name "*.log"',
                  ].map((qc) => (
                    <button
                      key={qc}
                      onClick={() => execute(qc)}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 font-mono text-[11.5px] text-accent-soft transition"
                    >
                      $ {qc}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 h-14 px-6 border-t border-surface-3 flex items-center justify-between bg-surface-0/50">
            <button
              onClick={() =>
                lessonIndex > 0 && handleSelectLesson(terminalLessons[lessonIndex - 1])
              }
              disabled={lessonIndex <= 0}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink-1 disabled:opacity-30 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              onClick={() => setLessonsOpen(true)}
              className="text-xs text-ink-3 hover:text-ink-1 transition"
            >
              All lessons
            </button>
            <button
              onClick={() =>
                lessonIndex >= 0 &&
                lessonIndex < terminalLessons.length - 1 &&
                handleSelectLesson(terminalLessons[lessonIndex + 1])
              }
              disabled={lessonIndex < 0 || lessonIndex >= terminalLessons.length - 1}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink-1 disabled:opacity-30 transition"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right: Live File Tree & Pipe Visualizer (top) + Shell Terminal (bottom) */}
        <section className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="h-[52%] min-h-[240px] border-b border-surface-3 overflow-hidden">
            <TerminalVisualizer state={termState} />
          </div>

          <div className="flex-1 flex flex-col min-h-[160px] bg-surface-code">
            <div className="h-10 shrink-0 px-4 border-b border-surface-3 bg-surface-1 flex items-center justify-between text-xs text-ink-3">
              <div className="flex items-center gap-2 font-mono">
                <Terminal className="w-3.5 h-3.5 text-accent" />
                <span>learner@linux:{shortCwd}$</span>
              </div>
              <span className="text-[11px] text-ink-4">Type help for commands</span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-[12.5px] space-y-2.5">
              {termState.history.length === 0 && (
                <div className="text-ink-4 text-xs">
                  Ready — type a Linux command below and press Enter (or click a quick command on the left).
                </div>
              )}
              {termState.history.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="text-ink-1">
                    <span className="text-accent-soft mr-2">
                      {item.cwd.replace(/^\/home\/learner/, '~') || '/'} $
                    </span>
                    {item.command}
                  </div>
                  {item.output && (
                    <pre
                      className={`whitespace-pre-wrap pl-4 text-[12px] leading-relaxed ${
                        item.isError ? 'text-danger-text' : 'text-ink-3'
                      }`}
                    >
                      {item.output}
                    </pre>
                  )}
                </div>
              ))}
              <div ref={termEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                execute(commandInput);
              }}
              className="shrink-0 px-4 py-3 border-t border-surface-3 bg-surface-1 flex items-center gap-2.5"
            >
              <span className="font-mono text-xs text-accent-soft shrink-0">
                {shortCwd} $
              </span>
              <input
                ref={inputRef}
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' && typedCommands.length > 0) {
                    e.preventDefault();
                    const nextIdx = Math.min(typedCommands.length - 1, cmdHistoryIdx + 1);
                    setCmdHistoryIdx(nextIdx);
                    setCommandInput(typedCommands[nextIdx]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const nextIdx = cmdHistoryIdx - 1;
                    if (nextIdx < 0) {
                      setCmdHistoryIdx(-1);
                      setCommandInput('');
                    } else {
                      setCmdHistoryIdx(nextIdx);
                      setCommandInput(typedCommands[nextIdx]);
                    }
                  }
                }}
                placeholder="Type a command (e.g. ls -la, cat logs/app.log | grep -i error)…"
                className="flex-1 bg-transparent font-mono text-[13px] text-ink-1 placeholder:text-ink-4 focus:outline-none"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="submit"
                className="px-3 py-1 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg text-xs font-semibold transition"
              >
                Run
              </button>
            </form>
          </div>
        </section>
      </main>

      {lessonsOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            onClick={() => setLessonsOpen(false)}
          />
          <div className="relative w-full max-w-md bg-surface-1 border-r border-surface-3 shadow-2xl flex flex-col h-full">
            <div className="shrink-0 h-14 px-6 border-b border-surface-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink-1">Terminal &amp; Linux Lessons</h2>
                <p className="text-[11px] text-ink-3">
                  {solvedIds.size} of {terminalLessons.length} completed
                </p>
              </div>
              <button
                onClick={() => setLessonsOpen(false)}
                className="p-2 rounded-lg hover:bg-surface-2 text-ink-3 hover:text-ink-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {terminalLessons.map((l) => {
                const active = l.id === lessonId;
                const solved = solvedIds.has(l.id);
                return (
                  <button
                    key={l.id}
                    onClick={() => handleSelectLesson(l)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-start gap-3 transition ${
                      active
                        ? 'bg-accent-muted/75 border border-accent/30'
                        : 'hover:bg-surface-2 border border-transparent'
                    }`}
                  >
                    {solved ? (
                      <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-surface-2 text-[11px] font-mono text-ink-3 flex items-center justify-center shrink-0 mt-0.5">
                        {l.number}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink-1">{l.title}</div>
                      <p className="text-xs text-ink-3 mt-0.5 line-clamp-1">{l.summary}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
