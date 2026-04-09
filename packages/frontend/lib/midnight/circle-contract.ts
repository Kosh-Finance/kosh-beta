'use client';

/**
 * KoshCircle Contract Interaction — STUB
 *
 * TODO: Rewrite against Midnight SDK v4 when the providers.ts is wired up.
 * Current state: functions throw at runtime so the UI renders but on-chain
 * calls surface a clear "not implemented" error.
 *
 * What needs to happen:
 *   1. buildProviders() in providers.ts must work (see that file's TODO)
 *   2. The compactc compiler must generate real contract stubs in
 *      lib/midnight/contracts/kosh-{4,8,16}.ts (currently placeholders)
 *   3. deployContract() and findDeployedContract() signatures must match v4
 *   4. The tx.wait() / tx.deployTx.wait() shape may have changed to
 *      tx.txHash / tx.submit() / awaitFinalization()
 *
 * Reference:
 *   https://docs.midnight.network/tutorials/counter/counter-dapp
 *   packages/contract/src/kosh_circle_{4,8,16}.compact
 */

import type { LaceWalletAPI } from './wallet';
import type { CircleVariant, ProofStage } from '@kosh/shared';

// ─── Types ────────────────────────────────────────────────────

export interface CreateCircleParams {
  variant: CircleVariant;
  contributionAmountTdust: bigint;
  totalRounds: number;
  roundDurationDays: number;
}

export interface ProgressCallback {
  onStageChange: (stage: ProofStage) => void;
}

const NOT_IMPLEMENTED = new Error(
  'Midnight SDK v4 integration not yet wired. See lib/midnight/circle-contract.ts TODO.',
);

// ─── Stub Implementations ────────────────────────────────────

export async function createCircle(
  _walletAPI: LaceWalletAPI,
  _params: CreateCircleParams,
  progress?: ProgressCallback,
): Promise<string> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}

export async function joinCircle(
  _walletAPI: LaceWalletAPI,
  _contractAddress: string,
  _variant: CircleVariant,
  progress?: ProgressCallback,
): Promise<void> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}

export async function contribute(
  _walletAPI: LaceWalletAPI,
  _contractAddress: string,
  _variant: CircleVariant,
  progress?: ProgressCallback,
): Promise<void> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}

export async function claimPayout(
  _walletAPI: LaceWalletAPI,
  _contractAddress: string,
  _variant: CircleVariant,
  _roundNumber: number,
  progress?: ProgressCallback,
): Promise<void> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}

export async function reportDefault(
  _walletAPI: LaceWalletAPI,
  _contractAddress: string,
  _variant: CircleVariant,
  progress?: ProgressCallback,
): Promise<void> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}

export async function generateCompletionReceipt(
  _walletAPI: LaceWalletAPI,
  _contractAddress: string,
  _variant: CircleVariant,
  progress?: ProgressCallback,
): Promise<string> {
  progress?.onStageChange('preparing');
  throw NOT_IMPLEMENTED;
}
