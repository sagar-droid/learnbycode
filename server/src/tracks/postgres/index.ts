import { TrackManifest } from '../../core/types';
import { PostgresQueryEngine } from './engine';
import { postgresChallenges } from './challenges';
import { postgresCommands } from './commands';

export function createPostgresTrack(): TrackManifest {
  return {
    id: 'postgres-17',
    name: 'PostgreSQL 17',
    badge: 'Live • JSONB & GIN',
    status: 'live',
    description:
      'Real PostgreSQL 17 execution with strict typing, ILIKE, arrays, JSONB, GIN indexes, DISTINCT ON, FILTER (WHERE ...), and MySQL comparison notes.',
    datasetName: 'WorkGrid',
    datasetDescription:
      'A SaaS & analytics schema built around native PostgreSQL features: JSONB payloads, TEXT[] arrays, TIMESTAMPTZ, NUMERIC, and 600 unindexed audit_logs rows.',
    engine: new PostgresQueryEngine(),
    challenges: postgresChallenges,
    commands: postgresCommands,
  };
}
