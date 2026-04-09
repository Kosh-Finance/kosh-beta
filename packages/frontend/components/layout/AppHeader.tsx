'use client';

import { WalletConnect } from '@/components/wallet/WalletConnect';
import { WalletBalance } from '@/components/wallet/WalletBalance';
import { useWalletStore } from '@/stores/wallet.store';

export function AppHeader() {
  const isConnected = useWalletStore((s) => s.status === 'connected');

  return (
    <header className="sticky top-0 z-20 bg-surface/80 backdrop-blur-md border-b border-border px-4 sm:px-6 py-3">
      <div className="flex items-center justify-end gap-3">
        {isConnected && <WalletBalance />}
        <WalletConnect />
      </div>
    </header>
  );
}
