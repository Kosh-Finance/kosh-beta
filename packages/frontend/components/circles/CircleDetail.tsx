'use client';

import { useQuery } from '@tanstack/react-query';
import { getCircle, queryKeys } from '@/lib/api/client';
import { useWalletStore } from '@/stores/wallet.store';
import { useCirclesStore } from '@/stores/circles.store';
import { MemberList } from './MemberList';
import { RoundStatus } from './RoundStatus';
import { CircleLifecycle } from './CircleLifecycle';
import { ContributeButton } from './ContributeButton';
import { ClaimPayoutButton } from './ClaimPayoutButton';
import { ReportDefaultButton } from './ReportDefaultButton';
import { CompletionReceipt } from '@/components/reputation/CompletionReceipt';
import { ShieldedBadge } from '@/components/shared/ShieldedBadge';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { formatTDust, getStatusDisplay } from '@/lib/utils/format';
import { Users, Clock, Layers, Shield, Loader } from 'lucide-react';
import type { CircleVariant } from '@kosh/shared';

interface CircleDetailProps {
  contractAddress: string;
}

export function CircleDetail({ contractAddress }: CircleDetailProps) {
  const walletAPI = useWalletStore((s) => s.api);
  const isConnected = useWalletStore((s) => s.status === 'connected');
  const isMember = useCirclesStore((s) => s.isCircleMember(contractAddress));

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.circle(contractAddress),
    queryFn: () => getCircle(contractAddress),
    refetchInterval: 15_000, // refresh every 15s
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 gap-3 text-text-muted">
        <Loader className="w-5 h-5 animate-spin" />
        <span>Loading circle...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card text-center py-10">
        <p className="text-text-secondary">Circle not found or failed to load.</p>
        <p className="text-xs text-text-muted mt-2 font-mono">{contractAddress}</p>
      </div>
    );
  }

  const circle = data;
  const { label: statusLabel, className: statusClass } = getStatusDisplay(circle.status);
  const variant = circle.variant as CircleVariant;

  // Determine what actions the user can take
  const canJoin = circle.status === 'open' && !isMember && isConnected;
  const canContribute = circle.status === 'active' && isMember;
  const canClaim = circle.status === 'active' && isMember;
  const canReportDefault = circle.status === 'active' && isConnected;
  const canGenerateReceipt = circle.status === 'complete' && isMember;

  // Extract defaulter hashes from events
  const defaulterHashes = circle.recentEvents
    .filter((e) => e.eventType === 'default_reported' && e.defaulterHash)
    .map((e) => e.defaulterHash!);

  return (
    <ErrorBoundary>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={statusClass}>{statusLabel}</span>
              <ShieldedBadge label="ZK Protected" />
            </div>
            <h1 className="page-heading">{circle.title}</h1>
            {circle.organizerAlias && (
              <p className="text-text-muted text-sm mt-1">
                Organized by {circle.organizerAlias}
              </p>
            )}
            {circle.description && (
              <p className="text-text-secondary text-sm mt-2 max-w-xl">{circle.description}</p>
            )}
          </div>

          {/* Key stats */}
          <div className="flex gap-4 shrink-0">
            <Stat
              label="Contribution"
              value={formatTDust(circle.contributionAmountTdust, 0)}
            />
            <Stat
              label="Payout"
              value={formatTDust(
                (BigInt(circle.contributionAmountTdust) * BigInt(circle.maxMembers)).toString(),
                0,
              )}
              highlight
            />
          </div>
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap gap-4 text-sm text-text-secondary">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>{circle.memberCount}/{circle.maxMembers} members</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4" />
            <span>Round {circle.currentRound}/{circle.totalRounds}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{circle.roundDurationDays}-day rounds</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4" />
            <span className="font-mono text-xs">{contractAddress.slice(0, 12)}...</span>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left column: Actions + round status */}
          <div className="lg:col-span-2 space-y-5">
            {/* Round status */}
            {circle.status === 'active' && (
              <RoundStatus
                circle={circle}
                contributionsThisRound={
                  circle.recentEvents.filter(
                    (e) => e.eventType === 'contributed' && e.roundNumber === circle.currentRound,
                  ).length
                }
              />
            )}

            {/* Action buttons */}
            <div className="space-y-3">
              {/* Join */}
              {canJoin && walletAPI && (
                <JoinButton
                  walletAPI={walletAPI}
                  contractAddress={contractAddress}
                  variant={variant}
                  onSuccess={refetch}
                />
              )}
              {circle.status === 'open' && !isConnected && (
                <div className="card text-center py-6">
                  <p className="text-text-secondary text-sm">
                    Connect your wallet to join this circle.
                  </p>
                </div>
              )}
              {circle.status === 'open' && isMember && (
                <div className="card text-center py-6 border-violet/20">
                  <Shield className="w-8 h-8 text-violet mx-auto mb-2" />
                  <p className="text-text-secondary text-sm font-medium">You&apos;re in!</p>
                  <p className="text-text-muted text-xs mt-1">
                    Waiting for {circle.maxMembers - circle.memberCount} more member{circle.maxMembers - circle.memberCount !== 1 ? 's' : ''} to join.
                  </p>
                </div>
              )}

              {/* Contribute */}
              {canContribute && walletAPI && (
                <ContributeButton
                  walletAPI={walletAPI}
                  contractAddress={contractAddress}
                  variant={variant}
                  contributionAmountTdust={circle.contributionAmountTdust}
                  currentRound={circle.currentRound}
                  circleTitle={circle.title}
                  onSuccess={refetch}
                />
              )}

              {/* Claim payout */}
              {canClaim && walletAPI && (
                <ClaimPayoutButton
                  walletAPI={walletAPI}
                  contractAddress={contractAddress}
                  variant={variant}
                  currentRound={circle.currentRound}
                  payoutAmountTdust={(BigInt(circle.contributionAmountTdust) * BigInt(circle.maxMembers)).toString()}
                  circleTitle={circle.title}
                  onSuccess={refetch}
                />
              )}

              {/* Report default */}
              {canReportDefault && walletAPI && circle.status === 'active' && (
                <ReportDefaultButton
                  walletAPI={walletAPI}
                  contractAddress={contractAddress}
                  variant={variant}
                  currentRound={circle.currentRound}
                  circleTitle={circle.title}
                  onSuccess={refetch}
                />
              )}

              {/* Generate receipt */}
              {canGenerateReceipt && walletAPI && (
                <CompletionReceipt
                  walletAPI={walletAPI}
                  contractAddress={contractAddress}
                  variant={variant}
                  totalRounds={circle.totalRounds}
                  circleTitle={circle.title}
                />
              )}
            </div>

            {/* Circle lifecycle */}
            <CircleLifecycle circle={circle} />
          </div>

          {/* Right column: Member list */}
          <div>
            <MemberList
              contractAddress={contractAddress}
              memberCount={circle.memberCount}
              maxMembers={circle.maxMembers}
              revealedDefaulters={defaulterHashes}
            />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

function Stat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="text-right">
      <div className="text-xs text-text-muted uppercase tracking-wider">{label}</div>
      <div
        className={`text-lg font-bold font-mono ${highlight ? 'text-gradient-violet' : 'text-text-primary'}`}
      >
        {value}
      </div>
    </div>
  );
}

// ─── Inline JoinButton ────────────────────────────────────────
// (ContributeButton, ClaimPayoutButton, ReportDefaultButton are in their own files)

import { useState } from 'react';
import { joinCircle } from '@/lib/midnight/circle-contract';
import { toast } from '@/components/shared/TxConfirmToast';
import type { LaceWalletAPI } from '@/lib/midnight/wallet';

function JoinButton({
  walletAPI,
  contractAddress,
  variant,
  onSuccess,
}: {
  walletAPI: LaceWalletAPI;
  contractAddress: string;
  variant: CircleVariant;
  onSuccess: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const { setProofStage, clearProofProgress, recordJoin, addTransaction } = useCirclesStore();

  async function handleJoin() {
    setLoading(true);
    try {
      await joinCircle(walletAPI, contractAddress, variant, {
        onStageChange: (stage) => setProofStage(stage, stage === 'proving' ? 50 : undefined),
      });
      recordJoin(contractAddress, variant);
      addTransaction({
        txHash: `join-${Date.now()}`,
        type: 'join',
        status: 'confirmed',
        contractAddress,
        circleTitle: contractAddress.slice(0, 12),
        roundNumber: null,
        amountTdust: null,
      });
      clearProofProgress();
      toast.success('Joined circle!', 'Your identity commitment is now on-chain.');
      onSuccess();
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Join failed';
      toast.error('Failed to join', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleJoin}
      disabled={loading}
      className="btn-primary w-full py-3 text-base"
    >
      {loading ? (
        <>
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          Generating ZK proof...
        </>
      ) : (
        <>
          <Shield className="w-5 h-5" />
          Join Circle
        </>
      )}
    </button>
  );
}
