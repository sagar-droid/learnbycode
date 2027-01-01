import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { config } from './config';
import { getTrack, listAllTracksSummary, registerTrack } from './core/registry';
import { createMySqlTrack } from './tracks/mysql';
import { createPostgresTrack } from './tracks/postgres';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Register tracks
const mysqlTrack = createMySqlTrack();
const postgresTrack = createPostgresTrack();
registerTrack(mysqlTrack);
registerTrack(postgresTrack);

// Helper to resolve sessionId cleanly from header or body/query
function resolveSessionId(req: express.Request): string {
  const fromHeader = req.header('x-session-id');
  const fromBody = req.body?.sessionId;
  const fromQuery = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  return (fromHeader || fromBody || fromQuery || 'default').slice(0, 32);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'learnbycode-sql-api' });
});

app.get('/api/tracks', (_req, res) => {
  res.json({ tracks: listAllTracksSummary() });
});

app.get('/api/tracks/:trackId/bootstrap', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  const sessionId = resolveSessionId(req);
  try {
    const schema = await track.engine.getSchema(sessionId);
    res.json({
      track: {
        id: track.id,
        name: track.name,
        badge: track.badge,
        status: track.status,
        description: track.description,
        datasetName: track.datasetName,
        datasetDescription: track.datasetDescription,
      },
      schema,
      challenges: track.challenges.map((c) => ({
        id: c.id,
        number: c.number,
        module: c.module,
        moduleOrder: c.moduleOrder,
        title: c.title,
        difficulty: c.difficulty,
        kind: c.kind,
        summary: c.summary,
        prompt: c.prompt,
        realWorldImpact: c.realWorldImpact,
        starterSql: c.starterSql,
        buggySql: c.buggySql,
        syntaxBlocks: c.syntaxBlocks,
        context: c.context,
        practice: c.practice?.map((p) => ({
          id: p.id,
          title: p.title,
          difficulty: p.difficulty,
          prompt: p.prompt,
          starterSql: p.starterSql,
          buggySql: p.buggySql,
          solutionSql: p.solutionSql,
          hint: p.hint,
          takeaway: p.takeaway,
          assertion: p.assertion,
        })),
        solutionSql: c.solutionSql,
        hints: c.hints,
        whyItWorks: c.whyItWorks,
        relatedCommandIds: c.relatedCommandIds,
        touchedLayers: c.touchedLayers,
        tablesInvolved: c.tablesInvolved,
        assertion: c.assertion,
        requiresDdlReset: c.requiresDdlReset,
      })),
      commands: track.commands,
    });
  } catch (err: any) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: err?.message || 'Failed to initialize track sandbox' });
  }
});

app.get('/api/tracks/:trackId/schema', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  try {
    const schema = await track.engine.getSchema(resolveSessionId(req));
    res.json({ schema });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to load schema' });
  }
});

app.get('/api/tracks/:trackId/tables/:tableName/preview', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  const limit = Number(req.query.limit || 12);
  try {
    const preview = await track.engine.previewTable(
      resolveSessionId(req),
      req.params.tableName,
      Number.isFinite(limit) ? limit : 12
    );
    res.json(preview);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to preview table' });
  }
});

app.post('/api/tracks/:trackId/execute', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  const sql = typeof req.body?.sql === 'string' ? req.body.sql : '';
  const includeTrace = req.body?.includeTrace !== false;
  const includeExplain = req.body?.includeExplain !== false;

  try {
    const bundle = await track.engine.execute(resolveSessionId(req), sql, {
      includeTrace,
      includeExplain,
    });
    res.json(bundle);
  } catch (err: any) {
    console.error('Execute error:', err);
    res.status(500).json({ error: err?.message || 'Query execution failed' });
  }
});

app.post('/api/tracks/:trackId/verify', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  const { challengeId, drillId, sql } = req.body || {};
  const challenge = track.challenges.find((c) => c.id === challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });

  let targetChallenge = challenge;
  if (drillId) {
    const drill = challenge.practice?.find((p) => p.id === drillId);
    if (!drill) return res.status(404).json({ error: 'Practice drill not found' });
    targetChallenge = {
      ...challenge,
      id: drill.id,
      title: drill.title,
      prompt: drill.prompt,
      starterSql: drill.starterSql,
      buggySql: drill.buggySql,
      solutionSql: drill.solutionSql,
      expectedQuery: drill.expectedQuery,
      whyItWorks: drill.takeaway,
      assertion: drill.assertion || { mode: 'rows', orderMatters: false },
    };
  }

  try {
    const result = await track.engine.verifyChallenge(
      resolveSessionId(req),
      targetChallenge,
      typeof sql === 'string' ? sql : ''
    );
    res.json(result);
  } catch (err: any) {
    console.error('Verify error:', err);
    res.status(500).json({ error: err?.message || 'Verification failed' });
  }
});

app.post('/api/tracks/:trackId/reset', async (req, res) => {
  const track = getTrack(req.params.trackId);
  if (!track) return res.status(404).json({ error: 'Track not found' });

  try {
    const sessionId = resolveSessionId(req);
    await track.engine.resetSandbox(sessionId);
    const schema = await track.engine.getSchema(sessionId);
    res.json({ ok: true, schema });
  } catch (err: any) {
    console.error('Reset error:', err);
    res.status(500).json({ error: err?.message || 'Failed to reset sandbox' });
  }
});

// Serve built frontend in production
const webDist = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

async function start() {
  try {
    await mysqlTrack.engine.initTemplate();
    console.log(`[MySQL] Template database "${config.mysql.templateDb}" is ready.`);
  } catch (err) {
    console.error('[MySQL] Failed to initialize template database. Is MySQL 8.4 running?', err);
  }

  try {
    await postgresTrack.engine.initTemplate();
    console.log(`[Postgres] Template database "${config.postgres.templateDb}" is ready.`);
  } catch (err) {
    console.error('[Postgres] Failed to initialize template database. Is PostgreSQL 17 running?', err);
  }

  app.listen(config.port, () => {
    console.log(`LearnByCode API listening on http://localhost:${config.port}`);
  });
}

start();
