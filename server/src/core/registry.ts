import { TrackId, TrackManifest } from './types';

const registry = new Map<TrackId, TrackManifest>();

export function registerTrack(track: TrackManifest): void {
  registry.set(track.id, track);
}

export function getTrack(id: string): TrackManifest | undefined {
  return registry.get(id as TrackId);
}

export function listTracks(): Omit<TrackManifest, 'engine' | 'challenges' | 'commands'>[] {
  return Array.from(registry.values()).map(({ engine, challenges, commands, ...meta }) => ({
    ...meta,
  }));
}

export function listAllTracksSummary() {
  return [
    ...Array.from(registry.values()).map((t) => ({
      id: t.id,
      name: t.name,
      badge: t.badge,
      status: t.status,
      description: t.description,
      datasetName: t.datasetName,
      challengeCount: t.challenges.length,
      commandCount: t.commands.length,
    })),
    {
      id: 'postgres-17' as TrackId,
      name: 'PostgreSQL 17',
      badge: 'Coming Soon',
      status: 'coming-soon' as const,
      description: 'MVCC, JSONB GIN indexes, CTE optimization, lateral joins, and side-by-side MySQL diffs.',
      datasetName: 'WorkGrid (Planned)',
      challengeCount: 0,
      commandCount: 0,
    },
  ];
}
