import {
  BootstrapPayload,
  ExecutionBundle,
  TablePreview,
  TableSchema,
  TrackSummary,
  VerificationResult,
} from '../types';

const SESSION_KEY = 'lbc_session_id';

export function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = 's' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-session-id': getSessionId(),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  listTracks: () => request<{ tracks: TrackSummary[] }>('/api/tracks'),
  bootstrap: (trackId = 'mysql-8.4') =>
    request<BootstrapPayload>(`/api/tracks/${trackId}/bootstrap`),
  getSchema: (trackId = 'mysql-8.4') =>
    request<{ schema: TableSchema[] }>(`/api/tracks/${trackId}/schema`),
  previewTable: (trackId: string, tableName: string, limit = 12) =>
    request<TablePreview>(`/api/tracks/${trackId}/tables/${encodeURIComponent(tableName)}/preview?limit=${limit}`),
  execute: (trackId: string, sql: string) =>
    request<ExecutionBundle>(`/api/tracks/${trackId}/execute`, {
      method: 'POST',
      body: JSON.stringify({ sql, includeTrace: true, includeExplain: true }),
    }),
  verify: (trackId: string, challengeId: string, sql: string, drillId?: string | null) =>
    request<{ bundle: ExecutionBundle; verification: VerificationResult }>(
      `/api/tracks/${trackId}/verify`,
      {
        method: 'POST',
        body: JSON.stringify({ challengeId, drillId: drillId || undefined, sql }),
      }
    ),
  resetSandbox: (trackId = 'mysql-8.4') =>
    request<{ ok: boolean; schema: TableSchema[] }>(`/api/tracks/${trackId}/reset`, {
      method: 'POST',
    }),
};
