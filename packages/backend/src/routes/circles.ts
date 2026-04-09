import { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { eq, and, gte, lte, sql, desc, count } from 'drizzle-orm';
import { db } from '../db/client';
import { circles, circleEvents } from '../db/schema';
import type { CreateCircleRequest } from '@kosh/shared';

const CircleVariantSchema = z.union([z.literal(4), z.literal(8), z.literal(16)]);
const CircleStatusSchema = z.enum(['open', 'active', 'complete', 'defaulted']);
const CircleCategorySchema = z.enum([
  'general',
  'crypto',
  'latam-tanda',
  'africa-stokvel',
  'asia-hui',
  'other',
]);

const CreateCircleBodySchema = z.object({
  contractAddress: z.string().min(10),
  variant: CircleVariantSchema,
  title: z.string().min(1).max(80),
  description: z.string().max(500).optional(),
  organizerAlias: z.string().max(40).optional(),
  organizerWalletPrefix: z.string().length(8).optional(),
  category: CircleCategorySchema.optional().default('general'),
  maxMembers: z.number().int().min(4).max(16),
  contributionAmountTdust: z.string().regex(/^\d+$/),
  totalRounds: z.number().int().min(4).max(16),
  roundDurationDays: z.number().int().min(1).max(90),
  createdBlock: z.number().int().min(0),
});

const ListCirclesQuerySchema = z.object({
  status: CircleStatusSchema.optional(),
  category: CircleCategorySchema.optional(),
  minAmount: z.string().regex(/^\d+$/).optional(),
  maxAmount: z.string().regex(/^\d+$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function circlesRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // GET /api/circles — list with filters
  server.get(
    '/api/circles',
    {
      schema: {
        querystring: ListCirclesQuerySchema,
        tags: ['circles'],
      },
    },
    async (request, reply) => {
      const { status, category, minAmount, maxAmount, page, limit } = request.query;
      const offset = (page - 1) * limit;

      const conditions = [];
      if (status) conditions.push(eq(circles.status, status));
      if (category) conditions.push(eq(circles.category, category));
      if (minAmount) {
        conditions.push(
          sql`CAST(${circles.contributionAmountTdust} AS NUMERIC) >= ${minAmount}`,
        );
      }
      if (maxAmount) {
        conditions.push(
          sql`CAST(${circles.contributionAmountTdust} AS NUMERIC) <= ${maxAmount}`,
        );
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [rows, [{ value: total }]] = await Promise.all([
        db
          .select()
          .from(circles)
          .where(where)
          .orderBy(desc(circles.createdAt))
          .limit(limit)
          .offset(offset),
        db
          .select({ value: count() })
          .from(circles)
          .where(where),
      ]);

      return reply.send({
        circles: rows,
        total: Number(total),
        page,
        limit,
      });
    },
  );

  // GET /api/circles/:address — detail + recent events
  server.get(
    '/api/circles/:address',
    {
      schema: {
        params: z.object({ address: z.string() }),
        tags: ['circles'],
      },
    },
    async (request, reply) => {
      const { address } = request.params;

      const [circle] = await db
        .select()
        .from(circles)
        .where(eq(circles.contractAddress, address));

      if (!circle) {
        return reply.status(404).send({ error: 'Circle not found' });
      }

      const recentEvents = await db
        .select()
        .from(circleEvents)
        .where(eq(circleEvents.contractAddress, address))
        .orderBy(desc(circleEvents.blockNumber))
        .limit(20);

      return reply.send({ ...circle, recentEvents });
    },
  );

  // POST /api/circles — register circle after on-chain deployment
  server.post(
    '/api/circles',
    {
      schema: {
        body: CreateCircleBodySchema,
        tags: ['circles'],
      },
    },
    async (request, reply) => {
      const body = request.body as CreateCircleRequest;

      // Check for duplicate
      const [existing] = await db
        .select({ id: circles.id })
        .from(circles)
        .where(eq(circles.contractAddress, body.contractAddress));

      if (existing) {
        return reply.status(409).send({ error: 'Circle already registered' });
      }

      const [created] = await db
        .insert(circles)
        .values({
          contractAddress: body.contractAddress,
          variant: body.variant,
          title: body.title,
          description: body.description ?? null,
          organizerAlias: body.organizerAlias ?? null,
          organizerWalletPrefix: body.organizerWalletPrefix ?? null,
          category: body.category ?? 'general',
          maxMembers: body.maxMembers,
          contributionAmountTdust: body.contributionAmountTdust,
          totalRounds: body.totalRounds,
          roundDurationDays: body.roundDurationDays,
          status: 'open',
          currentRound: 0,
          memberCount: 0,
          createdBlock: body.createdBlock,
          lastSyncedBlock: body.createdBlock,
        })
        .returning();

      // Also record the creation event
      await db.insert(circleEvents).values({
        circleId: created.id,
        contractAddress: body.contractAddress,
        eventType: 'created',
        blockNumber: body.createdBlock,
        txHash: 'pending', // updated by indexer when confirmed
        metadata: { title: body.title },
      });

      return reply.status(201).send(created);
    },
  );

  // PATCH /api/circles/:address — update metadata (organizer only, no auth for MVP)
  server.patch(
    '/api/circles/:address',
    {
      schema: {
        params: z.object({ address: z.string() }),
        body: z.object({
          title: z.string().min(1).max(80).optional(),
          description: z.string().max(500).optional(),
          organizerAlias: z.string().max(40).optional(),
          category: CircleCategorySchema.optional(),
        }),
        tags: ['circles'],
      },
    },
    async (request, reply) => {
      const { address } = request.params;
      const updates = request.body;

      const [updated] = await db
        .update(circles)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(circles.contractAddress, address))
        .returning();

      if (!updated) {
        return reply.status(404).send({ error: 'Circle not found' });
      }

      return reply.send(updated);
    },
  );

  // GET /api/circles/:address/events — paginated event history
  server.get(
    '/api/circles/:address/events',
    {
      schema: {
        params: z.object({ address: z.string() }),
        querystring: z.object({
          page: z.coerce.number().int().min(1).default(1),
          limit: z.coerce.number().int().min(1).max(100).default(50),
          type: z.enum(['created', 'joined', 'contributed', 'payout_claimed', 'default_reported', 'receipt_generated']).optional(),
        }),
        tags: ['circles'],
      },
    },
    async (request, reply) => {
      const { address } = request.params;
      const { page, limit, type } = request.query;
      const offset = (page - 1) * limit;

      const conditions = [eq(circleEvents.contractAddress, address)];
      if (type) conditions.push(eq(circleEvents.eventType, type));

      const events = await db
        .select()
        .from(circleEvents)
        .where(and(...conditions))
        .orderBy(desc(circleEvents.blockNumber))
        .limit(limit)
        .offset(offset);

      return reply.send({ events, page, limit });
    },
  );
}
