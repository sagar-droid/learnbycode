import { TrackManifest } from '../../core/types';
import { MySqlQueryEngine } from './engine';
import { mysqlChallenges } from './challenges';
import { mysqlCommands } from './commands';

export function createMySqlTrack(): TrackManifest {
  return {
    id: 'mysql-8.4',
    name: 'MySQL 8.4',
    badge: 'Live • InnoDB',
    status: 'live',
    description:
      'Real MySQL 8.4 execution with live clause-by-clause visual tracing, EXPLAIN plan analysis, smart Error Coach, and 24 real-world debugging labs.',
    datasetName: 'ShopPulse',
    datasetDescription:
      'A realistic multi-tenant e-commerce + internal ops database seeded with intentional NULLs, end-of-month timestamps, JOIN fan-out traps, JSON columns, recursive categories, and 600 unindexed activity logs.',
    engine: new MySqlQueryEngine(),
    challenges: mysqlChallenges,
    commands: mysqlCommands,
  };
}
