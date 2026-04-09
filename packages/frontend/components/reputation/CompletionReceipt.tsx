'use client';

import { useState } from 'react';
import { Award, Download, CheckCircle } from 'lucide-react';
import { generateCompletionReceipt } from '@/lib/midnight/circle-contract';
import { useCirclesStore } from '@/stores/circles.store';
import { toast } from '@/components/shared/TxConfirmToast';
import type { LaceWalletAPI } from '@/lib/midnight/wallet';
import type { CircleVariant, ReceiptArtifact } from '@kosh/shared';

interface Props {
  walletAPI: LaceWalletAPI;
  contractAddress: string;
  variant: CircleVariant;
  totalRounds: number;
  circleTitle: string;
}

export function CompletionReceipt({
  walletAPI,
  contractAddress,
  variant,
  totalRounds,
  circleTitle,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptArtifact | null>(null);
  const { setProofStage, clearProofProgress } = useCirclesStore();

  async function handleGenerate() {
    setLoading(true);
    try {
      const receiptHash = await generateCompletionReceipt(walletAPI, contractAddress, variant, {
        onStageChange: (stage) => setProofStage(stage, stage === 'proving' ? 40 : undefined),
      });

      const artifact: ReceiptArtifact = {
        version: '1',
        receiptHash,
        circleContractAddress: contractAddress,
        totalRounds,
        roundsCompleted: totalRounds,
        generatedAt: new Date().toISOString(),
        verifyAt: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/reputation/receipt/${receiptHash}`,
      };

      setReceipt(artifact);
      clearProofProgress();
      toast.success('Receipt generated!', 'Download your participation proof below.');
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Generation failed';
      toast.error('Failed to generate receipt', msg);
    } finally {
      setLoading(false);
    }
  }

  function handleDownload() {
    if (!receipt) return;
    const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kosh-receipt-${receipt.receiptHash.slice(0, 12)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (receipt) {
    return (
      <div className="card border-cyan/30 bg-cyan/5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-cyan/20 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-cyan" />
          </div>
          <div>
            <div className="font-semibold text-text-primary">Completion Receipt Generated</div>
            <div className="text-xs text-text-muted mt-0.5">
              Proof is now recorded on-chain and verifiable by anyone.
            </div>
          </div>
        </div>

        <div className="bg-background rounded-lg p-3 space-y-2 font-mono text-xs">
          <div className="flex justify-between">
            <span className="text-text-muted">Circle</span>
            <span className="text-text-primary">{circleTitle}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Rounds completed</span>
            <span className="text-cyan">{totalRounds}/{totalRounds}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-muted">Receipt hash</span>
            <span className="text-text-primary truncate max-w-[160px]">{receipt.receiptHash.slice(0, 20)}...</span>
          </div>
        </div>

        <button onClick={handleDownload} className="btn-cyan w-full">
          <Download className="w-4 h-4" />
          Download Receipt JSON
        </button>
      </div>
    );
  }

  return (
    <div className="card border-cyan/20">
      <div className="flex items-center gap-3 mb-3">
        <Award className="w-8 h-8 text-cyan shrink-0" />
        <div>
          <div className="font-semibold text-text-primary">Circle Complete!</div>
          <div className="text-xs text-text-muted mt-0.5">
            Generate a portable ZK proof of your participation. Share it anywhere.
          </div>
        </div>
      </div>
      <button
        onClick={handleGenerate}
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
            <Award className="w-4 h-4" />
            Generate Completion Receipt
          </>
        )}
      </button>
    </div>
  );
}
