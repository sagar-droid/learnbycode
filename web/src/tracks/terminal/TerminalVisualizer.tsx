import React, { useEffect, useState } from 'react';
import { ArrowRight, FileText, Folder, FolderOpen, Terminal } from 'lucide-react';
import { FsNode, TerminalState } from './terminalEngine';

interface TerminalVisualizerProps {
  state: TerminalState;
}

interface TreeRowProps {
  node: FsNode;
  absPath: string;
  depth: number;
  cwd: string;
  highlights: Set<string>;
  showHidden: boolean;
  onSelectFile: (path: string, content: string) => void;
}

const TreeRow: React.FC<TreeRowProps> = ({
  node,
  absPath,
  depth,
  cwd,
  highlights,
  showHidden,
  onSelectFile,
}) => {
  const isDir = node.type === 'dir';
  const isCwd = absPath === cwd;
  const isHighlighted = highlights.has(absPath);

  const children = isDir
    ? Object.values(node.children || {})
        .filter((c) => showHidden || !c.name.startsWith('.'))
        .sort((a, b) =>
          a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1
        )
    : [];

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (!isDir) onSelectFile(absPath, node.content ?? '');
        }}
        style={{ paddingLeft: `${12 + depth * 18}px` }}
        className={`w-full pr-3 py-1 rounded-md flex items-center justify-between gap-2 text-left transition text-[12px] font-mono ${
          isCwd
            ? 'bg-accent-muted text-ink-1 font-semibold'
            : isHighlighted
            ? 'bg-surface-2 text-accent-soft font-medium'
            : isDir
            ? 'text-ink-2 hover:bg-surface-2/60'
            : 'text-ink-3 hover:bg-surface-2/60 hover:text-ink-1 cursor-pointer'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {isDir ? (
            isCwd ? (
              <FolderOpen className="w-3.5 h-3.5 text-accent shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-ink-4 shrink-0" />
            )
          ) : (
            <FileText className="w-3.5 h-3.5 text-ink-4 shrink-0" />
          )}
          <span className="truncate">
            {node.name || '/'}
            {isDir && node.name ? '/' : ''}
          </span>
          {isCwd && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-cta-bg text-cta-fg font-semibold shrink-0">
              you are here
            </span>
          )}
        </span>

        {!isDir && (
          <span className="text-[10.5px] text-ink-4 shrink-0">
            {node.permissions}
          </span>
        )}
      </button>

      {isDir &&
        children.map((child) => {
          const childPath = absPath === '/' ? `/${child.name}` : `${absPath}/${child.name}`;
          return (
            <TreeRow
              key={childPath}
              node={child}
              absPath={childPath}
              depth={depth + 1}
              cwd={cwd}
              highlights={highlights}
              showHidden={showHidden}
              onSelectFile={onSelectFile}
            />
          );
        })}
    </div>
  );
};

export const TerminalVisualizer: React.FC<TerminalVisualizerProps> = ({ state }) => {
  const [selectedStage, setSelectedStage] = useState(0);
  const [preview, setPreview] = useState<{ path: string; content: string } | null>(null);

  useEffect(() => {
    setSelectedStage(state.lastEvent?.pipeStages ? state.lastEvent.pipeStages.length - 1 : 0);
    if (state.lastEvent?.previewFile) {
      setPreview(state.lastEvent.previewFile);
    }
  }, [state.lastEvent]);

  const highlights = new Set(state.lastEvent?.highlightPaths || []);
  const homeNode = state.root.children?.home?.children?.learner || state.root;
  const startPath = homeNode === state.root ? '/' : '/home/learner';
  const pipeStages = state.lastEvent?.pipeStages;

  return (
    <div className="flex flex-col h-full min-h-0 bg-surface-0">
      {/* Calm Live Explanation Strip */}
      <div className="shrink-0 px-5 py-2.5 border-b border-surface-3 bg-surface-1 flex items-center gap-3">
        <div className="w-6 h-6 rounded-md bg-accent-muted border border-accent/25 flex items-center justify-center shrink-0">
          <Terminal className="w-3.5 h-3.5 text-accent-soft" />
        </div>
        <p className="text-[12.5px] text-ink-2 leading-snug">
          {state.lastEvent?.summary || 'Type a Linux command below to watch the filesystem update live.'}
        </p>
      </div>

      {/* Interactive Pipe Flow Breakdown (shown automatically whenever `|` is used!) */}
      {pipeStages && pipeStages.length > 1 && (
        <div className="shrink-0 px-5 py-3 border-b border-surface-3 bg-surface-1/60 space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {pipeStages.map((st, idx) => {
              const active = idx === selectedStage;
              return (
                <React.Fragment key={idx}>
                  <button
                    onClick={() => setSelectedStage(idx)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-mono border transition flex items-center gap-1.5 ${
                      active
                        ? 'bg-accent-muted border-accent/40 text-ink-1 font-medium'
                        : 'bg-surface-2 border-surface-3 text-ink-3 hover:text-ink-1'
                    }`}
                  >
                    <span>
                      {idx + 1}. {st.command}
                    </span>
                    <span className="opacity-70">{st.lineCount}L</span>
                  </button>
                  {idx < pipeStages.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-ink-4 shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <pre className="rounded-lg border border-surface-3 bg-surface-code px-3 py-2 font-mono text-[11.5px] text-ink-2 max-h-20 overflow-auto whitespace-pre-wrap">
            {pipeStages[Math.min(selectedStage, pipeStages.length - 1)]?.preview || '(empty)'}
          </pre>
        </div>
      )}

      {/* Split: Live File Tree + Quiet File Preview */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        <div className="flex-1 overflow-y-auto px-3 py-2.5">
          <div className="px-3 pb-1.5 flex items-center justify-between text-[10.5px] text-ink-4">
            <span>Live filesystem</span>
            <span className="font-mono">{state.cwd}</span>
          </div>
          <TreeRow
            node={homeNode}
            absPath={startPath}
            depth={0}
            cwd={state.cwd}
            highlights={highlights}
            showHidden={state.showHiddenInTree}
            onSelectFile={(path, content) => setPreview({ path, content })}
          />
        </div>

        {preview && (
          <div className="md:w-[44%] border-t md:border-t-0 md:border-l border-surface-3 bg-surface-code flex flex-col min-h-[110px]">
            <div className="shrink-0 px-3 py-1.5 border-b border-surface-3 bg-surface-1 flex items-center justify-between text-[11px] font-mono text-ink-3">
              <span className="truncate">{preview.path}</span>
              <button
                onClick={() => setPreview(null)}
                className="text-ink-4 hover:text-ink-1 ml-2"
              >
                ×
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-3 font-mono text-[11.5px] text-ink-2 leading-relaxed whitespace-pre-wrap">
              {preview.content || '(empty file)'}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
