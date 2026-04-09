'use client';

import { Lock, User } from 'lucide-react';
import { ShieldedBadge } from '@/components/shared/ShieldedBadge';
import { useCirclesStore } from '@/stores/circles.store';

interface MemberListProps {
  contractAddress: string;
  memberCount: number;
  maxMembers: number;
  revealedDefaulters?: string[];
}

export function MemberList({
  contractAddress,
  memberCount,
  maxMembers,
  revealedDefaulters = [],
}: MemberListProps) {
  const isMyCircle = useCirclesStore((s) => s.isCircleMember(contractAddress));
  const myJoinData = useCirclesStore(
    (s) => s.joinedCircles[contractAddress],
  );

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-text-secondary uppercase tracking-wider">
          Members ({memberCount}/{maxMembers})
        </h3>
        <ShieldedBadge label="Anonymous" />
      </div>

      <div className="space-y-2">
        {Array.from({ length: maxMembers }, (_, i) => {
          const isJoined = i < memberCount;
          const isMe = isMyCircle && i === 0; // simplified — real impl tracks index
          const isDefaulter = isJoined && revealedDefaulters.length > 0 && i < revealedDefaulters.length;

          return (
            <div
              key={i}
              className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors ${
                isJoined ? 'bg-surface-2' : 'opacity-30'
              } ${isDefaulter ? 'border border-error/30 bg-error/5' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isDefaulter
                    ? 'bg-error/20'
                    : isMe
                      ? 'bg-violet/20'
                      : isJoined
                        ? 'bg-border'
                        : 'bg-background border border-border'
                }`}
              >
                {isJoined ? (
                  isMe ? (
                    <User className="w-3.5 h-3.5 text-violet" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-text-muted" />
                  )
                ) : (
                  <User className="w-3.5 h-3.5 text-text-disabled" />
                )}
              </div>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-text-primary">
                  {isMe ? 'You (Member #' + (i + 1) + ')' : isJoined ? `Member #${i + 1}` : 'Empty slot'}
                </div>
                {isDefaulter && (
                  <div className="text-xs font-mono text-error mt-0.5 truncate">
                    {revealedDefaulters[i]}
                  </div>
                )}
              </div>

              {/* Status badge */}
              {isJoined && !isDefaulter && (
                <span className="shielded-tag text-xs">
                  <Lock className="w-2.5 h-2.5" />
                  Anonymous
                </span>
              )}
              {isDefaulter && (
                <span className="text-xs text-error font-medium">Defaulted</span>
              )}
              {!isJoined && (
                <span className="text-xs text-text-muted">Open</span>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-text-muted mt-3 text-center">
        Member identities are protected by zero-knowledge proofs.
        Only defaulters can be revealed.
      </p>
    </div>
  );
}
