'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ConnectedAPI } from '@midnight-ntwrk/dapp-connector-api';

type WalletAPI = ConnectedAPI;

interface WalletState {
  // Connection state
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  error: string | null;

  // Wallet data (only set when connected)
  api: WalletAPI | null;
  address: string | null;
  balance: bigint;
  networkId: string | null;

  // Actions
  setConnecting: () => void;
  setConnected: (api: WalletAPI, address: string, networkId: string) => void;
  setBalance: (balance: bigint) => void;
  setError: (error: string) => void;
  disconnect: () => void;
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set) => ({
      status: 'disconnected',
      error: null,
      api: null,
      address: null,
      balance: 0n,
      networkId: null,

      setConnecting: () => set({ status: 'connecting', error: null }),

      setConnected: (api, address, networkId) =>
        set({
          status: 'connected',
          api,
          address,
          networkId,
          error: null,
        }),

      setBalance: (balance) => set({ balance }),

      setError: (error) =>
        set({
          status: 'error',
          error,
          api: null,
        }),

      disconnect: () =>
        set({
          status: 'disconnected',
          api: null,
          address: null,
          balance: 0n,
          networkId: null,
          error: null,
        }),
    }),
    {
      name: 'kosh-wallet',
      // Don't persist the API object (not serializable)
      partialize: (state) => ({
        address: state.address,
        networkId: state.networkId,
        // Persist connection intent so we can auto-reconnect on refresh
        wasConnected: state.status === 'connected',
      }),
    },
  ),
);

// Selectors
export const selectIsConnected = (state: WalletState) => state.status === 'connected';
export const selectWalletAPI = (state: WalletState) => state.api;
export const selectAddress = (state: WalletState) => state.address;
export const selectBalance = (state: WalletState) => state.balance;
