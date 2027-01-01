import React, { useMemo } from 'react';
import { ArrowRight, GitCommitHorizontal } from 'lucide-react';
import {
  GitCommit,
  GitState,
  getActiveBranchChain,
  getCurrentBranchName,
  getHeadCommitId,
} from './gitEngine';

interface GitGraphVisualizerProps {
  state: GitState;
}

const NODE_R = 7.5;
const ROW_SPACING = 36;
const LANE_SPACING = 34;
const PAD_LEFT = 24;
const PAD_TOP = 20;

interface PositionedCommit {
  commit: GitCommit;
  x: number;
  y: number;
  row: number;
}

interface BranchStub {
  name: string;
  baseId: string;
  lane: number;
  isHead: boolean;
  x: number;
  y: number;
}

export const GitGraphVisualizer: React.FC<GitGraphVisualizerProps> = ({ state }) => {
  const headId = getHeadCommitId(state);
  const activeBranch = getCurrentBranchName(state);
  const activeChain = useMemo(() => getActiveBranchChain(state), [state]);

  // Vertical layout at crisp 1:1 pixel scale (NEVER stretched to giant size on wide monitors!)
  const { positioned, posMap, stubs, textStartX, width, height } = useMemo(() => {
    const newestFirst = [...state.commits].sort((a, b) => b.timestamp - a.timestamp);

    const secondaryStubs: BranchStub[] = [];
    const mainTip = state.branches.main;
    const branchEntries = Object.entries(state.branches);
    let nextStubLane = 1;

    const hasTopStub = branchEntries.some(
      ([name, cid]) =>
        name !== 'main' &&
        cid === mainTip &&
        !state.commits.some((c) => !c.ghost && c.lane > 0 && c.parents.includes(cid))
    );
    const commitRowOffset = hasTopStub ? 1 : 0;

    const list: PositionedCommit[] = [];
    const map = new Map<string, PositionedCommit>();

    newestFirst.forEach((c, idx) => {
      const row = idx + commitRowOffset;
      const lane = c.ghost ? Math.max(1, c.lane) : c.lane;
      const x = PAD_LEFT + lane * LANE_SPACING;
      const y = PAD_TOP + row * ROW_SPACING;
      const item: PositionedCommit = { commit: c, x, y, row };
      list.push(item);
      map.set(c.id, item);
    });

    const usedLanes = new Set<number>(newestFirst.map((c) => c.lane));
    for (const [bName, cid] of branchEntries) {
      if (bName === 'main') continue;
      const sameAsMain = cid === mainTip;
      const tipCommit = map.get(cid);
      const branchHasOwnTip =
        tipCommit && tipCommit.commit.lane > 0 && !tipCommit.commit.ghost;
      if (sameAsMain && !branchHasOwnTip && tipCommit) {
        let stubLane = nextStubLane;
        while (usedLanes.has(stubLane) && stubLane < 3) stubLane += 1;
        nextStubLane = stubLane + 1;
        usedLanes.add(stubLane);

        const stubRow = Math.max(0, tipCommit.row - 1);
        secondaryStubs.push({
          name: bName,
          baseId: cid,
          lane: stubLane,
          isHead: activeBranch === bName,
          x: PAD_LEFT + stubLane * LANE_SPACING,
          y: PAD_TOP + stubRow * ROW_SPACING,
        });
      }
    }

    const maxLane = Math.max(
      0,
      ...list.map((p) => (p.commit.ghost ? Math.max(1, p.commit.lane) : p.commit.lane)),
      ...secondaryStubs.map((st) => st.lane)
    );
    const maxRow = Math.max(
      list.length > 0 ? list[list.length - 1].row : 0,
      ...secondaryStubs.map((st) => (st.y - PAD_TOP) / ROW_SPACING)
    );

    const tStartX =
      PAD_LEFT + (maxLane + 1) * LANE_SPACING + (state.lastEvent?.arc ? 56 : 18);
    const totalW = Math.max(540, tStartX + 430);
    const totalH = Math.max(120, PAD_TOP + maxRow * ROW_SPACING + 22);

    return {
      positioned: list,
      posMap: map,
      stubs: secondaryStubs,
      textStartX: tStartX,
      width: totalW,
      height: totalH,
    };
  }, [state.commits, state.branches, activeBranch, state.lastEvent?.arc]);

  const stubBranchNames = useMemo(() => new Set(stubs.map((s) => s.name)), [stubs]);

  const labelsByCommit = useMemo(() => {
    const map = new Map<string, { name: string; isHead: boolean }[]>();
    for (const [bName, cid] of Object.entries(state.branches)) {
      if (stubBranchNames.has(bName)) continue;
      const arr = map.get(cid) || [];
      arr.push({
        name: bName,
        isHead: state.head.type === 'branch' && state.head.name === bName,
      });
      map.set(cid, arr);
    }
    return map;
  }, [state.branches, state.head, stubBranchNames]);

  const dirtyFiles = state.workingFiles.filter(
    (f) => f.status === 'modified' || f.status === 'untracked'
  );
  const committedFiles = state.workingFiles.filter((f) => f.status === 'committed');
  const eventKey = state.lastEvent?.id ?? 0;

  return (
    <div className="flex flex-col h-full min-h-0 bg-surface-0">
      {/* Live Explanation Banner */}
      <div className="shrink-0 px-5 py-2.5 border-b border-surface-3 bg-surface-1 flex items-center gap-3">
        <div className="w-6 h-6 rounded-md bg-accent-muted border border-accent/25 flex items-center justify-center shrink-0">
          <GitCommitHorizontal className="w-3.5 h-3.5 text-accent-soft" />
        </div>
        <p className="text-[12.5px] text-ink-2 leading-snug">
          {state.lastEvent?.summary || 'Run a Git command below to watch the graph animate.'}
        </p>
      </div>

      {/* Crisp 1:1 Vertical SVG Commit Graph (Newest at top → Oldest at bottom) */}
      <div className="flex-1 overflow-auto min-h-[160px] px-5 py-3">
        <div className="text-[10.5px] text-ink-4 mb-1.5 flex items-center justify-between">
          <span>↑ newest commit</span>
          <span>
            Active branch:{' '}
            <strong className="font-mono text-ink-2">
              {activeBranch || 'detached HEAD'}
            </strong>
          </span>
        </div>

        <svg
          key={eventKey}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block overflow-visible"
          role="img"
          aria-label="Vertical interactive Git commit graph"
        >
          <style>{`
            @keyframes gitNodePop {
              0% { transform: scale(0.45); opacity: 0; }
              70% { transform: scale(1.1); opacity: 1; }
              100% { transform: scale(1); opacity: 1; }
            }
            @keyframes gitEdgeDraw {
              from { stroke-dashoffset: 1; }
              to { stroke-dashoffset: 0; }
            }
            @keyframes gitDashFlow {
              from { stroke-dashoffset: 16; }
              to { stroke-dashoffset: 0; }
            }
            .git-node-new {
              transform-box: fill-box;
              transform-origin: center;
              animation: gitNodePop 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            .git-edge {
              stroke-dasharray: 1;
              animation: gitEdgeDraw 0.38s ease-out forwards;
            }
            .git-arc {
              stroke-dasharray: 4 3;
              animation: gitDashFlow 0.9s linear infinite;
            }
          `}</style>

          {/* Subtle vertical lane guides */}
          {[0, 1, 2].map((laneIdx) => {
            const x = PAD_LEFT + laneIdx * LANE_SPACING;
            const used =
              positioned.some((p) => p.commit.lane === laneIdx) ||
              stubs.some((s) => s.lane === laneIdx);
            if (!used) return null;
            return (
              <line
                key={`vrail-${laneIdx}`}
                x1={x}
                y1={10}
                x2={x}
                y2={height - 10}
                stroke="rgb(var(--surface-3))"
                strokeWidth={1}
                strokeDasharray="2 4"
              />
            );
          })}

          {/* Parent → Child Commit Curves */}
          {positioned.map(({ commit, x, y }) =>
            commit.parents.map((pid, pIdx) => {
              const parent = posMap.get(pid);
              if (!parent) return null;
              const isHighlighted = state.lastEvent?.highlightCommitIds.includes(commit.id);
              const onActivePath = activeChain.has(commit.id) && activeChain.has(pid);
              const midY = (y + parent.y) / 2;
              const d =
                parent.x === x
                  ? `M ${parent.x} ${parent.y} L ${x} ${y}`
                  : `M ${parent.x} ${parent.y} C ${parent.x} ${midY}, ${x} ${midY}, ${x} ${y}`;

              return (
                <path
                  key={`${commit.id}-${pid}-${pIdx}`}
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={
                    commit.ghost
                      ? 'rgb(var(--surface-4))'
                      : onActivePath || isHighlighted
                      ? 'rgb(var(--accent))'
                      : 'rgb(var(--ink-4))'
                  }
                  strokeWidth={commit.ghost ? 1.4 : onActivePath ? 2 : 1.5}
                  strokeOpacity={commit.ghost ? 0.45 : onActivePath ? 1 : 0.35}
                  strokeDasharray={commit.ghost ? '3 3' : undefined}
                  className={isHighlighted && !commit.ghost ? 'git-edge' : undefined}
                />
              );
            })
          )}

          {/* Diverging Branch Stubs (shown immediately on `git branch` / `git checkout -b`) */}
          {stubs.map((st) => {
            const base = posMap.get(st.baseId);
            if (!base) return null;
            const midY = (base.y + st.y) / 2;
            const d = `M ${base.x} ${base.y} C ${base.x} ${midY}, ${st.x} ${midY}, ${st.x} ${st.y}`;
            const labelText = st.isHead ? `HEAD → ${st.name}` : st.name;
            const badgeW = Math.max(54, labelText.length * 6.5 + 14);

            return (
              <g key={`stub-${st.name}`}>
                <path
                  d={d}
                  pathLength={1}
                  fill="none"
                  stroke={st.isHead ? 'rgb(var(--accent))' : 'rgb(var(--ink-4))'}
                  strokeWidth={st.isHead ? 1.8 : 1.4}
                  strokeDasharray="3 3"
                  strokeOpacity={st.isHead ? 0.95 : 0.6}
                  className="git-edge"
                />
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={NODE_R}
                  fill={st.isHead ? 'rgb(var(--accent-muted))' : 'rgb(var(--surface-1))'}
                  stroke={st.isHead ? 'rgb(var(--accent))' : 'rgb(var(--ink-4))'}
                  strokeWidth={1.8}
                  strokeDasharray="2.5 2.5"
                  className="git-node-new"
                />
                <g transform={`translate(${textStartX}, ${st.y})`} className="git-node-new">
                  <rect
                    x={0}
                    y={-10}
                    width={badgeW}
                    height={20}
                    rx={10}
                    fill={st.isHead ? 'rgb(var(--cta-bg))' : 'rgb(var(--accent-muted))'}
                    stroke={st.isHead ? 'rgb(var(--cta-bg))' : 'rgb(var(--accent))'}
                    strokeWidth={1}
                  />
                  <text
                    x={badgeW / 2}
                    y={3.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight={600}
                    fill={st.isHead ? 'rgb(var(--cta-fg))' : 'rgb(var(--accent-soft))'}
                  >
                    {labelText}
                  </text>
                  <text
                    x={badgeW + 10}
                    y={3.5}
                    fontSize="11.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fontStyle="italic"
                    fill="rgb(var(--ink-3))"
                  >
                    {st.isHead
                      ? 'diverged here — next commit lands on this branch'
                      : `branch pointer at ${st.baseId}`}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Animated Curved Arc for Rebase / Cherry-Pick / Revert */}
          {state.lastEvent?.arc && (() => {
            const from = posMap.get(state.lastEvent.arc.fromId);
            const to = posMap.get(state.lastEvent.arc.toId);
            if (!from || !to) return null;
            const ctrlX = Math.max(from.x, to.x) + 32;
            const ctrlY = (from.y + to.y) / 2;
            const labelW = Math.max(46, state.lastEvent.arc.label.length * 5.8 + 10);
            return (
              <g>
                <path
                  d={`M ${from.x + NODE_R} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x + NODE_R} ${to.y}`}
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth={1.5}
                  className="git-arc"
                />
                <rect
                  x={ctrlX - labelW / 2 - 2}
                  y={ctrlY - 8}
                  width={labelW}
                  height={15}
                  rx={7.5}
                  fill="rgb(var(--surface-0))"
                  stroke="rgb(var(--accent) / 0.35)"
                  strokeWidth={1}
                />
                <text
                  x={ctrlX - 2}
                  y={ctrlY + 2.5}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight={600}
                  fill="rgb(var(--accent-soft))"
                >
                  {state.lastEvent.arc.label}
                </text>
              </g>
            );
          })()}

          {/* Commit Nodes + Right-Hand Details Row */}
          {positioned.map(({ commit, x, y }) => {
            const isHighlighted = Boolean(
              state.lastEvent?.highlightCommitIds.includes(commit.id)
            );
            const onActiveChain = activeChain.has(commit.id);
            const isMerge = commit.kind === 'merge';
            const isHeadCommit = commit.id === headId;
            const isDetachedHead = state.head.type === 'commit' && isHeadCommit;
            const labels = labelsByCommit.get(commit.id) || [];
            const nodeOpacity = commit.ghost ? 0.38 : onActiveChain ? 1 : 0.42;

            let cursorX = textStartX;
            const msgText = `${commit.message}${commit.ghost ? ' (old hash)' : ''}`;

            return (
              <g
                key={commit.id}
                className={isHighlighted ? 'git-node-new' : undefined}
                style={{ opacity: nodeOpacity }}
              >
                {isHeadCommit && !commit.ghost && stubs.every((s) => !s.isHead) && (
                  <circle cx={x} cy={y} r={NODE_R + 5} fill="rgb(var(--accent-muted))" />
                )}

                {isMerge && (
                  <circle
                    cx={x}
                    cy={y}
                    r={NODE_R + 3}
                    fill="none"
                    stroke="rgb(var(--accent))"
                    strokeWidth={1.4}
                  />
                )}

                <circle
                  cx={x}
                  cy={y}
                  r={NODE_R}
                  fill={
                    commit.ghost
                      ? 'rgb(var(--surface-2))'
                      : isHeadCommit && stubs.every((s) => !s.isHead)
                      ? 'rgb(var(--accent))'
                      : onActiveChain
                      ? 'rgb(var(--surface-1))'
                      : 'rgb(var(--surface-2))'
                  }
                  stroke={
                    commit.ghost
                      ? 'rgb(var(--surface-4))'
                      : isDetachedHead
                      ? 'rgb(var(--danger-icon))'
                      : onActiveChain
                      ? 'rgb(var(--accent))'
                      : 'rgb(var(--ink-4))'
                  }
                  strokeWidth={1.8}
                  strokeDasharray={commit.ghost ? '2.5 2' : undefined}
                />

                <text
                  x={cursorX}
                  y={y + 4}
                  fontSize="11.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight={onActiveChain ? 600 : 400}
                  fill={
                    commit.ghost
                      ? 'rgb(var(--ink-4))'
                      : onActiveChain
                      ? 'rgb(var(--accent-soft))'
                      : 'rgb(var(--ink-3))'
                  }
                >
                  {commit.id}
                </text>
                {(() => {
                  cursorX += 64;
                  return null;
                })()}

                <text
                  x={cursorX}
                  y={y + 4}
                  fontSize="12.5"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight={onActiveChain ? 500 : 400}
                  fill={commit.ghost ? 'rgb(var(--ink-4))' : 'rgb(var(--ink-1))'}
                >
                  {msgText}
                </text>
                {(() => {
                  cursorX += msgText.length * 6.8 + 12;
                  return null;
                })()}

                {labels.map((lbl) => {
                  const text = lbl.isHead ? `HEAD → ${lbl.name}` : lbl.name;
                  const badgeW = Math.max(48, text.length * 6.5 + 14);
                  const bx = cursorX;
                  cursorX += badgeW + 6;
                  return (
                    <g key={lbl.name}>
                      <rect
                        x={bx}
                        y={y - 10}
                        width={badgeW}
                        height={20}
                        rx={10}
                        fill={lbl.isHead ? 'rgb(var(--cta-bg))' : 'rgb(var(--surface-2))'}
                        stroke={lbl.isHead ? 'rgb(var(--cta-bg))' : 'rgb(var(--surface-4))'}
                        strokeWidth={1}
                      />
                      <text
                        x={bx + badgeW / 2}
                        y={y + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight={600}
                        fill={lbl.isHead ? 'rgb(var(--cta-fg))' : 'rgb(var(--ink-3))'}
                      >
                        {text}
                      </text>
                    </g>
                  );
                })}

                {isDetachedHead && (
                  <g>
                    <rect
                      x={cursorX}
                      y={y - 10}
                      width={48}
                      height={20}
                      rx={10}
                      fill="rgb(var(--danger-bg))"
                      stroke="rgb(var(--danger-border))"
                      strokeWidth={1}
                    />
                    <text
                      x={cursorX + 24}
                      y={y + 3.5}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={600}
                      fill="rgb(var(--danger-text))"
                    >
                      HEAD
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact Three-Zone Strip */}
      <div className="shrink-0 px-5 py-2.5 border-t border-surface-3 bg-surface-1/70 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 text-xs">
        <div className="rounded-lg border border-surface-3 bg-surface-0 px-3 py-1.5 min-h-[42px]">
          <div className="text-[10px] font-medium uppercase tracking-wider text-ink-4 mb-0.5">
            Working Tree
          </div>
          <div className="flex flex-wrap gap-1">
            {dirtyFiles.length === 0 ? (
              <span className="text-[11px] text-ink-4 italic">clean</span>
            ) : (
              dirtyFiles.map((f) => (
                <span
                  key={f.name}
                  className="px-1.5 py-0.5 rounded bg-danger-bg border border-danger-border font-mono text-[10.5px] text-danger-text"
                >
                  {f.name}
                </span>
              ))
            )}
          </div>
        </div>

        <ArrowRight className="w-3.5 h-3.5 text-ink-4 shrink-0" />

        <div className="rounded-lg border border-surface-3 bg-surface-0 px-3 py-1.5 min-h-[42px]">
          <div className="text-[10px] font-medium uppercase tracking-wider text-ink-4 mb-0.5">
            Staging Area
          </div>
          <div className="flex flex-wrap gap-1">
            {state.stagedFiles.length === 0 ? (
              <span className="text-[11px] text-ink-4 italic">empty</span>
            ) : (
              state.stagedFiles.map((f) => (
                <span
                  key={f.name}
                  className="px-1.5 py-0.5 rounded bg-accent-muted border border-accent/30 font-mono text-[10.5px] text-accent-soft"
                >
                  {f.name}
                </span>
              ))
            )}
          </div>
        </div>

        <ArrowRight className="w-3.5 h-3.5 text-ink-4 shrink-0" />

        <div className="rounded-lg border border-surface-3 bg-surface-0 px-3 py-1.5 min-h-[42px]">
          <div className="text-[10px] font-medium uppercase tracking-wider text-ink-4 mb-0.5">
            Repository ({state.commits.filter((c) => !c.ghost).length})
          </div>
          <div className="flex flex-wrap gap-1">
            {committedFiles.slice(0, 3).map((f) => (
              <span
                key={f.name}
                className="px-1.5 py-0.5 rounded bg-surface-2 border border-surface-3 font-mono text-[10.5px] text-ink-2"
              >
                {f.name}
              </span>
            ))}
            {state.stash.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-accent-muted font-mono text-[10.5px] text-accent-soft">
                stash:{state.stash.length}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
