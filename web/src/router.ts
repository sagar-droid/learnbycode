export type AppRoute =
  | { view: 'home' }
  | { view: 'mysql-intro' }
  | { view: 'mysql-playground' }
  | { view: 'mysql-lesson'; lessonId: string }
  | { view: 'git-intro' }
  | { view: 'git-sandbox' }
  | { view: 'git-lesson'; lessonId: string };

export function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/home') return { view: 'home' };
  if (clean === '/mysql') return { view: 'mysql-intro' };
  if (clean === '/mysql/playground') return { view: 'mysql-playground' };

  const mysqlLesson = clean.match(/^\/mysql\/lesson\/([a-zA-Z0-9_-]+)$/);
  if (mysqlLesson) return { view: 'mysql-lesson', lessonId: mysqlLesson[1] };

  if (clean === '/git') return { view: 'git-intro' };
  if (clean === '/git/sandbox') return { view: 'git-sandbox' };

  const gitLesson = clean.match(/^\/git\/lesson\/([a-zA-Z0-9_-]+)$/);
  if (gitLesson) return { view: 'git-lesson', lessonId: gitLesson[1] };

  return { view: 'home' };
}

export function buildPath(route: AppRoute): string {
  switch (route.view) {
    case 'home':
      return '/';
    case 'mysql-intro':
      return '/mysql';
    case 'mysql-playground':
      return '/mysql/playground';
    case 'mysql-lesson':
      return `/mysql/lesson/${encodeURIComponent(route.lessonId)}`;
    case 'git-intro':
      return '/git';
    case 'git-sandbox':
      return '/git/sandbox';
    case 'git-lesson':
      return `/git/lesson/${encodeURIComponent(route.lessonId)}`;
  }
}
