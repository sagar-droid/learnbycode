import React, { useState } from 'react';
import {
  BookOpen,
  Database,
  List,
  Moon,
  MoreHorizontal,
  RotateCcw,
  Sun,
  Table2,
  Terminal,
} from 'lucide-react';
import { ThemeMode } from './SqlEditor';

interface HeaderProps {
  currentTitle: string;
  currentIndex: number;
  totalChallenges: number;
  solvedCount: number;
  resetting: boolean;
  theme: ThemeMode;
  trackLabel?: string;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onOpenIntro: () => void;
  onOpenLessons: () => void;
  onOpenSchema: () => void;
  onOpenInternals: () => void;
  onSelectPlayground: () => void;
  onResetSandbox: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTitle,
  currentIndex,
  totalChallenges,
  solvedCount,
  resetting,
  theme,
  trackLabel = 'MySQL 8.4',
  onToggleTheme,
  onGoHome,
  onOpenIntro,
  onOpenLessons,
  onOpenSchema,
  onOpenInternals,
  onSelectPlayground,
  onResetSandbox,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const progressPct =
    totalChallenges > 0 ? Math.round((solvedCount / totalChallenges) * 100) : 0;

  return (
    <header className="h-14 shrink-0 border-b border-surface-3 bg-surface-1 px-5 flex items-center justify-between gap-4 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 focus:outline-none group"
          title="Back to Home"
        >
          <div className="w-8 h-8 rounded-lg bg-accent-muted border border-accent/25 flex items-center justify-center group-hover:border-accent/45 transition">
            <Database className="w-4 h-4 text-accent-soft" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-ink-1">
            LearnByCode
          </span>
        </button>
        <span className="text-surface-4 hidden sm:inline">•</span>
        <button
          onClick={onOpenIntro}
          className="text-xs text-ink-3 hover:text-ink-1 hidden sm:inline whitespace-nowrap transition"
          title={`About ${trackLabel}`}
        >
          {trackLabel}
        </button>
      </div>

      <button
        onClick={onOpenLessons}
        className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 border border-surface-3 transition max-w-md min-w-0"
        title="Browse all lessons"
      >
        <List className="w-3.5 h-3.5 text-accent shrink-0" />
        <span className="text-xs text-ink-1 font-medium truncate">
          {currentIndex >= 0
            ? `${currentIndex + 1}/${totalChallenges}  ${currentTitle}`
            : 'Free Playground'}
        </span>
        <div className="w-12 h-1.5 rounded-full bg-surface-4 overflow-hidden shrink-0">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onOpenLessons}
          className="md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 text-xs font-medium text-ink-1 transition"
        >
          <List className="w-3.5 h-3.5 text-accent" />
          Lessons
        </button>

        <button
          onClick={onOpenSchema}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-xs font-medium text-ink-2 transition"
        >
          <Table2 className="w-3.5 h-3.5 text-ink-3" />
          <span>Tables</span>
        </button>

        <button
          onClick={onToggleTheme}
          className="p-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-3 hover:text-ink-1 transition"
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="p-2 rounded-lg hover:bg-surface-2 text-ink-3 hover:text-ink-1 transition"
            aria-label="More options"
            title="More options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface-1 border border-surface-3 shadow-xl shadow-black/15 p-1.5 z-50">
                <button
                  onClick={() => {
                    onOpenIntro();
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-2 text-xs text-ink-2 flex items-center gap-2.5 transition"
                >
                  <Database className="w-3.5 h-3.5 text-ink-3" />
                  {trackLabel} Intro
                </button>
                <button
                  onClick={() => {
                    onSelectPlayground();
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-2 text-xs text-ink-2 flex items-center gap-2.5 transition"
                >
                  <Terminal className="w-3.5 h-3.5 text-ink-3" />
                  Free SQL Playground
                </button>
                <button
                  onClick={() => {
                    onOpenInternals();
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-surface-2 text-xs text-ink-2 flex items-center gap-2.5 transition"
                >
                  <BookOpen className="w-3.5 h-3.5 text-ink-3" />
                  How MySQL Works
                </button>
                <div className="my-1 border-t border-surface-3" />
                <button
                  onClick={() => {
                    onResetSandbox();
                    setMenuOpen(false);
                  }}
                  disabled={resetting}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-danger-bg text-xs text-danger-text flex items-center gap-2.5 transition disabled:opacity-50"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                  {resetting ? 'Resetting database…' : 'Reset practice database'}
                </button>
                <div className="mt-1 px-3 py-1.5 text-[11px] text-ink-4 border-t border-surface-3">
                  Solved: {solvedCount} of {totalChallenges} lessons
                  <br />
                  Next track planned: PostgreSQL
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
