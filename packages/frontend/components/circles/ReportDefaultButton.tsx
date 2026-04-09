'use client';

import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { reportDefault } from '@/lib/midnight/circle-contract';
import { useCirclesStore } from '@/stores/circles.store';
import { toast } from '@/components/shared/TxConfirmToast';
import type { LaceWalletAPI } from '@/lib/midnight/wallet';
import type { CircleVariant } from '@kosh/shared';

interface Props {
  walletAPI: LaceWalletAPI;
  contractAddress: string;
  variant: CircleVariant;
  currentRound: number;
  circleTitle: string;
  onSuccess: () => void;
}

export function ReportDefaultButton({
  walletAPI,
  contractAddress,
  variant,
  currentRound,
  circleTitle,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { setProofStage, clearProofProgress, addTransaction } = useCirclesStore();

  async function handleReport() {
    setLoading(true);
    setShowConfirm(false);
    try {
      await reportDefault(walletAPI, contractAddress, variant, {
        onStageChange: (stage) => setProofStage(stage, stage === 'proving' ? 40 : undefined),
      });
      addTransaction({
        txHash: `default-${Date.now()}`,
        type: 'default',
        status: 'confirmed',
        contractAddress,
        circleTitle,
        roundNumber: currentRound,
        amountTdust: null,
      });
      clearProofProgress();
      toast.info('Default reported', 'Defaulting members have been revealed on-chain.');
      onSuccess();
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Report failed';
      toast.error('Report failed', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="card border-error/20 bg-error/5">
        <div className="flex items-start gap-3 mb-3">
          <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-text-primary">Round {currentRound} Deadline Passed</div>
            <div className="text-xs text-text-muted mt-0.5">
              Not all members contributed before the deadline. Reporting the default will
              reveal the commitment hashes of members who failed to contribute.
            </div>
          </div>
        </div>
        <button
          onClick={() => setShowConfirm(true)}
          disabled={loading}
          className="btn-danger w-full"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-error/30 border-t-error rounded-full animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4" />
              Report Default
            </>
          )}
        </button>
      </div>

      {/* Confirmation dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="card max-w-sm w-full mx-4 border-error/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-text-primary">Confirm Report Default</h3>
              <button onClick={() => setShowConfirm(false)} className="btn-ghost p-1 h-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-text-secondary mb-4">
              This action will:
            </p>
            <ul className="text-sm text-text-secondary space-y-1 mb-5 list-disc list-inside">
              <li>Permanently mark this circle as Defaulted</li>
              <li>Reveal the commitment hashes of non-contributing members</li>
              <li>Lock the pool — no further contributions or payouts</li>
            </ul>
            <p className="text-xs text-text-muted mb-5">
              Honest members (those who contributed) remain completely anonymous.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button onClick={handleReport} className="btn-danger flex-1">
                Confirm Report
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
