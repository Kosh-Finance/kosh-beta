'use client';

/**
 * Lace Wallet Connection — Midnight SDK v4
 *
 * NOTE: This module targets @midnight-ntwrk/dapp-connector-api v4.
 * The v4 API uses `InitialAPI` on window.midnight, `connect()` to get a
 * `ConnectedAPI`, and separate methods for DUST/shielded/unshielded balances.
 *
 * Reference: https://docs.midnight.network/api-reference/dapp-connector
 */

import type { InitialAPI, ConnectedAPI, WalletConnectedAPI } from '@midnight-ntwrk/dapp-connector-api';

declare global {
  interface Window {
    midnight?: Record<string, InitialAPI | undefined>;
  }
}

export type LaceWalletAPI = ConnectedAPI;

const EXPECTED_NETWORK = process.env.NEXT_PUBLIC_NETWORK_ID ?? 'undeployed';

/**
 * Check if any Midnight-enabled wallet is injected.
 * Lace installs under window.midnight.mnLace, but other wallets can inject
 * under different keys. We look for any InitialAPI.
 */
export function isLaceInstalled(): boolean {
  if (typeof window === 'undefined' || !window.midnight) return false;
  return Object.values(window.midnight).some((api) => api && typeof api.connect === 'function');
}

/**
 * Connect to the first available Midnight wallet.
 * Prefers Lace (mnLace key) if multiple wallets are installed.
 */
export async function connectLaceWallet(): Promise<ConnectedAPI> {
  if (typeof window === 'undefined' || !window.midnight) {
    throw new Error('Lace wallet not detected. Install the Midnight-enabled Lace extension from lace.io.');
  }

  const lace = window.midnight.mnLace;
  const fallback = Object.values(window.midnight).find((api) => api && typeof api.connect === 'function');
  const initial = (lace ?? fallback) as InitialAPI | undefined;

  if (!initial) {
    throw new Error('No Midnight-compatible wallet found. Install Lace.');
  }

  try {
    const connected = await initial.connect(EXPECTED_NETWORK);
    return connected;
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Wallet connection failed: ${err.message}`
        : 'Wallet connection rejected. Please approve in Lace and try again.',
    );
  }
}

/**
 * Get the DUST address (Bech32m) of the connected wallet.
 */
export async function getWalletAddress(api: WalletConnectedAPI): Promise<string> {
  const { dustAddress } = await api.getDustAddress();
  return dustAddress;
}

/**
 * Get the DUST balance (includes the generation cap and current balance).
 * DUST is the gas token on Midnight, separate from shielded Night tokens.
 */
export async function getBalance(api: WalletConnectedAPI): Promise<bigint> {
  const { balance } = await api.getDustBalance();
  return balance;
}

/**
 * Poll wallet state changes (balance updates).
 * Returns an unsubscribe function.
 */
export function subscribeToWalletState(
  api: WalletConnectedAPI,
  onUpdate: (state: { address: string; balance: bigint }) => void,
): () => void {
  let running = true;
  let timeout: ReturnType<typeof setTimeout>;

  async function poll() {
    if (!running) return;
    try {
      const [{ dustAddress }, { balance }] = await Promise.all([
        api.getDustAddress(),
        api.getDustBalance(),
      ]);
      onUpdate({ address: dustAddress, balance });
    } catch {
      // Wallet locked or disconnected — stop polling
      running = false;
      return;
    }
    timeout = setTimeout(poll, 10_000);
  }

  void poll();

  return () => {
    running = false;
    clearTimeout(timeout);
  };
}
