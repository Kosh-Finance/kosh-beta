import {
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  bigint,
  jsonb,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// All Kosh tables live in the `kosh` schema to avoid collision with
// existing tables in the shared Supabase project.
export const koshSchema = pgSchema('kosh');

// ─── circles ────────────────────────────────────────────────
// Public metadata about each KoshCircle contract instance.
// Chain state (status, round, etc.) is materialized here from the indexer.

export const circles = koshSchema.table(
  'circles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contractAddress: text('contract_address').unique().notNull(),
    variant: integer('variant').notNull(), // 4 | 8 | 16
    title: text('title').notNull(),
    description: text('description'),
    organizerAlias: text('organizer_alias'),
    organizerWalletPrefix: text('organizer_wallet_prefix'), // first 8 chars only
    category: text('category').default('general'),
    maxMembers: integer('max_members').notNull(),
    contributionAmountTdust: text('contribution_amount_tdust').notNull(), // bigint as string
    totalRounds: integer('total_rounds').notNull(),
    roundDurationDays: integer('round_duration_days').notNull(),
    status: text('status').notNull().default('open'), // open | active | complete | defaulted
    currentRound: integer('current_round').default(0),
    memberCount: integer('member_count').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
    createdBlock: bigint('created_block', { mode: 'number' }).notNull(),
    lastSyncedBlock: bigint('last_synced_block', { mode: 'number' }).notNull(),
  },
  (table) => [
    index('idx_circles_status').on(table.status),
    index('idx_circles_category').on(table.category),
    index('idx_circles_variant').on(table.variant),
    index('idx_circles_contribution').on(table.contributionAmountTdust),
    index('idx_circles_created_at').on(table.createdAt),
  ],
);

// ─── circle_events ───────────────────────────────────────────
// Materialized chain events for fast querying.

export const circleEvents = koshSchema.table(
  'circle_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    circleId: uuid('circle_id').references(() => circles.id, { onDelete: 'cascade' }),
    contractAddress: text('contract_address').notNull(),
    eventType: text('event_type').notNull(), // created | joined | contributed | payout_claimed | default_reported | receipt_generated
    blockNumber: bigint('block_number', { mode: 'number' }).notNull(),
    txHash: text('tx_hash').notNull(),
    roundNumber: integer('round_number'),
    defaulterHash: text('defaulter_hash'), // only for default events
    metadata: jsonb('metadata'),
    indexedAt: timestamp('indexed_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('idx_circle_events_circle_id').on(table.circleId),
    index('idx_circle_events_contract').on(table.contractAddress),
    index('idx_circle_events_type').on(table.eventType),
    index('idx_circle_events_block').on(table.blockNumber),
  ],
);

// ─── completion_receipts ─────────────────────────────────────
// Public registry of participation proof hashes.
// Used by the reputation verification API.

export const completionReceipts = koshSchema.table(
  'completion_receipts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    receiptHash: text('receipt_hash').unique().notNull(),
    circleId: uuid('circle_id').references(() => circles.id),
    contractAddress: text('contract_address').notNull(),
    totalRounds: integer('total_rounds').notNull(),
    roundsCompleted: integer('rounds_completed').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).defaultNow(),
    recordedBlock: bigint('recorded_block', { mode: 'number' }).notNull(),
  },
  (table) => [
    uniqueIndex('idx_receipts_hash').on(table.receiptHash),
    index('idx_receipts_circle_id').on(table.circleId),
  ],
);

// ─── user_aliases ────────────────────────────────────────────
// Optional self-chosen display names. Not identity-linking.

export const userAliases = koshSchema.table('user_aliases', {
  walletAddress: text('wallet_address').primaryKey(),
  alias: text('alias').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// ─── indexer_state ───────────────────────────────────────────
// Tracks the last processed block for the indexer worker.
// Single-row table (id always = 1).

export const indexerState = koshSchema.table(
  'indexer_state',
  {
    id: integer('id').primaryKey().default(1),
    lastProcessedBlock: bigint('last_processed_block', { mode: 'number' }).notNull().default(0),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [check('indexer_state_single_row', sql`${table.id} = 1`)],
);

// Type exports for use in routes and services
export type Circle = typeof circles.$inferSelect;
export type NewCircle = typeof circles.$inferInsert;
export type CircleEvent = typeof circleEvents.$inferSelect;
export type NewCircleEvent = typeof circleEvents.$inferInsert;
export type CompletionReceipt = typeof completionReceipts.$inferSelect;
export type NewCompletionReceipt = typeof completionReceipts.$inferInsert;
export type UserAlias = typeof userAliases.$inferSelect;
export type IndexerState = typeof indexerState.$inferSelect;
