import { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { circleEvents, circles } from '../db/schema';

export async function eventsRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // GET /api/events/recent — feed of recent events across all circles
  server.get(
    '/api/events/recent',
    {
      schema: {
        querystring: z.object({
          limit: z.coerce.number().int().min(1).max(50).default(20),
        }),
        tags: ['events'],
      },
    },
    async (request, reply) => {
      const { limit } = request.query;

      const events = await db
        .select({
          id: circleEvents.id,
          circleId: circleEvents.circleId,
          contractAddress: circleEvents.contractAddress,
          eventType: circleEvents.eventType,
          blockNumber: circleEvents.blockNumber,
          txHash: circleEvents.txHash,
          roundNumber: circleEvents.roundNumber,
          indexedAt: circleEvents.indexedAt,
          circleTitle: circles.title,
        })
        .from(circleEvents)
        .leftJoin(circles, eq(circleEvents.circleId, circles.id))
        .orderBy(desc(circleEvents.indexedAt))
        .limit(limit);

      return reply.send({ events });
    },
  );
}
