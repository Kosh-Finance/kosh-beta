'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LocalTransaction, ProofProgress, ProofStage } from '@kosh/shared';

interface CirclesState {
  // Local transaction history (private, never sent to server)
  transactions: LocalTransaction[];

  // Set of contract addresses the user has joined (keyed by address)
  joinedCircles: Record<string, { variant: 4 | 8 | 16; joinedAt: string }>;

  // Active proof generation state (one at a time)
  proofProgress: ProofProgress | null;

  // Actions
  addTransaction: (tx: Omit<LocalTransaction, 'id' | 'timestamp'>) => void;
  updateTransactionStatus: (txHash: string, status: LocalTransaction['status']) => void;
  recordJoin: (contractAddress: string, variant: 4 | 8 | 16) => void;
  setProofStage: (stage: ProofStage, estimatedSeconds?: number) => void;
  clearProofProgress: () => void;
  isCircleMember: (contractAddress: string) => boolean;
}

export const useCirclesStore = create<CirclesState>()(
  persist(
    (set, get) => ({
      transactions: [],
      joinedCircles: {},
      proofProgress: null,

      addTransaction: (tx) => {
        const newTx: LocalTransaction = {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          ...tx,
        };
        set((state) => ({
          transactions: [newTx, ...state.transactions].slice(0, 200), // keep last 200
        }));
        return newTx;
      },

      updateTransactionStatus: (txHash, status) => {
        set((state) => ({
          transactions: state.transactions.map((tx) =>
            tx.txHash === txHash ? { ...tx, status } : tx,
          ),
        }));
      },

      recordJoin: (contractAddress, variant) => {
        set((state) => ({
          joinedCircles: {
            ...state.joinedCircles,
            [contractAddress]: { variant, joinedAt: new Date().toISOString() },
          },
        }));
      },

      setProofStage: (stage, estimatedSeconds) => {
        const estimatedMap: Record<ProofStage, number | null> = {
          idle: null,
          preparing: null,
          proving: estimatedSeconds ?? 45,
          signing: null,
          submitting: null,
          confirmed: null,
          failed: null,
        };
        set({
          proofProgress: {
            stage,
            estimatedSecondsRemaining: estimatedMap[stage],
            errorMessage: null,
          },
        });
      },

      clearProofProgress: () => set({ proofProgress: null }),

      isCircleMember: (contractAddress) => {
        return contractAddress in get().joinedCircles;
      },
    }),
    {
      name: 'kosh-circles',
      partialize: (state) => ({
        transactions: state.transactions,
        joinedCircles: state.joinedCircles,
        // Don't persist proof progress
      }),
    },
  ),
);
