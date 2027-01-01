import { LessonContext, SyntaxBlock } from '../../types';
import {
  GitState,
  createBaseRepo,
  getCommitById,
  getCurrentBranchName,
  getHeadCommitId,
  isAncestor,
} from './gitEngine';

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
