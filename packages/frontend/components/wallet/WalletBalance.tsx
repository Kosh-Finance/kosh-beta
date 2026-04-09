'use client';

import { useWalletStore } from '@/stores/wallet.store';
import { formatTDust } from '@/lib/utils/format';

export function WalletBalance() {
  const balance = useWalletStore((s) => s.balance);

  return (
    <div className="flex items-center gap-1.5 text-sm font-mono">
      <span className="text-text-muted">Balance:</span>
      <span className="text-text-primary font-semibold">{formatTDust(balance)}</span>
    </div>
  );
}
