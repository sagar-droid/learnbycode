import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Gauge,
  KeyRound,
  Moon,
  Sun,
  Table2,
  Terminal,
} from 'lucide-react';
import { Challenge } from '../types';
import { ThemeMode } from './SqlEditor';

interface MySqlIntroPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  challenges: Challenge[];
  solvedIds: Set<string>;
  onBackHome: () => void;
  onStartLesson: (challengeId: string) => void;
  onOpenPlayground: () => void;
}

export const MySqlIntroPage: React.FC<MySqlIntroPageProps> = ({
  theme,
  onToggleTheme,
  challenges,
  solvedIds,
  onBackHome,
  onStartLesson,
  onOpenPlayground,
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

  const firstUnsolved =
    challenges.find((c) => !solvedIds.has(c.id)) || challenges[0];

  return (
    <div className="min-h-screen bg-surface-0 text-ink-1 flex flex-col">
      {/* Header */}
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
            <Database className="w-4 h-4 text-accent" />
            <span>MySQL 8.4</span>
          </div>

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-3 hover:text-ink-1 transition"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-12 md:py-16">
        <div className="max-w-4xl mx-auto space-y-12">
          {/* Intro Hero */}
          <section className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-muted border border-accent/20 text-xs font-medium text-accent-soft">
              Before you write your first query
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink-1">
              What are SQL and MySQL?
            </h1>
            <p className="text-[15.5px] text-ink-2 leading-relaxed max-w-3xl">
              If you are brand new to databases, this short two-minute guide covers everything you need before jumping into Lesson 1.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {firstUnsolved && (
                <button
                  onClick={() => onStartLesson(firstUnsolved.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-sm transition"
                >
                  {solvedIds.size > 0
                    ? `Continue at Lesson ${firstUnsolved.number}`
                    : 'Start Lesson 1'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onOpenPlayground}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-1 hover:bg-surface-2 border border-surface-3 text-ink-2 font-medium text-sm transition"
              >
                <Terminal className="w-4 h-4 text-ink-3" />
                Open free playground
              </button>
            </div>
          </section>

          {/* Plain-English Concepts */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-surface-3 bg-surface-1 p-6 space-y-3">
              <h2 className="text-lg font-semibold text-ink-1">What is SQL?</h2>
              <p className="text-[14px] text-ink-3 leading-relaxed">
                <strong className="text-ink-1">SQL</strong> (Structured Query Language) is the standard language used to talk to relational databases. Instead of telling the computer <em>how</em> to loop through data, you simply describe <em>what</em> data you want — and the database figures out how to fetch it.
              </p>
              <div className="rounded-xl border border-surface-3 bg-surface-code p-3.5 font-mono text-[12.5px] text-ink-2 leading-relaxed">
                <span className="text-accent-soft font-medium">SELECT</span> name, price
                <br />
                <span className="text-accent-soft font-medium">FROM</span> products
                <br />
                <span className="text-accent-soft font-medium">WHERE</span> price &gt; 100;
              </div>
            </div>

            <div className="rounded-2xl border border-surface-3 bg-surface-1 p-6 space-y-3">
              <h2 className="text-lg font-semibold text-ink-1">What is MySQL?</h2>
              <p className="text-[14px] text-ink-3 leading-relaxed">
                <strong className="text-ink-1">MySQL</strong> is the database software that stores your tables safely on disk, runs your SQL commands, enforces data rules, and keeps concurrent users from corrupting each other&apos;s data using its <strong className="text-ink-1">InnoDB</strong> engine.
              </p>
              <p className="text-[13.5px] text-ink-3 leading-relaxed">
                It powers online stores, SaaS backends, WordPress, internal dashboards, and millions of production APIs worldwide.
              </p>
            </div>
          </section>

          {/* 4 Core Building Blocks */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-ink-1">
              Four ideas you&apos;ll see everywhere
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: Table2,
                  title: 'Tables, rows & columns',
                  body: 'A database holds tables (like customers and orders). Each row is one record; each column is one field like email or price.',
                },
                {
                  icon: KeyRound,
                  title: 'Primary & foreign keys',
                  body: 'A primary key (id) uniquely identifies a row. A foreign key (customer_id) connects one table to another cleanly.',
                },
                {
                  icon: Database,
                  title: 'Execution order matters',
                  body: 'You write SELECT at the top, but MySQL actually reads FROM first, then filters with WHERE, groups, selects, sorts, and limits.',
                },
                {
                  icon: Gauge,
                  title: 'Indexes make lookups fast',
                  body: 'Without an index, MySQL reads every row in a table. With an index (B+Tree), it jumps straight to the matching rows.',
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
            </div>
          </section>

          {/* Curriculum Roadmap */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold text-ink-1">
                What you&apos;ll practice ({challenges.length} lessons)
              </h2>
              <span className="text-xs text-ink-4">
                {solvedIds.size}/{challenges.length} completed
              </span>
            </div>

            <div className="rounded-2xl border border-surface-3 bg-surface-1 divide-y divide-surface-3 overflow-hidden">
              {modules.map(([modName, list]) => {
                const modDone = list.filter((c) => solvedIds.has(c.id)).length;
                return (
                  <button
                    key={modName}
                    onClick={() => onStartLesson(list[0].id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-2/60 transition group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink-1 flex items-center gap-2">
                        {modDone === list.length && list.length > 0 && (
                          <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                        )}
                        <span className="truncate">{modName}</span>
                      </div>
                      <p className="text-xs text-ink-3 mt-0.5 truncate">
                        {list.map((c) => c.title).slice(0, 3).join(' • ')}
                        {list.length > 3 ? ` • +${list.length - 3} more` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs text-ink-4">
                      <span>
                        {modDone}/{list.length}
                      </span>
                      <ArrowRight className="w-4 h-4 text-ink-4 group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bottom note about learning SQL first */}
          <section className="rounded-2xl border border-surface-3 bg-surface-1 p-6 space-y-2">
            <h3 className="text-sm font-semibold text-ink-1">
              Why learn MySQL first?
            </h3>
            <p className="text-[13.5px] text-ink-3 leading-relaxed">
              Almost every core concept you master here — filtering, NULL logic, joins, grouping, CTEs, window functions, and indexes — transfers directly to PostgreSQL, SQLite, SQL Server, and Oracle. Inside each command guide, we also note small PostgreSQL differences so you are ready when that track launches.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};
