// Pure client-side virtual Linux filesystem & interactive shell simulator
// Supports paths, hidden files, permissions, redirection (>, >>), real pipes (|),
// and emits visual events + pipe stage breakdowns so beginners see every command work live.

export interface FsNode {
  type: 'dir' | 'file';
  name: string;
  permissions: string; // e.g. 'rwxr-xr-x' or 'rw-r--r--'
  content?: string; // for files
  children?: Record<string, FsNode>; // for dirs
}

export interface PipeStage {
  command: string;
  lineCount: number;
  preview: string;
}

export interface TerminalEvent {
  id: number;
  summary: string;
  highlightPaths: string[];
  pipeStages?: PipeStage[];
  previewFile?: { path: string; content: string };
}

export interface TerminalHistoryItem {
  cwd: string;
  command: string;
  output: string;
  isError?: boolean;
}

export interface TerminalState {
  root: FsNode;
  cwd: string; // absolute path like '/home/learner'
  env: Record<string, string>;
  showHiddenInTree: boolean;
  history: TerminalHistoryItem[];
  lastEvent: TerminalEvent | null;
  seq: number;
}

function makeFile(name: string, content: string, permissions = 'rw-r--r--'): FsNode {
  return { type: 'file', name, permissions, content };
}

function makeDir(name: string, children: FsNode[] = [], permissions = 'rwxr-xr-x'): FsNode {
  const map: Record<string, FsNode> = {};
  for (const child of children) map[child.name] = child;
  return { type: 'dir', name, permissions, children: map };
}

export function cloneNode(node: FsNode): FsNode {
  if (node.type === 'file') {
    return { ...node };
  }
  const children: Record<string, FsNode> = {};
  for (const [k, v] of Object.entries(node.children || {})) {
    children[k] = cloneNode(v);
  }
  return { ...node, children };
}

export function cloneTerminalState(s: TerminalState): TerminalState {
  return {
    root: cloneNode(s.root),
    cwd: s.cwd,
    env: { ...s.env },
    showHiddenInTree: s.showHiddenInTree,
    history: s.history.map((h) => ({ ...h })),
    lastEvent: s.lastEvent
      ? {
          ...s.lastEvent,
          highlightPaths: [...s.lastEvent.highlightPaths],
          pipeStages: s.lastEvent.pipeStages?.map((p) => ({ ...p })),
          previewFile: s.lastEvent.previewFile ? { ...s.lastEvent.previewFile } : undefined,
        }
      : null,
    seq: s.seq,
  };
}

export function createBaseFilesystem(): TerminalState {
  const appLog = [
    '2027-01-01 09:00:01 INFO  Server started on port 4000',
    '2027-01-01 09:01:14 INFO  Connected to MySQL 8.4 database',
    '2027-01-01 09:02:08 WARN  Slow query detected (420ms)',
    '2027-01-01 09:03:22 ERROR Failed to connect to Redis cache',
    '2027-01-01 09:04:00 INFO  User alice logged in',
    '2027-01-01 09:05:19 error Retry attempt 1 failed',
    '2027-01-01 09:06:45 INFO  Order ORD-1001 processed',
    '2027-01-01 09:07:10 ERROR Timeout calling payment gateway',
    '2027-01-01 09:08:02 WARN  Memory usage reached 78%',
    '2027-01-01 09:09:30 ERROR Webhook signature mismatch',
    '2027-01-01 09:10:05 INFO  Health check OK',
  ].join('\n');

  const root = makeDir('', [
    makeDir('home', [
      makeDir('learner', [
        makeFile('.bashrc', 'export PATH="/usr/local/bin:$PATH"\nalias ll="ls -la"'),
        makeFile('notes.txt', 'Remember to check server logs\nPractice grep and pipes today'),
        makeFile('temp.log', 'temporary scratch output\nsafe to delete'),
        makeDir('projects', [
          makeDir('shoppulse', [
            makeFile('README.md', '# ShopPulse\nE-commerce backend API\nRun ./deploy.sh to ship'),
            makeFile('.env', 'PORT=4000\nDB_HOST=localhost'),
            makeFile('.gitignore', 'node_modules\n.env\ndist'),
            makeFile('deploy.sh', '#!/bin/bash\necho "Deploying ShopPulse..."\n'),
            makeDir('src', [
              makeFile('server.js', 'const express = require("express");\nconsole.log("Running");'),
              makeFile('routes.js', 'module.exports = function register() {};'),
            ]),
            makeDir('logs', [
              makeFile('app.log', appLog),
              makeFile('access.log', 'GET /api/orders 200\nGET /api/health 200\nPOST /api/login 401'),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);

  return {
    root,
    cwd: '/home/learner',
    env: {
      USER: 'learner',
      HOME: '/home/learner',
      SHELL: '/bin/bash',
    },
    showHiddenInTree: false,
    history: [],
    lastEvent: {
      id: 0,
      summary: 'You are in /home/learner. Type commands below to explore your Linux filesystem!',
      highlightPaths: ['/home/learner'],
    },
    seq: 1,
  };
}

export function resolvePath(cwd: string, target: string, home = '/home/learner'): string {
  if (!target || target === '.') return cwd;
  let expanded = target;
  if (expanded === '~') expanded = home;
  else if (expanded.startsWith('~/')) expanded = home + expanded.slice(1);

  const raw = expanded.startsWith('/') ? expanded : `${cwd}/${expanded}`;
  const parts = raw.split('/');
  const stack: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') stack.pop();
    else stack.push(p);
  }
  return '/' + stack.join('/');
}

export function getNodeAt(root: FsNode, absPath: string): FsNode | null {
  if (absPath === '/' || absPath === '') return root;
  const parts = absPath.split('/').filter(Boolean);
  let curr: FsNode = root;
  for (const p of parts) {
    if (curr.type !== 'dir' || !curr.children?.[p]) return null;
    curr = curr.children[p];
  }
  return curr;
}

function getParentAndName(absPath: string): { parentPath: string; name: string } | null {
  const parts = absPath.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  const name = parts.pop()!;
  return { parentPath: '/' + parts.join('/'), name };
}

function splitTokens(input: string): string[] {
  const matches = input.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  return matches.map((m) => m.replace(/^['"]|['"]$/g, ''));
}

function buildTreeLines(node: FsNode, showHidden: boolean, prefix = ''): string[] {
  const lines: string[] = [];
  if (node.type !== 'dir' || !node.children) return lines;
  const entries = Object.values(node.children)
    .filter((c) => showHidden || !c.name.startsWith('.'))
    .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  entries.forEach((child, idx) => {
    const isLast = idx === entries.length - 1;
    const branch = isLast ? '└── ' : '├── ';
    lines.push(`${prefix}${branch}${child.name}${child.type === 'dir' ? '/' : ''}`);
    if (child.type === 'dir') {
      lines.push(...buildTreeLines(child, showHidden, prefix + (isLast ? '    ' : '│   ')));
    }
  });
  return lines;
}

function globToRegex(glob: string): RegExp {
  const esc = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${esc}$`);
}

function findMatchingPaths(node: FsNode, absPath: string, nameRegex: RegExp, acc: string[]) {
  if (node.type !== 'dir' || !node.children) return;
  for (const child of Object.values(node.children)) {
    const childPath = absPath === '/' ? `/${child.name}` : `${absPath}/${child.name}`;
    if (nameRegex.test(child.name)) acc.push(childPath);
    if (child.type === 'dir') findMatchingPaths(child, childPath, nameRegex, acc);
  }
}

function pushEvent(s: TerminalState, evt: Omit<TerminalEvent, 'id'>) {
  s.seq += 1;
  s.lastEvent = { ...evt, id: s.seq };
}

function addHistory(s: TerminalState, command: string, output: string, isError = false) {
  s.history.push({ cwd: s.cwd, command, output, isError });
  if (s.history.length > 50) s.history = s.history.slice(-50);
}

interface ExecResult {
  output: string;
  isError?: boolean;
  summary?: string;
  highlightPaths?: string[];
  previewFile?: { path: string; content: string };
}

function execSingleCommand(
  s: TerminalState,
  rawCmd: string,
  stdin: string | null
): ExecResult {
  const tokens = splitTokens(rawCmd.trim());
  if (tokens.length === 0) return { output: '' };
  const cmd = tokens[0];
  const args = tokens.slice(1);

  switch (cmd) {
    case 'pwd':
      return {
        output: s.cwd,
        summary: `You are currently inside ${s.cwd}.`,
        highlightPaths: [s.cwd],
      };

    case 'whoami':
      return { output: s.env.USER || 'learner', summary: 'Shows the current logged-in user.' };

    case 'env':
      return {
        output: Object.entries(s.env)
          .map(([k, v]) => `${k}=${v}`)
          .join('\n'),
        summary: 'Printed current environment variables.',
      };

    case 'export': {
      const pair = args[0];
      if (!pair || !pair.includes('=')) {
        return { output: 'Usage: export KEY=VALUE', isError: true };
      }
      const eq = pair.indexOf('=');
      const k = pair.slice(0, eq);
      const v = pair.slice(eq + 1);
      s.env[k] = v;
      return { output: '', summary: `Set environment variable ${k}=${v}.` };
    }

    case 'echo': {
      const text = args
        .join(' ')
        .replace(/\$(\w+)/g, (_, name) => s.env[name] ?? '');
      return { output: text, summary: `Echoed "${text}".` };
    }

    case 'ls': {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const pathArg = args.find((a) => !a.startsWith('-'));
      const targetPath = pathArg ? resolvePath(s.cwd, pathArg, s.env.HOME) : s.cwd;
      const node = getNodeAt(s.root, targetPath);
      if (!node) {
        return { output: `ls: cannot access '${pathArg}': No such file or directory`, isError: true };
      }
      if (node.type === 'file') {
        return { output: node.name, highlightPaths: [targetPath] };
      }
      const showAll = flags.includes('a');
      const longFmt = flags.includes('l');
      if (showAll) s.showHiddenInTree = true;

      const entries = Object.values(node.children || {})
        .filter((c) => showAll || !c.name.startsWith('.'))
        .sort((a, b) => a.name.localeCompare(b.name));

      const out = longFmt
        ? entries
            .map((e) => {
              const typeChar = e.type === 'dir' ? 'd' : '-';
              const size = e.type === 'dir' ? 4096 : (e.content?.length ?? 0);
              return `${typeChar}${e.permissions}  learner  ${String(size).padStart(4)}  ${e.name}${e.type === 'dir' ? '/' : ''}`;
            })
            .join('\n')
        : entries.map((e) => `${e.name}${e.type === 'dir' ? '/' : ''}`).join('  ');

      return {
        output: out || '(empty folder)',
        summary: showAll
          ? `Listed ${entries.length} item(s) including hidden dotfiles in ${targetPath}.`
          : `Listed ${entries.length} item(s) in ${targetPath}.`,
        highlightPaths: [targetPath],
      };
    }

    case 'cd': {
      const target = args[0] || s.env.HOME;
      const nextPath = resolvePath(s.cwd, target, s.env.HOME);
      const node = getNodeAt(s.root, nextPath);
      if (!node) {
        return { output: `cd: ${target}: No such file or directory`, isError: true };
      }
      if (node.type !== 'dir') {
        return { output: `cd: ${target}: Not a directory`, isError: true };
      }
      s.cwd = nextPath;
      return {
        output: '',
        summary: `Moved into ${nextPath}.`,
        highlightPaths: [nextPath],
      };
    }

    case 'tree': {
      const targetPath = args[0] ? resolvePath(s.cwd, args[0], s.env.HOME) : s.cwd;
      const node = getNodeAt(s.root, targetPath);
      if (!node || node.type !== 'dir') {
        return { output: `tree: '${args[0] || '.'}': Not a directory`, isError: true };
      }
      return {
        output: [targetPath, ...buildTreeLines(node, s.showHiddenInTree)].join('\n'),
        summary: `Displayed directory tree of ${targetPath}.`,
        highlightPaths: [targetPath],
      };
    }

    case 'mkdir': {
      const parents = args.includes('-p');
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) return { output: 'mkdir: missing operand', isError: true };
      const absPath = resolvePath(s.cwd, target, s.env.HOME);
      if (parents) {
        const parts = absPath.split('/').filter(Boolean);
        let curr = s.root;
        for (const p of parts) {
          if (!curr.children) curr.children = {};
          if (!curr.children[p]) curr.children[p] = makeDir(p);
          curr = curr.children[p];
        }
        return { output: '', summary: `Created folder ${absPath}.`, highlightPaths: [absPath] };
      }
      const pn = getParentAndName(absPath);
      if (!pn) return { output: 'mkdir: invalid path', isError: true };
      const parent = getNodeAt(s.root, pn.parentPath);
      if (!parent || parent.type !== 'dir') {
        return { output: `mkdir: cannot create directory '${target}': No such file or directory`, isError: true };
      }
      if (parent.children![pn.name]) {
        return { output: `mkdir: cannot create directory '${target}': File exists`, isError: true };
      }
      parent.children![pn.name] = makeDir(pn.name);
      return { output: '', summary: `Created new folder "${pn.name}".`, highlightPaths: [absPath] };
    }

    case 'touch': {
      const target = args[0];
      if (!target) return { output: 'touch: missing file operand', isError: true };
      const absPath = resolvePath(s.cwd, target, s.env.HOME);
      const pn = getParentAndName(absPath);
      if (!pn) return { output: 'touch: invalid path', isError: true };
      const parent = getNodeAt(s.root, pn.parentPath);
      if (!parent || parent.type !== 'dir') {
        return { output: `touch: cannot touch '${target}': No such file or directory`, isError: true };
      }
      if (!parent.children![pn.name]) {
        parent.children![pn.name] = makeFile(pn.name, '');
      }
      return { output: '', summary: `Created file "${pn.name}".`, highlightPaths: [absPath] };
    }

    case 'cat': {
      if (args.length === 0 && stdin !== null) return { output: stdin };
      const target = args[0];
      if (!target) return { output: 'cat: missing file operand', isError: true };
      const absPath = resolvePath(s.cwd, target, s.env.HOME);
      const node = getNodeAt(s.root, absPath);
      if (!node) return { output: `cat: ${target}: No such file or directory`, isError: true };
      if (node.type === 'dir') return { output: `cat: ${target}: Is a directory`, isError: true };
      const content = node.content ?? '';
      return {
        output: content,
        summary: `Read "${node.name}" (${content ? content.split('\n').length : 0} lines).`,
        highlightPaths: [absPath],
        previewFile: { path: absPath, content },
      };
    }

    case 'head':
    case 'tail': {
      let n = 5;
      const nIdx = args.indexOf('-n');
      let fileArg: string | undefined;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n' && args[i + 1]) {
          n = Math.max(1, Number(args[i + 1]) || 5);
          i += 1;
        } else if (/^-\d+$/.test(args[i])) {
          n = Math.max(1, Number(args[i].slice(1)) || 5);
        } else {
          fileArg = args[i];
        }
      }
      let content = stdin ?? '';
      let absPath: string | undefined;
      if (fileArg) {
        absPath = resolvePath(s.cwd, fileArg, s.env.HOME);
        const node = getNodeAt(s.root, absPath);
        if (!node || node.type !== 'file') {
          return { output: `${cmd}: ${fileArg}: No such file`, isError: true };
        }
        content = node.content ?? '';
      }
      const lines = content.split('\n');
      const sliced = cmd === 'head' ? lines.slice(0, n) : lines.slice(-n);
      return {
        output: sliced.join('\n'),
        summary: `Showed the ${cmd === 'head' ? 'first' : 'last'} ${sliced.length} line(s).`,
        highlightPaths: absPath ? [absPath] : [],
      };
    }

    case 'cp':
    case 'mv': {
      const nonFlags = args.filter((a) => !a.startsWith('-'));
      if (nonFlags.length < 2) {
        return { output: `${cmd}: missing destination file operand`, isError: true };
      }
      const srcPath = resolvePath(s.cwd, nonFlags[0], s.env.HOME);
      const srcNode = getNodeAt(s.root, srcPath);
      const srcPn = getParentAndName(srcPath);
      if (!srcNode || !srcPn) {
        return { output: `${cmd}: cannot stat '${nonFlags[0]}': No such file or directory`, isError: true };
      }
      let dstPath = resolvePath(s.cwd, nonFlags[1], s.env.HOME);
      const dstExisting = getNodeAt(s.root, dstPath);
      if (dstExisting && dstExisting.type === 'dir') {
        dstPath = dstPath === '/' ? `/${srcPn.name}` : `${dstPath}/${srcPn.name}`;
      }
      const dstPn = getParentAndName(dstPath);
      if (!dstPn) return { output: `${cmd}: invalid destination`, isError: true };
      const dstParent = getNodeAt(s.root, dstPn.parentPath);
      if (!dstParent || dstParent.type !== 'dir') {
        return { output: `${cmd}: cannot move/copy to '${nonFlags[1]}': No such directory`, isError: true };
      }
      const copied = cloneNode(srcNode);
      copied.name = dstPn.name;
      dstParent.children![dstPn.name] = copied;
      if (cmd === 'mv') {
        const srcParent = getNodeAt(s.root, srcPn.parentPath);
        if (srcParent?.children) delete srcParent.children[srcPn.name];
      }
      return {
        output: '',
        summary:
          cmd === 'cp'
            ? `Copied "${srcPn.name}" → ${dstPath}.`
            : `Moved "${srcPn.name}" → ${dstPath}.`,
        highlightPaths: [dstPath],
      };
    }

    case 'rm': {
      const recursive = args.some((a) => a.startsWith('-') && a.includes('r'));
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) return { output: 'rm: missing operand', isError: true };
      const absPath = resolvePath(s.cwd, target, s.env.HOME);
      const node = getNodeAt(s.root, absPath);
      const pn = getParentAndName(absPath);
      if (!node || !pn) {
        return { output: `rm: cannot remove '${target}': No such file or directory`, isError: true };
      }
      if (node.type === 'dir' && !recursive) {
        return { output: `rm: cannot remove '${target}': Is a directory (use rm -r)`, isError: true };
      }
      const parent = getNodeAt(s.root, pn.parentPath);
      if (parent?.children) delete parent.children[pn.name];
      return { output: '', summary: `Removed "${pn.name}".`, highlightPaths: [pn.parentPath] };
    }

    case 'grep': {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const rest = args.filter((a) => !a.startsWith('-'));
      const pattern = rest[0];
      if (!pattern) return { output: 'Usage: grep [-i|-v|-c|-n] pattern [file]', isError: true };
      const caseIns = flags.includes('i');
      const invert = flags.includes('v');
      const countOnly = flags.includes('c');
      const showNums = flags.includes('n');

      let sourceText = stdin ?? '';
      let absPath: string | undefined;
      if (rest[1]) {
        absPath = resolvePath(s.cwd, rest[1], s.env.HOME);
        const node = getNodeAt(s.root, absPath);
        if (!node || node.type !== 'file') {
          return { output: `grep: ${rest[1]}: No such file`, isError: true };
        }
        sourceText = node.content ?? '';
      }

      const re = new RegExp(pattern, caseIns ? 'i' : '');
      const matched: string[] = [];
      sourceText.split('\n').forEach((line, idx) => {
        const hit = re.test(line);
        if ((hit && !invert) || (!hit && invert)) {
          matched.push(showNums ? `${idx + 1}:${line}` : line);
        }
      });

      return {
        output: countOnly ? String(matched.length) : matched.join('\n'),
        summary: `grep found ${matched.length} matching line(s) for "${pattern}".`,
        highlightPaths: absPath ? [absPath] : [],
      };
    }

    case 'wc': {
      const linesFlag = args.includes('-l');
      const wordsFlag = args.includes('-w');
      const fileArg = args.find((a) => !a.startsWith('-'));
      let text = stdin ?? '';
      if (fileArg) {
        const absPath = resolvePath(s.cwd, fileArg, s.env.HOME);
        const node = getNodeAt(s.root, absPath);
        if (!node || node.type !== 'file') {
          return { output: `wc: ${fileArg}: No such file`, isError: true };
        }
        text = node.content ?? '';
      }
      const trimmed = text.trim();
      const lineCount = trimmed ? text.split('\n').filter((l) => l.length > 0).length : 0;
      const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
      const out = linesFlag
        ? String(lineCount)
        : wordsFlag
        ? String(wordCount)
        : `${lineCount} lines  ${wordCount} words`;
      return { output: out, summary: `Counted ${out}.` };
    }

    case 'sort': {
      const rev = args.includes('-r');
      const lines = (stdin ?? '').split('\n').filter((l) => l.length > 0).sort();
      if (rev) lines.reverse();
      return { output: lines.join('\n'), summary: `Sorted ${lines.length} line(s).` };
    }

    case 'uniq': {
      const lines = (stdin ?? '').split('\n').filter((l) => l.length > 0);
      const out: string[] = [];
      for (const l of lines) {
        if (out[out.length - 1] !== l) out.push(l);
      }
      return { output: out.join('\n'), summary: `Removed consecutive duplicates (${out.length} left).` };
    }

    case 'find': {
      const dirArg = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const nameIdx = args.indexOf('-name');
      const glob = nameIdx >= 0 && args[nameIdx + 1] ? args[nameIdx + 1] : '*';
      const startPath = resolvePath(s.cwd, dirArg, s.env.HOME);
      const startNode = getNodeAt(s.root, startPath);
      if (!startNode || startNode.type !== 'dir') {
        return { output: `find: '${dirArg}': No such directory`, isError: true };
      }
      const hits: string[] = [];
      findMatchingPaths(startNode, startPath, globToRegex(glob), hits);
      return {
        output: hits.join('\n') || '(no matches)',
        summary: `find located ${hits.length} match(es) for "${glob}".`,
        highlightPaths: hits,
      };
    }

    case 'chmod': {
      if (args.length < 2) {
        return { output: 'Usage: chmod +x <file>  (or chmod 755 <file>)', isError: true };
      }
      const mode = args[0];
      const absPath = resolvePath(s.cwd, args[1], s.env.HOME);
      const node = getNodeAt(s.root, absPath);
      if (!node) {
        return { output: `chmod: cannot access '${args[1]}': No such file`, isError: true };
      }
      if (mode === '+x') node.permissions = 'rwxr-xr-x';
      else if (mode === '-x') node.permissions = 'rw-r--r--';
      else if (mode === '755') node.permissions = 'rwxr-xr-x';
      else if (mode === '644') node.permissions = 'rw-r--r--';
      else if (mode === '600') node.permissions = 'rw-------';
      else return { output: `chmod: unsupported mode '${mode}' in simulator (try +x, -x, 755, 644, 600)`, isError: true };
      return {
        output: '',
        summary: `Updated permissions on "${node.name}" to ${node.permissions}.`,
        highlightPaths: [absPath],
      };
    }

    case 'history':
      return {
        output: s.history.map((h, i) => `${String(i + 1).padStart(2)}  ${h.command}`).join('\n'),
        summary: 'Displayed command history.',
      };

    default:
      return {
        output: `${cmd}: command not found. Type "help" to see available commands.`,
        isError: true,
      };
  }
}

export function runTerminalCommand(prevState: TerminalState, rawInput: string): TerminalState {
  const input = rawInput.trim();
  if (!input) return prevState;

  const s = cloneTerminalState(prevState);

  if (input === 'clear') {
    s.history = [];
    return s;
  }

  if (input === 'help') {
    addHistory(
      s,
      input,
      [
        'Navigation:   pwd, ls [-la], cd <dir>, tree',
        'Files:        cat, head [-n N], tail [-n N], touch, mkdir [-p], cp, mv, rm [-r]',
        'Search/Pipes: grep [-i|-v|-c|-n], wc [-l|-w], sort [-r], uniq, find <dir> -name "*.log"',
        'Redirection:  echo "text" > file.txt   |   echo "more" >> file.txt',
        'Permissions:  chmod +x deploy.sh       |   chmod 644 file.txt',
        'Other:        env, export K=V, whoami, history, clear',
      ].join('\n')
    );
    return s;
  }

  // Handle output redirection (> or >>) at the end of the pipeline
  let redirectFile: string | null = null;
  let appendMode = false;
  let commandPart = input;

  const redirMatch = input.match(/^(.*?)\s*(>>|>)\s*([^\s]+)\s*$/);
  if (redirMatch) {
    commandPart = redirMatch[1].trim();
    appendMode = redirMatch[2] === '>>';
    redirectFile = redirMatch[3].replace(/^['"]|['"]$/g, '');
  }

  const segments = commandPart.split('|').map((seg) => seg.trim()).filter(Boolean);
  const pipeStages: PipeStage[] = [];
  let stdin: string | null = null;
  let lastRes: ExecResult = { output: '' };

  for (const seg of segments) {
    const res = execSingleCommand(s, seg, stdin);
    lastRes = res;
    if (res.isError) {
      addHistory(s, input, res.output, true);
      return s;
    }
    const lineCount = res.output.trim() ? res.output.split('\n').filter(Boolean).length : 0;
    pipeStages.push({
      command: seg,
      lineCount,
      preview: res.output,
    });
    stdin = res.output;
  }

  if (redirectFile) {
    const absPath = resolvePath(s.cwd, redirectFile, s.env.HOME);
    const pn = getParentAndName(absPath);
    if (!pn) {
      addHistory(s, input, 'Invalid redirect path.', true);
      return s;
    }
    const parent = getNodeAt(s.root, pn.parentPath);
    if (!parent || parent.type !== 'dir') {
      addHistory(s, input, `bash: ${redirectFile}: No such file or directory`, true);
      return s;
    }
    const existing = parent.children![pn.name];
    const nextContent =
      appendMode && existing && existing.type === 'file'
        ? `${existing.content ? existing.content + '\n' : ''}${lastRes.output}`
        : lastRes.output;
    parent.children![pn.name] = makeFile(pn.name, nextContent, existing?.permissions || 'rw-r--r--');
    addHistory(s, input, '');
    pushEvent(s, {
      summary: appendMode
        ? `Appended output to "${pn.name}".`
        : `Wrote output into "${pn.name}".`,
      highlightPaths: [absPath],
      previewFile: { path: absPath, content: nextContent },
      pipeStages: pipeStages.length > 1 ? pipeStages : undefined,
    });
    return s;
  }

  addHistory(s, input, lastRes.output, false);
  pushEvent(s, {
    summary:
      pipeStages.length > 1
        ? `Piped ${pipeStages.length} commands together! Click any stage below to inspect how the lines transformed.`
        : lastRes.summary || `Ran "${input}".`,
    highlightPaths: lastRes.highlightPaths || [s.cwd],
    previewFile: lastRes.previewFile,
    pipeStages: pipeStages.length > 1 ? pipeStages : undefined,
  });
  return s;
}
