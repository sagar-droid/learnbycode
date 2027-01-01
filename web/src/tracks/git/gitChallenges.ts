import { LessonContext, SyntaxBlock } from '../../types';
import {
  GitState,
  createBaseRepo,
  getCommitById,
  getCurrentBranchName,
  getHeadCommitId,
  isAncestor,
} from './gitEngine';

export interface GitPracticeDrill {
  id: string;
  title: string;
  difficulty: 'Warm-up' | 'Practice' | 'Deep dive';
  prompt: string;
  quickCommands: string[];
  hint: string;
  takeaway: string;
  setup: () => GitState;
  check: (state: GitState) => { passed: boolean; feedback: string };
}

export interface GitLesson {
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
  practice?: GitPracticeDrill[];
  setup: () => GitState;
  check: (state: GitState) => { passed: boolean; feedback: string };
}

export const gitLessons: GitLesson[] = [
  {
    id: 'git-first-commit',
    number: 1,
    module: '1. Basics & Snapshots',
    title: 'Your First Commit (Stage → Save)',
    summary: 'Move a modified file through Working Tree → Staging → Repository.',
    prompt:
      'You modified `index.html` in your working tree. Stage it with `git add .` and save a permanent snapshot with `git commit -m "Update title"`. Watch the file travel across the three zones!',
    syntaxBlocks: [
      {
        heading: 'Staging and committing',
        description: 'Git saves snapshots in two deliberate steps: stage what belongs together, then commit.',
        label: 'Add & commit syntax',
        code: `git add .\ngit commit -m "short message"`,
      },
    ],
    context: {
      background:
        'Git tracks your project across three zones: the **Working Tree** (files you edit), the **Staging Area** (changes queued for the next save), and the **Repository** (permanent history). Splitting save into two steps stops half-finished edits or stray debug files from leaking into your history.',
      syntaxBreakdown: [
        { token: 'git add', meaning: 'Moves edits from your Working Tree into the Staging Area.' },
        { token: '.', meaning: 'Targets every changed file in the current folder (or pass a filename like index.html).' },
        { token: 'git commit', meaning: 'Saves everything currently in the Staging Area as a permanent snapshot.' },
        { token: '-m "msg"', meaning: 'Attaches a short commit message inline instead of opening a text editor.' },
      ],
      whenToUse: [
        'Whenever you finish a small, logical piece of work worth saving as a checkpoint.',
        'Stage individual files when you edited multiple unrelated things at once.',
        'Avoid `git add .` blindly if you have debug logs, secrets, or unfinished experiments sitting in your folder.',
      ],
      whyThisWay:
        'Every commit stores an immutable snapshot of the staged files along with the author, message, and parent commit hash — all fingerprinted by a unique SHA-1 hash. Because the **Staging Index** sits between your editor and history, you stay in full control of what enters each snapshot.',
      compareNote: {
        label: 'git add . vs git add <file>',
        code: 'git add index.html   # stage just one file\ngit add .            # stage all changes here',
        text: 'Use `git add .` when every edit belongs together. Pass explicit filenames when you want to split unrelated changes into separate, clearer commits.',
      },
    },
    quickCommands: ['git status', 'git add .', 'git commit -m "Update title"'],
    hints: [
      'First run `git add .` to move `index.html` into the Staging Area.',
      'Then run `git commit -m "Update title"`.',
    ],
    whyItWorks:
      'The Staging Area lets you group only the changes that belong together into one clean commit snapshot.',
    practice: [
      {
        id: 'git-first-commit-p1',
        title: 'Stage Only One File (Skip Debug Log)',
        difficulty: 'Warm-up',
        prompt:
          'Both `index.html` (modified) and `debug.log` (untracked) are in your working tree. Stage **only** `index.html` so `debug.log` stays untracked, then commit with `git commit -m "Fix header"`.',
        quickCommands: ['git add index.html', 'git commit -m "Fix header"'],
        hint: 'Pass the filename directly (`git add index.html`) instead of `git add .`.',
        takeaway: 'Explicitly staging filenames keeps stray logs or scratch files out of your commit history.',
        setup: () =>
          createBaseRepo((s) => {
            s.workingFiles[0].status = 'modified';
            s.workingFiles.push({ name: 'debug.log', content: 'DEBUG trace', status: 'untracked' });
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'index.html is modified and debug.log is untracked. Commit only index.html!',
              highlightCommitIds: ['b2c3d4e'],
            };
            return s;
          }),
        check: (s) => {
          const html = s.workingFiles.find((f) => f.name === 'index.html');
          const log = s.workingFiles.find((f) => f.name === 'debug.log');
          if (log && log.status !== 'untracked') {
            return { passed: false, feedback: 'Oops — debug.log got staged or committed! Reset and add only index.html.' };
          }
          if (s.commits.length >= 3 && html?.status === 'committed') {
            return { passed: true, feedback: 'Clean commit! index.html is saved while debug.log stayed untracked.' };
          }
          return { passed: false, feedback: 'Run: git add index.html, then git commit -m "Fix header".' };
        },
      },
      {
        id: 'git-first-commit-p2',
        title: 'Split Edits Into Two Atomic Commits',
        difficulty: 'Practice',
        prompt:
          'You made unrelated edits to `app.js` and `style.css`. Save them as **two separate commits**: first stage and commit `app.js`, then stage and commit `style.css`.',
        quickCommands: [
          'git add app.js',
          'git commit -m "Update app logic"',
          'git add style.css',
          'git commit -m "Refine layout styles"',
        ],
        hint: 'Stage `app.js` and commit it first, then repeat for `style.css`.',
        takeaway: 'Splitting unrelated changes into separate atomic commits makes history easier to read and revert.',
        setup: () =>
          createBaseRepo((s) => {
            s.workingFiles[1].status = 'modified';
            s.workingFiles.push({ name: 'app.js', content: 'console.log("hi")', status: 'modified' });
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'app.js and style.css are both modified. Save them as 2 separate commits!',
              highlightCommitIds: ['b2c3d4e'],
            };
            return s;
          }),
        check: (s) => {
          const clean =
            s.stagedFiles.length === 0 &&
            s.workingFiles.every((f) => f.status === 'committed');
          if (s.commits.length >= 4 && clean) {
            return { passed: true, feedback: 'Two crisp commits created — one for logic, one for styles!' };
          }
          if (s.commits.length === 3 && clean) {
            return { passed: false, feedback: 'Both files landed in a single commit. Reset and commit app.js and style.css separately!' };
          }
          return { passed: false, feedback: 'Commit app.js first, then stage and commit style.css as a second commit.' };
        },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.workingFiles[0].status = 'modified';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'index.html is modified in your Working Tree. Stage and commit it!',
          highlightCommitIds: ['b2c3d4e'],
        };
        return s;
      }),
    check: (s) =>
      s.commits.length >= 3
        ? { passed: true, feedback: 'Saved! You created a new commit snapshot and moved main forward.' }
        : s.stagedFiles.length > 0
        ? { passed: false, feedback: 'Great — now run git commit -m "Update title" to save it!' }
        : { passed: false, feedback: 'Start by staging your edit with: git add .' },
  },
  {
    id: 'git-create-branch',
    number: 2,
    module: '1. Basics & Snapshots',
    title: 'Create a Branch Pointer',
    summary: 'See why creating a branch in Git is instant and copies zero files.',
    prompt:
      'Create a new branch named `feature` using `git branch feature`. Notice how the graph adds a new label right next to `main` on the same commit — no files are duplicated!',
    syntaxBlocks: [
      {
        heading: 'Creating a branch',
        description: 'A branch is just a lightweight movable pointer to a single commit.',
        label: 'Branch syntax',
        code: `git branch branch_name`,
      },
    ],
    context: {
      background:
        'A Git branch is **not** a copied folder of your project — it is just a named bookmark pointing to a single commit. Creating a branch gives you a separate label you can grow forward without disturbing `main` or teammates working on other features.',
      syntaxBreakdown: [
        { token: 'git branch', meaning: 'Manages branch pointers; with no arguments, it lists all local branches.' },
        { token: 'feature', meaning: 'The name of the new branch pointer created at your current commit.' },
      ],
      whenToUse: [
        'When you want to bookmark the current commit as the starting point for a new feature or experiment.',
        'Notice this command creates the branch **without** switching you onto it — use `checkout -b` or `switch -c` to move right away.',
        'Avoid creating dozens of vague branches you forget to clean up after merging.',
      ],
      whyThisWay:
        'Internally, each branch is just a tiny file inside `.git/refs/heads/` storing a single 40-character commit hash. Because Git never duplicates your source files, creating a branch takes milliseconds even in massive repositories.',
      compareNote: {
        label: 'git branch vs git checkout -b',
        code: 'git branch feature       # create only (stay on main)\ngit checkout -b feature  # create AND switch HEAD to it',
        text: '`git branch` leaves `HEAD` where it is. If you start committing right after, your new commits will still land on `main` unless you switch first.',
      },
    },
    quickCommands: ['git branch feature', 'git branch'],
    hints: ['Type `git branch feature` (or click the quick chip below).'],
    whyItWorks:
      'Git branches cost almost zero bytes because they only store a single 40-character commit hash.',
    practice: [
      {
        id: 'git-create-branch-p1',
        title: 'Multiple Labels on One Commit',
        difficulty: 'Warm-up',
        prompt:
          'Create **two** branch pointers from `main` — `release` and `hotfix` — while keeping `HEAD` on `main`. Check the graph and `git branch` list to see all three labels sharing commit `b2c3d4e`.',
        quickCommands: ['git branch release', 'git branch hotfix', 'git branch'],
        hint: 'Run `git branch release` and `git branch hotfix` without switching off `main`.',
        takeaway: 'Any number of branch pointers can share the same commit because branches are just lightweight labels.',
        setup: () => createBaseRepo(),
        check: (s) =>
          s.branches.release === s.branches.main &&
          s.branches.hotfix === s.branches.main &&
          getCurrentBranchName(s) === 'main'
            ? { passed: true, feedback: 'main, release, and hotfix all point at b2c3d4e with HEAD still on main!' }
            : { passed: false, feedback: 'Stay on main and create both branches: git branch release && git branch hotfix.' },
      },
      {
        id: 'git-create-branch-p2',
        title: 'Branch Off an Older Commit & Clean Up',
        difficulty: 'Practice',
        prompt:
          'A stale branch `old-draft` is cluttering the repo, and `main` moved ahead to `c8d9e0f`. Delete `old-draft` (`git branch -d old-draft`), check out the older commit `b2c3d4e`, and create a `hotfix` branch right there.',
        quickCommands: ['git branch -d old-draft', 'git checkout b2c3d4e', 'git branch hotfix'],
        hint: 'Delete `old-draft` first, run `git checkout b2c3d4e`, then run `git branch hotfix`.',
        takeaway: '`git branch <name>` always attaches to `HEAD`, letting you start a branch from any earlier commit.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push({
              id: 'c8d9e0f',
              message: 'Add analytics',
              parents: ['b2c3d4e'],
              timestamp: 3,
              kind: 'normal',
              lane: 0,
            });
            s.branches.main = 'c8d9e0f';
            s.branches['old-draft'] = 'b2c3d4e';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Remove old-draft, jump to b2c3d4e, and place a hotfix branch there.',
              highlightCommitIds: ['b2c3d4e', 'c8d9e0f'],
            };
            return s;
          }),
        check: (s) =>
          !s.branches['old-draft'] && s.branches.hotfix === 'b2c3d4e'
            ? { passed: true, feedback: 'old-draft is gone and hotfix cleanly points to the older commit b2c3d4e!' }
            : s.branches['old-draft']
            ? { passed: false, feedback: 'Delete the stale branch with: git branch -d old-draft' }
            : s.branches.hotfix && s.branches.hotfix !== 'b2c3d4e'
            ? { passed: false, feedback: 'hotfix points to the wrong commit — check out b2c3d4e first before creating it.' }
            : { passed: false, feedback: 'Check out b2c3d4e and run: git branch hotfix' },
      },
    ],
    setup: () => createBaseRepo(),
    check: (s) =>
      s.branches.feature
        ? { passed: true, feedback: 'Both main and feature now point at the exact same commit!' }
        : { passed: false, feedback: 'Run: git branch feature' },
  },
  {
    id: 'git-switch-commit',
    number: 3,
    module: '1. Basics & Snapshots',
    title: 'Branch Out & Commit Safely',
    summary: 'Move HEAD to a new branch so your commits never touch main.',
    prompt:
      'You already edited `style.css` in your working tree. Create and switch to a new branch `feature` (`git checkout -b feature`), stage it (`git add .`), and commit (`git commit -m "Style update"`). Watch `feature` diverge off `main` while `main` stays untouched!',
    syntaxBlocks: [
      {
        heading: 'Create and switch in one step',
        description: 'Creates a new branch diverging from your current commit and moves HEAD onto it.',
        label: 'Checkout new branch syntax',
        code: `git checkout -b feature\n# or modern Git:\ngit switch -c feature`,
      },
    ],
    context: {
      background:
        'Creating a branch alone does not move you onto it — the special `HEAD` pointer decides which branch receives your next commit. Creating and switching to `feature` in one step protects `main` from receiving unfinished work.',
      syntaxBreakdown: [
        { token: 'git checkout', meaning: 'Classic command for switching branches (or restoring files).' },
        { token: '-b', meaning: 'Creates a brand-new branch at your current commit before switching `HEAD` to it.' },
        { token: 'git switch -c', meaning: 'Modern, clearer equivalent — `switch` only handles branches, and `-c` means create.' },
      ],
      whenToUse: [
        'At the start of every new feature, bugfix, or risky experiment so `main` stays clean and working.',
        'Even after you already edited files — uncommitted edits travel with you onto the new branch.',
        'Avoid committing work-in-progress straight onto `main` when working with a team.',
      ],
      whyThisWay:
        '`HEAD` is a pointer that normally references a **branch name** (not a raw commit hash). When you commit, Git writes the new commit pointing back to the old tip and slides only the branch `HEAD` is attached to forward — leaving `main` completely untouched.',
      compareNote: {
        label: 'checkout -b vs switch -c',
        code: 'git checkout -b feature   # works in every Git version\ngit switch -c feature     # Git 2.23+ (branches only)',
        text: 'Both do the exact same thing here. `git switch` was added later because `git checkout` did too many unrelated jobs (switching branches and discarding file edits).',
      },
    },
    quickCommands: [
      'git checkout -b feature',
      'git add .',
      'git commit -m "Style update"',
    ],
    hints: [
      'First run `git checkout -b feature` — watch the new branch curve out to the right!',
      'Then run `git add .` and `git commit -m "Style update"`.',
    ],
    whyItWorks:
      'When you commit, Git moves only the branch that `HEAD` is currently attached to — leaving `main` safe and clean.',
    practice: [
      {
        id: 'git-switch-commit-p1',
        title: 'Switch & Save With `git switch -c`',
        difficulty: 'Warm-up',
        prompt:
          'You edited `index.html` while still on `main`. Use the modern `git switch -c nav-fix` command to create and move onto `nav-fix`, then stage and commit your edit so `main` stays untouched at `b2c3d4e`.',
        quickCommands: ['git switch -c nav-fix', 'git add .', 'git commit -m "Fix nav links"'],
        hint: 'Run `git switch -c nav-fix`, then `git add .` and `git commit -m "Fix nav links"`.',
        takeaway: 'Uncommitted edits follow you onto a newly created branch, keeping `main` clean and safe.',
        setup: () =>
          createBaseRepo((s) => {
            s.workingFiles[0].status = 'modified';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'index.html is modified on main. Move to nav-fix with git switch -c and commit!',
              highlightCommitIds: ['b2c3d4e'],
            };
            return s;
          }),
        check: (s) =>
          Boolean(s.branches['nav-fix']) &&
          s.branches['nav-fix'] !== 'b2c3d4e' &&
          s.branches.main === 'b2c3d4e' &&
          getCurrentBranchName(s) === 'nav-fix' &&
          s.stagedFiles.length === 0
            ? { passed: true, feedback: 'Saved on nav-fix while main stayed untouched at b2c3d4e!' }
            : s.branches.main !== 'b2c3d4e'
            ? { passed: false, feedback: 'Oops — main moved! Reset and run git switch -c nav-fix before committing.' }
            : { passed: false, feedback: 'Run: git switch -c nav-fix, then git add . and commit.' },
      },
      {
        id: 'git-switch-commit-p2',
        title: 'Grow Two Diverging Branches',
        difficulty: 'Practice',
        prompt:
          'Create branch `docs`, add `readme.md` (`touch readme.md`), stage and commit it on `docs`. Then switch back to `main`, run `edit index.html`, stage, and commit it so both branches diverge independently!',
        quickCommands: [
          'git checkout -b docs',
          'touch readme.md',
          'git add readme.md',
          'git commit -m "Add readme"',
          'git checkout main',
          'edit index.html',
          'git add index.html',
          'git commit -m "Update hero"',
        ],
        hint: 'Commit `readme.md` on `docs`, then `git checkout main` and commit an edit to `index.html`.',
        takeaway: 'Because each commit only advances the active branch under `HEAD`, parallel branches evolve without colliding.',
        setup: () => createBaseRepo(),
        check: (s) =>
          Boolean(s.branches.docs) &&
          s.branches.docs !== 'b2c3d4e' &&
          s.branches.main !== 'b2c3d4e' &&
          !isAncestor(s, s.branches.main, s.branches.docs) &&
          !isAncestor(s, s.branches.docs, s.branches.main)
            ? { passed: true, feedback: 'Both docs and main diverged cleanly from b2c3d4e!' }
            : !s.branches.docs || s.branches.docs === 'b2c3d4e'
            ? { passed: false, feedback: 'Create docs with git checkout -b docs, add readme.md, and commit it.' }
            : { passed: false, feedback: 'Now switch back to main, run edit index.html, stage it, and commit!' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.workingFiles[1].status = 'modified';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'style.css is already modified in your Working Tree. Switch to a new branch, stage it, and commit!',
          highlightCommitIds: ['b2c3d4e'],
        };
        return s;
      }),
    check: (s) =>
      s.branches.feature &&
      s.branches.feature !== s.branches.main &&
      getCurrentBranchName(s) === 'feature'
        ? { passed: true, feedback: 'Nice! feature diverged forward while main stayed safely behind.' }
        : { passed: false, feedback: 'Switch to feature (git checkout -b feature), run git add ., and commit.' },
  },
  {
    id: 'git-merge-ff',
    number: 4,
    module: '2. Merging Strategies',
    title: 'Fast-Forward Merge',
    summary: 'Watch main slide straight ahead when history has not diverged.',
    prompt:
      'You are on `main`, and `feature` is simply 2 commits ahead of you. Run `git merge feature` and watch Git perform a **fast-forward** — sliding `main` forward with zero extra merge commit!',
    syntaxBlocks: [
      {
        heading: 'Fast-forward merge',
        description: 'When main has no new commits since branching, Git simply moves the pointer forward.',
        label: 'Merge syntax',
        code: `git merge branch_name`,
      },
    ],
    context: {
      background:
        'Merging brings another branch\'s commits into the branch you currently have checked out (`main`). When `main` has not moved since `feature` branched off, there is nothing to combine — Git simply slides the `main` pointer straight ahead to match `feature`.',
      syntaxBreakdown: [
        { token: 'git merge', meaning: 'Integrates another branch into whichever branch `HEAD` is currently on.' },
        { token: 'feature', meaning: 'The source branch whose commits you want to bring into `main`.' },
      ],
      whenToUse: [
        'When merging short-lived branches where `main` has not received other commits yet.',
        'When you prefer a straight, easy-to-scan commit history with no extra merge commits.',
        'Avoid fast-forwarding if your team uses `--no-ff` to keep feature branch boundaries visible in the log.',
      ],
      whyThisWay:
        'Git stores history as a directed acyclic graph (DAG) of commits. Because `main`\'s current commit is a direct ancestor of `feature`, moving the `main` ref forward includes every new commit cleanly with zero wasted merge node.',
      compareNote: {
        label: 'Fast-forward vs 3-way merge',
        code: 'Fast-forward: main just moves ahead (0 new commits)\n3-way merge:  creates a 2-parent merge commit',
        text: 'You run the exact same `git merge feature` command for both — Git automatically picks fast-forward when `main` has not diverged.',
      },
    },
    quickCommands: ['git merge feature'],
    hints: ['Make sure you stay on `main` and run `git merge feature`.'],
    whyItWorks:
      'Because `main` is a direct ancestor of `feature`, there is nothing to reconcile — moving the pointer keeps history completely linear.',
    practice: [
      {
        id: 'git-merge-ff-p1',
        title: 'Switch to `main` Before Merging',
        difficulty: 'Warm-up',
        prompt:
          'Watch out: `HEAD` is currently on **`feature`**, not `main`! Switch to `main` first, then run `git merge feature` so `main` fast-forwards to `d4b5c6d`.',
        quickCommands: ['git checkout main', 'git merge feature'],
        hint: 'Merging while on `feature` says "Already up to date." Switch to `main` first!',
        takeaway: '`git merge <branch>` always updates the branch currently checked out by `HEAD`.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'c3a4b5c', message: 'Add contact form', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
              { id: 'd4b5c6d', message: 'Validate phone', parents: ['c3a4b5c'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches.feature = 'd4b5c6d';
            s.head = { type: 'branch', name: 'feature' };
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'You are on feature! Switch to main first, then fast-forward merge feature.',
              highlightCommitIds: ['b2c3d4e', 'd4b5c6d'],
            };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'main' && s.branches.main === 'd4b5c6d'
            ? { passed: true, feedback: 'Switched to main and fast-forwarded straight to d4b5c6d!' }
            : getCurrentBranchName(s) !== 'main'
            ? { passed: false, feedback: 'You are still on feature! Run git checkout main first.' }
            : { passed: false, feedback: 'Now run: git merge feature' },
      },
      {
        id: 'git-merge-ff-p2',
        title: 'Fast-Forward & Delete Merged Branch',
        difficulty: 'Practice',
        prompt:
          'Branch `faq-page` is ready to ship. Fast-forward `main` with `git merge faq-page`, then remove the finished branch label with `git branch -d faq-page`.',
        quickCommands: ['git merge faq-page', 'git branch -d faq-page'],
        hint: 'Merge `faq-page` into `main` first, then run `git branch -d faq-page`.',
        takeaway: 'Deleting a branch after merging only removes the label — every commit remains safely on `main`.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'e1f2a3b', message: 'Add FAQ page', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
              { id: 'f2a3b4c', message: 'Link FAQ in footer', parents: ['e1f2a3b'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches['faq-page'] = 'f2a3b4c';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Fast-forward main with faq-page, then delete the faq-page pointer.',
              highlightCommitIds: ['b2c3d4e', 'f2a3b4c'],
            };
            return s;
          }),
        check: (s) =>
          s.branches.main === 'f2a3b4c' && !s.branches['faq-page']
            ? { passed: true, feedback: 'main fast-forwarded cleanly and faq-page is tidied up!' }
            : s.branches.main !== 'f2a3b4c'
            ? { passed: false, feedback: 'Run: git merge faq-page' }
            : { passed: false, feedback: 'Now clean up the merged pointer: git branch -d faq-page' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'c3d4e5f', message: 'Add navbar', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
          { id: 'd4e5f6a', message: 'Add search box', parents: ['c3d4e5f'], timestamp: 4, kind: 'normal', lane: 1 }
        );
        s.branches.feature = 'd4e5f6a';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'feature is 2 commits ahead of main. Try git merge feature!',
          highlightCommitIds: ['b2c3d4e', 'd4e5f6a'],
        };
        return s;
      }),
    check: (s) =>
      s.branches.main === s.branches.feature
        ? { passed: true, feedback: 'Fast-forward complete! main simply slid right up to feature.' }
        : { passed: false, feedback: 'Run: git merge feature' },
  },
  {
    id: 'git-merge-3way',
    number: 5,
    module: '2. Merging Strategies',
    title: '3-Way Merge Commit (Diverged Branches)',
    summary: 'Combine two branches that both have new commits.',
    prompt:
      'Both `main` AND `feature` moved forward separately! Run `git merge feature` from `main` to watch Git create a **merge commit with 2 parents** uniting both timelines.',
    syntaxBlocks: [
      {
        heading: '3-way merge',
        description: 'When both branches have new commits, Git creates a special merge commit linking both parents.',
        label: '3-way merge syntax',
        code: `git merge feature`,
      },
    ],
    context: {
      background:
        'When both `main` and `feature` have new commits since they split, Git cannot slide either pointer forward without dropping the other side\'s work. A **3-way merge** compares both branch tips against their shared ancestor and creates a brand-new commit uniting both timelines.',
      syntaxBreakdown: [
        { token: 'git merge', meaning: 'Combines the target branch into your currently checked-out branch (`HEAD`).' },
        { token: 'feature', meaning: 'The diverged branch to fold into `main`.' },
        { token: '3-way', meaning: 'Uses three snapshots: the common ancestor, `main`\'s tip, and `feature`\'s tip.' },
      ],
      whenToUse: [
        'Integrating two branches that progressed in parallel — especially shared branches you must not rewrite.',
        'When preserving the exact historical timeline of when work branched and rejoined matters.',
        'Double-check which branch is checked out first: run `git merge feature` *from* `main`, not the reverse.',
      ],
      whyThisWay:
        'Because commits are immutable, Git never rewrites either diverged line during a merge. Instead, it writes one new merge commit with **two parent hashes** (one pointing to old `main`, one to `feature`), keeping both paths intact in the DAG.',
      compareNote: {
        label: 'merge vs rebase',
        code: 'git merge feature   # keeps both lines, adds merge commit\ngit rebase main     # replays commits for a straight line',
        text: 'Merge is always safe on shared branches because no commit hashes change. Rebase produces a cleaner linear graph but rewrites commit hashes.',
      },
    },
    quickCommands: ['git merge feature'],
    hints: ['Run `git merge feature` while HEAD is on `main`.'],
    whyItWorks:
      'Neither branch is an ancestor of the other, so Git preserves both histories and joins them at a new 2-parent merge commit.',
    practice: [
      {
        id: 'git-merge-3way-p1',
        title: 'Pull Latest `main` Into `feature`',
        difficulty: 'Practice',
        prompt:
          'You are on **`feature`**, and `main` got an urgent login fix (`m5a6b7c`). Run `git merge main` to fold that fix into your branch while leaving `main` completely untouched.',
        quickCommands: ['git merge main'],
        hint: 'Stay on `feature` and run `git merge main`.',
        takeaway: 'Merging `main` into `feature` updates your branch safely without changing `main` or rewriting commit hashes.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'm5a6b7c', message: 'Fix login timeout', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'f5c6d7e', message: 'Build dashboard', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches.main = 'm5a6b7c';
            s.branches.feature = 'f5c6d7e';
            s.head = { type: 'branch', name: 'feature' };
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'You are on feature. Run git merge main to pull m5a6b7c into your branch!',
              highlightCommitIds: ['m5a6b7c', 'f5c6d7e'],
            };
            return s;
          }),
        check: (s) => {
          const tip = getCommitById(s, s.branches.feature);
          return tip && tip.parents.length === 2 && s.branches.main === 'm5a6b7c' && isAncestor(s, 'm5a6b7c', s.branches.feature)
            ? { passed: true, feedback: 'Merged main into feature — main stayed at m5a6b7c while feature gained the fix!' }
            : { passed: false, feedback: 'Run: git merge main while checked out on feature.' };
        },
      },
      {
        id: 'git-merge-3way-p2',
        title: 'Create Divergence, Then 3-Way Merge',
        difficulty: 'Deep dive',
        prompt:
          'Right now `main` could fast-forward to `feature`. Make `main` diverge by editing `style.css`, staging, and committing it on `main` — then run `git merge feature` to trigger a 2-parent merge commit.',
        quickCommands: [
          'edit style.css',
          'git add style.css',
          'git commit -m "Tweak button colors"',
          'git merge feature',
        ],
        hint: 'Commit an edit to `style.css` on `main` first, then run `git merge feature`.',
        takeaway: 'The moment both branches have new commits since splitting, `git merge` automatically switches from fast-forward to a 3-way merge.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push({
              id: 'f6a7b8c',
              message: 'Add dark mode toggle',
              parents: ['b2c3d4e'],
              timestamp: 3,
              kind: 'normal',
              lane: 1,
            });
            s.branches.feature = 'f6a7b8c';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Commit a change on main first so merging feature creates a 3-way merge commit!',
              highlightCommitIds: ['b2c3d4e', 'f6a7b8c'],
            };
            return s;
          }),
        check: (s) => {
          const tip = getCommitById(s, s.branches.main);
          return tip && tip.parents.length === 2 && isAncestor(s, 'f6a7b8c', s.branches.main)
            ? { passed: true, feedback: 'Your commit forced a 3-way merge — both timelines are joined by a 2-parent commit!' }
            : tip && tip.id === 'f6a7b8c'
            ? { passed: false, feedback: 'That fast-forwarded! Reset, commit an edit on main first, then merge feature.' }
            : { passed: false, feedback: 'Run: edit style.css, git add style.css, commit, then git merge feature.' };
        },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'm3a1b2c', message: 'Fix footer typo', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
          { id: 'f3d4e5f', message: 'Add pricing cards', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 }
        );
        s.branches.main = 'm3a1b2c';
        s.branches.feature = 'f3d4e5f';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'main and feature diverged! Run git merge feature to join them.',
          highlightCommitIds: ['m3a1b2c', 'f3d4e5f'],
        };
        return s;
      }),
    check: (s) => {
      const tip = getCommitById(s, s.branches.main);
      return tip && tip.parents.length === 2
        ? { passed: true, feedback: 'Look at that 2-parent merge commit joining both branch lines!' }
        : { passed: false, feedback: 'Run: git merge feature' };
    },
  },
  {
    id: 'git-merge-no-ff',
    number: 6,
    module: '2. Merging Strategies',
    title: 'No Fast-Forward (--no-ff Merge)',
    summary: 'Force a merge commit even when fast-forward is possible.',
    prompt:
      'Sometimes teams want every feature branch clearly grouped in Git history instead of flattened. Run `git merge --no-ff feature` to create an explicit merge commit and keep the branch curve visible!',
    syntaxBlocks: [
      {
        heading: 'No fast-forward (--no-ff)',
        description: 'Disables fast-forwarding so Git always records a 2-parent merge commit showing where the feature lived.',
        label: 'Explicit merge commit syntax',
        code: `git merge --no-ff feature`,
      },
    ],
    context: {
      background:
        'A normal fast-forward merge erases the visual shape of a feature branch by flattening its commits straight onto `main`. Adding `--no-ff` tells Git to **always create a merge commit** so every feature stays grouped together as one clear chapter in history.',
      syntaxBreakdown: [
        { token: 'git merge', meaning: 'Integrates `feature` into your current branch (`main`).' },
        { token: '--no-ff', meaning: 'Short for "no fast-forward" — forces a 2-parent merge commit even when linear.' },
        { token: 'feature', meaning: 'The branch being merged into `main`.' },
      ],
      whenToUse: [
        'On team repositories where each pull request should appear as a single clear merge point in `main`.',
        'When you want the option to undo an entire multi-commit feature in one clean revert later.',
        'Skip it for tiny solo commits where extra merge bubbles just add visual clutter.',
      ],
      whyThisWay:
        'The merge commit has two parents: the previous `main` commit (first parent) and the tip of `feature` (second parent). That graph structure lets tools like `git log --first-parent` display a high-level summary of merged features while keeping every individual commit reachable.',
      compareNote: {
        label: 'git merge vs git merge --no-ff',
        code: 'git merge feature          # fast-forwards if possible\ngit merge --no-ff feature  # always creates a merge commit',
        text: 'Both produce the exact same final files in your working tree — `--no-ff` only changes the commit graph shape so the feature stays visibly grouped.',
      },
    },
    quickCommands: ['git merge --no-ff feature'],
    hints: ['Include the `--no-ff` flag: `git merge --no-ff feature`.'],
    whyItWorks:
      'With `--no-ff`, rolling back an entire feature later becomes one single command because all feature commits sit cleanly under one merge commit.',
    practice: [
      {
        id: 'git-merge-no-ff-p1',
        title: 'Preserve a Single-Commit Hotfix Curve',
        difficulty: 'Warm-up',
        prompt:
          'Even a 1-commit `hotfix` disappears into a flat line on fast-forward. Merge `hotfix` with `--no-ff` to keep its bubble visible on `main`, then delete the `hotfix` branch label.',
        quickCommands: ['git merge --no-ff hotfix', 'git branch -d hotfix'],
        hint: 'Run `git merge --no-ff hotfix`, then `git branch -d hotfix`.',
        takeaway: 'Even after deleting the branch label, a `--no-ff` merge commit preserves the exact branch curve in history.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push({
              id: 'h1a2b3c',
              message: 'Fix checkout tax',
              parents: ['b2c3d4e'],
              timestamp: 3,
              kind: 'normal',
              lane: 2,
            });
            s.branches.hotfix = 'h1a2b3c';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Merge hotfix with --no-ff, then remove the hotfix branch pointer.',
              highlightCommitIds: ['b2c3d4e', 'h1a2b3c'],
            };
            return s;
          }),
        check: (s) => {
          const tip = getCommitById(s, s.branches.main);
          return tip && tip.parents.length === 2 && isAncestor(s, 'h1a2b3c', s.branches.main) && !s.branches.hotfix
            ? { passed: true, feedback: 'Hotfix merged with an explicit curve and branch pointer removed!' }
            : s.branches.main === 'h1a2b3c'
            ? { passed: false, feedback: 'That fast-forwarded — reset and include --no-ff!' }
            : s.branches.hotfix
            ? { passed: false, feedback: 'Nice merge commit! Now run: git branch -d hotfix' }
            : { passed: false, feedback: 'Run: git merge --no-ff hotfix' };
        },
      },
      {
        id: 'git-merge-no-ff-p2',
        title: 'Merge Two Features as Separate Chapters',
        difficulty: 'Practice',
        prompt:
          'Both `auth` and `billing` are ready to ship. Merge `auth` with `--no-ff`, then merge `billing` with `--no-ff` so each feature lands as its own distinct merge commit on `main`.',
        quickCommands: ['git merge --no-ff auth', 'git merge --no-ff billing'],
        hint: 'Run `git merge --no-ff auth`, then `git merge --no-ff billing`.',
        takeaway: 'Using `--no-ff` consistently gives `main` a readable timeline where every feature is one clean, revertible unit.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'a7b8c9d', message: 'Add login', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
              { id: 'b8c9d0e', message: 'Add invoices', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 2 }
            );
            s.branches.auth = 'a7b8c9d';
            s.branches.billing = 'b8c9d0e';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Merge auth and billing into main using --no-ff for each!',
              highlightCommitIds: ['a7b8c9d', 'b8c9d0e'],
            };
            return s;
          }),
        check: (s) => {
          const mergeCount = s.commits.filter((c) => c.kind === 'merge').length;
          return mergeCount >= 2 &&
            isAncestor(s, 'a7b8c9d', s.branches.main) &&
            isAncestor(s, 'b8c9d0e', s.branches.main)
            ? { passed: true, feedback: 'Two clean merge commits record both auth and billing as distinct chapters!' }
            : { passed: false, feedback: 'Merge both branches with --no-ff: git merge --no-ff auth, then git merge --no-ff billing.' };
        },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'c5d6e7f', message: 'Build login form', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
          { id: 'd6e7f8a', message: 'Validate email', parents: ['c5d6e7f'], timestamp: 4, kind: 'normal', lane: 1 }
        );
        s.branches.feature = 'd6e7f8a';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'Fast-forward is possible, but try --no-ff to keep the feature curve visible!',
          highlightCommitIds: ['b2c3d4e', 'd6e7f8a'],
        };
        return s;
      }),
    check: (s) => {
      const tip = getCommitById(s, s.branches.main);
      return tip && tip.parents.length === 2
        ? { passed: true, feedback: 'Explicit merge commit created! The feature branch curve stays visible forever.' }
        : { passed: false, feedback: 'Run: git merge --no-ff feature (don\'t forget --no-ff!).' };
    },
  },
  {
    id: 'git-rebase',
    number: 7,
    module: '3. Rewriting & Picking',
    title: 'Rebase onto Main (Linear History)',
    summary: 'Watch commits get replayed with brand-new hashes and old ones fade out.',
    prompt:
      'You are on `feature`, and `main` moved ahead with a bugfix. Run `git rebase main` and watch your two feature commits **fade out as ghosts** and get **replayed with new hashes** right on top of `main`!',
    syntaxBlocks: [
      {
        heading: 'Rebasing a branch',
        description: 'Picks up your branch\'s commits and replays them one by one on top of the target branch — creating brand-new commit hashes.',
        label: 'Rebase syntax',
        code: `git rebase target_branch`,
      },
    ],
    context: {
      background:
        'While you built `feature`, `main` moved ahead with a hotfix. **Rebasing** picks up your feature commits, moves your branch\'s starting point to the newest commit on `main`, and replays your commits on top — creating a clean, straight timeline as if you had branched off `main` just now.',
      syntaxBreakdown: [
        { token: 'git rebase', meaning: 'Replays the current branch\'s unique commits onto a new base commit.' },
        { token: 'main', meaning: 'The target branch whose latest commit becomes the new parent base for `feature`.' },
      ],
      whenToUse: [
        'To catch your own local feature branch up with the latest `main` before opening a pull request.',
        'When your team wants a flat, linear history without tangled merge bubbles.',
        '**Avoid** rebasing a branch others have already pulled — rewriting hashes breaks their copy of history.',
      ],
      whyThisWay:
        'Commits in Git are **immutable**, so Git cannot edit an existing commit\'s parent pointer in place. Instead, it copies each commit\'s diff onto `main` as a brand-new commit object with a **new hash**. The old commits become unreachable (faded as ghosts in the graph) and are eventually garbage-collected.',
      compareNote: {
        label: 'rebase vs merge',
        code: 'git rebase main   # rewrites feature with new hashes\ngit merge main    # keeps old hashes, adds merge commit',
        text: 'Golden rule: rebase **your own** unshared branches for clean history; merge **shared** branches so nobody\'s commit hashes change underneath them.',
      },
    },
    quickCommands: ['git rebase main'],
    hints: ['You are already on `feature`. Run `git rebase main`!'],
    whyItWorks:
      'Rebase gives you a clean, straight timeline — but because commit hashes change, never rebase a shared branch others are already building on!',
    practice: [
      {
        id: 'git-rebase-p1',
        title: 'Switch to `feature` Before Rebasing',
        difficulty: 'Warm-up',
        prompt:
          'You are currently on **`main`**. Never rebase `main` onto a feature branch! Switch to `feature` first, then run `git rebase main` to replay both feature commits on top of `m7a8b9c`.',
        quickCommands: ['git checkout feature', 'git rebase main'],
        hint: 'Run `git checkout feature`, then `git rebase main`.',
        takeaway: '`git rebase <target>` replays whichever branch `HEAD` is currently on — always check your active branch first.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'm7a8b9c', message: 'Bump deps', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'f7b8c9d', message: 'Add search bar', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 },
              { id: 'f8c9d0e', message: 'Highlight matches', parents: ['f7b8c9d'], timestamp: 5, kind: 'normal', lane: 1 }
            );
            s.branches.main = 'm7a8b9c';
            s.branches.feature = 'f8c9d0e';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'You are on main! Switch to feature first, then rebase onto main.',
              highlightCommitIds: ['m7a8b9c', 'f7b8c9d', 'f8c9d0e'],
            };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'feature' &&
          s.branches.main === 'm7a8b9c' &&
          isAncestor(s, 'm7a8b9c', s.branches.feature) &&
          s.commits.filter((c) => c.ghost).length >= 2
            ? { passed: true, feedback: 'Both feature commits replayed cleanly above main — old hashes faded out!' }
            : getCurrentBranchName(s) !== 'feature'
            ? { passed: false, feedback: 'Switch to feature first with: git checkout feature' }
            : { passed: false, feedback: 'Now run: git rebase main' },
      },
      {
        id: 'git-rebase-p2',
        title: 'Rebase Onto a Release Branch',
        difficulty: 'Deep dive',
        prompt:
          'You can rebase onto *any* branch, not just `main`. You are on `topic` — replay your commit onto the `release` branch (`r1a2b3c`) using `git rebase release`.',
        quickCommands: ['git rebase release'],
        hint: 'Run `git rebase release` while on `topic`.',
        takeaway: 'Any branch pointer or commit can serve as the new base for `git rebase`.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'r1a2b3c', message: 'Freeze v2 API', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 2 },
              { id: 't1b2c3d', message: 'Add v2 endpoint', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches.release = 'r1a2b3c';
            s.branches.topic = 't1b2c3d';
            s.head = { type: 'branch', name: 'topic' };
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Rebase topic onto release (r1a2b3c) instead of main!',
              highlightCommitIds: ['r1a2b3c', 't1b2c3d'],
            };
            return s;
          }),
        check: (s) =>
          s.branches.release === 'r1a2b3c' &&
          isAncestor(s, 'r1a2b3c', s.branches.topic) &&
          s.commits.some((c) => c.ghost && c.id === 't1b2c3d')
            ? { passed: true, feedback: 'topic now sits right on top of release with a brand-new commit hash!' }
            : { passed: false, feedback: 'Run: git rebase release' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'm9x8y7z', message: 'Hotfix: auth timeout', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
          { id: 'f1a2b3c', message: 'Add profile page', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 },
          { id: 'f2b3c4d', message: 'Add avatar upload', parents: ['f1a2b3c'], timestamp: 5, kind: 'normal', lane: 1 }
        );
        s.branches.main = 'm9x8y7z';
        s.branches.feature = 'f2b3c4d';
        s.head = { type: 'branch', name: 'feature' };
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'You are on feature. Run git rebase main to replay your commits onto m9x8y7z!',
          highlightCommitIds: ['m9x8y7z', 'f1a2b3c', 'f2b3c4d'],
        };
        return s;
      }),
    check: (s) =>
      isAncestor(s, s.branches.main, s.branches.feature) &&
      s.commits.some((c) => c.ghost)
        ? { passed: true, feedback: 'Watch those ghosted old commits vs the brand-new replayed commits on top of main!' }
        : { passed: false, feedback: 'Run: git rebase main' },
  },
  {
    id: 'git-rebase-vs-merge',
    number: 8,
    module: '3. Rewriting & Picking',
    title: 'Rebase Then Fast-Forward Main',
    summary: 'The classic clean PR workflow: rebase feature, switch to main, merge.',
    prompt:
      'Practice the two-step clean history workflow: first run `git rebase main` on `feature`, then switch to `main` (`git checkout main`), and finally run `git merge feature` — it will fast-forward cleanly!',
    syntaxBlocks: [
      {
        heading: 'Clean linear merge workflow',
        description: 'Rebase your feature branch first so merging into main becomes a clean fast-forward.',
        label: 'Rebase + fast-forward',
        code: `git rebase main\ngit checkout main\ngit merge feature`,
      },
    ],
    context: {
      background:
        'This three-step pattern is how many teams keep `main` spotless: first rebase `feature` onto `main` to handle any divergence on your private branch, then switch back to `main` and merge — which is now guaranteed to **fast-forward** cleanly in a straight line.',
      syntaxBreakdown: [
        { token: 'git rebase main', meaning: 'Replays `feature`\'s commits on top of the latest `main` commit.' },
        { token: 'git checkout main', meaning: 'Moves `HEAD` back to `main` so the merge updates `main`, not `feature`.' },
        { token: 'git merge feature', meaning: 'Slides `main` forward straight onto the freshly rebased `feature` tip.' },
      ],
      whenToUse: [
        'When finishing a personal feature branch and your team prefers a strictly linear `main` log.',
        'When you want to resolve conflicts on your feature branch and re-run tests before `main` moves.',
        'Avoid if your team requires `--no-ff` merge commits to group every PR together.',
      ],
      whyThisWay:
        'Rebasing only rewrites the commits unique to `feature`, making `main`\'s tip a direct ancestor of `feature` in the DAG. Once that linear chain exists, switching to `main` and running `git merge feature` needs zero merge commit — Git just updates the `main` pointer.',
      compareNote: {
        label: 'Rebase + FF vs 3-way merge',
        code: 'Rebase + FF:   A ─ B ─ M ─ F\'   (straight line)\n3-way merge:   A ─ B ─ M ─── X  (preserves fork)\n                    └─ F ───┘',
        text: 'Both leave `main` with the exact same code. Rebase + FF prioritizes easy linear reading; 3-way merge preserves the exact branching history.',
      },
    },
    quickCommands: ['git rebase main', 'git checkout main', 'git merge feature'],
    hints: [
      'Step 1: `git rebase main`',
      'Step 2: `git checkout main`',
      'Step 3: `git merge feature`',
    ],
    whyItWorks:
      'Rebasing resolves divergence on your own feature branch so `main` stays a crisp, readable straight line.',
    practice: [
      {
        id: 'git-rebase-vs-merge-p1',
        title: 'Full Clean PR Flow (With Branch Cleanup)',
        difficulty: 'Practice',
        prompt:
          'Complete the entire linear PR workflow on a 2-commit branch: rebase `feature` onto `main`, switch to `main`, fast-forward merge `feature`, and delete the finished `feature` branch pointer.',
        quickCommands: [
          'git rebase main',
          'git checkout main',
          'git merge feature',
          'git branch -d feature',
        ],
        hint: 'Run: `git rebase main` → `git checkout main` → `git merge feature` → `git branch -d feature`.',
        takeaway: 'Rebase + fast-forward + branch delete leaves `main` spotless with zero merge bubbles or stale branches.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'm8a1b2c', message: 'Update copy', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'f8d1e2f', message: 'Add cart state', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 },
              { id: 'f9e2f3a', message: 'Add cart badge', parents: ['f8d1e2f'], timestamp: 5, kind: 'normal', lane: 1 }
            );
            s.branches.main = 'm8a1b2c';
            s.branches.feature = 'f9e2f3a';
            s.head = { type: 'branch', name: 'feature' };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'main' &&
          !s.branches.feature &&
          s.commits.some((c) => c.ghost) &&
          s.commits.filter((c) => c.kind === 'merge').length === 0 &&
          s.commits.filter((c) => c.kind === 'rebase').length >= 2
            ? { passed: true, feedback: 'Spotless linear history on main and feature branch cleaned up!' }
            : s.commits.filter((c) => c.kind === 'merge').length > 0
            ? { passed: false, feedback: 'That created a merge commit — rebase feature onto main first so it fast-forwards!' }
            : s.branches.feature
            ? { passed: false, feedback: 'Finish by deleting the merged branch: git branch -d feature' }
            : { passed: false, feedback: 'Run: git rebase main → git checkout main → git merge feature → git branch -d feature.' },
      },
      {
        id: 'git-rebase-vs-merge-p2',
        title: 'Rebase First, Then Merge With `--no-ff`',
        difficulty: 'Deep dive',
        prompt:
          'Some teams combine both tools for ultra-clean history: rebase `feature` onto `main` to remove divergence, switch to `main`, and merge with `--no-ff` so the feature stays visibly grouped as one clean bubble!',
        quickCommands: ['git rebase main', 'git checkout main', 'git merge --no-ff feature'],
        hint: 'Rebase `feature` onto `main`, switch to `main`, then run `git merge --no-ff feature`.',
        takeaway: 'Rebase + `--no-ff` avoids tangled crossed lines while still keeping each feature grouped under one merge commit.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'm2x3y4z', message: 'Fix typo in header', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'f3y4z5a', message: 'Add notifications', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches.main = 'm2x3y4z';
            s.branches.feature = 'f3y4z5a';
            s.head = { type: 'branch', name: 'feature' };
            return s;
          }),
        check: (s) => {
          const tip = getCommitById(s, s.branches.main);
          return tip &&
            tip.parents.length === 2 &&
            s.commits.some((c) => c.ghost) &&
            isAncestor(s, s.branches.feature, s.branches.main)
            ? { passed: true, feedback: 'Rebased cleanly AND grouped under one explicit --no-ff merge commit!' }
            : !s.commits.some((c) => c.ghost)
            ? { passed: false, feedback: 'Start by rebasing feature onto main: git rebase main' }
            : { passed: false, feedback: 'Switch to main and run: git merge --no-ff feature' };
        },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'm4k5l6m', message: 'Upgrade database', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
          { id: 'f4n5o6p', message: 'Add dark theme', parents: ['b2c3d4e'], timestamp: 4, kind: 'normal', lane: 1 }
        );
        s.branches.main = 'm4k5l6m';
        s.branches.feature = 'f4n5o6p';
        s.head = { type: 'branch', name: 'feature' };
        return s;
      }),
    check: (s) =>
      s.branches.main === s.branches.feature && s.commits.some((c) => c.ghost)
        ? { passed: true, feedback: 'Clean linear history achieved — main fast-forwarded smoothly!' }
        : { passed: false, feedback: 'Complete all 3 steps: git rebase main → git checkout main → git merge feature' },
  },
  {
    id: 'git-cherry-pick',
    number: 9,
    module: '3. Rewriting & Picking',
    title: 'Cherry-Pick a Single Commit',
    summary: 'Copy one urgent bugfix onto main without merging unfinished work.',
    prompt:
      'The `experiment` branch has one urgent security fix (`c7f1a2b`), plus unfinished work you do NOT want yet. Run `git cherry-pick c7f1a2b` on `main` to copy **only that single commit** over!',
    syntaxBlocks: [
      {
        heading: 'Cherry-picking one commit',
        description: 'Copies the exact changes of one commit onto your current branch as a brand-new commit.',
        label: 'Cherry-pick syntax',
        code: `git cherry-pick commit_hash`,
      },
    ],
    context: {
      background:
        'Sometimes another branch holds **one** urgent commit (like a security patch) surrounded by unfinished work you cannot ship yet. **Cherry-picking** copies just that single commit\'s changes onto your current branch without dragging the rest of the branch along.',
      syntaxBreakdown: [
        { token: 'git cherry-pick', meaning: 'Applies the diff of a specific commit as a brand-new commit on `HEAD`.' },
        { token: 'c7f1a2b', meaning: 'The short commit hash of the single commit you want to copy over.' },
      ],
      whenToUse: [
        'Backporting an urgent bugfix or security patch onto `main` or a release branch.',
        'Rescuing one working commit out of an otherwise abandoned experiment branch.',
        'Avoid cherry-picking whole features routinely — duplicate commits with different hashes can confuse later merges.',
      ],
      whyThisWay:
        'Commits cannot be moved between branches in Git\'s immutable DAG. Instead, Git compares `c7f1a2b` against its parent to extract its patch, applies that patch on top of `main`, and writes a brand-new commit with its own hash — leaving the original untouched on `experiment`.',
      compareNote: {
        label: 'cherry-pick vs merge',
        code: 'git cherry-pick c7f1a2b  # copies ONLY one commit\ngit merge experiment     # brings ALL commits on experiment',
        text: 'Use `merge` to finish a branch normally; reach for `cherry-pick` only when you need to isolate specific commits without merging the whole branch.',
      },
    },
    quickCommands: ['git cherry-pick c7f1a2b'],
    hints: ['Check commit `c7f1a2b` on the graph and run `git cherry-pick c7f1a2b`.'],
    whyItWorks:
      'Cherry-pick is ideal for backporting one critical fix without dragging unrelated experimental commits into `main`.',
    practice: [
      {
        id: 'git-cherry-pick-p1',
        title: 'Cherry-Pick Two Fixes, Skip the WIP',
        difficulty: 'Practice',
        prompt:
          'The `dev` branch has a WIP redesign (`d1a2b3c`) you do **not** want, followed by two bugfixes: `p2b3c4d` and `p3c4d5e`. Cherry-pick **both bugfixes** onto `main` while leaving `d1a2b3c` behind.',
        quickCommands: ['git cherry-pick p2b3c4d', 'git cherry-pick p3c4d5e'],
        hint: 'Run `git cherry-pick p2b3c4d`, then `git cherry-pick p3c4d5e`.',
        takeaway: 'You can cherry-pick multiple specific commits in order to build a clean patch without merging the whole branch.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'd1a2b3c', message: 'WIP redesign', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
              { id: 'p2b3c4d', message: 'Fix Safari crash', parents: ['d1a2b3c'], timestamp: 4, kind: 'normal', lane: 1 },
              { id: 'p3c4d5e', message: 'Fix null pointer', parents: ['p2b3c4d'], timestamp: 5, kind: 'normal', lane: 1 }
            );
            s.branches.dev = 'p3c4d5e';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Copy p2b3c4d and p3c4d5e onto main — skip d1a2b3c!',
              highlightCommitIds: ['p2b3c4d', 'p3c4d5e'],
            };
            return s;
          }),
        check: (s) => {
          const picked = (src: string) =>
            s.commits.some(
              (c) => c.kind === 'cherry-pick' && c.sourceCommitId === src && isAncestor(s, c.id, s.branches.main)
            );
          if (picked('d1a2b3c')) {
            return { passed: false, feedback: 'Oops — you also copied d1a2b3c (WIP redesign)! Reset and pick only the two bugfixes.' };
          }
          return picked('p2b3c4d') && picked('p3c4d5e')
            ? { passed: true, feedback: 'Both bugfixes landed on main while the WIP redesign stayed safely on dev!' }
            : { passed: false, feedback: 'Cherry-pick both p2b3c4d and p3c4d5e onto main.' };
        },
      },
      {
        id: 'git-cherry-pick-p2',
        title: 'Backport a Security Fix to `release-v2`',
        difficulty: 'Deep dive',
        prompt:
          'You are on `main`, which has `m3b4c5d` ("Fix XSS bug") followed by `m4c5d6e` ("New v3 beta banner"). Switch to `release-v2` and cherry-pick **only** `m3b4c5d` so v2 stays safe without the v3 banner.',
        quickCommands: ['git checkout release-v2', 'git cherry-pick m3b4c5d'],
        hint: 'Switch to `release-v2` first, then run `git cherry-pick m3b4c5d`.',
        takeaway: 'Checking out an older release branch and cherry-picking a fix from `main` is the classic backport workflow.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'm3b4c5d', message: 'Fix XSS bug', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'm4c5d6e', message: 'New v3 beta banner', parents: ['m3b4c5d'], timestamp: 4, kind: 'normal', lane: 0 }
            );
            s.branches.main = 'm4c5d6e';
            s.branches['release-v2'] = 'b2c3d4e';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Switch to release-v2 and cherry-pick m3b4c5d from main!',
              highlightCommitIds: ['m3b4c5d'],
            };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'release-v2' &&
          s.branches.main === 'm4c5d6e' &&
          s.commits.some(
            (c) => c.kind === 'cherry-pick' && c.sourceCommitId === 'm3b4c5d' && isAncestor(s, c.id, s.branches['release-v2'])
          )
            ? { passed: true, feedback: 'Security fix backported to release-v2 while main stayed intact!' }
            : getCurrentBranchName(s) !== 'release-v2'
            ? { passed: false, feedback: 'Switch to release-v2 first: git checkout release-v2' }
            : { passed: false, feedback: 'Now run: git cherry-pick m3b4c5d' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push(
          { id: 'e1x2p3a', message: 'Unfinished draft UI', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
          { id: 'c7f1a2b', message: 'Urgent security patch', parents: ['e1x2p3a'], timestamp: 4, kind: 'normal', lane: 1 },
          { id: 'e2x3p4b', message: 'Broken experiment', parents: ['c7f1a2b'], timestamp: 5, kind: 'normal', lane: 1 }
        );
        s.branches.experiment = 'e2x3p4b';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'Copy only commit c7f1a2b onto main with git cherry-pick c7f1a2b!',
          highlightCommitIds: ['c7f1a2b'],
        };
        return s;
      }),
    check: (s) =>
      s.commits.some((c) => c.kind === 'cherry-pick' && c.sourceCommitId === 'c7f1a2b')
        ? { passed: true, feedback: 'Watch that curved copy arc! Only the security patch landed on main.' }
        : { passed: false, feedback: 'Run: git cherry-pick c7f1a2b' },
  },
  {
    id: 'git-revert',
    number: 10,
    module: '4. Undo & Recovery',
    title: 'Undo Safely with Revert',
    summary: 'Reverse a bad commit on main without erasing shared history.',
    prompt:
      'Oops — commit `e9b8a7c` ("Break checkout button") was already pushed to `main`! Undo it safely by running `git revert e9b8a7c`. Notice Git adds a **new undo commit** instead of deleting history.',
    syntaxBlocks: [
      {
        heading: 'Safe undo with revert',
        description: 'Creates a brand-new commit that does the opposite of the bad commit — safe for shared branches.',
        label: 'Revert syntax',
        code: `git revert commit_hash`,
      },
    ],
    context: {
      background:
        'When a broken commit has already been pushed to `main`, erasing it from history would break every teammate who already pulled it. `git revert` undoes the damage safely by creating a **new commit** that applies the exact opposite changes — fixing the code while keeping history intact.',
      syntaxBreakdown: [
        { token: 'git revert', meaning: 'Creates a new commit that reverses the changes introduced by an earlier commit.' },
        { token: 'e9b8a7c', meaning: 'The hash of the bad commit whose changes should be canceled out.' },
      ],
      whenToUse: [
        'Anytime you need to undo a commit that has **already been pushed** to a shared branch like `main`.',
        'When you want a clear audit trail showing both what broke and the explicit commit that reversed it.',
        'For unpushed local typos you made seconds ago, `git reset` or `commit --amend` is usually cleaner.',
      ],
      whyThisWay:
        'Git treats shared branch history as append-only. Because `git revert` appends a new inverse commit instead of deleting `e9b8a7c` from the DAG, every existing hash stays valid and teammates seamlessly receive the undo on their next `git pull`.',
      compareNote: {
        label: 'revert vs reset',
        code: 'git revert e9b8a7c   # adds undo commit (safe for shared main)\ngit reset HEAD~1     # moves pointer back (local-only!)',
        text: 'Use `revert` on public/shared branches to stay safe with teammates. Save `reset` for unpushed local commits.',
      },
    },
    quickCommands: ['git revert e9b8a7c'],
    hints: ['Run `git revert e9b8a7c`.'],
    whyItWorks:
      'Unlike `reset`, `revert` never rewrites past commits — so teammates never hit broken shared history.',
    practice: [
      {
        id: 'git-revert-p1',
        title: 'Revert the Latest Commit With `HEAD`',
        difficulty: 'Warm-up',
        prompt:
          'Commit `b9a8c7d` ("Enable broken cache") is the very last commit on `main`. Undo it safely without typing the hash by running `git revert HEAD`.',
        quickCommands: ['git revert HEAD'],
        hint: 'Use the shorthand `HEAD`: `git revert HEAD`.',
        takeaway: '`git revert HEAD` is the fastest safe undo whenever the newest pushed commit breaks something.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push({
              id: 'b9a8c7d',
              message: 'Enable broken cache',
              parents: ['b2c3d4e'],
              timestamp: 3,
              kind: 'normal',
              lane: 0,
            });
            s.branches.main = 'b9a8c7d';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Use git revert HEAD to safely undo the latest commit b9a8c7d!',
              highlightCommitIds: ['b9a8c7d'],
            };
            return s;
          }),
        check: (s) =>
          s.commits.some(
            (c) => c.kind === 'revert' && c.sourceCommitId === 'b9a8c7d' && isAncestor(s, c.id, s.branches.main)
          )
            ? { passed: true, feedback: 'Reversed b9a8c7d safely with a new revert commit!' }
            : { passed: false, feedback: 'Run: git revert HEAD' },
      },
      {
        id: 'git-revert-p2',
        title: 'Revert a Buried Commit Without Losing Newer Work',
        difficulty: 'Deep dive',
        prompt:
          'Commit `bad1234` ("Break email template") sits **behind** a good commit `good567` ("Add promo banner"). Run `git revert bad1234` to undo only the bad commit while keeping `good567` intact!',
        quickCommands: ['git revert bad1234'],
        hint: 'Pass the older hash explicitly: `git revert bad1234`.',
        takeaway: 'Unlike `reset`, `revert <hash>` surgically undoes one older commit without erasing good commits made after it.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 'bad1234', message: 'Break email template', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 0 },
              { id: 'good567', message: 'Add promo banner', parents: ['bad1234'], timestamp: 4, kind: 'normal', lane: 0 }
            );
            s.branches.main = 'good567';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'bad1234 is buried under good567. Revert only bad1234!',
              highlightCommitIds: ['bad1234', 'good567'],
            };
            return s;
          }),
        check: (s) => {
          const revertedBad = s.commits.some(
            (c) => c.kind === 'revert' && c.sourceCommitId === 'bad1234' && isAncestor(s, c.id, s.branches.main)
          );
          const revertedGood = s.commits.some(
            (c) => c.kind === 'revert' && c.sourceCommitId === 'good567'
          );
          return revertedBad && !revertedGood && isAncestor(s, 'good567', s.branches.main)
            ? { passed: true, feedback: 'bad1234 was safely undone while good567 stayed right in history!' }
            : { passed: false, feedback: 'Run: git revert bad1234' };
        },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push({
          id: 'e9b8a7c',
          message: 'Break checkout button',
          parents: ['b2c3d4e'],
          timestamp: 3,
          kind: 'normal',
          lane: 0,
        });
        s.branches.main = 'e9b8a7c';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'Commit e9b8a7c broke checkout. Undo it safely with git revert e9b8a7c!',
          highlightCommitIds: ['e9b8a7c'],
        };
        return s;
      }),
    check: (s) =>
      s.commits.some((c) => c.kind === 'revert' && c.sourceCommitId === 'e9b8a7c')
        ? { passed: true, feedback: 'Safe undo complete! History stays intact with an explicit revert commit.' }
        : { passed: false, feedback: 'Run: git revert e9b8a7c' },
  },
  {
    id: 'git-reset',
    number: 11,
    module: '4. Undo & Recovery',
    title: 'Move Back with Reset (--soft)',
    summary: 'Step your branch pointer back while keeping changes staged.',
    prompt:
      'You committed `x1y2z3w` too early on your local branch. Run `git reset --soft HEAD~1` to move `main` back one commit while keeping your work safely staged!',
    syntaxBlocks: [
      {
        heading: 'Soft vs hard reset',
        description: '--soft keeps changes staged. --mixed unstages them. --hard discards uncommitted edits completely.',
        label: 'Reset syntax',
        code: `git reset --soft HEAD~1\ngit reset --hard HEAD~1  # careful!`,
      },
    ],
    context: {
      background:
        'If you committed too early on your own local branch, `git reset` rewinds your branch pointer back to an earlier commit. Using `--soft` undoes only the commit wrapper itself, keeping all your file edits safely staged so you can finish or re-commit them cleanly.',
      syntaxBreakdown: [
        { token: 'git reset', meaning: 'Moves the current branch pointer (`HEAD`\'s branch) to another commit.' },
        { token: '--soft', meaning: 'Keeps all file changes from the undone commit in your Staging Area.' },
        { token: 'HEAD~1', meaning: 'Relative shorthand meaning "1 commit before the current `HEAD`."' },
      ],
      whenToUse: [
        'To un-commit a premature local commit you have **not** pushed yet so you can edit or squash it.',
        'To split one oversized local commit back into smaller, cleaner commits.',
        'Avoid resetting pushed shared commits, and avoid `--hard` unless you intentionally want to discard work.',
      ],
      whyThisWay:
        'Git\'s three zones can be rewound independently: `--soft` moves only the **Repository** branch pointer, `--mixed` (the default) also clears the **Staging Area**, and `--hard` overwrites your **Working Tree** too — erasing uncommitted edits.',
      compareNote: {
        label: '--soft vs --mixed vs --hard',
        code: '--soft   # branch moves; changes stay staged\n--mixed  # branch moves; changes stay unstaged\n--hard   # branch moves; changes DELETED',
        text: 'Start with `--soft` when you are unsure — it is the gentlest mode and keeps all your work ready to inspect or re-commit.',
      },
    },
    quickCommands: ['git reset --soft HEAD~1'],
    hints: ['Run `git reset --soft HEAD~1`.'],
    whyItWorks:
      'Moving a branch pointer backward lets you squash or rework local unpushed commits cleanly.',
    practice: [
      {
        id: 'git-reset-p1',
        title: 'Soft Reset & Re-Commit Cleanly',
        difficulty: 'Practice',
        prompt:
          'You accidentally committed `w1a2b3c` with the lazy message `"temp stuff"`. Run `git reset --soft HEAD~1` to un-commit it while keeping edits staged, then re-commit with `git commit -m "Add login validation"`.',
        quickCommands: ['git reset --soft HEAD~1', 'git commit -m "Add login validation"'],
        hint: 'Reset softly back one step, then commit again with a clearer message.',
        takeaway: '`--soft` unwraps a local commit while keeping your changes staged so you can rewrite or improve it immediately.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push({
              id: 'w1a2b3c',
              message: 'temp stuff',
              parents: ['b2c3d4e'],
              timestamp: 3,
              kind: 'normal',
              lane: 0,
            });
            s.branches.main = 'w1a2b3c';
            return s;
          }),
        check: (s) => {
          const tip = getCommitById(s, s.branches.main);
          return tip && tip.parents[0] === 'b2c3d4e' && tip.id !== 'w1a2b3c' && s.stagedFiles.length === 0
            ? { passed: true, feedback: `Replaced "temp stuff" with clean commit "${tip.message}"!` }
            : getHeadCommitId(s) === 'b2c3d4e'
            ? { passed: false, feedback: 'Good reset! Now run: git commit -m "Add login validation"' }
            : { passed: false, feedback: 'Start with: git reset --soft HEAD~1' };
        },
      },
      {
        id: 'git-reset-p2',
        title: 'Discard Two Bad Commits With `--hard`',
        difficulty: 'Deep dive',
        prompt:
          'Both unpushed experiment commits on `feature` (`t1x2y3z` and `t2y3z4w`) should be thrown away completely. Rewind `feature` two commits back with `git reset --hard HEAD~2` so it matches `b2c3d4e` with a clean working tree.',
        quickCommands: ['git reset --hard HEAD~2'],
        hint: 'Use `HEAD~2` to step back two commits at once: `git reset --hard HEAD~2`.',
        takeaway: '`HEAD~N` jumps back multiple commits at once — save `--hard` strictly for unpushed work you truly want to discard.',
        setup: () =>
          createBaseRepo((s) => {
            s.commits.push(
              { id: 't1x2y3z', message: 'Bad experiment 1', parents: ['b2c3d4e'], timestamp: 3, kind: 'normal', lane: 1 },
              { id: 't2y3z4w', message: 'Bad experiment 2', parents: ['t1x2y3z'], timestamp: 4, kind: 'normal', lane: 1 }
            );
            s.branches.feature = 't2y3z4w';
            s.head = { type: 'branch', name: 'feature' };
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'Rewind feature 2 commits back to b2c3d4e and discard edits with --hard.',
              highlightCommitIds: ['b2c3d4e', 't2y3z4w'],
            };
            return s;
          }),
        check: (s) =>
          s.branches.feature === 'b2c3d4e' &&
          s.stagedFiles.length === 0 &&
          s.workingFiles.every((f) => f.status === 'committed')
            ? { passed: true, feedback: 'feature rewound cleanly to b2c3d4e with zero leftover edits!' }
            : s.branches.feature === 'b2c3d4e'
            ? { passed: false, feedback: 'Branch moved back, but uncommitted changes stayed — use --hard to discard them.' }
            : { passed: false, feedback: 'Run: git reset --hard HEAD~2' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.commits.push({
          id: 'x1y2z3w',
          message: 'WIP half-finished commit',
          parents: ['b2c3d4e'],
          timestamp: 3,
          kind: 'normal',
          lane: 0,
        });
        s.branches.main = 'x1y2z3w';
        return s;
      }),
    check: (s) =>
      getHeadCommitId(s) === 'b2c3d4e'
        ? { passed: true, feedback: 'Moved back cleanly to b2c3d4e with your changes still staged!' }
        : { passed: false, feedback: 'Run: git reset --soft HEAD~1' },
  },
  {
    id: 'git-stash',
    number: 12,
    module: '4. Undo & Recovery',
    title: 'Shelve Work with Stash',
    summary: 'Save messy edits temporarily, then bring them right back.',
    prompt:
      'You are mid-edit on `style.css` when an urgent interruption arrives. Run `git stash` to tuck your edits away cleanly, then run `git stash pop` when you are ready to resume!',
    syntaxBlocks: [
      {
        heading: 'Stashing uncommitted work',
        description: 'Temporarily shelves dirty files so your working tree is clean without making a messy WIP commit.',
        label: 'Stash syntax',
        code: `git stash      # save edits\ngit stash pop  # bring them back`,
      },
    ],
    context: {
      background:
        'Halfway through editing a file when an urgent interruption hits? Your changes are too messy to commit but too valuable to throw away. `git stash` temporarily tucks your uncommitted edits onto a hidden shelf and leaves your working tree clean so you can switch context immediately.',
      syntaxBreakdown: [
        { token: 'git stash', meaning: 'Saves tracked uncommitted edits to the top of the stash stack and cleans your working tree.' },
        { token: 'pop', meaning: 'Reapplies the most recently stashed edits back into your working tree and removes them from the stack.' },
      ],
      whenToUse: [
        'When you need to switch branches or run `git pull` quickly while mid-edit.',
        'When testing whether a bug already existed before your current uncommitted changes.',
        'Avoid treating stash as long-term storage — if you are pausing work for days, make a real branch and commit instead.',
      ],
      whyThisWay:
        'Under the hood, Git stores each stash entry as a snapshot referenced by a special stack (`refs/stash`) — completely separate from your branch DAG. That keeps your commit history clean while still letting Git save and restore your exact edits.',
      compareNote: {
        label: 'git stash vs WIP commit',
        code: 'git stash       # quick hidden shelf (great for minutes)\ngit commit -m "WIP"  # visible on a branch (better for days)',
        text: 'Use `git stash pop` to apply and delete the shelf entry; use `git stash apply` if you want to reapply it while keeping a backup copy on the stack.',
      },
    },
    quickCommands: ['git stash', 'git stash pop'],
    hints: [
      'Run `git stash` first to watch `style.css` leave your working tree.',
      'Then run `git stash pop` to bring it right back!',
    ],
    whyItWorks:
      'Stash keeps a temporary stack of dirty edits separate from your real commit history.',
    practice: [
      {
        id: 'git-stash-p1',
        title: 'Stash, Fix Urgent Bug on `main`, Return & Pop',
        difficulty: 'Practice',
        prompt:
          'You are mid-edit on `style.css` on **`feature`** when an urgent fix is needed on `main`. Run `git stash`, switch to `main`, create `hotfix.js`, stage and commit it, switch back to `feature`, and run `git stash pop`!',
        quickCommands: [
          'git stash',
          'git checkout main',
          'touch hotfix.js',
          'git add hotfix.js',
          'git commit -m "Urgent fix"',
          'git checkout feature',
          'git stash pop',
        ],
        hint: 'Stash first, commit `hotfix.js` on `main`, then `git checkout feature` and `git stash pop`.',
        takeaway: 'Stashing lets you pivot to urgent work on another branch without creating throwaway WIP commits.',
        setup: () =>
          createBaseRepo((s) => {
            s.branches.feature = 'b2c3d4e';
            s.head = { type: 'branch', name: 'feature' };
            s.workingFiles[1].status = 'modified';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'style.css is modified on feature. Stash it, commit hotfix.js on main, return & pop!',
              highlightCommitIds: ['b2c3d4e'],
            };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'feature' &&
          s.branches.main !== 'b2c3d4e' &&
          s.branches.feature === 'b2c3d4e' &&
          s.stash.length === 0 &&
          s.workingFiles.some((f) => f.name === 'style.css' && f.status === 'modified')
            ? { passed: true, feedback: 'Hotfix shipped on main and your style.css edits are right back on feature!' }
            : s.branches.main === 'b2c3d4e'
            ? { passed: false, feedback: 'Switch to main and commit hotfix.js before returning to feature.' }
            : getCurrentBranchName(s) !== 'feature'
            ? { passed: false, feedback: 'Switch back to feature and run git stash pop!' }
            : { passed: false, feedback: 'Run git stash pop to restore your style.css edits.' },
      },
      {
        id: 'git-stash-p2',
        title: 'Move Dirty Edits to a New Branch via Stash',
        difficulty: 'Deep dive',
        prompt:
          'You edited `index.html` while accidentally on `main`. Stash it (`git stash`), create and switch to `copy-edits` (`git checkout -b copy-edits`), pop your edits (`git stash pop`), then stage and commit them on `copy-edits` so `main` stays untouched at `b2c3d4e`!',
        quickCommands: [
          'git stash',
          'git checkout -b copy-edits',
          'git stash pop',
          'git add .',
          'git commit -m "Update homepage copy"',
        ],
        hint: 'Stash → `git checkout -b copy-edits` → `git stash pop` → `git add .` → commit.',
        takeaway: 'Stash + `checkout -b` + pop is a reliable way to rescue edits you started on the wrong branch.',
        setup: () =>
          createBaseRepo((s) => {
            s.workingFiles[0].status = 'modified';
            s.lastEvent = {
              id: 0,
              type: 'init',
              summary: 'index.html is modified on main. Stash it, move to copy-edits, pop, and commit!',
              highlightCommitIds: ['b2c3d4e'],
            };
            return s;
          }),
        check: (s) =>
          getCurrentBranchName(s) === 'copy-edits' &&
          s.branches.main === 'b2c3d4e' &&
          Boolean(s.branches['copy-edits']) &&
          s.branches['copy-edits'] !== 'b2c3d4e' &&
          s.stash.length === 0 &&
          s.stagedFiles.length === 0 &&
          s.workingFiles.every((f) => f.status === 'committed')
            ? { passed: true, feedback: 'Dirty edits rescued onto copy-edits and committed while main stayed clean!' }
            : s.branches.main !== 'b2c3d4e'
            ? { passed: false, feedback: 'Oops — main moved! Reset and switch to copy-edits before committing.' }
            : { passed: false, feedback: 'Stash, run git checkout -b copy-edits, pop, add, and commit.' },
      },
    ],
    setup: () =>
      createBaseRepo((s) => {
        s.workingFiles[1].status = 'modified';
        s.lastEvent = {
          id: 0,
          type: 'init',
          summary: 'style.css has unsaved edits. Run git stash, then git stash pop!',
          highlightCommitIds: ['b2c3d4e'],
        };
        return s;
      }),
    check: (s) =>
      s.commandHistory.some((h) => h.command.trim() === 'git stash') &&
      s.commandHistory.some((h) => h.command.trim() === 'git stash pop')
        ? { passed: true, feedback: 'Nicely shelved and restored!' }
        : { passed: false, feedback: 'Run git stash first, then git stash pop.' },
  },
];
