import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { circlesRoutes } from './routes/circles';
import { eventsRoutes } from './routes/events';
import { reputationRoutes } from './routes/reputation';
import { usersRoutes } from './routes/users';
import { startIndexerWorker } from './indexer/worker';
import { db } from './db/client';
import { indexerState } from './db/schema';
import { eq } from 'drizzle-orm';

const loggerConfig = {
  level: process.env.LOG_LEVEL ?? 'info',
  ...(process.env.NODE_ENV !== 'production'
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true },
        },
      }
    : {}),
};

async function main() {
  const app = Fastify({ logger: loggerConfig });
  const logger = app.log;

  // ─── Plugins ─────────────────────────────────────────────────
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    keyGenerator: (req) => req.ip,
  });

  // Zod validation
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // ─── Routes ──────────────────────────────────────────────────
  await app.register(circlesRoutes);
  await app.register(eventsRoutes);
  await app.register(reputationRoutes);
  await app.register(usersRoutes);

  // Health check
  app.get('/api/health', async () => ({ status: 'ok', ts: new Date().toISOString() }));

  // Indexer status
  app.get('/api/indexer/status', async () => {
    const [state] = await db.select().from(indexerState).where(eq(indexerState.id, 1));
    if (!state) {
      return { lastProcessedBlock: 0, lag: null, lastSyncedAt: null };
    }
    return {
      lastProcessedBlock: state.lastProcessedBlock,
      lastSyncedAt: state.lastSyncedAt,
    };
  });

  // ─── Start ────────────────────────────────────────────────────
  const PORT = parseInt(process.env.PORT ?? '3001', 10);
  const HOST = process.env.HOST ?? '0.0.0.0';

  await app.listen({ port: PORT, host: HOST });
  logger.info(`Kosh backend running at http://${HOST}:${PORT}`);

  // Start indexer worker (non-blocking)
  // Skip if DATABASE_URL or INDEXER_URL not set — keeps boot output clean.
  if (process.env.INDEXER_URL && process.env.DATABASE_URL) {
    startIndexerWorker(logger).catch((err) => {
      logger.error({ err }, 'Indexer worker failed');
    });
  } else {
    logger.info('Indexer worker disabled (DATABASE_URL or INDEXER_URL not set)');
  }
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
