'use client';

import { useState } from 'react';
import { Settings, Shield, Download, Upload, AlertTriangle } from 'lucide-react';
import { useWalletStore } from '@/stores/wallet.store';
import { exportPrivateState, importPrivateState } from '@/lib/midnight/private-state';
import { toast } from '@/components/shared/TxConfirmToast';

export default function SettingsPage() {
  const status = useWalletStore((s) => s.status);
  const address = useWalletStore((s) => s.address);
  const networkId = useWalletStore((s) => s.networkId);

  const [exportPassword, setExportPassword] = useState('');
  const [importPassword, setImportPassword] = useState('');
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handleExport(e: React.FormEvent) {
    e.preventDefault();
    if (!exportPassword) return;
    setExporting(true);
    try {
      const blob = await exportPrivateState(exportPassword);
      const a = document.createElement('a');
      a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(blob);
      a.download = `kosh-backup-${new Date().toISOString().slice(0, 10)}.kosh`;
      a.click();
      toast.success('Backup exported', 'Store this file safely — it contains your circle secrets.');
      setExportPassword('');
    } catch (err) {
      toast.error('Export failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setExporting(false);
    }
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const content = ev.target?.result as string;
      if (!importPassword) {
        toast.error('Enter your backup password first');
        return;
      }
      setImporting(true);
      try {
        await importPrivateState(content, importPassword);
        toast.success('Backup restored', 'Your private state has been imported.');
        setImportPassword('');
      } catch (err) {
        toast.error('Import failed', err instanceof Error ? err.message : 'Wrong password?');
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
  }

  const config = {
    'Network': networkId ?? '—',
    'Node URL': process.env.NEXT_PUBLIC_NODE_URL ?? '—',
    'Indexer URL': process.env.NEXT_PUBLIC_INDEXER_URL ?? '—',
    'Proof Server': process.env.NEXT_PUBLIC_PROOF_SERVER_URL ?? '—',
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-5 h-5 text-violet" />
        </div>
        <h1 className="page-heading">Settings</h1>
      </div>

      {/* Wallet */}
      <div className="card space-y-3">
        <h3 className="font-semibold text-text-primary">Wallet</h3>
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-muted">Status</span>
          <span className={`font-medium ${status === 'connected' ? 'text-success' : 'text-text-secondary'}`}>
            {status === 'connected' ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        {address && (
          <div className="flex items-start justify-between text-sm gap-2">
            <span className="text-text-muted shrink-0">Address</span>
            <span className="font-mono text-xs text-text-primary break-all text-right">{address}</span>
          </div>
        )}
      </div>

      {/* Network config */}
      <div className="card space-y-3">
        <h3 className="font-semibold text-text-primary">Network Configuration</h3>
        {Object.entries(config).map(([key, val]) => (
          <div key={key} className="flex items-center justify-between text-sm">
            <span className="text-text-muted">{key}</span>
            <span className="font-mono text-xs text-text-primary">{val}</span>
          </div>
        ))}
        <p className="text-xs text-text-muted">
          Change network settings via environment variables (NEXT_PUBLIC_*).
        </p>
      </div>

      {/* Private state backup */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-violet" />
          <h3 className="font-semibold text-text-primary">Private State Backup</h3>
        </div>

        <div className="text-sm text-text-secondary bg-warning/5 border border-warning/20 rounded-lg p-3">
          <AlertTriangle className="w-4 h-4 text-warning inline mr-1.5" />
          Your private state contains the secrets that prove you belong to your circles.
          If you lose it, you lose access. Back up after every join.
        </div>

        {/* Export */}
        <form onSubmit={handleExport} className="space-y-2">
          <label className="label">Export Backup</label>
          <div className="flex gap-2">
            <input
              type="password"
              className="input flex-1"
              placeholder="Encryption password"
              value={exportPassword}
              onChange={(e) => setExportPassword(e.target.value)}
              minLength={8}
            />
            <button
              type="submit"
              disabled={exporting || !exportPassword}
              className="btn-secondary shrink-0"
            >
              {exporting ? (
                <div className="w-4 h-4 border-2 border-violet/30 border-t-violet rounded-full animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Export
            </button>
          </div>
        </form>

        {/* Import */}
        <div className="space-y-2">
          <label className="label">Restore from Backup</label>
          <input
            type="password"
            className="input"
            placeholder="Backup password"
            value={importPassword}
            onChange={(e) => setImportPassword(e.target.value)}
          />
          <label className={`btn-secondary w-full cursor-pointer ${importing ? 'opacity-50' : ''}`}>
            <Upload className="w-4 h-4" />
            {importing ? 'Importing...' : 'Select Backup File'}
            <input
              type="file"
              accept=".kosh"
              className="hidden"
              disabled={importing || !importPassword}
              onChange={handleImportFile}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
