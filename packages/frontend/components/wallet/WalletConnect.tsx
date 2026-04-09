'use client';

import { useState, useEffect } from 'react';
import { Wallet, LogOut, AlertCircle } from 'lucide-react';
import { useWalletStore } from '@/stores/wallet.store';
import { connectLaceWallet, subscribeToWalletState, isLaceInstalled } from '@/lib/midnight/wallet';
import { shortenAddress } from '@/lib/utils/format';
import { toast } from '@/components/shared/TxConfirmToast';

export function WalletConnect() {
  const { status, address, api, setConnecting, setConnected, setBalance, setError, disconnect } =
    useWalletStore();
  const [showMenu, setShowMenu] = useState(false);

  // Auto-reconnect on mount if user was previously connected
  useEffect(() => {
    const stored = localStorage.getItem('kosh-wallet');
    if (stored) {
      const parsed = JSON.parse(stored) as { state: { wasConnected?: boolean } };
      if (parsed?.state?.wasConnected && isLaceInstalled()) {
        handleConnect();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to live wallet state once connected
  useEffect(() => {
    if (status !== 'connected' || !api) return;
    const unsubscribe = subscribeToWalletState(api, ({ balance }) => {
      setBalance(balance);
    });
    return unsubscribe;
  }, [status, api, setBalance]);

  async function handleConnect() {
    setConnecting();
    try {
      const walletAPI = await connectLaceWallet();
      const state = await walletAPI.state();
      setConnected(walletAPI, state.address, state.networkId);
      toast.success('Wallet connected', shortenAddress(state.address));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed';
      setError(message);
      toast.error('Connection failed', message);
    }
  }

  function handleDisconnect() {
    disconnect();
    setShowMenu(false);
    toast.info('Wallet disconnected');
  }

  if (status === 'connected' && address) {
    return (
      <div className="relative">
        <button
          onClick={() => setShowMenu((v) => !v)}
          className="btn-secondary flex items-center gap-2 h-9 text-xs"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <span className="font-mono">{shortenAddress(address)}</span>
        </button>

        {showMenu && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowMenu(false)}
            />
            <div className="absolute right-0 mt-1 z-20 card min-w-[180px] p-1 space-y-0.5 shadow-lg">
              <button
                onClick={handleDisconnect}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <button onClick={handleConnect} className="btn-danger h-9 text-xs gap-1.5">
        <AlertCircle className="w-4 h-4" />
        Retry
      </button>
    );
  }

  if (!isLaceInstalled()) {
    return (
      <a
        href="https://www.lace.io/"
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary h-9 text-xs"
      >
        Install Lace Wallet
      </a>
    );
  }

  return (
    <button
      onClick={handleConnect}
      disabled={status === 'connecting'}
      className="btn-primary h-9 text-xs"
    >
      {status === 'connecting' ? (
        <>
          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          Connecting...
        </>
      ) : (
        <>
          <Wallet className="w-4 h-4" />
          Connect Wallet
        </>
      )}
    </button>
  );
}
