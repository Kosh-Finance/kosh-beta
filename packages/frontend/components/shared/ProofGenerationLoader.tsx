'use client';

import { Shield, Lock } from 'lucide-react';
import { useCirclesStore } from '@/stores/circles.store';
import { useEffect, useState } from 'react';
import type { ProofStage } from '@kosh/shared';

const STAGE_LABELS: Record<ProofStage, string> = {
  idle: '',
  preparing: 'Preparing transaction...',
  proving: 'Generating zero-knowledge proof...',
  signing: 'Waiting for wallet signature...',
  submitting: 'Submitting to Midnight Network...',
  confirmed: 'Transaction confirmed!',
  failed: 'Transaction failed',
};

const STAGE_DETAIL: Partial<Record<ProofStage, string>> = {
  proving:
    'Your secret never leaves this device. The proof cryptographically verifies your participation without revealing your identity.',
  signing: 'Lace wallet is waiting for your approval.',
  submitting: 'Broadcasting your transaction to the network...',
  confirmed: 'Your transaction is now on-chain.',
};

export function ProofGenerationLoader() {
  const proofProgress = useCirclesStore((s) => s.proofProgress);
  const clearProofProgress = useCirclesStore((s) => s.clearProofProgress);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Start countdown when proving begins
  useEffect(() => {
    if (proofProgress?.stage === 'proving' && proofProgress.estimatedSecondsRemaining) {
      setCountdown(proofProgress.estimatedSecondsRemaining);
      const interval = setInterval(() => {
        setCountdown((c) => {
          if (c === null || c <= 1) {
            clearInterval(interval);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
    if (proofProgress?.stage !== 'proving') {
      setCountdown(null);
    }
  }, [proofProgress?.stage, proofProgress?.estimatedSecondsRemaining]);

  // Auto-clear after confirmation
  useEffect(() => {
    if (proofProgress?.stage === 'confirmed') {
      const timer = setTimeout(clearProofProgress, 2000);
      return () => clearTimeout(timer);
    }
  }, [proofProgress?.stage, clearProofProgress]);

  if (!proofProgress || proofProgress.stage === 'idle') return null;

  const isProving = proofProgress.stage === 'proving';
  const isConfirmed = proofProgress.stage === 'confirmed';
  const isFailed = proofProgress.stage === 'failed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-md animate-in">
      <div className="card max-w-sm w-full mx-4 border-violet/30 bg-surface shadow-glow">
        {/* Icon */}
        <div className="flex justify-center mb-5">
          <div
            className={`
            w-16 h-16 rounded-full flex items-center justify-center
            ${isConfirmed ? 'bg-success/20' : isFailed ? 'bg-error/20' : 'bg-violet/10'}
          `}
          >
            {isConfirmed ? (
              <Shield className="w-8 h-8 text-success" />
            ) : isFailed ? (
              <Shield className="w-8 h-8 text-error" />
            ) : (
              <Shield
                className={`w-8 h-8 text-violet ${isProving ? 'animate-pulse' : ''}`}
              />
            )}
          </div>
        </div>

        {/* Stage label */}
        <h3 className="text-center text-lg font-semibold text-text-primary mb-2">
          {STAGE_LABELS[proofProgress.stage]}
        </h3>

        {/* Detail */}
        {STAGE_DETAIL[proofProgress.stage] && (
          <p className="text-center text-sm text-text-secondary mb-4">
            {STAGE_DETAIL[proofProgress.stage]}
          </p>
        )}

        {/* Countdown */}
        {isProving && countdown !== null && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-text-muted mb-1.5">
              <span>Generating proof</span>
              <span>~{countdown}s remaining</span>
            </div>
            <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-violet rounded-full transition-none"
                style={{
                  width: `${Math.max(
                    0,
                    100 -
                      ((countdown ?? 0) /
                        (proofProgress.estimatedSecondsRemaining ?? 45)) *
                        100,
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Spinner for non-proving stages */}
        {!isProving && !isConfirmed && !isFailed && (
          <div className="flex justify-center mb-4">
            <div className="w-6 h-6 border-2 border-violet/30 border-t-violet rounded-full animate-spin" />
          </div>
        )}

        {/* Privacy badge */}
        {(isProving || proofProgress.stage === 'preparing') && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-text-muted border border-border rounded-full px-3 py-1.5 w-fit mx-auto">
            <Lock className="w-3 h-3" />
            <span>Your private data never leaves this device</span>
          </div>
        )}

        {/* Error */}
        {isFailed && proofProgress.errorMessage && (
          <p className="text-center text-sm text-error mt-2">{proofProgress.errorMessage}</p>
        )}

        {/* Dismiss on failure */}
        {isFailed && (
          <button
            onClick={clearProofProgress}
            className="btn-secondary w-full mt-4"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
