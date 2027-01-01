export type TrackId = 'mysql-8.4' | 'postgres-17';

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  key: string; // PRI | UNI | MUL | ''
  defaultValue: string | null;
  extra: string;
  references?: { table: string; column: string };
}

export interface IndexInfo {
  name: string;
  unique: boolean;
  columns: string[];
  type: string;
}

export interface TableSchema {
  name: string;
  rowCount: number;
  engine?: string;
  description?: string;
  columns: ColumnInfo[];
  indexes: IndexInfo[];
}

export interface ErrorDiagnosis {
  code: number | string;
  sqlState?: string;
  rawMessage: string;
  title: string;
  explanation: string;
  howToFix: string[];
  relatedCommandId?: string;
  relatedChallengeId?: string;
}

export interface DiffRow {
  kind: 'added' | 'removed' | 'modified';
  row: Record<string, unknown>;
  previousRow?: Record<string, unknown>;
  changedColumns?: string[];
}

export interface MutationDiff {
  table: string;
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
  rows: DiffRow[];
}

export interface QueryResult {
  sql: string;
  statementType: 'SELECT' | 'EXPLAIN' | 'SHOW' | 'DESCRIBE' | 'INSERT' | 'UPDATE' | 'DELETE' | 'DDL' | 'OTHER';
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  totalRows?: number;
  truncated?: boolean;
  affectedRows?: number;
  durationMs: number;
  warnings: string[];
  error?: ErrorDiagnosis;
  mutationDiff?: MutationDiff;
}

export interface TraceStep {
  id: string;
  clause: 'FROM' | 'JOIN' | 'WHERE' | 'GROUP BY' | 'HAVING' | 'WINDOW' | 'SELECT' | 'DISTINCT' | 'ORDER BY' | 'LIMIT' | 'CTE' | 'UNION';
  order: number;
  title: string;
  expression: string;
  explanation: string;
  rowCountBefore: number;
  rowCountAfter: number;
  columns: string[];
  rows: Record<string, unknown>[];
  droppedSample?: Record<string, unknown>[];
  warning?: string;
  isFanOut?: boolean;
  executedSql: string;
  durationMs: number;
}

export interface TraceResult {
  supported: boolean;
  reason?: string;
  steps: TraceStep[];
  clauseOrderNote: string;
  touchedLayers: MySqlLayerId[];
}

export interface ExplainNode {
  id: string;
  operation: string;
  table?: string;
  accessType?: string; // const | eq_ref | ref | range | index | ALL
  possibleKeys?: string[];
  chosenKey?: string | null;
  keyLength?: string | null;
  rowsExamined?: number;
  rowsProduced?: number;
  filteredPct?: number;
  cost?: number;
  usedColumns?: string[];
  attachedCondition?: string;
  flags: {
    label: string;
    severity: 'good' | 'warn' | 'bad';
    detail: string;
  }[];
  children: ExplainNode[];
}

export interface ExplainResult {
  supported: boolean;
  reason?: string;
  summary: string;
  healthScore: 'good' | 'warn' | 'bad';
  root?: ExplainNode;
  rawJson?: unknown;
  rawTree?: string;
  insights: {
    severity: 'good' | 'warn' | 'bad';
    title: string;
    detail: string;
  }[];
}

export type MySqlLayerId =
  | 'connection'
  | 'parser'
  | 'optimizer'
  | 'executor'
  | 'innodb_buffer'
  | 'innodb_btree'
  | 'innodb_logs';

export interface CommandReference {
  id: string;
  name: string;
  category: 'Querying' | 'Filtering' | 'Joins' | 'Aggregation' | 'Modern SQL' | 'Performance' | 'DML & DDL';
  summary: string;
  syntax: string;
  example: string;
  whyItWorks: string;
  touchedLayers: MySqlLayerId[];
  gotchas: {
    title: string;
    detail: string;
    challengeId?: string;
  }[];
  postgresNote: string;
}

export interface ChallengeAssertion {
  mode: 'rows' | 'explain' | 'both' | 'error-avoided';
  orderMatters?: boolean;
  requireColumns?: string[];
  numericTolerance?: number;
  explainChecks?: {
    forbidAccessTypes?: string[];
    requireAccessTypes?: string[];
    requireKeyUsed?: boolean;
    forbidFilesort?: boolean;
    forbidTemporary?: boolean;
    maxRowsExamined?: number;
    targetTable?: string;
  };
}

export interface SyntaxBlock {
  heading: string;
  description: string;
  label: string;
  code: string;
}

export interface SyntaxBreakdownItem {
  token: string;
  meaning: string;
}

export interface ComparisonNote {
  label: string;
  code?: string;
  text: string;
}

export interface LessonContext {
  background: string;
  syntaxBreakdown: SyntaxBreakdownItem[];
  whenToUse: string[];
  whyThisWay: string;
  compareNote?: ComparisonNote;
}

export interface PracticeDrill {
  id: string;
  title: string;
  difficulty: 'Warm-up' | 'Practice' | 'Deep dive';
  prompt: string;
  starterSql: string;
  buggySql?: string;
  solutionSql: string;
  expectedQuery: string;
  hint: string;
  takeaway: string;
  assertion?: ChallengeAssertion;
}

export interface Challenge {
  id: string;
  number: number;
  module: string;
  moduleOrder: number;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  kind: 'build' | 'break-and-fix';
  summary: string;
  prompt: string;
  realWorldImpact: string;
  starterSql: string;
  buggySql?: string;
  syntaxBlocks?: SyntaxBlock[];
  context?: LessonContext;
  practice?: PracticeDrill[];
  solutionSql: string;
  expectedQuery?: string; // Executed on template DB to compute canonical expected result
  setupSql?: string; // Optional extra note/reset needed
  hints: string[];
  whyItWorks: string;
  relatedCommandIds: string[];
  touchedLayers: MySqlLayerId[];
  tablesInvolved: string[];
  assertion: ChallengeAssertion;
  requiresDdlReset?: boolean;
}

export interface VerificationResult {
  passed: boolean;
  headline: string;
  checks: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
  expectedColumns?: string[];
  expectedRows?: Record<string, unknown>[];
  expectedRowCount?: number;
  actualRowCount?: number;
  explanation?: string;
}

export interface ExecutionBundle {
  query: QueryResult;
  trace?: TraceResult;
  explain?: ExplainResult;
  touchedLayers: MySqlLayerId[];
}

export interface TablePreview {
  table: string;
  columns: string[];
  rows: Record<string, unknown>[];
  totalRows: number;
}

export interface QueryEngine {
  initTemplate(): Promise<void>;
  ensureSandbox(sessionId: string): Promise<string>;
  resetSandbox(sessionId: string): Promise<string>;
  getSchema(sessionId: string): Promise<TableSchema[]>;
  previewTable(sessionId: string, tableName: string, limit?: number): Promise<TablePreview>;
  execute(sessionId: string, sql: string, options?: { includeTrace?: boolean; includeExplain?: boolean }): Promise<ExecutionBundle>;
  executeOnTemplate(sql: string): Promise<QueryResult>;
  verifyChallenge(sessionId: string, challenge: Challenge, userSql: string): Promise<{ bundle: ExecutionBundle; verification: VerificationResult }>;
}

export interface TrackManifest {
  id: TrackId;
  name: string;
  badge: string;
  status: 'live' | 'coming-soon';
  description: string;
  datasetName: string;
  datasetDescription: string;
  engine: QueryEngine;
  challenges: Challenge[];
  commands: CommandReference[];
}
