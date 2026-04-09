import { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { completionReceipts, circles } from '../db/schema';

export async function reputationRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // POST /api/reputation/verify — verify a participation proof receipt
  server.post(
    '/api/reputation/verify',
    {
      schema: {
        body: z.object({
          receiptHash: z.string().min(10),
        }),
        tags: ['reputation'],
      },
    },
    async (request, reply) => {
      const { receiptHash } = request.body;

      const [receipt] = await db
        .select({
          id: completionReceipts.id,
          receiptHash: completionReceipts.receiptHash,
          circleId: completionReceipts.circleId,
          contractAddress: completionReceipts.contractAddress,
          totalRounds: completionReceipts.totalRounds,
          roundsCompleted: completionReceipts.roundsCompleted,
          recordedAt: completionReceipts.recordedAt,
          recordedBlock: completionReceipts.recordedBlock,
        })
        .from(completionReceipts)
        .where(eq(completionReceipts.receiptHash, receiptHash));

      if (!receipt) {
        return reply.send({ valid: false, receipt: null });
      }

      return reply.send({ valid: true, receipt });
    },
  );

  // GET /api/reputation/receipt/:hash — lookup a specific receipt
  server.get(
    '/api/reputation/receipt/:hash',
    {
      schema: {
        params: z.object({ hash: z.string() }),
        tags: ['reputation'],
      },
    },
    async (request, reply) => {
      const { hash } = request.params;

      const [receipt] = await db
        .select()
        .from(completionReceipts)
        .where(eq(completionReceipts.receiptHash, hash));

      if (!receipt) {
        return reply.status(404).send({ error: 'Receipt not found' });
      }

      // Include circle info
      const [circle] = await db
        .select({ title: circles.title, status: circles.status })
        .from(circles)
        .where(eq(circles.id, receipt.circleId!));

      return reply.send({ ...receipt, circleTitle: circle?.title ?? null });
    },
  );
}
