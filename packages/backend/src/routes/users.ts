import { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { eq, count } from 'drizzle-orm';
import { db } from '../db/client';
import { userAliases, completionReceipts } from '../db/schema';

export async function usersRoutes(app: FastifyInstance) {
  const server = app.withTypeProvider<ZodTypeProvider>();

  // GET /api/users/:wallet — public profile
  server.get(
    '/api/users/:wallet',
    {
      schema: {
        params: z.object({ wallet: z.string().min(10) }),
        tags: ['users'],
      },
    },
    async (request, reply) => {
      const { wallet } = request.params;

      const [alias] = await db
        .select()
        .from(userAliases)
        .where(eq(userAliases.walletAddress, wallet));

      // Count public receipts (no wallet linkage — receipts are anonymous)
      // NOTE: In real implementation, receipts don't link to wallet addresses.
      // This endpoint returns only the alias for now.

      return reply.send({
        walletAddress: wallet,
        alias: alias?.alias ?? null,
        createdAt: alias?.createdAt ?? null,
      });
    },
  );

  // POST /api/users/alias — set display alias
  server.post(
    '/api/users/alias',
    {
      schema: {
        body: z.object({
          walletAddress: z.string().min(10),
          alias: z
            .string()
            .min(2)
            .max(40)
            .regex(/^[a-zA-Z0-9_\- ]+$/, 'Alias can only contain letters, numbers, spaces, _ and -'),
        }),
        tags: ['users'],
      },
    },
    async (request, reply) => {
      const { walletAddress, alias } = request.body;

      const [upserted] = await db
        .insert(userAliases)
        .values({ walletAddress, alias })
        .onConflictDoUpdate({
          target: userAliases.walletAddress,
          set: { alias, updatedAt: new Date() },
        })
        .returning();

      return reply.status(200).send(upserted);
    },
  );
}
