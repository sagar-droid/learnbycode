import React from 'react';
import {
  ArrowRight,
  Code2,
  Database,
  Eye,
  GitBranch,
  Layers,
  Moon,
  ShieldCheck,
  Sun,
  Terminal,
} from 'lucide-react';
import { ThemeMode } from './SqlEditor';

interface HomePageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTrack: (trackId: string) => void;
  onStartMysqlDirect: () => void;
  solvedCount: number;
  postgresSolvedCount: number;
  gitSolvedCount: number;
  terminalSolvedCount: number;
}

interface TrackCard {
  id: string;
  name: string;
  category: string;
  description: string;
  meta: string;
  status: 'live' | 'coming-soon';
  icon: React.FC<{ className?: string }>;
}

const LEARNING_TRACKS: TrackCard[] = [
  {
    id: 'mysql-8.4',
    name: 'MySQL 8.4',
    category: 'Databases',
    description:
      'Learn SQL from your very first SELECT all the way to joins, window functions, and real query performance on a live InnoDB database.',
    meta: '32 lessons • Live sandbox',
    status: 'live',
    icon: Database,
  },
  {
    id: 'postgres-17',
    name: 'PostgreSQL 17',
    category: 'Databases',
    description:
      'Real Postgres 17 with strict typing, ILIKE, TEXT[] arrays, JSONB, GIN indexes, DISTINCT ON, and FILTER (WHERE ...).',
    meta: '16 lessons • Live Postgres',
    status: 'live',
    icon: Layers,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'Programming',
    description:
      'Master variables, arrays, closures, async/await, and the event loop with live step-by-step execution previews.',
    meta: 'Planned track',
    status: 'coming-soon',
    icon: Code2,
  },
  {
    id: 'terminal',
    name: 'Terminal & Linux',
    category: 'Developer Tools',
    description:
      'Get comfortable with files, pipes, grep, find, redirection, and permissions inside a live visual Linux filesystem.',
    meta: '12 lessons • Live shell',
    status: 'live',
    icon: Terminal,
  },
  {
    id: 'git',
    name: 'Git & Workflows',
    category: 'Developer Tools',
    description:
      'Practice branching, merging, --no-ff, rebasing, cherry-picking, and undoing mistakes with a live animated commit graph.',
    meta: '12 lessons • Animated graph',
    status: 'live',
    icon: GitBranch,
  },
  {
    id: 'python',
    name: 'Python',
    category: 'Programming',
    description:
      'Build core problem-solving instincts with readable data structures, functions, loops, and practical automation scripts.',
    meta: 'Planned track',
    status: 'coming-soon',
    icon: Code2,
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  theme,
  onToggleTheme,
  onSelectTrack,
  onStartMysqlDirect,
  solvedCount,
  postgresSolvedCount,
  gitSolvedCount,
  terminalSolvedCount,
}) => {
  return (
    <div className="min-h-screen bg-surface-0 text-ink-1 flex flex-col">
      {/* Calm Top Navbar */}
      <header className="sticky top-0 z-30 h-16 border-b border-surface-3 bg-surface-1/90 backdrop-blur px-6">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-muted border border-accent/25 flex items-center justify-center">
              <Database className="w-4 h-4 text-accent-soft" />
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-ink-1">
              LearnByCode
            </span>
          </div>

          <nav className="flex items-center gap-5 text-sm text-ink-3">
            <a href="#tracks" className="hidden sm:inline hover:text-ink-1 transition">
              Lessons
            </a>
            <a href="#why" className="hidden sm:inline hover:text-ink-1 transition">
              Why we built it
            </a>
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-3 hover:text-ink-1 transition"
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="px-6 pt-16 pb-14 md:pt-24 md:pb-20">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-muted border border-accent/20 text-xs font-medium text-accent-soft">
              Built for students & new developers
            </div>

            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-ink-1 leading-[1.15]">
              Learn databases and code by seeing them work live.
            </h1>

            <p className="text-base md:text-lg text-ink-3 leading-relaxed max-w-2xl mx-auto">
              Most tutorials dump syntax on a page and leave beginners guessing what actually happens behind the scenes. LearnByCode gives you a calm, safe sandbox where every command runs for real and shows you the result step by step.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={() => onSelectTrack('mysql-8.4')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-sm transition"
              >
                {solvedCount > 0 ? 'Continue MySQL' : 'Start learning MySQL'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#tracks"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-1 hover:bg-surface-2 border border-surface-3 text-ink-1 font-medium text-sm transition"
              >
                Explore all tracks
              </a>
            </div>
          </div>
        </section>

        {/* Choose What You Want to Learn */}
        <section id="tracks" className="px-6 py-12 border-t border-surface-3 bg-surface-1/50">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-ink-1">
                What do you want to learn?
              </h2>
              <p className="text-sm text-ink-3">
                We are starting with MySQL 8.4 — and carefully adding more interactive learning systems over time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {LEARNING_TRACKS.map((track) => {
                const Icon = track.icon;
                const isLive = track.status === 'live';
                return (
                  <button
                    key={track.id}
                    type="button"
                    disabled={!isLive}
                    onClick={() => isLive && onSelectTrack(track.id)}
                    className={`text-left rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                      isLive
                        ? 'bg-surface-1 border-accent/35 hover:border-accent hover:shadow-sm cursor-pointer group'
                        : 'bg-surface-1/60 border-surface-3 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                            isLive
                              ? 'bg-accent-muted border-accent/25 text-accent-soft'
                              : 'bg-surface-2 border-surface-3 text-ink-3'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>

                        <span
                          className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                            isLive
                              ? 'bg-accent-muted border-accent/25 text-accent-soft'
                              : 'bg-surface-2 border-surface-3 text-ink-3'
                          }`}
                        >
                          {isLive ? 'Available' : 'Coming soon'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-ink-4">
                          {track.category}
                        </div>
                        <h3 className="text-base font-semibold text-ink-1">
                          {track.name}
                        </h3>
                        <p className="text-[13px] text-ink-3 leading-relaxed">
                          {track.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-surface-3/70 text-xs">
                      <span className="text-ink-4">
                        {track.id === 'mysql-8.4' && solvedCount > 0
                          ? `${solvedCount}/32 lessons completed`
                          : track.id === 'postgres-17' && postgresSolvedCount > 0
                          ? `${postgresSolvedCount}/16 lessons completed`
                          : track.id === 'git' && gitSolvedCount > 0
                          ? `${gitSolvedCount}/12 lessons completed`
                          : track.id === 'terminal' && terminalSolvedCount > 0
                          ? `${terminalSolvedCount}/12 lessons completed`
                          : track.meta}
                      </span>
                      {isLive && (
                        <span className="inline-flex items-center gap-1 font-medium text-accent-soft group-hover:translate-x-0.5 transition-transform">
                          Open intro
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why This Project Was Made & How It Helps */}
        <section id="why" className="px-6 py-16 border-t border-surface-3">
          <div className="max-w-5xl mx-auto space-y-10">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-2xl font-semibold tracking-tight text-ink-1">
                Why LearnByCode was made
              </h2>
              <p className="text-[15px] text-ink-3 leading-relaxed">
                New developers often bounce between static blogs, toy quizzes, and intimidating interview platforms — memorizing commands without ever seeing how a real database thinks. LearnByCode bridges that gap with calm, hands-on feedback built directly around real beginner struggles.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  icon: Eye,
                  title: 'Instant live feedback',
                  body: 'Your table updates automatically as you type. When a command is incomplete, the table stays visible and a small, calm message explains what to fix next.',
                },
                {
                  icon: Layers,
                  title: 'See how commands really run',
                  body: 'Step through the exact order MySQL executes your query — loading tables, filtering rows, grouping buckets, and spotting accidental row multiplication.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Practice real-world mistakes safely',
                  body: 'Every learner gets an isolated practice database. Break queries, test indexes, and solve real bugs like NULL traps and slow scans with zero risk.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-surface-3 bg-surface-1 p-6 space-y-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-surface-2 border border-surface-3 flex items-center justify-center text-accent-soft">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-ink-1">
                      {item.title}
                    </h3>
                    <p className="text-[13.5px] text-ink-3 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Calm Footer */}
      <footer className="border-t border-surface-3 bg-surface-1 px-6 py-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-3">
          <span>LearnByCode — Built to help students and new developers learn by doing.</span>
          <button
            onClick={onStartMysqlDirect}
            className="text-accent-soft hover:text-ink-1 font-medium transition"
          >
            Jump straight to MySQL workbench →
          </button>
        </div>
      </footer>
    </div>
  );
};
