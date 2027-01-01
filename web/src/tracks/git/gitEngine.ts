// Pure client-side interactive Git simulator supporting branching, merge, --no-ff,
// rebase (with ghosted original commits!), cherry-pick, revert, reset, and stash.

export interface GitFile {
  name: string;
  content: string;
  status: 'untracked' | 'modified' | 'staged' | 'committed' | 'deleted';
}

export interface GitCommit {
  id: string;
  message: string;
  parents: string[]; // 1 parent normal, 2 parents merge commit
  timestamp: number;
  kind: 'normal' | 'merge' | 'rebase' | 'cherry-pick' | 'revert';
  /** Original commit id when created by rebase or cherry-pick or revert */
  sourceCommitId?: string;
  /** Which branch originally created it (for subtle lane positioning) */
  lane: number; // 0 = main, 1 = feature, 2 = hotfix/other
  /** Kept visually faded after a rebase so learners see old vs new hashes! */
  ghost?: boolean;
}

export interface GitAnimationEvent {
  id: number;
  type:
    | 'init'
    | 'stage'
    | 'commit'
    | 'branch-create'
    | 'checkout'
    | 'merge-ff'
    | 'merge-3way'
    | 'merge-no-ff'
    | 'rebase'
    | 'cherry-pick'
    | 'revert'
    | 'reset'
    | 'stash'
    | 'stash-pop';
  summary: string;
  highlightCommitIds: string[];
  arc?: {
    fromId: string;
    toId: string;
    label: string;
  };
}

export interface GitStashEntry {
  message: string;
  files: GitFile[];
}

export interface GitState {
  commits: GitCommit[];
  branches: Record<string, string>; // branchName -> commitId
  head: { type: 'branch'; name: string } | { type: 'commit'; id: string };
  workingFiles: GitFile[];
  stagedFiles: GitFile[];
  stash: GitStashEntry[];
  lastEvent: GitAnimationEvent | null;
  commandHistory: { command: string; output: string; isError?: boolean }[];
  seq: number;
  seedCounter: number;
}

export function shortHash(seed: number, label: string): string {
  // Deterministic readable 7-char hex hash so lessons have predictable hashes!
  let h = 2166136261 ^ seed;
  for (let i = 0; i < label.length; i++) {
    h ^= label.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 0xfffffff).toString(16).padStart(7, '0');
}

export function cloneGitState(state: GitState): GitState {
  return {
    commits: state.commits.map((c) => ({ ...c, parents: [...c.parents] })),
    branches: { ...state.branches },
    head: state.head.type === 'branch' ? { ...state.head } : { ...state.head },
    workingFiles: state.workingFiles.map((f) => ({ ...f })),
    stagedFiles: state.stagedFiles.map((f) => ({ ...f })),
    stash: state.stash.map((s) => ({
      message: s.message,
      files: s.files.map((f) => ({ ...f })),
    })),
    lastEvent: state.lastEvent
      ? {
          ...state.lastEvent,
          highlightCommitIds: [...state.lastEvent.highlightCommitIds],
          arc: state.lastEvent.arc ? { ...state.lastEvent.arc } : undefined,
        }
      : null,
    commandHistory: state.commandHistory.map((h) => ({ ...h })),
    seq: state.seq,
    seedCounter: state.seedCounter,
  };
}

export function getHeadCommitId(state: GitState): string {
  if (state.head.type === 'commit') return state.head.id;
  return state.branches[state.head.name];
}

export function getCurrentBranchName(state: GitState): string | null {
  return state.head.type === 'branch' ? state.head.name : null;
}

export function getCommitById(state: GitState, id: string): GitCommit | undefined {
  return state.commits.find((c) => c.id === id);
}

export function getAncestors(state: GitState, startId: string): Set<string> {
  const visited = new Set<string>();
  const stack = [startId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const c = getCommitById(state, curr);
    if (c) {
      for (const p of c.parents) stack.push(p);
    }
  }
  return visited;
}

/** Returns only the commits on the currently active HEAD ancestry chain (non-ghost). */
export function getActiveBranchChain(state: GitState): Set<string> {
  const tip = getHeadCommitId(state);
  const visited = new Set<string>();
  const stack = [tip];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (visited.has(curr)) continue;
    const c = getCommitById(state, curr);
    if (!c || c.ghost) continue;
    visited.add(curr);
    for (const p of c.parents) stack.push(p);
  }
  return visited;
}

export function isAncestor(state: GitState, maybeAncestor: string, desc: string): boolean {
  return getAncestors(state, desc).has(maybeAncestor);
}

/** Collect commits on `branchTip` that are NOT reachable from `baseTip` (oldest first). */
export function getUniqueCommits(
  state: GitState,
  branchTip: string,
  baseTip: string
): GitCommit[] {
  const baseAncestors = getAncestors(state, baseTip);
  const result: GitCommit[] = [];
  const visited = new Set<string>();

  function walk(id: string) {
    if (visited.has(id) || baseAncestors.has(id)) return;
    visited.add(id);
    const c = getCommitById(state, id);
    if (!c) return;
    if (c.parents[0]) walk(c.parents[0]);
    result.push(c);
  }
  walk(branchTip);
  return result;
}

function assignLane(branchName: string): number {
  if (branchName === 'main' || branchName === 'master') return 0;
  if (branchName === 'feature' || branchName === 'feat') return 1;
  return 2;
}

export function createBaseRepo(
  setup?: (s: GitState) => GitState
): GitState {
  const c1: GitCommit = {
    id: 'a1b2c3d',
    message: 'Initial project setup',
    parents: [],
    timestamp: 1,
    kind: 'normal',
    lane: 0,
  };
  const c2: GitCommit = {
    id: 'b2c3d4e',
    message: 'Add homepage layout',
    parents: [c1.id],
    timestamp: 2,
    kind: 'normal',
    lane: 0,
  };
  const base: GitState = {
    commits: [c1, c2],
    branches: { main: c2.id },
    head: { type: 'branch', name: 'main' },
    workingFiles: [
      { name: 'index.html', content: '<h1>Hello</h1>', status: 'committed' },
      { name: 'style.css', content: 'body {}', status: 'committed' },
    ],
    stagedFiles: [],
    stash: [],
    lastEvent: {
      id: 0,
      type: 'init',
      summary: 'Repository ready on branch main at commit b2c3d4e.',
      highlightCommitIds: [c2.id],
    },
    commandHistory: [],
    seq: 1,
    seedCounter: 10,
  };
  return setup ? setup(base) : base;
}

export function resolveRef(state: GitState, ref: string): string | null {
  if (!ref) return null;
  // Support HEAD, HEAD~1, HEAD~2
  const headMatch = ref.match(/^HEAD~(\d+)$/);
  if (headMatch) {
    const steps = Number(headMatch[1]);
    let curr = getHeadCommitId(state);
    for (let i = 0; i < steps; i++) {
      const c = getCommitById(state, curr);
      if (!c || !c.parents[0]) return null;
      curr = c.parents[0];
    }
    return curr;
  }
  if (ref === 'HEAD') return getHeadCommitId(state);
  if (state.branches[ref]) return state.branches[ref];
  const byHash = state.commits.find(
    (c) => !c.ghost && (c.id === ref || c.id.startsWith(ref))
  );
  return byHash ? byHash.id : null;
}

function nextId(s: GitState, msg: string): string {
  s.seedCounter += 1;
  return shortHash(s.seedCounter, msg + s.commits.length);
}

function pushEvent(s: GitState, evt: Omit<GitAnimationEvent, 'id'>) {
  s.seq += 1;
  s.lastEvent = { ...evt, id: s.seq };
}

function appendHistory(s: GitState, command: string, output: string, isError = false): GitState {
  s.commandHistory.push({ command, output, isError });
  if (s.commandHistory.length > 40) {
    s.commandHistory = s.commandHistory.slice(-40);
  }
  return s;
}

export function runGitCommand(prevState: GitState, rawInput: string): GitState {
  const cmd = rawInput.trim();
  if (!cmd) return prevState;

  const s = cloneGitState(prevState);

  if (cmd === 'clear') {
    s.commandHistory = [];
    return s;
  }

  if (cmd === 'help') {
    return appendHistory(
      s,
      cmd,
      [
        'Available commands:',
        '  touch <file> | edit <file>       Create or modify a file',
        '  git status                       See working tree & staging area',
        '  git add <file> | git add .       Stage changes',
        '  git commit -m "message"          Save a new commit snapshot',
        '  git branch [name]                List or create a branch',
        '  git checkout [-b] <branch|hash>  Switch branches or inspect commit',
        '  git switch [-c] <branch>         Modern branch switch command',
        '  git merge [--no-ff] <branch>     Merge branch into current branch',
        '  git rebase <branch>              Replay commits onto target branch',
        '  git cherry-pick <hash>           Copy one specific commit here',
        '  git revert <hash>                Undo a commit safely (new commit)',
        '  git reset [--soft|--hard] HEAD~1 Move current branch back',
        '  git stash | git stash pop        Temporarily shelve/restore edits',
        '  git log [--oneline]              Show commit history',
      ].join('\n')
    );
  }

  // Convenience file commands so beginners see Working Tree -> Staging -> Repo live!
  const touchMatch = cmd.match(/^touch\s+([\w.-]+)$/);
  if (touchMatch) {
    const file = touchMatch[1];
    if (!s.workingFiles.some((f) => f.name === file)) {
      s.workingFiles.push({ name: file, content: '// new file', status: 'untracked' });
    }
    return appendHistory(s, cmd, `Created untracked file "${file}" in your working tree.`);
  }

  const editMatch = cmd.match(/^(?:edit\s+|echo\s+.*>\s*)([\w.-]+)$/);
  if (editMatch) {
    const file = editMatch[1];
    const existing = s.workingFiles.find((f) => f.name === file);
    if (existing) {
      existing.status = 'modified';
      existing.content = '// updated';
    } else {
      s.workingFiles.push({ name: file, content: '// new file', status: 'untracked' });
    }
    return appendHistory(s, cmd, `Modified "${file}" in your working tree.`);
  }

  if (!cmd.startsWith('git ')) {
    return appendHistory(
      s,
      cmd,
      `Unknown command "${cmd}". Type "help" to see supported Git commands.`,
      true
    );
  }

  const parts = cmd.slice(4).trim().match(/(?:[^\s"]+|"[^"]*"|'[^']*')+/g) || [];
  const sub = parts[0];
  const args = parts.slice(1).map((a) => a.replace(/^['"]|['"]$/g, ''));

  switch (sub) {
    case 'status': {
      const branch = getCurrentBranchName(s);
      const lines = [
        branch ? `On branch ${branch}` : `HEAD detached at ${getHeadCommitId(s)}`,
      ];
      if (s.stagedFiles.length > 0) {
        lines.push('Changes to be committed: ' + s.stagedFiles.map((f) => f.name).join(', '));
      }
      const dirty = s.workingFiles.filter((f) => f.status === 'modified' || f.status === 'untracked');
      if (dirty.length > 0) {
        lines.push('Working changes: ' + dirty.map((f) => `${f.name} (${f.status})`).join(', '));
      }
      if (s.stagedFiles.length === 0 && dirty.length === 0) {
        lines.push('nothing to commit, working tree clean');
      }
      return appendHistory(s, cmd, lines.join('\n'));
    }

    case 'log': {
      const tip = getHeadCommitId(s);
      const lines: string[] = [];
      const visited = new Set<string>();
      const queue = [tip];
      while (queue.length > 0 && lines.length < 10) {
        const id = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);
        const c = getCommitById(s, id);
        if (!c) continue;
        const labels = Object.entries(s.branches)
          .filter(([, cid]) => cid === c.id)
          .map(([b]) => b);
        const headTag = getHeadCommitId(s) === c.id ? (s.head.type === 'branch' ? `HEAD -> ${s.head.name}` : 'HEAD') : null;
        const dec = [headTag, ...labels.filter((l) => !(headTag && headTag.endsWith(l)))].filter(Boolean);
        lines.push(`${c.id}${dec.length ? ` (${dec.join(', ')})` : ''} ${c.message}`);
        for (const p of c.parents) queue.push(p);
      }
      return appendHistory(s, cmd, lines.join('\n'));
    }

    case 'add': {
      const target = args[0];
      if (!target) {
        return appendHistory(s, cmd, 'Specify a file or "." (e.g., git add . or git add app.js).', true);
      }
      const added: string[] = [];
      if (target === '.' || target === '-A') {
        for (const f of s.workingFiles) {
          if (f.status === 'modified' || f.status === 'untracked') {
            f.status = 'staged';
            if (!s.stagedFiles.some((sf) => sf.name === f.name)) {
              s.stagedFiles.push({ ...f });
            }
            added.push(f.name);
          }
        }
      } else {
        const found = s.workingFiles.find((f) => f.name === target);
        if (!found) {
          return appendHistory(s, cmd, `pathspec '${target}' did not match any files`, true);
        }
        found.status = 'staged';
        if (!s.stagedFiles.some((sf) => sf.name === found.name)) {
          s.stagedFiles.push({ ...found });
        }
        added.push(found.name);
      }

      if (added.length === 0) {
        return appendHistory(s, cmd, 'No new changes to stage.');
      }
      pushEvent(s, {
        type: 'stage',
        summary: `Staged ${added.join(', ')} — moved from Working Tree into the Staging Area.`,
        highlightCommitIds: [getHeadCommitId(s)],
      });
      return appendHistory(s, cmd, `Staged: ${added.join(', ')}`);
    }

    case 'commit': {
      const mIdx = args.indexOf('-m');
      const message = mIdx >= 0 && args[mIdx + 1] ? args[mIdx + 1] : null;
      if (!message) {
        return appendHistory(s, cmd, 'Please include a message: git commit -m "your message"', true);
      }
      if (s.stagedFiles.length === 0 && !args.includes('--allow-empty')) {
        return appendHistory(
          s,
          cmd,
          'Nothing staged to commit! Run "git add ." first (or check git status).',
          true
        );
      }
      const parentId = getHeadCommitId(s);
      const branch = getCurrentBranchName(s);
      const newCommit: GitCommit = {
        id: nextId(s, message),
        message,
        parents: parentId ? [parentId] : [],
        timestamp: s.commits.length + 1,
        kind: 'normal',
        lane: branch ? assignLane(branch) : 1,
      };
      s.commits.push(newCommit);
      if (branch) {
        s.branches[branch] = newCommit.id;
      } else {
        s.head = { type: 'commit', id: newCommit.id };
      }
      s.workingFiles.forEach((f) => {
        if (f.status === 'staged') f.status = 'committed';
      });
      s.stagedFiles = [];
      pushEvent(s, {
        type: 'commit',
        summary: `Created commit ${newCommit.id} ("${message}") and moved ${branch || 'HEAD'} forward.`,
        highlightCommitIds: [newCommit.id],
      });
      return appendHistory(s, cmd, `[${branch || 'detached'} ${newCommit.id}] ${message}`);
    }

    case 'branch': {
      if (args.length === 0) {
        const curr = getCurrentBranchName(s);
        const list = Object.keys(s.branches)
          .map((b) => (b === curr ? `* ${b}` : `  ${b}`))
          .join('\n');
        return appendHistory(s, cmd, list);
      }
      if (args[0] === '-d' || args[0] === '-D') {
        const name = args[1];
        if (!name || !s.branches[name]) {
          return appendHistory(s, cmd, `Branch '${name || ''}' not found.`, true);
        }
        if (getCurrentBranchName(s) === name) {
          return appendHistory(s, cmd, `Cannot delete branch '${name}' while checked out.`, true);
        }
        delete s.branches[name];
        return appendHistory(s, cmd, `Deleted branch ${name}.`);
      }
      const newName = args[0];
      if (s.branches[newName]) {
        return appendHistory(s, cmd, `A branch named '${newName}' already exists.`, true);
      }
      const tip = getHeadCommitId(s);
      s.branches[newName] = tip;
      pushEvent(s, {
        type: 'branch-create',
        summary: `Created branch pointer "${newName}" at commit ${tip}. Notice no commits were copied — a branch is just a lightweight label!`,
        highlightCommitIds: [tip],
      });
      return appendHistory(s, cmd, `Created branch "${newName}" at ${tip}.`);
    }

    case 'checkout':
    case 'switch': {
      const createFlag = args[0] === '-b' || args[0] === '-c';
      const target = createFlag ? args[1] : args[0];
      if (!target) {
        return appendHistory(s, cmd, `Usage: git ${sub} [-b] <branch>`, true);
      }
      if (createFlag) {
        if (s.branches[target]) {
          return appendHistory(s, cmd, `Branch '${target}' already exists.`, true);
        }
        const tip = getHeadCommitId(s);
        s.branches[target] = tip;
        s.head = { type: 'branch', name: target };
        pushEvent(s, {
          type: 'checkout',
          summary: `Created and switched HEAD to new branch "${target}" at ${tip}.`,
          highlightCommitIds: [tip],
        });
        return appendHistory(s, cmd, `Switched to a new branch '${target}'`);
      }
      if (s.branches[target]) {
        s.head = { type: 'branch', name: target };
        pushEvent(s, {
          type: 'checkout',
          summary: `Moved HEAD to branch "${target}" (${s.branches[target]}).`,
          highlightCommitIds: [s.branches[target]],
        });
        return appendHistory(s, cmd, `Switched to branch '${target}'`);
      }
      const commitId = resolveRef(s, target);
      if (commitId) {
        s.head = { type: 'commit', id: commitId };
        pushEvent(s, {
          type: 'checkout',
          summary: `Detached HEAD at commit ${commitId}. You are viewing a past snapshot directly without a branch pointer.`,
          highlightCommitIds: [commitId],
        });
        return appendHistory(s, cmd, `Note: switching to '${commitId}'. You are in 'detached HEAD' state.`);
      }
      return appendHistory(s, cmd, `Branch or commit '${target}' not found.`, true);
    }

    case 'merge': {
      const noFf = args.includes('--no-ff');
      const targetName = args.find((a) => !a.startsWith('-'));
      if (!targetName || !s.branches[targetName]) {
        return appendHistory(s, cmd, `Branch '${targetName || ''}' does not exist.`, true);
      }
      const currentBranch = getCurrentBranchName(s);
      if (!currentBranch) {
        return appendHistory(s, cmd, 'Cannot merge while HEAD is detached. Switch to a branch first.', true);
      }
      const currTip = s.branches[currentBranch];
      const targetTip = s.branches[targetName];

      if (currTip === targetTip || isAncestor(s, targetTip, currTip)) {
        return appendHistory(s, cmd, 'Already up to date.');
      }

      // Fast-forward possible?
      if (isAncestor(s, currTip, targetTip) && !noFf) {
        s.branches[currentBranch] = targetTip;
        pushEvent(s, {
          type: 'merge-ff',
          summary: `Fast-forward merge! Moved "${currentBranch}" straight ahead to ${targetTip} — no merge commit needed because history didn't diverge.`,
          highlightCommitIds: [targetTip],
          arc: { fromId: currTip, toId: targetTip, label: 'fast-forward' },
        });
        return appendHistory(s, cmd, `Updating ${currTip}..${targetTip}\nFast-forward`);
      }

      // 3-way merge OR --no-ff explicit merge commit
      const mergeCommit: GitCommit = {
        id: nextId(s, `merge-${targetName}-${currTip}`),
        message: `Merge branch '${targetName}' into ${currentBranch}`,
        parents: [currTip, targetTip],
        timestamp: s.commits.length + 1,
        kind: 'merge',
        lane: assignLane(currentBranch),
      };
      s.commits.push(mergeCommit);
      s.branches[currentBranch] = mergeCommit.id;
      pushEvent(s, {
        type: noFf && isAncestor(s, currTip, targetTip) ? 'merge-no-ff' : 'merge-3way',
        summary:
          noFf && isAncestor(s, currTip, targetTip)
            ? `No-fast-forward merge (--no-ff): created merge commit ${mergeCommit.id} with 2 parents so the "${targetName}" branch curve stays visible forever!`
            : `3-way merge: created merge commit ${mergeCommit.id} combining "${currentBranch}" (${currTip}) and "${targetName}" (${targetTip}).`,
        highlightCommitIds: [mergeCommit.id, targetTip],
      });
      return appendHistory(
        s,
        cmd,
        `Merge made by the 'ort' strategy.\n[${currentBranch} ${mergeCommit.id}] ${mergeCommit.message}`
      );
    }

    case 'rebase': {
      const targetName = args[0];
      if (!targetName || !s.branches[targetName]) {
        return appendHistory(s, cmd, `Branch '${targetName || ''}' does not exist.`, true);
      }
      const currentBranch = getCurrentBranchName(s);
      if (!currentBranch) {
        return appendHistory(s, cmd, 'Switch to a branch before rebasing.', true);
      }
      if (currentBranch === targetName) {
        return appendHistory(s, cmd, `Already on '${targetName}'.`);
      }
      const currTip = s.branches[currentBranch];
      const baseTip = s.branches[targetName];
      if (isAncestor(s, baseTip, currTip)) {
        return appendHistory(s, cmd, `Current branch ${currentBranch} is already up to date.`);
      }
      if (isAncestor(s, currTip, baseTip)) {
        s.branches[currentBranch] = baseTip;
        pushEvent(s, {
          type: 'merge-ff',
          summary: `Fast-forwarded "${currentBranch}" directly onto "${targetName}".`,
          highlightCommitIds: [baseTip],
        });
        return appendHistory(s, cmd, `Fast-forwarded ${currentBranch} to ${targetName}.`);
      }

      const toReplay = getUniqueCommits(s, currTip, baseTip);
      let newParent = baseTip;
      const newIds: string[] = [];
      let lastOldId = currTip;
      for (const oldC of toReplay) {
        // Mark original commit as ghost so learners SEE old vs new hashes side-by-side!
        oldC.ghost = true;
        const replayed: GitCommit = {
          id: nextId(s, `rebase-${oldC.id}-${newParent}`),
          message: oldC.message,
          parents: [newParent],
          timestamp: s.commits.length + 1,
          kind: 'rebase',
          sourceCommitId: oldC.id,
          lane: assignLane(currentBranch),
        };
        s.commits.push(replayed);
        newParent = replayed.id;
        newIds.push(replayed.id);
        lastOldId = oldC.id;
      }
      s.branches[currentBranch] = newParent;
      pushEvent(s, {
        type: 'rebase',
        summary: `Rebased ${newIds.length} commit${newIds.length === 1 ? '' : 's'} onto "${targetName}"! Old commits faded out as ghosts because rebase creates BRAND-NEW commit hashes (${newIds.join(', ')}).`,
        highlightCommitIds: newIds,
        arc: { fromId: lastOldId, toId: newParent, label: 'replayed' },
      });
      return appendHistory(
        s,
        cmd,
        `Successfully rebased and updated refs/heads/${currentBranch} (${newIds.length} commit(s) replayed).`
      );
    }

    case 'cherry-pick': {
      const ref = args[0];
      const srcId = resolveRef(s, ref);
      if (!srcId) {
        return appendHistory(s, cmd, `Bad revision '${ref || ''}'. Check the commit hash on the graph!`, true);
      }
      const src = getCommitById(s, srcId);
      if (!src) {
        return appendHistory(s, cmd, `Commit '${ref}' not found.`, true);
      }
      const currTip = getHeadCommitId(s);
      const branch = getCurrentBranchName(s);
      const copied: GitCommit = {
        id: nextId(s, `cp-${src.id}-${currTip}`),
        message: src.message,
        parents: [currTip],
        timestamp: s.commits.length + 1,
        kind: 'cherry-pick',
        sourceCommitId: src.id,
        lane: branch ? assignLane(branch) : 0,
      };
      s.commits.push(copied);
      if (branch) {
        s.branches[branch] = copied.id;
      } else {
        s.head = { type: 'commit', id: copied.id };
      }
      pushEvent(s, {
        type: 'cherry-pick',
        summary: `Cherry-picked "${src.message}": copied commit ${src.id} onto ${branch || 'HEAD'} as new commit ${copied.id}! The original commit stays untouched on its branch.`,
        highlightCommitIds: [copied.id, src.id],
        arc: { fromId: src.id, toId: copied.id, label: 'copied' },
      });
      return appendHistory(s, cmd, `[${branch || 'HEAD'} ${copied.id}] ${copied.message}`);
    }

    case 'revert': {
      const ref = args[0] || 'HEAD';
      const srcId = resolveRef(s, ref);
      if (!srcId) {
        return appendHistory(s, cmd, `Commit '${ref}' not found.`, true);
      }
      const src = getCommitById(s, srcId);
      if (!src) {
        return appendHistory(s, cmd, `Commit '${ref}' not found.`, true);
      }
      const currTip = getHeadCommitId(s);
      const branch = getCurrentBranchName(s);
      const reverted: GitCommit = {
        id: nextId(s, `rev-${src.id}-${currTip}`),
        message: `Revert "${src.message}"`,
        parents: [currTip],
        timestamp: s.commits.length + 1,
        kind: 'revert',
        sourceCommitId: src.id,
        lane: branch ? assignLane(branch) : 0,
      };
      s.commits.push(reverted);
      if (branch) {
        s.branches[branch] = reverted.id;
      } else {
        s.head = { type: 'commit', id: reverted.id };
      }
      pushEvent(s, {
        type: 'revert',
        summary: `Safe undo! Created new commit ${reverted.id} that reverses ${src.id} while keeping shared history intact.`,
        highlightCommitIds: [reverted.id],
        arc: { fromId: src.id, toId: reverted.id, label: 'reverted' },
      });
      return appendHistory(s, cmd, `[${branch || 'HEAD'} ${reverted.id}] ${reverted.message}`);
    }

    case 'reset': {
      const mode = args.includes('--hard')
        ? 'hard'
        : args.includes('--soft')
        ? 'soft'
        : 'mixed';
      const targetArg = args.find((a) => !a.startsWith('-')) || 'HEAD~1';
      const targetId = resolveRef(s, targetArg);
      if (!targetId) {
        return appendHistory(s, cmd, `Cannot resolve '${targetArg}'.`, true);
      }
      const branch = getCurrentBranchName(s);
      const prevTip = getHeadCommitId(s);
      if (branch) {
        s.branches[branch] = targetId;
      } else {
        s.head = { type: 'commit', id: targetId };
      }
      if (mode === 'soft') {
        if (s.workingFiles[0]) {
          s.workingFiles[0].status = 'staged';
          s.stagedFiles = [{ ...s.workingFiles[0] }];
        }
      } else if (mode === 'hard') {
        s.stagedFiles = [];
        s.workingFiles.forEach((f) => (f.status = 'committed'));
      } else {
        s.stagedFiles = [];
        if (s.workingFiles[0]) s.workingFiles[0].status = 'modified';
      }
      pushEvent(s, {
        type: 'reset',
        summary: `Reset (${mode}) moved ${branch || 'HEAD'} from ${prevTip} back to ${targetId}. ${
          mode === 'soft'
            ? 'Changes remain staged!'
            : mode === 'hard'
            ? 'Working tree & staging changes were discarded.'
            : 'Changes remain unstaged in your working tree.'
        }`,
        highlightCommitIds: [targetId],
      });
      return appendHistory(s, cmd, `HEAD is now at ${targetId}`);
    }

    case 'stash': {
      if (args[0] === 'pop') {
        const entry = s.stash.pop();
        if (!entry) {
          return appendHistory(s, cmd, 'No stash entries found.', true);
        }
        s.workingFiles = entry.files;
        pushEvent(s, {
          type: 'stash-pop',
          summary: `Restored stashed edits back into your working tree!`,
          highlightCommitIds: [getHeadCommitId(s)],
        });
        return appendHistory(s, cmd, `Dropped refs/stash@{0} and restored your working edits.`);
      }
      const dirty = s.workingFiles.filter((f) => f.status !== 'committed');
      if (dirty.length === 0) {
        return appendHistory(s, cmd, 'No local changes to save.');
      }
      s.stash.push({
        message: `WIP on ${getCurrentBranchName(s) || 'HEAD'}`,
        files: s.workingFiles.map((f) => ({ ...f })),
      });
      s.workingFiles.forEach((f) => (f.status = 'committed'));
      s.stagedFiles = [];
      pushEvent(s, {
        type: 'stash',
        summary: `Shelved ${dirty.length} modified file(s) onto the Stash shelf so your working tree is clean!`,
        highlightCommitIds: [getHeadCommitId(s)],
      });
      return appendHistory(s, cmd, `Saved working directory state to stash.`);
    }

    default:
      return appendHistory(
        s,
        cmd,
        `Git command "${sub}" isn't in this simulator yet. Type "help" for available commands.`,
        true
      );
  }
}
