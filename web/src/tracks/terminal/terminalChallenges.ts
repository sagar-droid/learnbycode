import { LessonContext, SyntaxBlock } from '../../types';
import {
  TerminalState,
  createBaseFilesystem,
  getNodeAt,
} from './terminalEngine';

export interface TerminalPracticeDrill {
  id: string;
  title: string;
  difficulty: 'Warm-up' | 'Practice' | 'Deep dive';
  prompt: string;
  quickCommands: string[];
  hint: string;
  takeaway: string;
  setup: () => TerminalState;
  check: (state: TerminalState) => { passed: boolean; feedback: string };
}

export interface TerminalLesson {
  id: string;
  number: number;
  module: string;
  title: string;
  summary: string;
  prompt: string;
  syntaxBlocks: SyntaxBlock[];
  context?: LessonContext;
  quickCommands: string[];
  hints: string[];
  whyItWorks: string;
  practice?: TerminalPracticeDrill[];
  setup: () => TerminalState;
  check: (state: TerminalState) => { passed: boolean; feedback: string };
}

function ranCommand(s: TerminalState, predicate: (cmd: string) => boolean): boolean {
  return s.history.some((h) => !h.isError && predicate(h.command.trim()));
}

export const terminalLessons: TerminalLesson[] = [
  {
    id: 'term-pwd-ls',
    number: 1,
    module: '1. Moving Around',
    title: 'Where Am I? (pwd & ls)',
    summary: 'Print your current folder and list what lives inside it.',
    prompt:
      'Run `pwd` to see your exact current folder path, then run `ls` to list the files and folders inside it.',
    syntaxBlocks: [
      {
        heading: 'Checking location and listing files',
        description: 'pwd prints your working directory. ls lists everything visible inside it.',
        label: 'Basic navigation syntax',
        code: `pwd\nls`,
      },
    ],
    context: {
      background:
        'Unlike Finder or Windows Explorer, a terminal does not always show a full folder window or breadcrumb trail. **`pwd`** (*print working directory*) tells you the exact folder you are standing in, and **`ls`** (*list*) shows the files and subfolders inside it. Together, they keep you oriented before you open, edit, or delete anything.',
      syntaxBreakdown: [
        { token: 'pwd', meaning: 'Prints the full absolute path of your current folder (starting from `/`).' },
        { token: 'ls', meaning: 'Lists visible files and subdirectories in the current folder.' },
        { token: 'ls folder/', meaning: 'Peeks inside another folder without leaving where you are.' },
      ],
      whenToUse: [
        'Right after connecting to a remote server via SSH so you know where you landed.',
        'Before running destructive or build commands (`rm`, `git`, `npm`) to confirm you are in the right project folder.',
        'To quickly verify whether a file you expected to create or download actually exists.',
      ],
      whyThisWay:
        'Unix shells were designed for speed and minimal typing on text terminals — short, two- or three-letter commands (`pwd`, `ls`, `cd`) keep your hands moving fast. Every shell session tracks one current working directory in memory, and commands operate relative to it unless you specify a different path.',
      compareNote: {
        label: 'Coming from Finder / Explorer',
        code: 'pwd  ≈  the address/breadcrumb bar\nls   ≈  the icons inside the open window',
        text: 'Running `pwd` and `ls` gives you the exact same snapshot you get when glancing at a graphical file window — just faster and scriptable.',
      },
    },
    quickCommands: ['pwd', 'ls'],
    hints: ['Type `pwd` first, press Enter, then type `ls`.'],
    whyItWorks:
      'Because a terminal has no visual window by default, `pwd` and `ls` are your eyes inside the filesystem.',
    practice: [
      {
        id: 'term-pwd-ls-p1',
        title: 'Peek inside a subfolder without moving',
        difficulty: 'Warm-up',
        prompt:
          'List the contents of `projects/shoppulse` **without leaving** your home folder (`ls projects/shoppulse`), then run `pwd` to confirm you are still in `/home/learner`.',
        quickCommands: ['ls projects/shoppulse', 'pwd'],
        hint: 'Pass the folder path directly to `ls`, then run `pwd` to double-check your location.',
        takeaway: 'You can inspect any subfolder with `ls <path>` without changing your current working directory.',
        setup: () => createBaseFilesystem(),
        check: (s) =>
          s.cwd === '/home/learner' &&
          ranCommand(s, (c) => c.startsWith('ls') && c.includes('projects/shoppulse')) &&
          ranCommand(s, (c) => c === 'pwd')
            ? { passed: true, feedback: 'Nice! You inspected projects/shoppulse while staying right in /home/learner.' }
            : { passed: false, feedback: 'Run ls projects/shoppulse and then pwd (stay inside /home/learner).' },
      },
      {
        id: 'term-pwd-ls-p2',
        title: 'Read sizes and permissions with ls -l',
        difficulty: 'Practice',
        prompt:
          'Inside `projects/shoppulse`, run `ls -l` to see **permissions and file sizes**, then peek inside the `logs` folder with `ls logs`.',
        quickCommands: ['ls -l', 'ls logs'],
        hint: 'Use `-l` for long format, then pass `logs` as an argument to `ls`.',
        takeaway: '`ls -l` turns plain names into a detailed table of permissions, owners, and byte sizes.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => /^ls\s+-[a-z]*l/i.test(c)) &&
          ranCommand(s, (c) => c.startsWith('ls') && c.includes('logs'))
            ? { passed: true, feedback: 'Awesome! You checked full file metadata and peeked inside logs/.' }
            : { passed: false, feedback: 'Run both ls -l and ls logs.' },
      },
    ],
    setup: () => createBaseFilesystem(),
    check: (s) =>
      ranCommand(s, (c) => c === 'pwd') && ranCommand(s, (c) => c.startsWith('ls'))
        ? { passed: true, feedback: 'Nice! Now you always know where you are and what is around you.' }
        : { passed: false, feedback: 'Run both pwd and ls.' },
  },
  {
    id: 'term-cd',
    number: 2,
    module: '1. Moving Around',
    title: 'Navigate Folders with cd',
    summary: 'Step into nested directories (and back up with ..).',
    prompt:
      'Move into `projects/shoppulse` using `cd projects/shoppulse`, and watch the active folder badge jump inside the live file tree!',
    syntaxBlocks: [
      {
        heading: 'Changing directories',
        description: 'cd moves into a folder. Use .. to go up one level, or ~ to jump straight home.',
        label: 'cd syntax',
        code: `cd folder_name\ncd ..    # go up one folder\ncd ~     # go home`,
      },
    ],
    context: {
      background:
        '**`cd`** (*change directory*) moves your shell session into a different folder — just like double-clicking a folder in a file browser. Because almost every developer command acts on your current folder, moving to the right directory is usually step one of any workflow.',
      syntaxBreakdown: [
        { token: 'cd dir', meaning: 'Moves into a subfolder relative to where you are right now.' },
        { token: '..', meaning: 'Shortcut meaning "the parent folder" (one level up).' },
        { token: '~', meaning: 'Shortcut for your home directory (e.g., `/home/learner`).' },
        { token: 'cd /path', meaning: 'Leading `/` jumps using an absolute path from the filesystem root.' },
      ],
      whenToUse: [
        'Stepping into a repo or service folder before running tests, builds, or server scripts.',
        'Jumping back to your home folder with `cd ~` (or bare `cd`) whenever you get deep in nested folders.',
        'Press **Tab** while typing a folder name so the shell autocompletes it and prevents typos.',
      ],
      whyThisWay:
        'Linux organizes everything into a single tree starting at `/` (root) — there are no separate `C:\\` or `D:\\` drive letters. Having special path symbols like `.` (current folder), `..` (parent folder), and `~` (home) lets you navigate anywhere cleanly from one universal root.',
      compareNote: {
        label: 'Relative vs. absolute paths',
        code: 'cd projects/shoppulse            # relative to cwd\ncd /home/learner/projects/shoppulse  # absolute from /',
        text: 'Use relative paths when moving nearby; use absolute paths (starting with `/`) in scripts or configs so they work no matter where the command is launched.',
      },
    },
    quickCommands: ['cd projects/shoppulse', 'ls', 'cd ..'],
    hints: ['Run `cd projects/shoppulse`.'],
    whyItWorks:
      'Paths without a leading `/` are *relative* to your current folder. Paths starting with `/` are *absolute*.',
    practice: [
      {
        id: 'term-cd-p1',
        title: 'Hop sideways using ..',
        difficulty: 'Warm-up',
        prompt:
          'You are starting inside `projects/shoppulse/src`. Move **up one folder and into** `logs` in a single command using `cd ../logs`, then verify with `pwd`.',
        quickCommands: ['cd ../logs', 'pwd'],
        hint: 'Combine `..` (parent folder) and the sibling folder name: `cd ../logs`.',
        takeaway: 'Chaining `..` with a sibling path lets you hop across folders in one step instead of two.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse/src';
          return s;
        },
        check: (s) =>
          s.cwd === '/home/learner/projects/shoppulse/logs'
            ? { passed: true, feedback: 'Clean hop straight from src/ into logs/!' }
            : { passed: false, feedback: 'Navigate to projects/shoppulse/logs using cd ../logs.' },
      },
      {
        id: 'term-cd-p2',
        title: 'Jump home with ~ then use an absolute path',
        difficulty: 'Practice',
        prompt:
          'Jump straight home with `cd ~`, then jump directly into `/home/learner/projects/shoppulse/src` using an **absolute path** starting with `/`.',
        quickCommands: ['cd ~', 'cd /home/learner/projects/shoppulse/src'],
        hint: 'Run `cd ~` first, then `cd /home/learner/projects/shoppulse/src`.',
        takeaway: 'Use `~` to reset home fast and leading `/` absolute paths when you want a destination independent of your cwd.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse/logs';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => c === 'cd ~' || c === 'cd') &&
          ranCommand(s, (c) => c === 'cd /home/learner/projects/shoppulse/src') &&
          s.cwd === '/home/learner/projects/shoppulse/src'
            ? { passed: true, feedback: 'Mastered both ~ and absolute paths!' }
            : { passed: false, feedback: 'Run cd ~ and then cd /home/learner/projects/shoppulse/src.' },
      },
    ],
    setup: () => createBaseFilesystem(),
    check: (s) =>
      s.cwd === '/home/learner/projects/shoppulse'
        ? { passed: true, feedback: 'You are now inside /home/learner/projects/shoppulse!' }
        : { passed: false, feedback: 'Navigate into projects/shoppulse with cd projects/shoppulse.' },
  },
  {
    id: 'term-hidden-files',
    number: 3,
    module: '1. Moving Around',
    title: 'Reveal Hidden Files (ls -la)',
    summary: 'Find dotfiles like .env and .gitignore plus Unix permissions.',
    prompt:
      'In Linux, files starting with a dot (like `.env`) are hidden by default! Move into `projects/shoppulse` and run `ls -la` to reveal hidden files and their permissions.',
    syntaxBlocks: [
      {
        heading: 'Long listing with hidden files',
        description: '-l shows permissions and size. -a includes hidden dotfiles starting with a dot.',
        label: 'ls flags syntax',
        code: `ls -la`,
      },
    ],
    context: {
      background:
        'A plain `ls` deliberately hides configuration files that start with a dot (called **dotfiles**, like `.env`, `.gitignore`, and `.git`) and only prints names. Adding the **`-l`** and **`-a`** flags shows every hidden file along with critical metadata like permissions, owner, size, and last-modified time.',
      syntaxBreakdown: [
        { token: '-l', meaning: 'Long format: one entry per line with permissions (`rwx`), owner, size, and date.' },
        { token: '-a', meaning: 'All entries: reveals hidden dotfiles starting with `.` (including `.` and `..`).' },
        { token: '-la', meaning: 'Short flags can be combined after a single dash — identical to `ls -l -a`.' },
      ],
      whenToUse: [
        'Debugging why an app cannot find environment variables (check if `.env` exists and who owns it).',
        'Checking whether a folder is a Git repo (look for `.git`) or inspecting `.gitignore` rules.',
        'Diagnosing "Permission denied" errors by reading the permission string on the left side of each row.',
      ],
      whyThisWay:
        'In Unix, hiding a file is just a naming convention — any filename starting with `.` is skipped by default so everyday folders stay readable without cluttering your screen with dozens of app config files. There is no special "hidden attribute" toggle needed; the filename itself is the rule.',
      compareNote: {
        label: '`ls` vs. `ls -la`',
        code: 'ls      # src  logs  deploy.sh\nls -la  # .env  .gitignore  deploy.sh  logs  src  (plus permissions)',
        text: 'If a config file "seems missing" in Finder or plain `ls`, always check with `ls -la` before assuming it is gone.',
      },
    },
    quickCommands: ['cd projects/shoppulse', 'ls -la'],
    hints: ['Run `ls -la` inside `projects/shoppulse` and watch `.env` and `.gitignore` appear!'],
    whyItWorks:
      'Configuration files (`.env`, `.bashrc`, `.gitignore`) start with `.` so normal `ls` stays tidy.',
    practice: [
      {
        id: 'term-hidden-files-p1',
        title: 'Uncover your hidden .bashrc config',
        difficulty: 'Warm-up',
        prompt:
          'Dotfiles live in your home directory too. Run `ls -a` to reveal `.bashrc`, then inspect what is inside it with `cat .bashrc`.',
        quickCommands: ['ls -a', 'cat .bashrc'],
        hint: 'Reveal hidden files with `ls -a`, then read `.bashrc` using `cat`.',
        takeaway: 'Your shell startup settings live in hidden dotfiles like `.bashrc` inside your home directory.',
        setup: () => createBaseFilesystem(),
        check: (s) =>
          ranCommand(s, (c) => /^ls\s+-[a-z]*a/i.test(c)) &&
          ranCommand(s, (c) => c === 'cat .bashrc')
            ? { passed: true, feedback: 'You revealed and inspected your hidden .bashrc file!' }
            : { passed: false, feedback: 'Run ls -a and then cat .bashrc.' },
      },
      {
        id: 'term-hidden-files-p2',
        title: 'Audit .env inside a project',
        difficulty: 'Practice',
        prompt:
          'List **all files with permissions** in `projects/shoppulse` using `ls -la`, then read the hidden `.env` file with `cat .env` to check its configuration.',
        quickCommands: ['ls -la', 'cat .env'],
        hint: 'Combine `-l` and `-a` into `ls -la`, then run `cat .env`.',
        takeaway: 'Combining `ls -la` with `cat` is the quickest way to verify hidden app config files exist and read cleanly.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => /^ls\s+-[a-z]*a/i.test(c) && /l/i.test(c)) &&
          ranCommand(s, (c) => c === 'cat .env')
            ? { passed: true, feedback: 'Spot on! You found .env with ls -la and inspected its PORT and DB_HOST values.' }
            : { passed: false, feedback: 'Run ls -la and then cat .env.' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      s.lastEvent = {
        id: 0,
        summary: 'Inside shoppulse — run ls -la to reveal hidden files and permissions!',
        highlightPaths: [s.cwd],
      };
      return s;
    },
    check: (s) =>
      ranCommand(s, (c) => /^ls\s+-[a-z]*a/i.test(c) && /l/.test(c))
        ? { passed: true, feedback: 'Revealed .env, .gitignore, and full permission strings!' }
        : { passed: false, feedback: 'Run: ls -la' },
  },
  {
    id: 'term-read-files',
    number: 4,
    module: '2. Files & Folders',
    title: 'Read Files (cat & tail)',
    summary: 'Inspect a full log file or just its last few lines.',
    prompt:
      'Use `tail -n 3 logs/app.log` to peek at just the **last 3 lines** of the server log — super handy when real log files are gigabytes big!',
    syntaxBlocks: [
      {
        heading: 'Reading file contents',
        description: 'cat prints the whole file. head shows the top lines. tail shows the bottom lines.',
        label: 'Reading syntax',
        code: `cat file.txt\nhead -n 5 file.txt\ntail -n 3 file.txt`,
      },
    ],
    context: {
      background:
        'When you need to inspect a config file or server log without opening a full editor, **`cat`**, **`head`**, and **`tail`** print text straight to your terminal. **`cat`** dumps the entire file, while **`head`** and **`tail`** slice out just the top or bottom lines — ideal for huge log files where the newest error sits at the end.',
      syntaxBreakdown: [
        { token: 'cat', meaning: 'Concatenate & print the full contents of a file from first line to last.' },
        { token: 'head', meaning: 'Prints only the first lines of a file (defaults to 10 lines).' },
        { token: 'tail', meaning: 'Prints only the last lines of a file (defaults to 10 lines).' },
        { token: '-n 3', meaning: 'Line-count flag: limits output to exactly 3 lines instead of the default 10.' },
      ],
      whenToUse: [
        'Use `tail -n 20 app.log` (or `tail -f` on real servers to watch live logs) when something just crashed.',
        'Use `head -n 5 data.csv` to preview column headers of a massive CSV without freezing your terminal.',
        'Use `cat` for short files like `.env`, config snippets, or small scripts.',
      ],
      whyThisWay:
        'Unix follows the "everything is a stream of plain text lines" philosophy. Keeping `cat`, `head`, and `tail` lightweight and read-only means they open gigabyte files in milliseconds using almost zero memory, and their output can feed straight into search tools like `grep`.',
      compareNote: {
        label: 'Choosing the right viewer',
        code: 'cat small.txt         # entire file\nhead -n 5 huge.csv    # top only (headers)\ntail -n 20 app.log    # bottom only (latest events)',
        text: 'Avoid running `cat` on a multi-gigabyte log or binary file — it will flood your screen and slow down your terminal.',
      },
    },
    quickCommands: ['tail -n 3 logs/app.log', 'head -n 3 logs/app.log', 'cat logs/access.log'],
    hints: ['Run `tail -n 3 logs/app.log`.'],
    whyItWorks:
      'Real production logs can have millions of lines — `head` and `tail` let you inspect them instantly without flooding your screen.',
    practice: [
      {
        id: 'term-read-files-p1',
        title: 'Preview the top of a log with head',
        difficulty: 'Warm-up',
        prompt:
          'Check when the server first booted by printing only the **first 2 lines** of `logs/app.log` using `head -n 2 logs/app.log`.',
        quickCommands: ['head -n 2 logs/app.log'],
        hint: 'Use `head -n 2` followed by the path `logs/app.log`.',
        takeaway: '`head -n N` lets you inspect headers or startup entries without scrolling past the rest of a huge file.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => /^head\s+(-n\s*2|-2)\s+logs\/app\.log$/.test(c))
            ? { passed: true, feedback: 'Clean preview of the first 2 startup lines!' }
            : { passed: false, feedback: 'Run: head -n 2 logs/app.log' },
      },
      {
        id: 'term-read-files-p2',
        title: 'Isolate one exact line with head | tail',
        difficulty: 'Deep dive',
        prompt:
          'Grab **only line 4** of `logs/app.log` (the Redis error) by piping `head` into `tail`: `head -n 4 logs/app.log | tail -n 1`.',
        quickCommands: ['head -n 4 logs/app.log | tail -n 1'],
        hint: 'Take the first 4 lines with `head -n 4`, then pipe (`|`) into `tail -n 1`.',
        takeaway: 'Chaining `head -n K | tail -n 1` pulls out the exact K-th line of any text file in seconds.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          s.history.some(
            (h) =>
              !h.isError &&
              h.command.includes('head') &&
              h.command.includes('|') &&
              h.command.includes('tail') &&
              h.output.includes('Failed to connect to Redis cache')
          )
            ? { passed: true, feedback: 'Nailed it! You isolated line 4 directly with head | tail.' }
            : { passed: false, feedback: 'Run: head -n 4 logs/app.log | tail -n 1' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      return s;
    },
    check: (s) =>
      ranCommand(s, (c) => c.startsWith('tail') && c.includes('app.log'))
        ? { passed: true, feedback: 'Clean peek at the most recent log lines!' }
        : { passed: false, feedback: 'Run: tail -n 3 logs/app.log' },
  },
  {
    id: 'term-mkdir-touch',
    number: 5,
    module: '2. Files & Folders',
    title: 'Create Folders & Files (mkdir & touch)',
    summary: 'Build new directories and empty files directly from the shell.',
    prompt:
      'Create a new folder named `docs` (`mkdir docs`) and then create an empty file `docs/guide.md` inside it (`touch docs/guide.md`). Watch both appear in the file tree!',
    syntaxBlocks: [
      {
        heading: 'Creating folders and files',
        description: 'mkdir makes a new directory. touch creates an empty file if it does not exist.',
        label: 'Creation syntax',
        code: `mkdir folder_name\ntouch folder_name/file.md`,
      },
    ],
    context: {
      background:
        'Instead of right-clicking "New Folder" and "New File" over and over, **`mkdir`** (*make directory*) creates folders and **`touch`** creates empty placeholder files directly from the command line. It is the fastest way to scaffold a new project layout, docs folder, or config file.',
      syntaxBreakdown: [
        { token: 'mkdir', meaning: 'Creates a new directory with the given name (or path).' },
        { token: 'mkdir -p', meaning: 'On real Linux systems, `-p` creates missing parent folders too (e.g., `mkdir -p a/b/c`).' },
        { token: 'touch', meaning: 'Creates an empty file if missing, or updates its timestamp if it already exists.' },
      ],
      whenToUse: [
        'Setting up project directories like `src/`, `docs/`, or `logs/` when starting a repo or deploy script.',
        'Creating empty config or placeholder files (`.env`, `README.md`, `.gitkeep`) before editing them.',
        'Quickly checking write permissions in a folder — if `touch test` fails, you lack write access.',
      ],
      whyThisWay:
        'Separating directory creation (`mkdir`) from file creation (`touch`) matches how Unix filesystems treat folders as distinct special nodes that hold links to files. Fun fact: `touch` was originally built to bump a file\'s "last modified" timestamp, and creating a missing empty file turned out to be its most popular everyday job.',
      compareNote: {
        label: '`touch` vs. opening an editor',
        code: 'touch docs/guide.md   # creates an empty 0-byte file immediately\n# vs. opening VS Code/vim just to save an empty file',
        text: '`touch` never overwrites an existing file\'s contents — it is safe to run even if the file is already there.',
      },
    },
    quickCommands: ['mkdir docs', 'touch docs/guide.md'],
    hints: ['First run `mkdir docs`, then run `touch docs/guide.md`.'],
    whyItWorks:
      'Shell commands let you scaffold entire folder structures cleanly in seconds.',
    practice: [
      {
        id: 'term-mkdir-touch-p1',
        title: 'Create nested folders in one step (mkdir -p)',
        difficulty: 'Warm-up',
        prompt:
          'Create the nested path `config/env` in **one command** using `mkdir -p config/env`, then add an empty `config/env/local.env` file.',
        quickCommands: ['mkdir -p config/env', 'touch config/env/local.env'],
        hint: 'Add `-p` to `mkdir` so it creates missing parent folders automatically.',
        takeaway: '`mkdir -p` safely creates an entire chain of nested directories in a single call.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => c.startsWith('mkdir') && c.includes('-p')) &&
          Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/config/env/local.env'))
            ? { passed: true, feedback: 'Created config/env/ and local.env in two crisp commands!' }
            : { passed: false, feedback: 'Run mkdir -p config/env and then touch config/env/local.env.' },
      },
      {
        id: 'term-mkdir-touch-p2',
        title: 'Scaffold a tests directory and inspect with tree',
        difficulty: 'Practice',
        prompt:
          'Create a `tests` folder and an empty `tests/orders.test.js` file, then run `tree` to verify the full project layout.',
        quickCommands: ['mkdir tests', 'touch tests/orders.test.js', 'tree'],
        hint: 'Run `mkdir tests`, `touch tests/orders.test.js`, and finish with `tree`.',
        takeaway: 'Running `tree` after scaffolding confirms every new directory and placeholder file landed in the right spot.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/tests/orders.test.js')) &&
          ranCommand(s, (c) => c.startsWith('tree'))
            ? { passed: true, feedback: 'tests/orders.test.js is in place and verified in the directory tree!' }
            : { passed: false, feedback: 'Create tests/orders.test.js and run tree.' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      return s;
    },
    check: (s) =>
      getNodeAt(s.root, '/home/learner/projects/shoppulse/docs/guide.md')
        ? { passed: true, feedback: 'docs/guide.md created and visible right in the tree!' }
        : { passed: false, feedback: 'Run mkdir docs and then touch docs/guide.md.' },
  },
  {
    id: 'term-cp-mv',
    number: 6,
    module: '2. Files & Folders',
    title: 'Copy & Rename Files (cp & mv)',
    summary: 'Duplicate files safely or move/rename them in one step.',
    prompt:
      'Copy `notes.txt` to `backup.txt` (`cp notes.txt backup.txt`), then rename `backup.txt` to `notes-old.txt` using `mv`.',
    syntaxBlocks: [
      {
        heading: 'Copying and moving/renaming',
        description: 'cp duplicates a file. mv moves a file — and renaming is simply moving to a new name!',
        label: 'cp and mv syntax',
        code: `cp source.txt copy.txt\nmv old_name.txt new_name.txt`,
      },
    ],
    context: {
      background:
        '**`cp`** (*copy*) duplicates a file so you keep the original safe, while **`mv`** (*move*) relocates a file to a new path or name. Before editing a risky production config, experienced engineers almost always make a backup copy with `cp` first.',
      syntaxBreakdown: [
        { token: 'cp src dst', meaning: 'Creates an independent copy of `src` at `dst`, leaving `src` untouched.' },
        { token: 'mv src dst', meaning: 'Moves `src` to `dst` — if both are in the same folder, it renames the file.' },
        { token: '-r', meaning: 'Recursive flag (for real `cp -r` when copying entire folders and everything inside them).' },
      ],
      whenToUse: [
        'Making a quick backup before editing configs: `cp nginx.conf nginx.conf.bak`.',
        'Duplicating a starter template like `cp .env.example .env` when setting up a new app.',
        'Renaming files or reorganizing folders into cleaner structures with `mv`.',
      ],
      whyThisWay:
        'In Unix, a file\'s name is just a directory entry pointing to its underlying data on disk (an *inode*). Moving a file to a new name in the same folder only updates that label — it does not copy a single byte — which is why renaming and moving share the single `mv` command and finish instantaneously even for huge files.',
      compareNote: {
        label: 'Watch out for silent overwrites',
        code: 'cp a.txt b.txt   # overwrites b.txt if it already exists!\nmv a.txt b.txt   # replaces b.txt if it already exists!',
        text: 'By default, neither `cp` nor `mv` asks for confirmation before overwriting an existing destination file. Double-check destination names before running.',
      },
    },
    quickCommands: ['cp notes.txt backup.txt', 'mv backup.txt notes-old.txt'],
    hints: ['Run `cp notes.txt backup.txt`, then `mv backup.txt notes-old.txt`.'],
    whyItWorks:
      'Linux has no separate `rename` command for everyday use — `mv` handles both moving and renaming.',
    practice: [
      {
        id: 'term-cp-mv-p1',
        title: 'Back up a dotfile before editing',
        difficulty: 'Warm-up',
        prompt:
          'Create a safety backup of `.env` named `.env.bak` using `cp .env .env.bak`, then run `ls -la` to confirm both exist.',
        quickCommands: ['cp .env .env.bak', 'ls -la'],
        hint: 'Copy `.env` to `.env.bak` with `cp`, then list hidden files with `ls -la`.',
        takeaway: 'Making a `.bak` copy before modifying config files gives you an instant rollback if anything breaks.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/.env')) &&
          Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/.env.bak'))
            ? { passed: true, feedback: 'Backed up .env to .env.bak while keeping the original intact!' }
            : { passed: false, feedback: 'Run cp .env .env.bak and check with ls -la.' },
      },
      {
        id: 'term-cp-mv-p2',
        title: 'Move a file into another directory',
        difficulty: 'Practice',
        prompt:
          'Create an `archive` folder (`mkdir archive`), then **move** `logs/access.log` inside it using `mv logs/access.log archive/`.',
        quickCommands: ['mkdir archive', 'mv logs/access.log archive/'],
        hint: 'When the destination is an existing folder (`archive/`), `mv` keeps the original filename inside it.',
        takeaway: 'Passing an existing directory as the destination moves a file into that folder without retyping its filename.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/archive/access.log')) &&
          !getNodeAt(s.root, '/home/learner/projects/shoppulse/logs/access.log')
            ? { passed: true, feedback: 'Cleanly moved access.log from logs/ into archive/!' }
            : { passed: false, feedback: 'Run mkdir archive and then mv logs/access.log archive/.' },
      },
    ],
    setup: () => createBaseFilesystem(),
    check: (s) =>
      Boolean(getNodeAt(s.root, '/home/learner/notes-old.txt')) &&
      Boolean(getNodeAt(s.root, '/home/learner/notes.txt'))
        ? { passed: true, feedback: 'Copied and renamed cleanly while keeping notes.txt intact!' }
        : { passed: false, feedback: 'Run cp notes.txt backup.txt then mv backup.txt notes-old.txt.' },
  },
  {
    id: 'term-rm',
    number: 7,
    module: '2. Files & Folders',
    title: 'Remove Files Safely (rm)',
    summary: 'Delete files cleanly (remember: there is no Trash bin in the terminal!).',
    prompt:
      'Delete the leftover scratch file `temp.log` using `rm temp.log`. Double-check with `ls` — deleted files disappear immediately!',
    syntaxBlocks: [
      {
        heading: 'Deleting files and folders',
        description: 'rm deletes a file permanently. Use rm -r only when you intend to remove a whole folder.',
        label: 'rm syntax',
        code: `rm file_name\nrm -r folder_name   # careful!`,
      },
    ],
    context: {
      background:
        '**`rm`** (*remove*) permanently deletes files from the filesystem — **there is no Trash bin or Recycle Bin in the terminal**. Once you press Enter, the link to the file is removed immediately, so careful habits matter more here than with almost any other command.',
      syntaxBreakdown: [
        { token: 'rm file', meaning: 'Deletes a single file immediately without sending it to Trash.' },
        { token: '-r', meaning: 'Recursive: deletes a folder and every file and subfolder inside it.' },
        { token: '-f', meaning: 'Force (on real Linux): skips warnings and prompts — combine with `-r` only with extreme care.' },
      ],
      whenToUse: [
        'Cleaning up temporary build artifacts, scratch logs, or stale backup files you no longer need.',
        'Removing old dependencies (like `node_modules`) before doing a clean reinstall.',
        'Safety habit: run `ls` first with the same filename or wildcard so you see *exactly* what will be removed.',
      ],
      whyThisWay:
        'Unix filesystems actually "unlink" a filename from its disk storage rather than moving it to a desktop Trash folder. That keeps deletion instant, works cleanly on headless servers without a GUI, and avoids filling up limited server disks with hidden deleted files.',
      compareNote: {
        label: 'Terminal `rm` vs. Finder / Explorer Trash',
        code: 'Finder Delete  →  moved to Trash (recoverable)\nrm temp.log    →  unlinked immediately (gone!)',
        text: 'Never run `rm -rf` with a variable or wildcard until you are 100% sure of your `pwd` and the exact path being expanded.',
      },
    },
    quickCommands: ['ls', 'rm temp.log'],
    hints: ['Run `rm temp.log`.'],
    whyItWorks:
      'Terminal deletes skip the Trash/Recycle Bin, which is why experienced developers always double-check filenames before hitting Enter.',
    practice: [
      {
        id: 'term-rm-p1',
        title: 'Look before you delete inside logs/',
        difficulty: 'Warm-up',
        prompt:
          'List `logs` first (`ls logs`) so you see exactly what is inside, then delete only `logs/old-debug.log` while keeping `app.log` and `access.log` safe.',
        quickCommands: ['ls logs', 'rm logs/old-debug.log'],
        hint: 'Inspect `logs` with `ls logs` first, then run `rm logs/old-debug.log`.',
        takeaway: 'Listing a directory right before `rm` builds the habit that prevents accidentally deleting live files.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          const logsDir = getNodeAt(s.root, '/home/learner/projects/shoppulse/logs');
          if (logsDir?.children) {
            logsDir.children['old-debug.log'] = {
              type: 'file',
              name: 'old-debug.log',
              permissions: 'rw-r--r--',
              content: 'stale debug trace from last month',
            };
          }
          return s;
        },
        check: (s) => {
          const lsIdx = s.history.findIndex((h) => !h.isError && h.command.trim().startsWith('ls'));
          const rmIdx = s.history.findIndex(
            (h) => !h.isError && h.command.trim().startsWith('rm') && h.command.includes('old-debug.log')
          );
          return lsIdx >= 0 &&
            rmIdx >= 0 &&
            !getNodeAt(s.root, '/home/learner/projects/shoppulse/logs/old-debug.log') &&
            Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/logs/app.log')) &&
            Boolean(getNodeAt(s.root, '/home/learner/projects/shoppulse/logs/access.log'))
            ? { passed: true, feedback: 'Careful and clean — old-debug.log is gone and both active logs are intact!' }
            : { passed: false, feedback: 'Run ls logs first, then rm logs/old-debug.log.' };
        },
      },
      {
        id: 'term-rm-p2',
        title: 'Remove a non-empty folder with rm -r',
        difficulty: 'Deep dive',
        prompt:
          'Plain `rm` refuses to delete folders. Remove the leftover `scratch` directory and everything inside it using **`rm -r scratch`**, then confirm with `ls`.',
        quickCommands: ['rm -r scratch', 'ls'],
        hint: 'Add the recursive `-r` flag: `rm -r scratch`.',
        takeaway: 'Linux requires `-r` (recursive) on `rm` as a deliberate safety guardrail before deleting directories.',
        setup: () => {
          const s = createBaseFilesystem();
          const home = getNodeAt(s.root, '/home/learner');
          if (home?.children) {
            home.children['scratch'] = {
              type: 'dir',
              name: 'scratch',
              permissions: 'rwxr-xr-x',
              children: {
                cache: {
                  type: 'dir',
                  name: 'cache',
                  permissions: 'rwxr-xr-x',
                  children: {
                    'tmp.txt': {
                      type: 'file',
                      name: 'tmp.txt',
                      permissions: 'rw-r--r--',
                      content: 'disposable cache data',
                    },
                  },
                },
              },
            };
          }
          return s;
        },
        check: (s) =>
          !getNodeAt(s.root, '/home/learner/scratch') &&
          Boolean(getNodeAt(s.root, '/home/learner/notes.txt'))
            ? { passed: true, feedback: 'Removed scratch/ recursively while leaving your other files safe!' }
            : { passed: false, feedback: 'Run: rm -r scratch' },
      },
    ],
    setup: () => createBaseFilesystem(),
    check: (s) =>
      !getNodeAt(s.root, '/home/learner/temp.log')
        ? { passed: true, feedback: 'temp.log removed cleanly from your home directory!' }
        : { passed: false, feedback: 'Run: rm temp.log' },
  },
  {
    id: 'term-redirect',
    number: 8,
    module: '2. Files & Folders',
    title: 'Write Text to Files (echo & >)',
    summary: 'Redirect command output straight into a file with > and >>.',
    prompt:
      'Write `"Hello Linux"` into a new file `hello.txt` using `echo "Hello Linux" > hello.txt`, then append a second line with `>>`!',
    syntaxBlocks: [
      {
        heading: 'Output redirection (> vs >>)',
        description: '> overwrites (or creates) a file. >> appends to the end without erasing existing lines.',
        label: 'Redirection syntax',
        code: `echo "first line" > file.txt\necho "second line" >> file.txt`,
      },
    ],
    context: {
      background:
        'By default, commands like **`echo`** print text to your screen (*stdout*). Redirection operators **`>`** and **`>>`** catch that output and write it straight into a file instead — letting you generate configs, save reports, or add lines to logs without opening an editor.',
      syntaxBreakdown: [
        { token: 'echo "..."', meaning: 'Prints the quoted text back out to standard output (`stdout`).' },
        { token: '>', meaning: 'Redirect & overwrite: creates the file if missing, or **wipes** its old contents first.' },
        { token: '>>', meaning: 'Redirect & append: keeps existing lines and adds the new output at the bottom.' },
        { token: '2>&1', meaning: 'On real Linux, merges error output (`stderr`, fd 2) into `stdout` (fd 1) so errors are saved too.' },
      ],
      whenToUse: [
        'Quickly writing a small `.env` line, marker file, or note without opening Vim or Nano.',
        'Saving the output of a long command for later review: `ls -la > listing.txt`.',
        'Appending extra entries to a file (`>>`) like adding a line to `.gitignore` or a log file.',
      ],
      whyThisWay:
        'Every Unix process gets three standard streams: **stdin** (0, input), **stdout** (1, normal output), and **stderr** (2, errors). Because commands just write to `stdout` without knowing where it goes, the shell can effortlessly point that stream at your screen, a file (`>`), or another command (`|`).',
      compareNote: {
        label: '`>` vs. `>>` (classic beginner trap)',
        code: 'echo "line 1" > notes.txt    # creates/ERASES file\necho "line 2" >> notes.txt   # keeps line 1, appends line 2',
        text: 'Accidentally typing a single `>` instead of `>>` will erase everything already in that file. Check the arrow count twice when updating real configs!',
      },
    },
    quickCommands: [
      'echo "Hello Linux" > hello.txt',
      'echo "Learning shell" >> hello.txt',
      'cat hello.txt',
    ],
    hints: ['Run `echo "Hello Linux" > hello.txt`, then check it with `cat hello.txt`.'],
    whyItWorks:
      'Almost every shell command outputs plain text so you can save it straight into files with `>` or `>>`.',
    practice: [
      {
        id: 'term-redirect-p1',
        title: 'Save filtered command output to a file',
        difficulty: 'Warm-up',
        prompt:
          'You can redirect **any** command output — not just `echo`! Save all `WARN` lines from `logs/app.log` into `warnings.log` using `grep WARN logs/app.log > warnings.log`, then read it with `cat`.',
        quickCommands: ['grep WARN logs/app.log > warnings.log', 'cat warnings.log'],
        hint: 'Place `> warnings.log` at the end of your `grep WARN logs/app.log` command.',
        takeaway: 'Redirecting real command output with `>` turns one-off inspections into shareable report files.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) => {
          const f = getNodeAt(s.root, '/home/learner/projects/shoppulse/warnings.log');
          const content = f?.content || '';
          return content.includes('Slow query detected') && content.includes('Memory usage reached 78%')
            ? { passed: true, feedback: 'Saved both WARN lines straight into warnings.log!' }
            : { passed: false, feedback: 'Run: grep WARN logs/app.log > warnings.log' };
        },
      },
      {
        id: 'term-redirect-p2',
        title: 'Expand $USER and append with >>',
        difficulty: 'Practice',
        prompt:
          'Write `"Owner: $USER"` into `report.txt` with `>` (watch `$USER` expand!), then **append** `"Status: ready"` on a second line using `>>` so nothing is overwritten.',
        quickCommands: [
          'echo "Owner: $USER" > report.txt',
          'echo "Status: ready" >> report.txt',
          'cat report.txt',
        ],
        hint: 'Use single `>` for the first line and double `>>` for the second line so you do not erase the first.',
        takeaway: 'Double quotes expand environment variables like `$USER`, and `>>` keeps existing lines intact.',
        setup: () => createBaseFilesystem(),
        check: (s) => {
          const f = getNodeAt(s.root, '/home/learner/report.txt');
          const content = f?.content || '';
          return content.includes('Owner: learner') && content.includes('Status: ready')
            ? { passed: true, feedback: 'Both lines saved cleanly with $USER expanded to learner!' }
            : { passed: false, feedback: 'Write "Owner: $USER" with > and append "Status: ready" with >> into report.txt.' };
        },
      },
    ],
    setup: () => createBaseFilesystem(),
    check: (s) => {
      const f = getNodeAt(s.root, '/home/learner/hello.txt');
      return f && (f.content || '').includes('Hello Linux')
        ? { passed: true, feedback: 'Saved right into hello.txt!' }
        : { passed: false, feedback: 'Run: echo "Hello Linux" > hello.txt' };
    },
  },
  {
    id: 'term-grep',
    number: 9,
    module: '3. Search & Pipes',
    title: 'Search Inside Logs with grep',
    summary: 'Pull out only the matching lines from a file (try -i!).',
    prompt:
      'Find every error line inside `logs/app.log` — including lowercase `error`! Run `grep -i error logs/app.log`.',
    syntaxBlocks: [
      {
        heading: 'Searching text with grep',
        description: 'grep prints only lines matching your pattern. Add -i to ignore uppercase/lowercase.',
        label: 'grep syntax',
        code: `grep -i "pattern" file.log`,
      },
    ],
    context: {
      background:
        'When a log file has thousands of lines of normal traffic, scrolling through it by eye is hopeless. **`grep`** scans files (or piped text) line by line and prints **only** the lines matching your search pattern — turning a needle-in-a-haystack debugging session into a one-second command.',
      syntaxBreakdown: [
        { token: 'grep', meaning: 'Searches input line by line and outputs every line that contains a match.' },
        { token: '-i', meaning: 'Case-insensitive: matches `error`, `ERROR`, and `Error` equally.' },
        { token: '"pattern"', meaning: 'The word, phrase, or regex you are searching for (quote patterns with spaces).' },
      ],
      whenToUse: [
        'Hunting for `ERROR`, `timeout`, or a specific request ID inside server logs.',
        'Searching across codebases for where a function name or config key appears (with `grep -rn` on real servers).',
        'Filtering noisy command output down to just the lines you care about.',
      ],
      whyThisWay:
        'Unix treats text files as collections of independent lines, and `grep` focuses on doing one job brilliantly: line filtering. Because matching is case-sensitive by default (matching how Linux treats filenames and code), flags like `-i` let you widen the match explicitly when log casing is inconsistent.',
      compareNote: {
        label: '`grep` vs. Ctrl+F / GUI search',
        code: 'grep -i error logs/app.log   # works on 10GB files over SSH',
        text: 'Editor search (Ctrl+F) has to load the file into a window and works one file at a time; `grep` streams gigabyte logs directly on remote servers and feeds matches into other tools.',
      },
    },
    quickCommands: ['grep ERROR logs/app.log', 'grep -i error logs/app.log'],
    hints: ['Compare `grep ERROR logs/app.log` (3 hits) vs `grep -i error logs/app.log` (4 hits)!'],
    whyItWorks:
      'Log files mix casing (`ERROR` vs `error`). Adding `-i` ensures you never miss a real failure.',
    practice: [
      {
        id: 'term-grep-p1',
        title: 'Show line numbers (-n) and match counts (-c)',
        difficulty: 'Warm-up',
        prompt:
          'Run `grep -in error logs/app.log` to print each error with its **line number**, then run `grep -ic error logs/app.log` to print **only the count**.',
        quickCommands: ['grep -in error logs/app.log', 'grep -ic error logs/app.log'],
        hint: 'Combine `-i` with `-n` (line numbers) and then `-i` with `-c` (count only).',
        takeaway: 'Adding `-n` pinpoints exact lines for debugging, while `-c` summarizes match totals instantly.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(
            s,
            (c) => /^grep\b/.test(c) && /-[a-z]*i/i.test(c) && /-[a-z]*n/i.test(c) && c.includes('app.log')
          ) &&
          ranCommand(
            s,
            (c) => /^grep\b/.test(c) && /-[a-z]*i/i.test(c) && /-[a-z]*c/i.test(c) && c.includes('app.log')
          )
            ? { passed: true, feedback: 'Great! You saw both exact line numbers and the total count (4).' }
            : { passed: false, feedback: 'Run both grep -in error logs/app.log and grep -ic error logs/app.log.' },
      },
      {
        id: 'term-grep-p2',
        title: 'Hide noisy lines with invert match (-v)',
        difficulty: 'Practice',
        prompt:
          'Strip out routine `INFO` lines so only warnings and errors remain! Run `grep -v INFO logs/app.log`.',
        quickCommands: ['grep -v INFO logs/app.log'],
        hint: 'The `-v` flag inverts `grep` so it prints lines that do **not** match the pattern.',
        takeaway: '`grep -v` filters out chatty normal traffic so real anomalies jump straight off the screen.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(
            s,
            (c) => /^grep\b/.test(c) && /-[a-z]*v/i.test(c) && /info/i.test(c) && c.includes('app.log')
          )
            ? { passed: true, feedback: 'Clean! Only the 6 WARN and ERROR lines are left.' }
            : { passed: false, feedback: 'Run: grep -v INFO logs/app.log' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      return s;
    },
    check: (s) =>
      ranCommand(s, (c) => c.startsWith('grep') && c.includes('-i') && c.includes('app.log'))
        ? { passed: true, feedback: 'Found all 4 error lines (including the lowercase one)!' }
        : { passed: false, feedback: 'Run: grep -i error logs/app.log' },
  },
  {
    id: 'term-pipes',
    number: 10,
    module: '3. Search & Pipes',
    title: 'Chain Commands with Pipes (|)',
    summary: 'Feed one command\'s output straight into the next command.',
    prompt:
      'Run `cat logs/app.log | grep -i error | wc -l` to count all errors in one line — and watch the **Pipe Flow** visualizer break down every single stage!',
    syntaxBlocks: [
      {
        heading: 'Chaining commands with |',
        description: 'The pipe operator | sends the text output on the left into the input of the command on the right.',
        label: 'Pipe pipeline syntax',
        code: `cat logs/app.log | grep -i error | wc -l`,
      },
    ],
    context: {
      background:
        'The pipe operator (**`|`**) connects commands together like an assembly line: whatever text the left command prints to `stdout` becomes the direct input (`stdin`) of the right command. Instead of saving temporary files between steps, you can read, filter, and count data in a single readable line.',
      syntaxBreakdown: [
        { token: '|', meaning: 'Pipe: streams text output from the left command straight into the right command.' },
        { token: 'grep -i error', meaning: 'Middle stage: keeps only lines containing `error` (ignoring case).' },
        { token: 'wc -l', meaning: 'Word count with `-l` (lines): prints the total number of lines it received.' },
      ],
      whenToUse: [
        'Counting errors, requests, or matching files: `... | grep "500" | wc -l`.',
        'Narrowing long output from `ls`, `ps`, or `git log` so you only see the exact item you need.',
        'Building quick one-liner data checks on production servers without writing a separate script.',
      ],
      whyThisWay:
        'This is the heart of the **Unix philosophy**: write small programs that do one thing well, and make them speak plain text so they can snap together with `|`. Instead of building one bloated command for every question, you combine simple tools like LEGO bricks to answer almost anything.',
      compareNote: {
        label: 'Pipe (`|`) vs. Redirect (`>`)',
        code: 'cmd1 | cmd2     # send output to ANOTHER COMMAND\ncmd1 > file.txt # send output to A FILE on disk',
        text: 'Use `|` when chaining work to another tool; use `>` or `>>` when you want to save the final result to a file.',
      },
    },
    quickCommands: ['cat logs/app.log | grep -i error | wc -l'],
    hints: ['Click the quick command or type `cat logs/app.log | grep -i error | wc -l`.'],
    whyItWorks:
      'Small focused tools (`cat`, `grep`, `wc`) become unstoppable when you snap them together with pipes.',
    practice: [
      {
        id: 'term-pipes-p1',
        title: 'Filter out INFO and reverse-sort logs',
        difficulty: 'Practice',
        prompt:
          'Chain two commands to drop routine `INFO` lines and sort the remaining entries **newest-first**: `grep -v INFO logs/app.log | sort -r`.',
        quickCommands: ['grep -v INFO logs/app.log | sort -r'],
        hint: 'Pipe the output of `grep -v INFO logs/app.log` straight into `sort -r`.',
        takeaway: 'Piping into `sort -r` flips timestamped logs so the latest warnings and errors appear at the top.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => c.includes('|') && c.includes('grep') && c.includes('sort'))
            ? { passed: true, feedback: 'Smooth 2-stage pipeline — newest warnings and errors right at the top!' }
            : { passed: false, feedback: 'Run: grep -v INFO logs/app.log | sort -r' },
      },
      {
        id: 'term-pipes-p2',
        title: 'Deduplicate entries with sort | uniq',
        difficulty: 'Deep dive',
        prompt:
          '`uniq` only removes **adjacent** duplicates — so you must `sort` first! Run `cat logs/status.txt | sort | uniq` to see unique HTTP codes, then pipe to `wc -l` to count them.',
        quickCommands: [
          'cat logs/status.txt | sort | uniq',
          'cat logs/status.txt | sort | uniq | wc -l',
        ],
        hint: 'Place `sort` immediately before `uniq` so matching status codes sit next to each other.',
        takeaway: 'Because `uniq` compares neighboring lines, `sort | uniq` is one of the most iconic idioms in Linux.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          const logsDir = getNodeAt(s.root, '/home/learner/projects/shoppulse/logs');
          if (logsDir?.children) {
            logsDir.children['status.txt'] = {
              type: 'file',
              name: 'status.txt',
              permissions: 'rw-r--r--',
              content: ['200', '404', '200', '500', '404', '200', '200', '500'].join('\n'),
            };
          }
          return s;
        },
        check: (s) =>
          ranCommand(
            s,
            (c) => c.includes('status.txt') && c.includes('sort') && c.includes('uniq') && c.includes('|')
          )
            ? { passed: true, feedback: '8 raw status lines collapsed cleanly into 3 unique codes (200, 404, 500)!' }
            : { passed: false, feedback: 'Run: cat logs/status.txt | sort | uniq' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      return s;
    },
    check: (s) =>
      ranCommand(s, (c) => c.includes('|') && c.includes('grep') && c.includes('wc'))
        ? { passed: true, feedback: 'Look at that 3-stage pipeline: 11 lines → 4 matches → count 4!' }
        : { passed: false, feedback: 'Run: cat logs/app.log | grep -i error | wc -l' },
  },
  {
    id: 'term-find',
    number: 11,
    module: '3. Search & Pipes',
    title: 'Find Files Across Subfolders (find)',
    summary: 'Search recursively for files matching a pattern like *.log.',
    prompt:
      'Find every `.log` file inside the current project by running `find . -name "*.log"`. Watch the matching files light up in the tree!',
    syntaxBlocks: [
      {
        heading: 'Finding files by name',
        description: 'find walks every subfolder below your starting directory and matches filenames with wildcards.',
        label: 'find syntax',
        code: `find . -name "*.log"`,
      },
    ],
    context: {
      background:
        'When a project has dozens of nested folders, `ls` only shows the top layer. **`find`** recursively walks every subfolder starting from the path you give it and prints every file or directory that matches your rule (like ending in `.log` or `.js`).',
      syntaxBreakdown: [
        { token: '.', meaning: 'Starting folder — a single dot means "right here" (your current directory).' },
        { token: '-name', meaning: 'Filter condition: match against the file\'s name (case-sensitive).' },
        { token: '"*.log"', meaning: 'Wildcard (`*` = any characters). Quotes stop the shell from expanding `*` too early.' },
      ],
      whenToUse: [
        'Locating config or log files buried deep in an unfamiliar repo or server (`/var/log`).',
        'Listing every file of a certain type (`*.js`, `*.sql`, `*.env*`) across an entire directory tree.',
        'Cleaning up or auditing files by name, type (`-type f`), or age on real Linux servers.',
      ],
      whyThisWay:
        'Unlike `grep` (which searches *inside* file contents), `find` walks the filesystem tree itself looking at file *names and metadata*. Always quote patterns like `"*.log"` so `find` handles the wildcard in every subfolder instead of your shell expanding it only against the current folder.',
      compareNote: {
        label: '`find` vs. `grep`',
        code: 'find . -name "*.log"       # searches FILE NAMES\ngrep -i error logs/app.log # searches TEXT INSIDE files',
        text: 'If you know what the file is called, reach for `find`. If you know what words are written inside it, reach for `grep`.',
      },
    },
    quickCommands: ['find . -name "*.log"', 'find . -name "*.js"'],
    hints: ['Run `find . -name "*.log"`.'],
    whyItWorks:
      'Unlike `ls`, `find` searches deeply across nested subfolders automatically.',
    practice: [
      {
        id: 'term-find-p1',
        title: 'Target a specific subfolder with find',
        difficulty: 'Warm-up',
        prompt:
          'Instead of scanning the whole project, search only inside `src` for JavaScript files using `find src -name "*.js"`.',
        quickCommands: ['find src -name "*.js"'],
        hint: 'Replace `.` with `src` as the starting directory and quote `"*.js"`.',
        takeaway: 'Scoping `find` to a specific subfolder keeps searches fast and noise-free on large repos.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          return s;
        },
        check: (s) =>
          ranCommand(s, (c) => c.startsWith('find') && c.includes('src') && c.includes('*.js'))
            ? { passed: true, feedback: 'Found server.js and routes.js inside src/!' }
            : { passed: false, feedback: 'Run: find src -name "*.js"' },
      },
      {
        id: 'term-find-p2',
        title: 'Count all .log files with find | wc -l',
        difficulty: 'Practice',
        prompt:
          'Starting from `/home/learner`, locate every `.log` file across all nested folders and pipe into `wc -l` to count them: `find . -name "*.log" | wc -l`.',
        quickCommands: ['find . -name "*.log" | wc -l'],
        hint: 'Combine `find . -name "*.log"` with `| wc -l` to turn paths into a single count.',
        takeaway: 'Piping `find` into `wc -l` answers "how many matching files exist?" across an entire directory tree.',
        setup: () => createBaseFilesystem(),
        check: (s) =>
          ranCommand(
            s,
            (c) => c.startsWith('find') && c.includes('*.log') && c.includes('|') && c.includes('wc')
          )
            ? { passed: true, feedback: 'Counted all 3 .log files across /home/learner in one command!' }
            : { passed: false, feedback: 'Run: find . -name "*.log" | wc -l' },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      return s;
    },
    check: (s) =>
      ranCommand(s, (c) => c.startsWith('find') && c.includes('*.log'))
        ? { passed: true, feedback: 'Located app.log and access.log deep inside logs/!' }
        : { passed: false, feedback: 'Run: find . -name "*.log"' },
  },
  {
    id: 'term-chmod',
    number: 12,
    module: '4. Permissions & Env',
    title: 'Make a Script Executable (chmod +x)',
    summary: 'Give deploy.sh execute permission and watch permissions update live.',
    prompt:
      'Right now `deploy.sh` is `rw-r--r--` (read/write only — cannot be run as a program!). Run `chmod +x deploy.sh` and watch its permission badge flip to `rwxr-xr-x`!',
    syntaxBlocks: [
      {
        heading: 'Changing file permissions',
        description: 'r = read, w = write, x = execute. chmod +x allows a script to run directly.',
        label: 'chmod syntax',
        code: `chmod +x script.sh\n# or numeric octal:\nchmod 755 script.sh`,
      },
    ],
    context: {
      background:
        'Every file on Linux carries a permission stamp controlling who can **read**, **write**, or **execute** it. Freshly created or downloaded shell scripts usually lack execute permission for safety — **`chmod +x`** (*change mode*) grants permission to run the file as a program.',
      syntaxBreakdown: [
        { token: 'chmod', meaning: 'Changes the access mode (read/write/execute permissions) on a file or folder.' },
        { token: '+x', meaning: 'Adds (`+`) execute (`x`) permission so the file can be run directly.' },
        { token: 'rwx', meaning: 'Three groups in order: Owner, Group, Others — e.g., `rwxr-xr-x` (`755`).' },
        { token: '755', meaning: 'Octal shorthand: `r=4`, `w=2`, `x=1`, so `7=rwx` (owner) and `5=r-x` (group/others).' },
      ],
      whenToUse: [
        'Fixing "Permission denied" when running a deploy or helper script like `./deploy.sh`.',
        'Locking down sensitive secrets like `.env` or SSH keys (`chmod 600 ~/.ssh/id_rsa` so only you can read them).',
        'Setting safe executable defaults (`755`) for scripts and `644` for normal text/config files.',
      ],
      whyThisWay:
        'Linux was built from day one as a multi-user operating system where servers run many services and accounts at once. Representing permissions as a compact `rwx` bitmask for Owner / Group / Others stops accidental edits and prevents untrusted downloaded files from running until you explicitly allow it.',
      compareNote: {
        label: 'Symbolic vs. octal `chmod`',
        code: 'chmod +x deploy.sh    # easy to read: "add execute"\nchmod 755 deploy.sh   # exact: owner=rwx, group=r-x, others=r-x',
        text: 'Both work identically when adding execute rights to a `644` file. Use `+x` when turning on execution quickly, and numeric modes when you want to set every permission explicitly.',
      },
    },
    quickCommands: ['ls -la', 'chmod +x deploy.sh', 'ls -la'],
    hints: ['Run `chmod +x deploy.sh` and watch the permission label change right in the file tree!'],
    whyItWorks:
      'Linux protects systems by ensuring newly downloaded or created scripts are not executable until you explicitly grant `x`.',
    practice: [
      {
        id: 'term-chmod-p1',
        title: 'Lock down secrets with chmod 600',
        difficulty: 'Warm-up',
        prompt:
          '`.env` is currently readable by everyone (`rw-r--r--`). Restrict it so **only the owner** can read and write it using `chmod 600 .env`, then verify with `ls -la`.',
        quickCommands: ['chmod 600 .env', 'ls -la'],
        hint: 'Mode `600` sets owner to read/write (`rw-`) and everyone else to none (`---`).',
        takeaway: 'Use `chmod 600` on sensitive files like `.env` and SSH private keys so other users cannot read your secrets.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          s.showHiddenInTree = true;
          return s;
        },
        check: (s) => {
          const f = getNodeAt(s.root, '/home/learner/projects/shoppulse/.env');
          return f && f.permissions === 'rw-------'
            ? { passed: true, feedback: 'Locked down! .env is now rw------- (owner read/write only).' }
            : { passed: false, feedback: 'Run: chmod 600 .env' };
        },
      },
      {
        id: 'term-chmod-p2',
        title: 'Toggle execute with octal 755 and -x',
        difficulty: 'Practice',
        prompt:
          'First grant execute rights to `deploy.sh` using octal notation (`chmod 755 deploy.sh`), then revoke execute permission with `chmod -x deploy.sh` so it returns to `rw-r--r--`.',
        quickCommands: ['chmod 755 deploy.sh', 'chmod -x deploy.sh', 'ls -la'],
        hint: 'Run `chmod 755 deploy.sh` first, then `chmod -x deploy.sh`.',
        takeaway: 'You can add or revoke execute bits with symbolic (`+x` / `-x`) or exact numeric (`755` / `644`) modes.',
        setup: () => {
          const s = createBaseFilesystem();
          s.cwd = '/home/learner/projects/shoppulse';
          s.showHiddenInTree = true;
          return s;
        },
        check: (s) => {
          const f = getNodeAt(s.root, '/home/learner/projects/shoppulse/deploy.sh');
          return ranCommand(s, (c) => c === 'chmod 755 deploy.sh') &&
            ranCommand(s, (c) => c === 'chmod -x deploy.sh') &&
            Boolean(f && f.permissions === 'rw-r--r--')
            ? { passed: true, feedback: 'Flipped deploy.sh to rwxr-xr-x with 755 and safely back to rw-r--r-- with -x!' }
            : { passed: false, feedback: 'Run chmod 755 deploy.sh and then chmod -x deploy.sh.' };
        },
      },
    ],
    setup: () => {
      const s = createBaseFilesystem();
      s.cwd = '/home/learner/projects/shoppulse';
      s.showHiddenInTree = true;
      return s;
    },
    check: (s) => {
      const f = getNodeAt(s.root, '/home/learner/projects/shoppulse/deploy.sh');
      return f && f.permissions.includes('x')
        ? { passed: true, feedback: 'deploy.sh is now executable (rwxr-xr-x)!' }
        : { passed: false, feedback: 'Run: chmod +x deploy.sh' };
    },
  },
];
