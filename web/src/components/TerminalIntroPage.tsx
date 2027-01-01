import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FolderTree,
  Moon,
  Search,
  Shield,
  Sun,
  Terminal,
} from 'lucide-react';
import { ThemeMode } from './SqlEditor';
import { TerminalLesson, terminalLessons } from '../tracks/terminal/terminalChallenges';

interface TerminalIntroPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  solvedIds: Set<string>;
  onBackHome: () => void;
  onStartLesson: (lessonId: string) => void;
  onOpenSandbox: () => void;
}

export const TerminalIntroPage: React.FC<TerminalIntroPageProps> = ({
  theme,
  onToggleTheme,
  solvedIds,
  onBackHome,
  onStartLesson,
  onOpenSandbox,
}) => {
  const modules = useMemo(() => {
    const map = new Map<string, TerminalLesson[]>();
    for (const l of terminalLessons) {
      const list = map.get(l.module) || [];
      list.push(l);
      map.set(l.module, list);
    }
    return Array.from(map.entries());
  }, []);

  const firstUnsolved =
    terminalLessons.find((l) => !solvedIds.has(l.id)) || terminalLessons[0];

  return (
    <div className="min-h-screen bg-surface-0 text-ink-1 flex flex-col">
      <header className="sticky top-0 z-30 h-16 border-b border-surface-3 bg-surface-1/90 backdrop-blur px-6">
        <div className="max-w-4xl mx-auto h-full flex items-center justify-between gap-4">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm text-ink-3 hover:text-ink-1 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All tracks</span>
          </button>

          <div className="flex items-center gap-2 text-sm font-semibold text-ink-1">
            <Terminal className="w-4 h-4 text-accent" />
            <span>Terminal &amp; Linux</span>
          </div>

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-3 hover:text-ink-1 transition"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-12 md:py-16">
        <div className="max-w-4xl mx-auto space-y-12">
          <section className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-muted border border-accent/20 text-xs font-medium text-accent-soft">
              Safe In-Browser Linux Filesystem
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink-1">
              Get comfortable in the terminal.
            </h1>
            <p className="text-[15.5px] text-ink-2 leading-relaxed max-w-3xl">
              The command line stops feeling scary once you can see the folder tree move with every command. Practice navigation, files, <code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px]">grep</code>, pipes (<code className="px-1.5 py-0.5 rounded bg-surface-2 font-mono text-[13px]">|</code>), and permissions safely without risking anything on your real computer.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onStartLesson(firstUnsolved.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-sm transition"
              >
                {solvedIds.size > 0
                  ? `Continue at Lesson ${firstUnsolved.number}`
                  : 'Start Lesson 1'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenSandbox}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-1 hover:bg-surface-2 border border-surface-3 text-ink-2 font-medium text-sm transition"
              >
                <Terminal className="w-4 h-4 text-ink-3" />
                Open free Linux sandbox
              </button>
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                icon: FolderTree,
                title: 'See every folder & file live',
                body: 'Watch your "you are here" folder badge move immediately as you run cd, mkdir, touch, cp, mv, and rm.',
              },
              {
                icon: Search,
                title: 'Find anything fast',
                body: 'Use grep to filter inside huge server logs and find to locate files buried across nested folders.',
              },
              {
                icon: Terminal,
                title: 'Visualize pipes step by step',
                body: 'Run cat app.log | grep error | wc -l and click each stage to inspect the exact lines passing through.',
              },
              {
                icon: Shield,
                title: 'Permissions without guessing',
                body: 'See rwxr-xr-x vs rw-r--r-- live on every file and watch chmod +x make a script executable immediately.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-surface-3 bg-surface-1 p-5 flex items-start gap-3.5"
                >
                  <div className="w-8 h-8 rounded-lg bg-surface-2 border border-surface-3 flex items-center justify-center text-accent-soft shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-ink-1">{card.title}</h3>
                    <p className="text-[13px] text-ink-3 leading-relaxed">{card.body}</p>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold text-ink-1">
                Interactive lessons ({terminalLessons.length})
              </h2>
              <span className="text-xs text-ink-4">
                {solvedIds.size}/{terminalLessons.length} completed
              </span>
            </div>

            <div className="rounded-2xl border border-surface-3 bg-surface-1 divide-y divide-surface-3 overflow-hidden">
              {modules.map(([modName, list]) => {
                const done = list.filter((l) => solvedIds.has(l.id)).length;
                return (
                  <button
                    key={modName}
                    onClick={() => onStartLesson(list[0].id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-2/60 transition group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink-1 flex items-center gap-2">
                        {done === list.length && (
                          <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                        )}
                        <span>{modName}</span>
                      </div>
                      <p className="text-xs text-ink-3 mt-0.5 truncate">
                        {list.map((l) => l.title).join(' • ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs text-ink-4">
                      <span>{done}/{list.length}</span>
                      <ArrowRight className="w-4 h-4 text-ink-4 group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
