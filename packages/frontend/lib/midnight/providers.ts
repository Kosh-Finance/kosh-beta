'use client';

/**
 * Midnight Provider Setup — STUB
 *
 * TODO: This file is a stub. The Midnight SDK v4 provider APIs have
 * changed significantly from what was originally scaffolded. To make
 * this functional, rewrite against the actual v4 SDK:
 *
 *   - @midnight-ntwrk/midnight-js-level-private-state-provider v4 requires
 *     `privateStoragePasswordProvider` and `accountId`.
 *   - @midnight-ntwrk/midnight-js-fetch-zk-config-provider constructor
 *     takes 2-3 arguments with a different shape.
 *   - The full MidnightProviders interface needs all 7 providers wired.
 *
 * Reference: https://docs.midnight.network/api-reference/midnight-js
 *
 * The UI layer (wallet connection, circle listing, demo walkthrough) works
 * without this file — it's only needed for actual on-chain contract calls.
 */

import type { LaceWalletAPI } from './wallet';
import type { CircleVariant } from '@kosh/shared';

export function getConfig() {
  return {
    networkId: process.env.NEXT_PUBLIC_NETWORK_ID ?? 'undeployed',
    nodeUrl: process.env.NEXT_PUBLIC_NODE_URL ?? 'http://localhost:9944',
    indexerUrl: process.env.NEXT_PUBLIC_INDEXER_URL ?? 'http://localhost:8088/api/v3/graphql',
    indexerWsUrl:
      process.env.NEXT_PUBLIC_INDEXER_WS_URL ?? 'ws://localhost:8088/api/v3/graphql/ws',
    proofServerUrl: process.env.NEXT_PUBLIC_PROOF_SERVER_URL ?? 'http://localhost:6300',
    backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3001',
  };
}

/**
 * Build Midnight providers. Currently throws — see TODO above.
 */
export function buildProviders(_walletAPI: LaceWalletAPI, _variant: CircleVariant) {
  throw new Error(
    'Midnight providers not yet wired for SDK v4. See lib/midnight/providers.ts',
  );
}

export type KoshProviders = unknown;

export function circlePrivateStateKey(contractAddress: string): string {
  return `kosh-circle-${contractAddress}`;
}
