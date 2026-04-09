'use client';

import { Star, Award, ExternalLink } from 'lucide-react';
import { ShieldedBadge } from '@/components/shared/ShieldedBadge';
import { useState } from 'react';
import { verifyReceipt } from '@/lib/api/client';
import { toast } from '@/components/shared/TxConfirmToast';

export default function ReputationPage() {
  const [verifyHash, setVerifyHash] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyHash.trim()) return;

    setVerifying(true);
    setVerifyResult(null);

    try {
      const result = await verifyReceipt({ receiptHash: verifyHash.trim() });
      setVerifyResult({
        valid: result.valid,
        message: result.valid
          ? `Valid! ${result.receipt?.roundsCompleted}/${result.receipt?.totalRounds} rounds completed.`
          : 'Receipt not found on-chain.',
      });
    } catch {
      toast.error('Verification failed', 'Could not reach the API.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Star className="w-5 h-5 text-violet" />
          <ShieldedBadge label="ZK Verified" />
        </div>
        <h1 className="page-heading">Reputation</h1>
        <p className="text-text-secondary text-sm mt-1 max-w-xl">
          Completion receipts are portable ZK proofs of your savings discipline.
          Share them anywhere — they reveal nothing about which circles you joined or who else was in them.
        </p>
      </div>

      {/* How it works */}
      <div className="card bg-violet/5 border-violet/20">
        <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-violet" />
          How Kosh Reputation Works
        </h3>
        <ol className="space-y-2 text-sm text-text-secondary">
          <li>
            <span className="text-violet font-semibold">1.</span> Complete all rounds of a savings circle.
          </li>
          <li>
            <span className="text-violet font-semibold">2.</span> Click &quot;Generate Completion Receipt&quot; on the circle page.
          </li>
          <li>
            <span className="text-violet font-semibold">3.</span> A ZK proof is generated locally and recorded on-chain.
          </li>
          <li>
            <span className="text-violet font-semibold">4.</span> Download the receipt JSON and share the hash with anyone.
          </li>
          <li>
            <span className="text-violet font-semibold">5.</span> Anyone can verify it below — it proves {'"'}I completed X rounds of a Kosh circle{'"'} without revealing which one.
          </li>
        </ol>
      </div>

      {/* Verify a receipt */}
      <div className="card">
        <h3 className="font-semibold text-text-primary mb-4">Verify a Receipt</h3>
        <form onSubmit={handleVerify} className="space-y-3">
          <div>
            <label className="label">Receipt Hash</label>
            <input
              className="input font-mono text-sm"
              placeholder="0xRECEIPT_HASH..."
              value={verifyHash}
              onChange={(e) => setVerifyHash(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={verifying || !verifyHash.trim()}
            className="btn-primary"
          >
            {verifying ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Verifying...
              </>
            ) : (
              'Verify Receipt'
            )}
          </button>
        </form>

        {verifyResult && (
          <div
            className={`mt-4 p-3 rounded-lg text-sm ${
              verifyResult.valid
                ? 'bg-success/10 text-success border border-success/20'
                : 'bg-error/10 text-error border border-error/20'
            }`}
          >
            {verifyResult.message}
          </div>
        )}
      </div>

      {/* Tiers info */}
      <div className="card">
        <h3 className="font-semibold text-text-primary mb-4">Reputation Tiers</h3>
        <div className="space-y-3">
          {[
            { tier: 'Bronze', circles: 1, color: 'text-orange-400', desc: 'Completed 1 circle' },
            { tier: 'Silver', circles: 3, color: 'text-gray-300', desc: 'Completed 3 circles' },
            { tier: 'Gold', circles: 5, color: 'text-yellow-400', desc: 'Completed 5+ circles' },
          ].map((t) => (
            <div key={t.tier} className="flex items-center gap-3">
              <div className={`font-bold text-lg ${t.color}`}>{t.tier}</div>
              <div className="text-sm text-text-secondary">{t.desc}</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-muted mt-3">
          Tiers are calculated from your downloadable receipts. Future integration: import receipts into any dApp that supports Kosh reputation.
        </p>
      </div>
    </div>
  );
}
