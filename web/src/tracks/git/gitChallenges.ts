import { SyntaxBlock } from '../../types';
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
