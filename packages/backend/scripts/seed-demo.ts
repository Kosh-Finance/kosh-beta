/**
 * Seed Demo Circles
 *
 * Creates 4 demo circles in different lifecycle states for investor demos.
 * Run after starting the local Midnight network:
 *
 *   docker-compose -f docker/docker-compose.yml up -d
 *   cd packages/backend && pnpm seed-demo
 *
 * NOTE: This script inserts directly into the database for demo purposes.
 * In production, circles are registered via the API after on-chain deployment.
 */

import 'dotenv/config';
import { db } from '../src/db/client';
import { circles, circleEvents, completionReceipts } from '../src/db/schema';

const DEMO_BLOCK_BASE = 1000;

async function seedDemoCircles() {
  console.log('🌱 Seeding demo circles...');

  // ─── 1. Open Circle — 2 of 4 members joined ───────────────
  const [openCircle] = await db
    .insert(circles)
    .values({
      contractAddress: '0xDEMO_OPEN_0000000000000000000000000000001',
      variant: 4,
      title: 'Crypto Savers Q2',
      description: 'A 4-member circle for crypto enthusiasts. Save 100 tDUST per round across 4 rounds.',
      organizerAlias: 'crypto_alice',
      organizerWalletPrefix: '3xF8a91b',
      category: 'crypto',
      maxMembers: 4,
      contributionAmountTdust: '100000000', // 100 tDUST (in atomic units, 6 decimals)
      totalRounds: 4,
      roundDurationDays: 7,
      status: 'open',
      currentRound: 0,
      memberCount: 2,
      createdBlock: DEMO_BLOCK_BASE,
      lastSyncedBlock: DEMO_BLOCK_BASE + 50,
    })
    .onConflictDoNothing()
    .returning();

  if (openCircle) {
    await db.insert(circleEvents).values([
      {
        circleId: openCircle.id,
        contractAddress: openCircle.contractAddress,
        eventType: 'created',
        blockNumber: DEMO_BLOCK_BASE,
        txHash: '0xDEMO_TX_CREATE_001',
        metadata: { title: openCircle.title },
      },
      {
        circleId: openCircle.id,
        contractAddress: openCircle.contractAddress,
        eventType: 'joined',
        blockNumber: DEMO_BLOCK_BASE + 10,
        txHash: '0xDEMO_TX_JOIN_001',
        metadata: { memberIndex: 0 },
      },
      {
        circleId: openCircle.id,
        contractAddress: openCircle.contractAddress,
        eventType: 'joined',
        blockNumber: DEMO_BLOCK_BASE + 20,
        txHash: '0xDEMO_TX_JOIN_002',
        metadata: { memberIndex: 1 },
      },
    ]).onConflictDoNothing();
    console.log('  ✓ Open circle created (2/4 members)');
  } else {
    console.log('  - Open circle already exists');
  }

  // ─── 2. Active Circle — Round 2, all contributed, ready to claim ───
  const [activeCircle] = await db
    .insert(circles)
    .values({
      contractAddress: '0xDEMO_ACTIVE_000000000000000000000000000002',
      variant: 4,
      title: 'Sunday Savings Club',
      description: 'Weekly savings circle. Round 2 complete — slot 2 holder can claim 400 tDUST now.',
      organizerAlias: 'savings_bob',
      organizerWalletPrefix: '7kL3m28n',
      category: 'general',
      maxMembers: 4,
      contributionAmountTdust: '100000000',
      totalRounds: 4,
      roundDurationDays: 7,
      status: 'active',
      currentRound: 2,
      memberCount: 4,
      createdBlock: DEMO_BLOCK_BASE - 200,
      lastSyncedBlock: DEMO_BLOCK_BASE + 100,
    })
    .onConflictDoNothing()
    .returning();

  if (activeCircle) {
    await db.insert(circleEvents).values([
      {
        circleId: activeCircle.id,
        contractAddress: activeCircle.contractAddress,
        eventType: 'created',
        blockNumber: DEMO_BLOCK_BASE - 200,
        txHash: '0xDEMO_TX_CREATE_002',
        metadata: {},
      },
      // 4 joins
      ...([0, 1, 2, 3] as const).map((i) => ({
        circleId: activeCircle.id,
        contractAddress: activeCircle.contractAddress,
        eventType: 'joined' as const,
        blockNumber: DEMO_BLOCK_BASE - 190 + i * 5,
        txHash: `0xDEMO_TX_JOIN_${String(i + 10).padStart(3, '0')}`,
        metadata: { memberIndex: i },
      })),
      // Round 1: 4 contributions + payout claim
      ...([0, 1, 2, 3] as const).map((i) => ({
        circleId: activeCircle.id,
        contractAddress: activeCircle.contractAddress,
        eventType: 'contributed' as const,
        blockNumber: DEMO_BLOCK_BASE - 150 + i * 2,
        txHash: `0xDEMO_TX_CONTRIB_R1_${String(i).padStart(3, '0')}`,
        roundNumber: 1,
        metadata: {},
      })),
      {
        circleId: activeCircle.id,
        contractAddress: activeCircle.contractAddress,
        eventType: 'payout_claimed',
        blockNumber: DEMO_BLOCK_BASE - 140,
        txHash: '0xDEMO_TX_CLAIM_R1',
        roundNumber: 1,
        metadata: { amount: '400000000' },
      },
      // Round 2: 4 contributions — all done, ready to claim
      ...([0, 1, 2, 3] as const).map((i) => ({
        circleId: activeCircle.id,
        contractAddress: activeCircle.contractAddress,
        eventType: 'contributed' as const,
        blockNumber: DEMO_BLOCK_BASE - 80 + i * 2,
        txHash: `0xDEMO_TX_CONTRIB_R2_${String(i).padStart(3, '0')}`,
        roundNumber: 2,
        metadata: {},
      })),
    ]).onConflictDoNothing();
    console.log('  ✓ Active circle created (round 2, all contributed, payout ready)');
  } else {
    console.log('  - Active circle already exists');
  }

  // ─── 3. Active Circle — Round 3, deadline passed, 3/4 contributed ───
  const [defaultCircle] = await db
    .insert(circles)
    .values({
      contractAddress: '0xDEMO_DEFAULT_00000000000000000000000000003',
      variant: 4,
      title: 'Latam Tanda Alpha',
      description: 'Round 3 has a default. One member failed to contribute. Report the default to continue.',
      organizerAlias: 'tanda_carlos',
      organizerWalletPrefix: '2pR7v49s',
      category: 'latam-tanda',
      maxMembers: 4,
      contributionAmountTdust: '250000000', // 250 tDUST
      totalRounds: 4,
      roundDurationDays: 7,
      status: 'active',
      currentRound: 3,
      memberCount: 4,
      createdBlock: DEMO_BLOCK_BASE - 500,
      lastSyncedBlock: DEMO_BLOCK_BASE + 5,
    })
    .onConflictDoNothing()
    .returning();

  if (defaultCircle) {
    await db.insert(circleEvents).values([
      {
        circleId: defaultCircle.id,
        contractAddress: defaultCircle.contractAddress,
        eventType: 'created',
        blockNumber: DEMO_BLOCK_BASE - 500,
        txHash: '0xDEMO_TX_CREATE_003',
        metadata: {},
      },
      // Rounds 1 and 2 completed successfully
      {
        circleId: defaultCircle.id,
        contractAddress: defaultCircle.contractAddress,
        eventType: 'payout_claimed',
        blockNumber: DEMO_BLOCK_BASE - 400,
        txHash: '0xDEMO_TX_CLAIM_003_R1',
        roundNumber: 1,
        metadata: {},
      },
      {
        circleId: defaultCircle.id,
        contractAddress: defaultCircle.contractAddress,
        eventType: 'payout_claimed',
        blockNumber: DEMO_BLOCK_BASE - 300,
        txHash: '0xDEMO_TX_CLAIM_003_R2',
        roundNumber: 2,
        metadata: {},
      },
      // Round 3: only 3/4 contributed before deadline
      ...([0, 1, 2] as const).map((i) => ({
        circleId: defaultCircle.id,
        contractAddress: defaultCircle.contractAddress,
        eventType: 'contributed' as const,
        blockNumber: DEMO_BLOCK_BASE - 100 + i * 2,
        txHash: `0xDEMO_TX_CONTRIB_R3_${String(i).padStart(3, '0')}`,
        roundNumber: 3,
        metadata: {},
      })),
    ]).onConflictDoNothing();
    console.log('  ✓ Default-pending circle created (round 3, deadline passed, 3/4 contributed)');
  } else {
    console.log('  - Default circle already exists');
  }

  // ─── 4. Complete Circle — All rounds done, receipts available ───
  const [completeCircle] = await db
    .insert(circles)
    .values({
      contractAddress: '0xDEMO_COMPLETE_0000000000000000000000000004',
      variant: 4,
      title: 'Stokvel Pioneers 001',
      description: 'This circle completed all 4 rounds successfully. Generate your participation receipt!',
      organizerAlias: 'diana_pioneer',
      organizerWalletPrefix: '9wT1k33m',
      category: 'africa-stokvel',
      maxMembers: 4,
      contributionAmountTdust: '500000000', // 500 tDUST
      totalRounds: 4,
      roundDurationDays: 30,
      status: 'complete',
      currentRound: 4,
      memberCount: 4,
      createdBlock: DEMO_BLOCK_BASE - 2000,
      lastSyncedBlock: DEMO_BLOCK_BASE - 10,
    })
    .onConflictDoNothing()
    .returning();

  if (completeCircle) {
    // All 4 rounds: contributions + payouts
    const allEvents = [];
    for (let round = 1; round <= 4; round++) {
      for (let member = 0; member < 4; member++) {
        allEvents.push({
          circleId: completeCircle.id,
          contractAddress: completeCircle.contractAddress,
          eventType: 'contributed' as const,
          blockNumber: DEMO_BLOCK_BASE - 2000 + round * 300 + member * 5,
          txHash: `0xDEMO_TX_CONTRIB_R${round}_M${member}`,
          roundNumber: round,
          metadata: {},
        });
      }
      allEvents.push({
        circleId: completeCircle.id,
        contractAddress: completeCircle.contractAddress,
        eventType: 'payout_claimed' as const,
        blockNumber: DEMO_BLOCK_BASE - 2000 + round * 300 + 50,
        txHash: `0xDEMO_TX_CLAIM_R${round}`,
        roundNumber: round,
        metadata: { amount: '2000000000' },
      });
    }

    await db.insert(circleEvents).values(allEvents).onConflictDoNothing();

    // Add some demo receipts
    await db.insert(completionReceipts).values([
      {
        receiptHash: '0xRECEIPT_DEMO_ALICE_001_KOSH_COMPLETE_v1',
        circleId: completeCircle.id,
        contractAddress: completeCircle.contractAddress,
        totalRounds: 4,
        roundsCompleted: 4,
        recordedBlock: DEMO_BLOCK_BASE - 15,
      },
    ]).onConflictDoNothing();

    console.log('  ✓ Complete circle created (all 4 rounds done, receipts available)');
  } else {
    console.log('  - Complete circle already exists');
  }

  console.log('\n✅ Demo seed complete!');
  console.log('\nDemo circles:');
  console.log('  1. Open — join at: 0xDEMO_OPEN_...');
  console.log('  2. Active (claim ready) — at: 0xDEMO_ACTIVE_...');
  console.log('  3. Active (report default) — at: 0xDEMO_DEFAULT_...');
  console.log('  4. Complete (generate receipt) — at: 0xDEMO_COMPLETE_...');
  console.log('\nStart the frontend: cd packages/frontend && pnpm dev');

  process.exit(0);
}

seedDemoCircles().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
