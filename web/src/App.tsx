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
  TrackId,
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
import { PostgresIntroPage } from './components/PostgresIntroPage';
import { GitIntroPage } from './components/GitIntroPage';
import { GitWorkbench } from './components/GitWorkbench';
import { gitLessons } from './tracks/git/gitChallenges';
import { TerminalIntroPage } from './components/TerminalIntroPage';
import { TerminalWorkbench } from './components/TerminalWorkbench';
import { terminalLessons } from './tracks/terminal/terminalChallenges';
import { AppRoute, buildPath, parseRoute } from './router';

type AppView =
  | 'home'
  | 'mysql-intro'
  | 'postgres-intro'
  | 'workbench'
  | 'git-intro'
  | 'git-workbench'
  | 'terminal-intro'
  | 'terminal-workbench';

const MYSQL_SOLVED_KEY = 'lbc_solved_mysql_v1';
const PG_SOLVED_KEY = 'lbc_solved_postgres_v1';
const GIT_SOLVED_KEY = 'lbc_solved_git_v1';
const TERMINAL_SOLVED_KEY = 'lbc_solved_terminal_v1';
const THEME_KEY = 'lbc_theme';

const MYSQL_PLAYGROUND_SQL = `-- Try typing any SELECT query — results update live as you type!
SELECT id, order_code, status, total_amount
FROM orders
WHERE status = 'paid'
ORDER BY total_amount DESC;`;

const PG_PLAYGROUND_SQL = `-- Real PostgreSQL 17 (WorkGrid SaaS database)!
SELECT id, name, plan, metadata ->> 'industry' AS industry
FROM workspaces
ORDER BY id;`;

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
  return /^(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|TRUNCATE|RENAME|ANALYZE)\b/i.test(cleaned);
}

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

export default function App() {
  const initialRoute = useRef<AppRoute>(parseRoute(window.location.pathname)).current;

  const [activeTrackId, setActiveTrackId] = useState<TrackId>(() =>
    initialRoute.view === 'postgres-intro' ||
    initialRoute.view === 'postgres-lesson' ||
    initialRoute.view === 'postgres-playground'
      ? 'postgres-17'
      : 'mysql-8.4'
  );

  const [view, setView] = useState<AppView>(() => {
    if (initialRoute.view === 'mysql-intro') return 'mysql-intro';
    if (initialRoute.view === 'postgres-intro') return 'postgres-intro';
    if (
      initialRoute.view === 'mysql-lesson' ||
      initialRoute.view === 'mysql-playground' ||
      initialRoute.view === 'postgres-lesson' ||
      initialRoute.view === 'postgres-playground'
    ) {
      return 'workbench';
    }
    if (initialRoute.view === 'git-intro') return 'git-intro';
    if (initialRoute.view === 'git-lesson' || initialRoute.view === 'git-sandbox') return 'git-workbench';
    if (initialRoute.view === 'terminal-intro') return 'terminal-intro';
    if (initialRoute.view === 'terminal-lesson' || initialRoute.view === 'terminal-sandbox') return 'terminal-workbench';
    return 'home';
  });

  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(() => {
    if (initialRoute.view === 'mysql-lesson' || initialRoute.view === 'postgres-lesson') {
      return initialRoute.lessonId;
    }
    return null;
  });

  const [activeGitLessonId, setActiveGitLessonId] = useState<string | null>(() =>
    initialRoute.view === 'git-lesson'
      ? initialRoute.lessonId
      : initialRoute.view === 'git-sandbox'
      ? null
      : gitLessons[0]?.id || null
  );

  const [activeTerminalLessonId, setActiveTerminalLessonId] = useState<string | null>(() =>
    initialRoute.view === 'terminal-lesson'
      ? initialRoute.lessonId
      : initialRoute.view === 'terminal-sandbox'
      ? null
      : terminalLessons[0]?.id || null
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [schema, setSchema] = useState<TableSchema[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [commands, setCommands] = useState<CommandReference[]>([]);
  const loadedTrackRef = useRef<TrackId | null>(null);

  const [sql, setSql] = useState<string>(MYSQL_PLAYGROUND_SQL);
  const [liveEnabled, setLiveEnabled] = useState<boolean>(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [resetting, setResetting] = useState(false);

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

  const [mysqlSolvedIds, setMysqlSolvedIds] = useState<Set<string>>(() => loadSet(MYSQL_SOLVED_KEY));
  const [pgSolvedIds, setPgSolvedIds] = useState<Set<string>>(() => loadSet(PG_SOLVED_KEY));
  const [gitSolvedIds, setGitSolvedIds] = useState<Set<string>>(() => loadSet(GIT_SOLVED_KEY));
  const [terminalSolvedIds, setTerminalSolvedIds] = useState<Set<string>>(() => loadSet(TERMINAL_SOLVED_KEY));
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [drillSolvedIds, setDrillSolvedIds] = useState<Set<string>>(() => loadSet('lbc_drills_solved_v1'));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => localStorage.setItem(MYSQL_SOLVED_KEY, JSON.stringify(Array.from(mysqlSolvedIds))), [mysqlSolvedIds]);
  useEffect(() => localStorage.setItem(PG_SOLVED_KEY, JSON.stringify(Array.from(pgSolvedIds))), [pgSolvedIds]);
  useEffect(() => localStorage.setItem(GIT_SOLVED_KEY, JSON.stringify(Array.from(gitSolvedIds))), [gitSolvedIds]);
  useEffect(() => localStorage.setItem(TERMINAL_SOLVED_KEY, JSON.stringify(Array.from(terminalSolvedIds))), [terminalSolvedIds]);
  useEffect(() => localStorage.setItem('lbc_drills_solved_v1', JSON.stringify(Array.from(drillSolvedIds))), [drillSolvedIds]);

  const solvedIds = activeTrackId === 'postgres-17' ? pgSolvedIds : mysqlSolvedIds;
  const setSolvedIds = activeTrackId === 'postgres-17' ? setPgSolvedIds : setMysqlSolvedIds;
  const defaultPlaygroundSql = activeTrackId === 'postgres-17' ? PG_PLAYGROUND_SQL : MYSQL_PLAYGROUND_SQL;
  const trackLabel = activeTrackId === 'postgres-17' ? 'PostgreSQL 17' : 'MySQL 8.4';

  const navigate = useCallback((route: AppRoute, replace = false) => {
    const nextPath = buildPath(route);
    if (window.location.pathname !== nextPath) {
      if (replace) window.history.replaceState(null, '', nextPath);
      else window.history.pushState(null, '', nextPath);
    }
    if (route.view === 'home') setView('home');
    else if (route.view === 'mysql-intro') {
      setActiveTrackId('mysql-8.4');
      setView('mysql-intro');
    } else if (route.view === 'mysql-playground') {
      setActiveTrackId('mysql-8.4');
      setActiveChallengeId(null);
      setView('workbench');
    } else if (route.view === 'mysql-lesson') {
      setActiveTrackId('mysql-8.4');
      setActiveChallengeId(route.lessonId);
      setView('workbench');
    } else if (route.view === 'postgres-intro') {
      setActiveTrackId('postgres-17');
      setView('postgres-intro');
    } else if (route.view === 'postgres-playground') {
      setActiveTrackId('postgres-17');
      setActiveChallengeId(null);
      setView('workbench');
    } else if (route.view === 'postgres-lesson') {
      setActiveTrackId('postgres-17');
      setActiveChallengeId(route.lessonId);
      setView('workbench');
    } else if (route.view === 'git-intro') setView('git-intro');
    else if (route.view === 'git-sandbox') {
      setActiveGitLessonId(null);
      setView('git-workbench');
    } else if (route.view === 'git-lesson') {
      setActiveGitLessonId(route.lessonId);
      setView('git-workbench');
    } else if (route.view === 'terminal-intro') setView('terminal-intro');
    else if (route.view === 'terminal-sandbox') {
      setActiveTerminalLessonId(null);
      setView('terminal-workbench');
    } else if (route.view === 'terminal-lesson') {
      setActiveTerminalLessonId(route.lessonId);
      setView('terminal-workbench');
    }
    window.scrollTo(0, 0);
  }, []);

  const refreshSchema = useCallback(async () => {
    try {
      const res = await api.getSchema(activeTrackId);
      setSchema(res.schema);
    } catch {
      // ignore transient error
    }
  }, [activeTrackId]);

  const executeQuery = useCallback(
    async (queryToRun: string, trackOverride?: TrackId) => {
      const targetTrack = trackOverride || activeTrackId;
      const mySeq = ++reqSeqRef.current;
      if (!queryToRun.trim()) {
        setLiveError(null);
        setStatusNotice(null);
        return;
      }

      setRunning(true);
      setStatusNotice(null);
      try {
        const res = await api.execute(targetTrack, queryToRun);
        if (mySeq !== reqSeqRef.current) return;

        if (res.query.error) {
          setLiveError(res.query.error);
        } else {
          setLiveError(null);
          setDisplayBundle(res);
          if (['DDL', 'INSERT', 'UPDATE', 'DELETE'].includes(res.query.statementType)) {
            const schemaRes = await api.getSchema(targetTrack);
            setSchema(schemaRes.schema);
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
        if (mySeq === reqSeqRef.current) setRunning(false);
      }
    },
    [activeTrackId]
  );

  // Bootstrap active SQL track whenever it changes (MySQL 8.4 ↔ PostgreSQL 17)
  useEffect(() => {
    if (loadedTrackRef.current === activeTrackId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setVerification(null);
    setDisplayBundle(null);
    setLiveError(null);

    api
      .bootstrap(activeTrackId)
      .then((boot) => {
        if (cancelled) return;
        loadedTrackRef.current = activeTrackId;
        setSchema(boot.schema);
        setChallenges(boot.challenges);
        setCommands(boot.commands);

        const isPlayRoute =
          initialRoute.view === 'mysql-playground' || initialRoute.view === 'postgres-playground';
        if (activeChallengeId === null && isPlayRoute) {
          const pgSql = activeTrackId === 'postgres-17' ? PG_PLAYGROUND_SQL : MYSQL_PLAYGROUND_SQL;
          skipNextAutoRunRef.current = true;
          setSql(pgSql);
          executeQuery(pgSql, activeTrackId);
        } else {
          const target =
            boot.challenges.find((c) => c.id === activeChallengeId) || boot.challenges[0];
          if (target) {
            setActiveChallengeId(target.id);
            skipNextAutoRunRef.current = true;
            setSql(target.starterSql);
            if (isSafeAutoRunSql(target.starterSql)) {
              executeQuery(target.starterSql, activeTrackId);
            }
          }
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setLoadError(err?.message || `Could not connect to ${trackLabel} sandbox.`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTrackId]);

  // Debounced live execution in SQL workbench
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
    const timer = window.setTimeout(() => executeQuery(sql), 300);
    return () => window.clearTimeout(timer);
  }, [sql, liveEnabled, loading, view, executeQuery]);

  // Back/Forward history sync
  useEffect(() => {
    const onPopState = () => {
      const r = parseRoute(window.location.pathname);
      if (r.view === 'home') setView('home');
      else if (r.view === 'mysql-intro') {
        setActiveTrackId('mysql-8.4');
        setView('mysql-intro');
      } else if (r.view === 'postgres-intro') {
        setActiveTrackId('postgres-17');
        setView('postgres-intro');
      } else if (r.view === 'mysql-playground' || r.view === 'postgres-playground') {
        const t: TrackId = r.view === 'postgres-playground' ? 'postgres-17' : 'mysql-8.4';
        setActiveTrackId(t);
        setActiveChallengeId(null);
        setVerification(null);
        setDisplayBundle(null);
        setView('workbench');
      } else if (r.view === 'mysql-lesson' || r.view === 'postgres-lesson') {
        const t: TrackId = r.view === 'postgres-lesson' ? 'postgres-17' : 'mysql-8.4';
        setActiveTrackId(t);
        setActiveChallengeId(r.lessonId);
        setVerification(null);
        setDisplayBundle(null);
        setView('workbench');
      } else if (r.view === 'git-intro') setView('git-intro');
      else if (r.view === 'git-sandbox') {
        setActiveGitLessonId(null);
        setView('git-workbench');
      } else if (r.view === 'git-lesson') {
        setActiveGitLessonId(r.lessonId);
        setView('git-workbench');
      } else if (r.view === 'terminal-intro') setView('terminal-intro');
      else if (r.view === 'terminal-sandbox') {
        setActiveTerminalLessonId(null);
        setView('terminal-workbench');
      } else if (r.view === 'terminal-lesson') {
        setActiveTerminalLessonId(r.lessonId);
        setView('terminal-workbench');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
      const res = await api.verify(activeTrackId, activeChallenge.id, sql, activeDrillId);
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
        if (activeDrillId) {
          setDrillSolvedIds((prev) => {
            const next = new Set(prev);
            next.add(activeDrillId);
            return next;
          });
        } else {
          setSolvedIds((prev) => {
            const next = new Set(prev);
            next.add(activeChallenge.id);
            return next;
          });
        }
      }
    } finally {
      if (mySeq === reqSeqRef.current) {
        setChecking(false);
        setRunning(false);
      }
    }
  }, [activeChallenge, activeDrillId, activeTrackId, sql, executeQuery, refreshSchema, setSolvedIds]);

  const loadSqlAndRunImmediately = useCallback(
    (nextSql: string, trackOverride?: TrackId) => {
      skipNextAutoRunRef.current = true;
      setSql(nextSql);
      setLiveError(null);
      setStatusNotice(null);
      if (isSafeAutoRunSql(nextSql)) {
        executeQuery(nextSql, trackOverride);
      } else if (isMutatingSql(nextSql)) {
        setStatusNotice('Click Run to execute this change.');
      }
    },
    [executeQuery]
  );

  const handleSelectChallenge = (ch: Challenge) => {
    setActiveChallengeId(ch.id);
    setActiveDrillId(null);
    setVerification(null);
    setDisplayBundle(null);
    loadSqlAndRunImmediately(ch.starterSql);
    navigate({
      view: activeTrackId === 'postgres-17' ? 'postgres-lesson' : 'mysql-lesson',
      lessonId: ch.id,
    });
  };

  const handleSelectDrill = (drillId: string | null) => {
    if (!activeChallenge) return;
    setActiveDrillId(drillId);
    setVerification(null);
    const drill = drillId ? activeChallenge.practice?.find((p) => p.id === drillId) : null;
    loadSqlAndRunImmediately(drill ? drill.starterSql : activeChallenge.starterSql);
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
      if (isSafeAutoRunSql(sql)) executeQuery(sql);
      else setDisplayBundle(null);
    } finally {
      setResetting(false);
    }
  };

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const openSqlLesson = (track: TrackId, challengeId: string) => {
    setActiveTrackId(track);
    if (loadedTrackRef.current === track) {
      const found = challenges.find((c) => c.id === challengeId);
      if (found) {
        setActiveChallengeId(found.id);
        setVerification(null);
        setDisplayBundle(null);
        loadSqlAndRunImmediately(found.starterSql, track);
      }
    } else {
      setActiveChallengeId(challengeId);
    }
    navigate({ view: track === 'postgres-17' ? 'postgres-lesson' : 'mysql-lesson', lessonId: challengeId });
  };

  const openSqlPlayground = (track: TrackId) => {
    setActiveTrackId(track);
    setActiveChallengeId(null);
    setVerification(null);
    setDisplayBundle(null);
    const pgSql = track === 'postgres-17' ? PG_PLAYGROUND_SQL : MYSQL_PLAYGROUND_SQL;
    if (loadedTrackRef.current === track) loadSqlAndRunImmediately(pgSql, track);
    navigate({ view: track === 'postgres-17' ? 'postgres-playground' : 'mysql-playground' });
  };

  if (view === 'home') {
    return (
      <HomePage
        theme={theme}
        onToggleTheme={toggleTheme}
        solvedCount={mysqlSolvedIds.size}
        postgresSolvedCount={pgSolvedIds.size}
        gitSolvedCount={gitSolvedIds.size}
        terminalSolvedCount={terminalSolvedIds.size}
        onSelectTrack={(trackId) => {
          if (trackId === 'mysql-8.4') navigate({ view: 'mysql-intro' });
          else if (trackId === 'postgres-17') navigate({ view: 'postgres-intro' });
          else if (trackId === 'git') navigate({ view: 'git-intro' });
          else if (trackId === 'terminal') navigate({ view: 'terminal-intro' });
        }}
        onStartMysqlDirect={() => {
          const id = mysqlSolvedIds.size > 0 && activeChallengeId ? activeChallengeId : 'basics-select-all';
          openSqlLesson('mysql-8.4', id);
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

  if (view === 'terminal-intro') {
    return (
      <TerminalIntroPage
        theme={theme}
        onToggleTheme={toggleTheme}
        solvedIds={terminalSolvedIds}
        onBackHome={() => navigate({ view: 'home' })}
        onStartLesson={(lessonId) => navigate({ view: 'terminal-lesson', lessonId })}
        onOpenSandbox={() => navigate({ view: 'terminal-sandbox' })}
      />
    );
  }

  if (view === 'terminal-workbench') {
    return (
      <TerminalWorkbench
        theme={theme}
        onToggleTheme={toggleTheme}
        initialLessonId={activeTerminalLessonId}
        solvedIds={terminalSolvedIds}
        onMarkSolved={(id) =>
          setTerminalSolvedIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            return next;
          })
        }
        onLessonChange={(id) =>
          id ? navigate({ view: 'terminal-lesson', lessonId: id }) : navigate({ view: 'terminal-sandbox' })
        }
        onGoHome={() => navigate({ view: 'home' })}
        onOpenIntro={() => navigate({ view: 'terminal-intro' })}
      />
    );
  }

  if (view === 'mysql-intro' || view === 'postgres-intro') {
    const isPg = view === 'postgres-intro';
    if (loading || loadedTrackRef.current !== (isPg ? 'postgres-17' : 'mysql-8.4')) {
      return (
        <div className="h-screen bg-surface-0 flex items-center justify-center text-ink-2 gap-3">
          <Loader2 className="w-5 h-5 text-accent animate-spin" />
          <span className="text-sm">Loading {isPg ? 'PostgreSQL 17' : 'MySQL 8.4'} lessons…</span>
        </div>
      );
    }
    if (isPg) {
      return (
        <PostgresIntroPage
          theme={theme}
          onToggleTheme={toggleTheme}
          challenges={challenges}
          solvedIds={pgSolvedIds}
          onBackHome={() => navigate({ view: 'home' })}
          onStartLesson={(id) => openSqlLesson('postgres-17', id)}
          onOpenPlayground={() => openSqlPlayground('postgres-17')}
        />
      );
    }
    return (
      <MySqlIntroPage
        theme={theme}
        onToggleTheme={toggleTheme}
        challenges={challenges}
        solvedIds={mysqlSolvedIds}
        onBackHome={() => navigate({ view: 'home' })}
        onStartLesson={(id) => openSqlLesson('mysql-8.4', id)}
        onOpenPlayground={() => openSqlPlayground('mysql-8.4')}
      />
    );
  }

  if (loading) {
    return (
      <div className="h-screen bg-surface-0 flex items-center justify-center text-ink-2 gap-3">
        <Loader2 className="w-5 h-5 text-accent animate-spin" />
        <span className="text-sm">Getting your {trackLabel} sandbox ready…</span>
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
        currentTitle={activeChallenge?.title || `Free ${trackLabel} Playground`}
        currentIndex={challengeIndex}
        totalChallenges={challenges.length}
        solvedCount={solvedIds.size}
        resetting={resetting}
        theme={theme}
        trackLabel={trackLabel}
        onToggleTheme={toggleTheme}
        onGoHome={() => navigate({ view: 'home' })}
        onOpenIntro={() =>
          navigate({ view: activeTrackId === 'postgres-17' ? 'postgres-intro' : 'mysql-intro' })
        }
        onOpenLessons={() => setLessonsOpen(true)}
        onOpenSchema={() => setTablesOpen(true)}
        onOpenInternals={() => {
          setActiveCommand(null);
          setInternalsOpen(true);
        }}
        onSelectPlayground={() => openSqlPlayground(activeTrackId)}
        onResetSandbox={handleResetSandbox}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <div className="lg:w-[45%] lg:min-w-[400px] lg:max-w-[640px] h-[40%] lg:h-full min-h-0 shrink-0">
          <LessonGuide
            challenge={activeChallenge}
            challengeIndex={challengeIndex}
            totalChallenges={challenges.length}
            commands={commands}
            trackId={activeTrackId}
            verification={verification}
            solved={activeChallenge ? solvedIds.has(activeChallenge.id) : false}
            activeDrillId={activeDrillId}
            drillSolvedIds={drillSolvedIds}
            onSelectDrill={handleSelectDrill}
            onApplySql={(s) => loadSqlAndRunImmediately(s)}
            onPreviewTable={handlePreviewTable}
            onOpenCommand={handleOpenCommand}
            onPrev={handlePrev}
            onNext={handleNext}
            onOpenLessons={() => setLessonsOpen(true)}
          />
        </div>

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
                value={sql || defaultPlaygroundSql}
                onChange={setSql}
                onRun={() => executeQuery(sql)}
                onVerify={activeChallenge ? handleVerify : undefined}
                schema={schema}
                theme={theme}
                dialect={activeTrackId === 'postgres-17' ? 'postgres' : 'mysql'}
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
        onTryExample={(exampleSql) => loadSqlAndRunImmediately(exampleSql)}
        onSelectChallengeById={handleSelectChallengeById}
      />
    </div>
  );
}
