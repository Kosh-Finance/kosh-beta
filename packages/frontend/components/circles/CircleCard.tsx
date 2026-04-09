'use client';

import Link from 'next/link';
import { Users, Clock, Lock } from 'lucide-react';
import { formatTDust, formatMemberCount, getStatusDisplay } from '@/lib/utils/format';
import { ShieldedBadge } from '@/components/shared/ShieldedBadge';
import type { CircleSummary } from '@kosh/shared';

interface CircleCardProps {
  circle: CircleSummary;
}

export function CircleCard({ circle }: CircleCardProps) {
  const { label, className } = getStatusDisplay(circle.status);
  const isOpen = circle.status === 'open';
  const fillPercent = (circle.memberCount / circle.maxMembers) * 100;

  return (
    <Link href={`/app/circles/${circle.contractAddress}`} className="block">
      <div className="card-hover group">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-text-primary truncate group-hover:text-violet transition-colors">
              {circle.title}
            </h3>
            {circle.organizerAlias && (
              <p className="text-xs text-text-muted mt-0.5">
                by {circle.organizerAlias}
              </p>
            )}
          </div>
          <span className={className}>{label}</span>
        </div>

        {/* Contribution amount */}
        <div className="text-2xl font-bold font-mono text-text-primary mb-1">
          {formatTDust(circle.contributionAmountTdust, 0)}
        </div>
        <div className="text-xs text-text-muted mb-4">
          per round · {circle.totalRounds} rounds total
        </div>

        {/* Members progress bar */}
        <div className="mb-3">
          <div className="flex justify-between items-center text-xs text-text-muted mb-1.5">
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>{formatMemberCount(circle.memberCount, circle.maxMembers)}</span>
            </div>
            {circle.status === 'active' && (
              <span>Round {circle.currentRound}/{circle.totalRounds}</span>
            )}
          </div>
          <div className="h-1 w-full bg-border rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                circle.status === 'complete'
                  ? 'bg-cyan'
                  : isOpen
                    ? 'bg-success'
                    : 'bg-violet'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-text-muted">
            <Clock className="w-3.5 h-3.5" />
            <span>{circle.roundDurationDays}d rounds</span>
          </div>
          <ShieldedBadge label="ZK Private" />
        </div>
      </div>
    </Link>
  );
}
