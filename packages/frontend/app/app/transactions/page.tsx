'use client';

import { useCirclesStore } from '@/stores/circles.store';
import { History, Send, Trophy, Users, AlertTriangle, Award, Plus } from 'lucide-react';
import { formatTDust, formatDate } from '@/lib/utils/format';
import Link from 'next/link';
import type { LocalTxType } from '@kosh/shared';

const TX_ICONS: Record<LocalTxType, React.ElementType> = {
  join: Users,
  contribute: Send,
  claim: Trophy,
  create: Plus,
  default: AlertTriangle,
  receipt: Award,
};

const TX_LABELS: Record<LocalTxType, string> = {
  join: 'Joined circle',
  contribute: 'Contributed',
  claim: 'Claimed payout',
  create: 'Created circle',
  default: 'Reported default',
  receipt: 'Generated receipt',
};

export default function TransactionsPage() {
  const transactions = useCirclesStore((s) => s.transactions);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <History className="w-5 h-5 text-violet" />
        </div>
        <h1 className="page-heading">Transaction History</h1>
        <p className="text-text-secondary text-sm mt-1">
          Your private local transaction history. Never sent to any server.
        </p>
      </div>

      {transactions.length === 0 ? (
        <div className="card text-center py-16">
          <History className="w-10 h-10 text-text-muted mx-auto mb-3" />
          <p className="text-text-secondary">No transactions yet.</p>
          <Link href="/app/circles" className="btn-primary mt-4 inline-flex">
            Discover Circles
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-border">
          {transactions.map((tx) => {
            const Icon = TX_ICONS[tx.type];
            return (
              <div key={tx.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    tx.type === 'claim' ? 'bg-cyan/10 text-cyan' :
                    tx.type === 'default' ? 'bg-error/10 text-error' :
                    'bg-violet/10 text-violet'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-text-primary">
                    {TX_LABELS[tx.type]}
                    {tx.roundNumber !== null && (
                      <span className="text-text-muted font-normal"> — Round {tx.roundNumber}</span>
                    )}
                  </div>
                  <div className="text-xs text-text-muted font-mono truncate mt-0.5">
                    {tx.circleTitle}
                  </div>
                </div>
                {tx.amountTdust && (
                  <div className={`text-sm font-semibold font-mono shrink-0 ${
                    tx.type === 'claim' ? 'text-cyan' : 'text-text-primary'
                  }`}>
                    {tx.type === 'claim' ? '+' : '-'}{formatTDust(tx.amountTdust)}
                  </div>
                )}
                <div className="text-xs text-text-muted shrink-0 text-right">
                  <div className={`w-1.5 h-1.5 rounded-full inline-block mr-1 ${
                    tx.status === 'confirmed' ? 'bg-success' : tx.status === 'failed' ? 'bg-error' : 'bg-warning'
                  }`} />
                  {formatDate(tx.timestamp)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
