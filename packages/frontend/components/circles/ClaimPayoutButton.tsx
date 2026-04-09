'use client';

import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { claimPayout } from '@/lib/midnight/circle-contract';
import { useCirclesStore } from '@/stores/circles.store';
import { toast } from '@/components/shared/TxConfirmToast';
import { formatTDust } from '@/lib/utils/format';
import type { LaceWalletAPI } from '@/lib/midnight/wallet';
import type { CircleVariant } from '@kosh/shared';

interface Props {
  walletAPI: LaceWalletAPI;
  contractAddress: string;
  variant: CircleVariant;
  currentRound: number;
  payoutAmountTdust: string;
  circleTitle: string;
  onSuccess: () => void;
}

export function ClaimPayoutButton({
  walletAPI,
  contractAddress,
  variant,
  currentRound,
  payoutAmountTdust,
  circleTitle,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const { setProofStage, clearProofProgress, addTransaction } = useCirclesStore();

  async function handleClaim() {
    setLoading(true);
    try {
      await claimPayout(walletAPI, contractAddress, variant, currentRound - 1, {
        onStageChange: (stage) => setProofStage(stage, stage === 'proving' ? 50 : undefined),
      });
      addTransaction({
        txHash: `claim-${Date.now()}`,
        type: 'claim',
        status: 'confirmed',
        contractAddress,
        circleTitle,
        roundNumber: currentRound - 1,
        amountTdust: payoutAmountTdust,
      });
      clearProofProgress();
      toast.success(
        'Payout claimed!',
        `${formatTDust(payoutAmountTdust)} sent to your wallet.`,
      );
      onSuccess();
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Claim failed';
      toast.error('Claim failed', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card border-cyan/30 bg-cyan/5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm font-semibold text-text-primary">Your Payout is Ready!</div>
          <div className="text-xs text-text-muted mt-0.5">
            All members contributed. Your turn to collect.
          </div>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold font-mono text-gradient-violet">
            {formatTDust(payoutAmountTdust)}
          </div>
        </div>
      </div>
      <button
        onClick={handleClaim}
        disabled={loading}
        className="btn-cyan w-full"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
            Generating ZK proof...
          </>
        ) : (
          <>
            <Trophy className="w-4 h-4" />
            Claim {formatTDust(payoutAmountTdust)}
          </>
        )}
      </button>
    </div>
  );
}
