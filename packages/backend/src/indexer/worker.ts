/**
 * Event Indexer Worker
 *
 * Polls the Midnight GraphQL indexer every 5 seconds for new blocks.
 * Materializes KoshCircle contract events into our PostgreSQL database.
 *
 * Uses BullMQ for reliable job processing (survives crashes/restarts).
 */

import { Queue, Worker, Job } from 'bullmq';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { indexerState } from '../db/schema';
import { processEvent, type ContractEvent } from './processors';
import type { Logger } from 'pino';

const POLL_INTERVAL_MS = 5_000;
const INDEXER_QUEUE_NAME = 'kosh-indexer';

// ─── GraphQL query for contract events ───────────────────────
// Adjust field names to match actual Midnight indexer schema.
// See: https://docs.midnight.network/api-reference/midnight-js

const GET_EVENTS_QUERY = `
  query GetContractEvents($fromBlock: BigInt!, $toBlock: BigInt!, $contractType: String!) {
    contractEvents(
      fromBlock: $fromBlock
      toBlock: $toBlock
      filter: { contractType: $contractType }
    ) {
      type
      contractAddress
      blockNumber
      transactionHash
      data
    }
  }
`;

const GET_CURRENT_BLOCK_QUERY = `
  query GetCurrentBlock {
    chainInfo {
      bestBlock
    }
  }
`;

async function fetchCurrentBlock(indexerUrl: string): Promise<number> {
  const res = await fetch(indexerUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: GET_CURRENT_BLOCK_QUERY }),
  });
  const json = await res.json() as { data: { chainInfo: { bestBlock: number } } };
  return json.data?.chainInfo?.bestBlock ?? 0;
}

async function fetchEvents(
  indexerUrl: string,
  fromBlock: number,
  toBlock: number,
): Promise<ContractEvent[]> {
  const res = await fetch(indexerUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: GET_EVENTS_QUERY,
      variables: {
        fromBlock: fromBlock.toString(),
        toBlock: toBlock.toString(),
        contractType: 'KoshCircle',
      },
    }),
  });

  const json = await res.json() as {
    data: {
      contractEvents: Array<{
        type: string;
        contractAddress: string;
        blockNumber: number;
        transactionHash: string;
        data: Record<string, unknown>;
      }>;
    };
  };

  return (json.data?.contractEvents ?? []).map((e) => ({
    type: e.type,
    contractAddress: e.contractAddress,
    blockNumber: e.blockNumber,
    txHash: e.transactionHash,
    data: e.data,
  }));
}

async function getLastProcessedBlock(): Promise<number> {
  const [state] = await db.select().from(indexerState).where(eq(indexerState.id, 1));
  return state?.lastProcessedBlock ?? 0;
}

async function setLastProcessedBlock(block: number): Promise<void> {
  await db
    .insert(indexerState)
    .values({ id: 1, lastProcessedBlock: block, lastSyncedAt: new Date() })
    .onConflictDoUpdate({
      target: indexerState.id,
      set: { lastProcessedBlock: block, lastSyncedAt: new Date() },
    });
}

// ─── Main Polling Loop ────────────────────────────────────────

export async function startIndexerWorker(logger: Logger): Promise<void> {
  const indexerUrl = process.env.INDEXER_URL;
  const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';

  if (!indexerUrl) {
    logger.warn('INDEXER_URL not set — indexer worker disabled');
    return;
  }

  const queue = new Queue(INDEXER_QUEUE_NAME, {
    connection: { url: redisUrl },
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    },
  });

  // BullMQ worker that processes indexing jobs
  const worker = new Worker<{ fromBlock: number; toBlock: number }>(
    INDEXER_QUEUE_NAME,
    async (job: Job<{ fromBlock: number; toBlock: number }>) => {
      const { fromBlock, toBlock } = job.data;
      logger.info({ fromBlock, toBlock }, 'Indexing block range');

      const events = await fetchEvents(indexerUrl, fromBlock, toBlock);
      logger.debug({ count: events.length }, 'Events fetched');

      for (const event of events) {
        await processEvent(event, logger);
      }

      await setLastProcessedBlock(toBlock);
    },
    { connection: { url: redisUrl }, concurrency: 1 },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Indexer job failed');
  });

  // Polling loop — enqueues jobs for new blocks
  async function poll() {
    try {
      const lastBlock = await getLastProcessedBlock();
      const currentBlock = await fetchCurrentBlock(indexerUrl!);

      if (currentBlock > lastBlock) {
        // Process in chunks of 100 blocks
        const chunkSize = 100;
        for (let from = lastBlock + 1; from <= currentBlock; from += chunkSize) {
          const to = Math.min(from + chunkSize - 1, currentBlock);
          await queue.add('index-blocks', { fromBlock: from, toBlock: to });
        }
      }
    } catch (err) {
      logger.error({ err }, 'Indexer poll error');
    }
  }

  // Start polling
  logger.info({ interval: POLL_INTERVAL_MS }, 'Indexer worker started');
  await poll(); // immediate first run
  setInterval(poll, POLL_INTERVAL_MS);
}
