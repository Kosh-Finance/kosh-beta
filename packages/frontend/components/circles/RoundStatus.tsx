'use client';

import { Clock, CheckCircle } from 'lucide-react';
import type { Circle } from '@kosh/shared';

interface RoundStatusProps {
  circle: Pick<Circle, 'status' | 'currentRound' | 'totalRounds' | 'maxMembers'>;
  contributionsThisRound?: number;
}

export function RoundStatus({ circle, contributionsThisRound = 0 }: RoundStatusProps) {
  if (circle.status !== 'active') return null;

  const allContributed = contributionsThisRound >= circle.maxMembers;

  return (
    <div className="card border-violet/20 bg-violet/5">
      {/* Round header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs text-text-muted uppercase tracking-wider mb-0.5">Current Round</div>
          <div className="text-xl font-bold text-text-primary">
            Round {circle.currentRound} / {circle.totalRounds}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-text-muted uppercase tracking-wider mb-0.5">Contributions</div>
          <div className={`text-xl font-bold ${allContributed ? 'text-success' : 'text-text-primary'}`}>
            {contributionsThisRound}/{circle.maxMembers}
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full bg-border rounded-full overflow-hidden mb-3">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            allContributed ? 'bg-success' : 'bg-violet'
          }`}
          style={{ width: `${(contributionsThisRound / circle.maxMembers) * 100}%` }}
        />
      </div>

      {/* Status message */}
      <div className={`flex items-center gap-2 text-sm ${allContributed ? 'text-success' : 'text-text-secondary'}`}>
        {allContributed ? (
          <>
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>All members contributed — payout claimable.</span>
          </>
        ) : (
          <>
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              Waiting for {circle.maxMembers - contributionsThisRound} more contribution{circle.maxMembers - contributionsThisRound !== 1 ? 's' : ''}.
            </span>
          </>
        )}
      </div>
    </div>
  );
}
