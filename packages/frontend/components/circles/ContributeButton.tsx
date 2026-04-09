'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import { contribute } from '@/lib/midnight/circle-contract';
import { useCirclesStore } from '@/stores/circles.store';
import { toast } from '@/components/shared/TxConfirmToast';
import { formatTDust } from '@/lib/utils/format';
import type { LaceWalletAPI } from '@/lib/midnight/wallet';
import type { CircleVariant } from '@kosh/shared';

interface Props {
  walletAPI: LaceWalletAPI;
  contractAddress: string;
  variant: CircleVariant;
  contributionAmountTdust: string;
  currentRound: number;
  circleTitle: string;
  onSuccess: () => void;
}

export function ContributeButton({
  walletAPI,
  contractAddress,
  variant,
  contributionAmountTdust,
  currentRound,
  circleTitle,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const { setProofStage, clearProofProgress, addTransaction } = useCirclesStore();

  async function handleContribute() {
    setLoading(true);
    try {
      await contribute(walletAPI, contractAddress, variant, {
        onStageChange: (stage) => setProofStage(stage, stage === 'proving' ? 45 : undefined),
      });
      addTransaction({
        txHash: `contribute-${Date.now()}`,
        type: 'contribute',
        status: 'confirmed',
        contractAddress,
        circleTitle,
        roundNumber: currentRound,
        amountTdust: contributionAmountTdust,
      });
      clearProofProgress();
      toast.success(
        'Contribution sent!',
        `${formatTDust(contributionAmountTdust)} added to pool (Round ${currentRound}).`,
      );
      onSuccess();
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Contribution failed';
      toast.error('Contribution failed', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card border-violet/20">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm font-semibold text-text-primary">Round {currentRound} Contribution</div>
          <div className="text-xs text-text-muted mt-0.5">
            Your ZK proof proves membership without revealing your identity.
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold font-mono text-text-primary">
            {formatTDust(contributionAmountTdust)}
          </div>
        </div>
      </div>
      <button
        onClick={handleContribute}
        disabled={loading}
        className="btn-primary w-full"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Generating ZK proof...
          </>
        ) : (
          <>
            <Send className="w-4 h-4" />
            Contribute {formatTDust(contributionAmountTdust)}
          </>
        )}
      </button>
    </div>
  );
}
