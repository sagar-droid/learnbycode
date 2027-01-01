import { LessonContext, SyntaxBlock } from '../../types';
import {
  TerminalState,
  createBaseFilesystem,
  getNodeAt,
} from './terminalEngine';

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
