import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Play } from 'lucide-react';
import { api } from './api/client';
import {
  Challenge,
  CommandReference,
  ErrorDiagnosis,
  ExecutionBundle,
  MySqlLayerId,
  TableSchema,
  VerificationResult,
} from './types';
import { Header } from './components/Header';
import { LessonGuide } from './components/LessonGuide';
import { LessonsDrawer } from './components/LessonsDrawer';
import { TablesDrawer } from './components/TablesDrawer';
import { SqlEditor, ThemeMode } from './components/SqlEditor';
import { ResultsPane } from './components/ResultsPane';
import { InternalsDrawer } from './components/InternalsDrawer';
import { HomePage } from './components/HomePage';
import { MySqlIntroPage } from './components/MySqlIntroPage';
import { GitIntroPage } from './components/GitIntroPage';
import { GitWorkbench } from './components/GitWorkbench';
import { gitLessons } from './tracks/git/gitChallenges';
import { AppRoute, buildPath, parseRoute } from './router';

type AppView = 'home' | 'mysql-intro' | 'workbench' | 'git-intro' | 'git-workbench';

const SOLVED_KEY = 'lbc_solved_mysql_v1';
const GIT_SOLVED_KEY = 'lbc_solved_git_v1';
const THEME_KEY = 'lbc_theme';
const PLAYGROUND_SQL = `-- Try typing any SELECT query — results update live as you type!
SELECT id, order_code, status, total_amount
FROM orders
WHERE status = 'paid'
ORDER BY total_amount DESC;`;

function isSafeAutoRunSql(raw: string): boolean {
  const cleaned = raw
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
  if (!cleaned) return false;
  return /^(SELECT|WITH|SHOW|DESCRIBE|DESC|EXPLAIN|TABLE)\b/i.test(cleaned);
}

function isMutatingSql(raw: string): boolean {
  const cleaned = raw
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();
  if (!cleaned) return false;
  return /^(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|TRUNCATE|RENAME)\b/i.test(cleaned);
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activeTrackId = 'mysql-8.4';

  const [schema, setSchema] = useState<TableSchema[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [commands, setCommands] = useState<CommandReference[]>([]);

  const initialRoute = useRef<AppRoute>(parseRoute(window.location.pathname)).current;

  const [view, setView] = useState<AppView>(() => {
    if (initialRoute.view === 'mysql-intro') return 'mysql-intro';
    if (initialRoute.view === 'mysql-lesson' || initialRoute.view === 'mysql-playground') return 'workbench';
    if (initialRoute.view === 'git-intro') return 'git-intro';
    if (initialRoute.view === 'git-lesson' || initialRoute.view === 'git-sandbox') return 'git-workbench';
    return 'home';
  });
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(() =>
    initialRoute.view === 'mysql-lesson' ? initialRoute.lessonId : null
  );
  const [activeGitLessonId, setActiveGitLessonId] = useState<string | null>(() =>
    initialRoute.view === 'git-lesson'
      ? initialRoute.lessonId
      : initialRoute.view === 'git-sandbox'
      ? null
      : gitLessons[0]?.id || null
  );

  const navigate = useCallback((route: AppRoute, replace = false) => {
    const nextPath = buildPath(route);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
    if (route.view === 'home') {
      setView('home');
    } else if (route.view === 'mysql-intro') {
      setView('mysql-intro');
    } else if (route.view === 'mysql-playground') {
      setActiveChallengeId(null);
      setView('workbench');
    } else if (route.view === 'mysql-lesson') {
      setActiveChallengeId(route.lessonId);
      setView('workbench');
    } else if (route.view === 'git-intro') {
      setView('git-intro');
    } else if (route.view === 'git-sandbox') {
      setActiveGitLessonId(null);
      setView('git-workbench');
    } else if (route.view === 'git-lesson') {
      setActiveGitLessonId(route.lessonId);
      setView('git-workbench');
    }
    window.scrollTo(0, 0);
  }, []);
  const [sql, setSql] = useState<string>(PLAYGROUND_SQL);
  const [liveEnabled, setLiveEnabled] = useState<boolean>(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Keeps the last successful table visible while the user is mid-typing!
  const [displayBundle, setDisplayBundle] = useState<ExecutionBundle | null>(null);
  const [liveError, setLiveError] = useState<ErrorDiagnosis | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [verification, setVerification] = useState<VerificationResult | null>(null);

  const [lessonsOpen, setLessonsOpen] = useState(false);
  const [tablesOpen, setTablesOpen] = useState(false);
  const [internalsOpen, setInternalsOpen] = useState(false);
  const [activeCommand, setActiveCommand] = useState<CommandReference | null>(null);

  const reqSeqRef = useRef(0);
  const skipNextAutoRunRef = useRef(false);

  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(SOLVED_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });

  const [gitSolvedIds, setGitSolvedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(GIT_SOLVED_KEY);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    localStorage.setItem(SOLVED_KEY, JSON.stringify(Array.from(solvedIds)));
  }, [solvedIds]);

  useEffect(() => {
    localStorage.setItem(GIT_SOLVED_KEY, JSON.stringify(Array.from(gitSolvedIds)));
  }, [gitSolvedIds]);

  const refreshSchema = useCallback(async () => {
    try {
      const res = await api.getSchema(activeTrackId);
      setSchema(res.schema);
    } catch {
      // ignore transient refresh failure
    }
  }, []);

  const executeQuery = useCallback(
    async (queryToRun: string) => {
      const mySeq = ++reqSeqRef.current;
      const cleaned = queryToRun.trim();
      if (!cleaned) {
        setLiveError(null);
        setStatusNotice(null);
        return;
      }

      setRunning(true);
      setStatusNotice(null);
      try {
        const res = await api.execute(activeTrackId, queryToRun);
        // Ignore stale out-of-order responses from earlier keystrokes
        if (mySeq !== reqSeqRef.current) return;

        if (res.query.error) {
          // Keep the last good table visible! Show error in the small strip only.
          setLiveError(res.query.error);
        } else {
          setLiveError(null);
          setDisplayBundle(res);
          if (['DDL', 'INSERT', 'UPDATE', 'DELETE'].includes(res.query.statementType)) {
            refreshSchema();
          }
        }
      } catch (err: any) {
        if (mySeq !== reqSeqRef.current) return;
        setLiveError({
          code: 'NETWORK',
          rawMessage: err?.message || 'API error',
          title: 'Could not reach the server',
          explanation: 'Please make sure the LearnByCode server is running.',
          howToFix: ['Refresh the page or restart docker compose.'],
        });
      } finally {
        if (mySeq === reqSeqRef.current) {
          setRunning(false);
        }
      }
    },
    [refreshSchema]
  );

  // Initial bootstrap — respects the URL route so refreshing any lesson stays right on that lesson!
  useEffect(() => {
    async function init() {
      try {
        const boot = await api.bootstrap(activeTrackId);
        setSchema(boot.schema);
        setChallenges(boot.challenges);
        setCommands(boot.commands);
        if (initialRoute.view === 'mysql-playground') {
          setActiveChallengeId(null);
          skipNextAutoRunRef.current = true;
          setSql(PLAYGROUND_SQL);
          executeQuery(PLAYGROUND_SQL);
        } else if (initialRoute.view === 'mysql-lesson') {
          const target =
            boot.challenges.find((c) => c.id === initialRoute.lessonId) ||
            boot.challenges[0];
          if (target) {
            setActiveChallengeId(target.id);
            skipNextAutoRunRef.current = true;
            setSql(target.starterSql);
            if (isSafeAutoRunSql(target.starterSql)) {
              executeQuery(target.starterSql);
            }
          }
        } else if (boot.challenges.length > 0) {
          const first = boot.challenges[0];
          setActiveChallengeId(first.id);
          skipNextAutoRunRef.current = true;
          setSql(first.starterSql);
          if (isSafeAutoRunSql(first.starterSql)) {
            executeQuery(first.starterSql);
          }
        }
      } catch (err: any) {
        setLoadError(err?.message || 'Could not connect to the MySQL practice server.');
      } finally {
        setLoading(false);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync browser Back / Forward buttons cleanly
  useEffect(() => {
    const onPopState = () => {
      const r = parseRoute(window.location.pathname);
      if (r.view === 'home') setView('home');
      else if (r.view === 'mysql-intro') setView('mysql-intro');
      else if (r.view === 'mysql-playground') {
        setActiveChallengeId(null);
        setVerification(null);
        setDisplayBundle(null);
        setView('workbench');
        skipNextAutoRunRef.current = true;
        setSql(PLAYGROUND_SQL);
        executeQuery(PLAYGROUND_SQL);
      } else if (r.view === 'mysql-lesson') {
        const target = challenges.find((c) => c.id === r.lessonId);
        if (target) {
          setActiveChallengeId(target.id);
          setVerification(null);
          setDisplayBundle(null);
          skipNextAutoRunRef.current = true;
          setSql(target.starterSql);
          if (isSafeAutoRunSql(target.starterSql)) executeQuery(target.starterSql);
        }
        setView('workbench');
      } else if (r.view === 'git-intro') setView('git-intro');
      else if (r.view === 'git-sandbox') {
        setActiveGitLessonId(null);
        setView('git-workbench');
      } else if (r.view === 'git-lesson') {
        setActiveGitLessonId(r.lessonId);
        setView('git-workbench');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [challenges, executeQuery]);

  // Debounced live execution as user types — only runs when workbench is active & query is read-only!
  useEffect(() => {
    if (view !== 'workbench' || loading || !liveEnabled) return;
    if (skipNextAutoRunRef.current) {
      skipNextAutoRunRef.current = false;
      return;
    }

    if (isMutatingSql(sql)) {
      setLiveError(null);
      setStatusNotice('This query changes data or indexes — click Run when you are ready to apply it.');
      return;
    }

    if (!isSafeAutoRunSql(sql)) {
      setStatusNotice(null);
      return;
    }

    const timer = window.setTimeout(() => {
      executeQuery(sql);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [sql, liveEnabled, loading, view, executeQuery]);

  const challengeIndex = challenges.findIndex((c) => c.id === activeChallengeId);
  const activeChallenge = challengeIndex >= 0 ? challenges[challengeIndex] : null;
  const activeLayers: MySqlLayerId[] =
    displayBundle?.touchedLayers || activeChallenge?.touchedLayers || ['connection', 'parser', 'optimizer', 'executor', 'innodb_buffer'];

  const handleVerify = useCallback(async () => {
    if (!activeChallenge) {
      executeQuery(sql);
      return;
    }
    const mySeq = ++reqSeqRef.current;
    setChecking(true);
    setRunning(true);
    try {
      const res = await api.verify(activeTrackId, activeChallenge.id, sql);
      if (mySeq !== reqSeqRef.current) return;

      if (res.bundle.query.error) {
        setLiveError(res.bundle.query.error);
      } else {
        setLiveError(null);
        setDisplayBundle(res.bundle);
        if (['DDL', 'INSERT', 'UPDATE', 'DELETE'].includes(res.bundle.query.statementType)) {
          refreshSchema();
        }
      }
      setVerification(res.verification);
      if (res.verification.passed) {
        setSolvedIds((prev) => {
          const next = new Set(prev);
          next.add(activeChallenge.id);
          return next;
        });
      }
    } finally {
      if (mySeq === reqSeqRef.current) {
        setChecking(false);
        setRunning(false);
      }
    }
  }, [activeChallenge, sql, executeQuery, refreshSchema]);

  const loadSqlAndRunImmediately = useCallback(
    (nextSql: string) => {
      skipNextAutoRunRef.current = true;
      setSql(nextSql);
      setLiveError(null);
      setStatusNotice(null);
      if (isSafeAutoRunSql(nextSql)) {
        executeQuery(nextSql);
      } else if (isMutatingSql(nextSql)) {
        setStatusNotice('Click Run to execute this change.');
      }
    },
    [executeQuery]
  );

  const handleSelectChallenge = (ch: Challenge) => {
    setActiveChallengeId(ch.id);
    setVerification(null);
    setDisplayBundle(null);
    loadSqlAndRunImmediately(ch.starterSql);
    navigate({ view: 'mysql-lesson', lessonId: ch.id });
  };

  const handleSelectChallengeById = (id: string) => {
    const found = challenges.find((c) => c.id === id);
    if (found) handleSelectChallenge(found);
  };

  const handlePrev = () => {
    if (challengeIndex > 0) handleSelectChallenge(challenges[challengeIndex - 1]);
  };

  const handleNext = () => {
    if (challengeIndex >= 0 && challengeIndex < challenges.length - 1) {
      handleSelectChallenge(challenges[challengeIndex + 1]);
    }
  };

  const handlePreviewTable = (tableName: string) => {
    loadSqlAndRunImmediately(`SELECT * FROM ${tableName} LIMIT 20;`);
  };

  const handleOpenCommand = (commandId: string) => {
    const cmd = commands.find((c) => c.id === commandId) || null;
    setActiveCommand(cmd);
    setInternalsOpen(true);
  };

  const handleResetSandbox = async () => {
    setResetting(true);
    try {
      const res = await api.resetSandbox(activeTrackId);
      setSchema(res.schema);
      setVerification(null);
      setLiveError(null);
      if (isSafeAutoRunSql(sql)) {
        executeQuery(sql);
      } else {
        setDisplayBundle(null);
      }
    } finally {
      setResetting(false);
    }
  };

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const handleOpenLessonFromIntro = (challengeId: string) => {
    const found = challenges.find((c) => c.id === challengeId);
    if (found) {
      setActiveChallengeId(found.id);
      setVerification(null);
      setDisplayBundle(null);
      loadSqlAndRunImmediately(found.starterSql);
    }
    navigate({ view: 'mysql-lesson', lessonId: challengeId });
  };

  const handleOpenPlaygroundFromIntro = () => {
    setActiveChallengeId(null);
    setVerification(null);
    setDisplayBundle(null);
    loadSqlAndRunImmediately(PLAYGROUND_SQL);
    navigate({ view: 'mysql-playground' });
  };

  if (view === 'home') {
    return (
      <HomePage
        theme={theme}
        onToggleTheme={toggleTheme}
        solvedCount={solvedIds.size}
        gitSolvedCount={gitSolvedIds.size}
        onSelectTrack={(trackId) => {
          if (trackId === 'mysql-8.4') {
            navigate({ view: 'mysql-intro' });
          } else if (trackId === 'git') {
            navigate({ view: 'git-intro' });
          }
        }}
        onStartMysqlDirect={() => {
          const id = activeChallengeId || challenges[0]?.id;
          if (id) handleOpenLessonFromIntro(id);
          else navigate({ view: 'mysql-intro' });
        }}
      />
    );
  }

  if (view === 'git-intro') {
    return (
      <GitIntroPage
        theme={theme}
        onToggleTheme={toggleTheme}
        solvedIds={gitSolvedIds}
        onBackHome={() => navigate({ view: 'home' })}
        onStartLesson={(lessonId) => navigate({ view: 'git-lesson', lessonId })}
        onOpenSandbox={() => navigate({ view: 'git-sandbox' })}
      />
    );
  }

  if (view === 'git-workbench') {
    return (
      <GitWorkbench
        theme={theme}
        onToggleTheme={toggleTheme}
        initialLessonId={activeGitLessonId}
        solvedIds={gitSolvedIds}
        onMarkSolved={(id) =>
          setGitSolvedIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
          })
        }
        onLessonChange={(id) =>
          id ? navigate({ view: 'git-lesson', lessonId: id }) : navigate({ view: 'git-sandbox' })
        }
        onGoHome={() => navigate({ view: 'home' })}
        onOpenIntro={() => navigate({ view: 'git-intro' })}
      />
    );
  }

  if (view === 'mysql-intro') {
    return (
      <MySqlIntroPage
        theme={theme}
        onToggleTheme={toggleTheme}
        challenges={challenges}
        solvedIds={solvedIds}
        onBackHome={() => navigate({ view: 'home' })}
        onStartLesson={handleOpenLessonFromIntro}
        onOpenPlayground={handleOpenPlaygroundFromIntro}
      />
    );
  }

  if (loading) {
    return (
      <div className="h-screen bg-surface-0 flex items-center justify-center text-ink-2 gap-3">
        <Loader2 className="w-5 h-5 text-accent animate-spin" />
        <span className="text-sm">Getting your practice database ready…</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="h-screen bg-surface-0 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-danger-border bg-surface-1 p-7 space-y-3 text-center">
          <h2 className="text-danger-text font-semibold text-base">Connection issue</h2>
          <p className="text-sm text-ink-2">{loadError}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-soft text-accent-fg font-semibold text-sm transition"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-surface-0 text-ink-1">
      <Header
        currentTitle={activeChallenge?.title || 'Free Playground'}
        currentIndex={challengeIndex}
        totalChallenges={challenges.length}
        solvedCount={solvedIds.size}
        resetting={resetting}
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoHome={() => navigate({ view: 'home' })}
        onOpenIntro={() => navigate({ view: 'mysql-intro' })}
        onOpenLessons={() => setLessonsOpen(true)}
        onOpenSchema={() => setTablesOpen(true)}
        onOpenInternals={() => {
          setActiveCommand(null);
          setInternalsOpen(true);
        }}
        onSelectPlayground={handleOpenPlaygroundFromIntro}
        onResetSandbox={handleResetSandbox}
      />

      {/* Spacious Two-Column Layout */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left: Calm Lesson Guide + Inline Table Preview */}
        <div className="lg:w-[45%] lg:min-w-[400px] lg:max-w-[640px] h-[40%] lg:h-full min-h-0 shrink-0">
          <LessonGuide
            challenge={activeChallenge}
            challengeIndex={challengeIndex}
            totalChallenges={challenges.length}
            commands={commands}
            verification={verification}
            solved={activeChallenge ? solvedIds.has(activeChallenge.id) : false}
            onApplySql={loadSqlAndRunImmediately}
            onPreviewTable={handlePreviewTable}
            onOpenCommand={handleOpenCommand}
            onPrev={handlePrev}
            onNext={handleNext}
            onOpenLessons={() => setLessonsOpen(true)}
          />
        </div>

        {/* Right: Generous SQL Editor + Live Auto-Updating Output */}
        <section className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="h-[46%] shrink-0 flex flex-col border-b border-surface-3 min-h-[190px]">
            <div className="h-12 shrink-0 px-5 bg-surface-1 border-b border-surface-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-ink-2">Your SQL query</span>
                <button
                  onClick={() => setLiveEnabled((v) => !v)}
                  title="Automatically run read-only queries as you type"
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border transition ${
                    liveEnabled
                      ? 'bg-accent-muted border-accent/30 text-accent-soft'
                      : 'bg-surface-2 border-surface-3 text-ink-4'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      liveEnabled ? 'bg-accent' : 'bg-ink-4'
                    }`}
                  />
                  Live
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => executeQuery(sql)}
                  disabled={running}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-surface-3 text-ink-1 font-medium text-xs whitespace-nowrap transition disabled:opacity-50"
                >
                  {running && !checking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current text-accent" />
                  )}
                  Run
                </button>

                {activeChallenge && (
                  <button
                    onClick={handleVerify}
                    disabled={running}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cta-bg hover:bg-cta-hover text-cta-fg font-semibold text-xs whitespace-nowrap transition disabled:opacity-50"
                  >
                    {checking ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Check Answer
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <SqlEditor
                value={sql}
                onChange={setSql}
                onRun={() => executeQuery(sql)}
                onVerify={activeChallenge ? handleVerify : undefined}
                schema={schema}
                theme={theme}
              />
            </div>
          </div>

          <ResultsPane
            displayBundle={displayBundle}
            liveError={liveError}
            statusNotice={statusNotice}
            running={running}
            onOpenCommand={handleOpenCommand}
          />
        </section>
      </main>

      <LessonsDrawer
        open={lessonsOpen}
        onClose={() => setLessonsOpen(false)}
        challenges={challenges}
        activeChallengeId={activeChallengeId}
        solvedIds={solvedIds}
        onSelectChallenge={handleSelectChallenge}
      />

      <TablesDrawer
        open={tablesOpen}
        onClose={() => setTablesOpen(false)}
        schema={schema}
        onPreviewTable={handlePreviewTable}
      />

      <InternalsDrawer
        open={internalsOpen}
        onClose={() => setInternalsOpen(false)}
        command={activeCommand}
        allCommands={commands}
        activeLayers={activeLayers}
        onSelectCommand={setActiveCommand}
        onTryExample={loadSqlAndRunImmediately}
        onSelectChallengeById={handleSelectChallengeById}
      />
    </div>
  );
}
