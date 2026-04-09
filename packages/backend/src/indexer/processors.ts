import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { circles, circleEvents, completionReceipts } from '../db/schema';
import type { Logger } from 'pino';

// ─── Event Processor ─────────────────────────────────────────
// Each function handles one type of contract event from the Midnight indexer.

export interface ContractEvent {
  type: string;
  contractAddress: string;
  blockNumber: number;
  txHash: string;
  data: Record<string, unknown>;
}

export async function processEvent(event: ContractEvent, logger: Logger): Promise<void> {
  logger.debug({ type: event.type, address: event.contractAddress }, 'Processing event');

  try {
    switch (event.type) {
      case 'createCircle':
        await processCreateCircle(event);
        break;
      case 'joinCircle':
        await processJoinCircle(event);
        break;
      case 'contribute':
        await processContribute(event);
        break;
      case 'claimPayout':
        await processClaimPayout(event);
        break;
      case 'reportDefault':
        await processReportDefault(event);
        break;
      case 'generateCompletionReceipt':
        await processCompletionReceipt(event);
        break;
      default:
        logger.warn({ type: event.type }, 'Unknown event type');
    }
  } catch (err) {
    logger.error({ err, event }, 'Failed to process event');
    throw err;
  }
}

async function processCreateCircle(event: ContractEvent): Promise<void> {
  // Circle was already registered via POST /api/circles when the organizer submitted.
  // Here we just update the tx hash and confirmed block if needed.
  await db
    .update(circles)
    .set({
      lastSyncedBlock: event.blockNumber,
      updatedAt: new Date(),
    })
    .where(eq(circles.contractAddress, event.contractAddress));

  await db
    .update(circleEvents)
    .set({ txHash: event.txHash })
    .where(
      eq(circleEvents.contractAddress, event.contractAddress),
    );
}

async function processJoinCircle(event: ContractEvent): Promise<void> {
  const [circle] = await db
    .select({ id: circles.id, maxMembers: circles.maxMembers })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  if (!circle) return;

  // Check if this join fills the circle
  const [currentState] = await db
    .select({ memberCount: circles.memberCount, maxMembers: circles.maxMembers })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  const willFill =
    currentState != null &&
    currentState.memberCount != null &&
    currentState.memberCount + 1 >= currentState.maxMembers;

  if (willFill) {
    await db
      .update(circles)
      .set({
        memberCount: sql`${circles.memberCount} + 1`,
        status: 'active',
        currentRound: 1,
        lastSyncedBlock: event.blockNumber,
        updatedAt: new Date(),
      })
      .where(eq(circles.contractAddress, event.contractAddress));
  } else {
    await db
      .update(circles)
      .set({
        memberCount: sql`${circles.memberCount} + 1`,
        lastSyncedBlock: event.blockNumber,
        updatedAt: new Date(),
      })
      .where(eq(circles.contractAddress, event.contractAddress));
  }

  await db.insert(circleEvents).values({
    circleId: circle.id,
    contractAddress: event.contractAddress,
    eventType: 'joined',
    blockNumber: event.blockNumber,
    txHash: event.txHash,
    metadata: {},
  });
}

async function processContribute(event: ContractEvent): Promise<void> {
  const [circle] = await db
    .select({ id: circles.id, currentRound: circles.currentRound })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  if (!circle) return;

  await db.insert(circleEvents).values({
    circleId: circle.id,
    contractAddress: event.contractAddress,
    eventType: 'contributed',
    blockNumber: event.blockNumber,
    txHash: event.txHash,
    roundNumber: circle.currentRound,
    metadata: {},
  });

  await db
    .update(circles)
    .set({ lastSyncedBlock: event.blockNumber, updatedAt: new Date() })
    .where(eq(circles.contractAddress, event.contractAddress));
}

async function processClaimPayout(event: ContractEvent): Promise<void> {
  const [circle] = await db
    .select({ id: circles.id, currentRound: circles.currentRound, totalRounds: circles.totalRounds })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  if (!circle) return;

  const claimedRound = (event.data.roundNumber as number) ?? circle.currentRound;
  const isLastRound = claimedRound >= circle.totalRounds;

  await db
    .update(circles)
    .set({
      currentRound: isLastRound ? circle.totalRounds : claimedRound + 1,
      status: isLastRound ? 'complete' : 'active',
      lastSyncedBlock: event.blockNumber,
      updatedAt: new Date(),
    })
    .where(eq(circles.contractAddress, event.contractAddress));

  await db.insert(circleEvents).values({
    circleId: circle.id,
    contractAddress: event.contractAddress,
    eventType: 'payout_claimed',
    blockNumber: event.blockNumber,
    txHash: event.txHash,
    roundNumber: claimedRound,
    metadata: {},
  });
}

async function processReportDefault(event: ContractEvent): Promise<void> {
  const [circle] = await db
    .select({ id: circles.id, currentRound: circles.currentRound })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  if (!circle) return;

  const defaulterHash = (event.data.defaulterHash as string) ?? null;

  await db
    .update(circles)
    .set({
      status: 'defaulted',
      lastSyncedBlock: event.blockNumber,
      updatedAt: new Date(),
    })
    .where(eq(circles.contractAddress, event.contractAddress));

  await db.insert(circleEvents).values({
    circleId: circle.id,
    contractAddress: event.contractAddress,
    eventType: 'default_reported',
    blockNumber: event.blockNumber,
    txHash: event.txHash,
    roundNumber: circle.currentRound,
    defaulterHash,
    metadata: { defaulterHash },
  });
}

async function processCompletionReceipt(event: ContractEvent): Promise<void> {
  const [circle] = await db
    .select({ id: circles.id, totalRounds: circles.totalRounds })
    .from(circles)
    .where(eq(circles.contractAddress, event.contractAddress));

  if (!circle) return;

  const receiptHash = event.data.receiptHash as string;
  if (!receiptHash) return;

  // Upsert receipt (idempotent)
  await db
    .insert(completionReceipts)
    .values({
      receiptHash,
      circleId: circle.id,
      contractAddress: event.contractAddress,
      totalRounds: circle.totalRounds,
      roundsCompleted: circle.totalRounds,
      recordedBlock: event.blockNumber,
    })
    .onConflictDoNothing();

  await db.insert(circleEvents).values({
    circleId: circle.id,
    contractAddress: event.contractAddress,
    eventType: 'receipt_generated',
    blockNumber: event.blockNumber,
    txHash: event.txHash,
    metadata: { receiptHash },
  });
}
