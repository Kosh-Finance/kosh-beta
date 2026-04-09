'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Info } from 'lucide-react';
import { useWalletStore } from '@/stores/wallet.store';
import { useCirclesStore } from '@/stores/circles.store';
import { createCircle } from '@/lib/midnight/circle-contract';
import { registerCircle } from '@/lib/api/client';
import { parseTDust } from '@/lib/utils/format';
import { toast } from '@/components/shared/TxConfirmToast';
import type { CircleVariant, CircleCategory } from '@kosh/shared';

const MEMBER_OPTIONS: CircleVariant[] = [4, 8, 16];

const CATEGORY_OPTIONS: Array<{ value: CircleCategory; label: string }> = [
  { value: 'general', label: 'General' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'latam-tanda', label: 'Latam Tanda' },
  { value: 'africa-stokvel', label: 'Africa Stokvel' },
  { value: 'asia-hui', label: 'Asia Hui' },
  { value: 'other', label: 'Other' },
];

export function CircleCreateForm() {
  const router = useRouter();
  const walletAPI = useWalletStore((s) => s.api);
  const address = useWalletStore((s) => s.address);
  const { setProofStage, clearProofProgress, recordJoin } = useCirclesStore();

  const [form, setForm] = useState({
    title: '',
    description: '',
    organizerAlias: '',
    category: 'general' as CircleCategory,
    variant: 4 as CircleVariant,
    contributionAmountTdust: '100',
    roundDurationDays: 7,
  });
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!walletAPI) {
      toast.error('Connect your wallet first');
      return;
    }

    setLoading(true);
    try {
      const contributionAmountTdust = parseTDust(form.contributionAmountTdust);

      // Deploy contract on-chain
      const contractAddress = await createCircle(
        walletAPI,
        {
          variant: form.variant,
          contributionAmountTdust,
          totalRounds: form.variant, // one round per member
          roundDurationDays: form.roundDurationDays,
        },
        {
          onStageChange: (stage) => {
            setProofStage(stage, stage === 'proving' ? 45 : undefined);
          },
        },
      );

      // Register metadata with backend
      await registerCircle({
        contractAddress,
        variant: form.variant,
        title: form.title,
        description: form.description || undefined,
        organizerAlias: form.organizerAlias || undefined,
        organizerWalletPrefix: address?.slice(0, 8),
        category: form.category,
        maxMembers: form.variant,
        contributionAmountTdust: contributionAmountTdust.toString(),
        totalRounds: form.variant,
        roundDurationDays: form.roundDurationDays,
        createdBlock: 0, // updated by indexer
      });

      // Record that the organizer joined (they're member #0)
      recordJoin(contractAddress, form.variant);

      clearProofProgress();
      toast.success('Circle created!', 'Share the link for others to join.');
      router.push(`/app/circles/${contractAddress}`);
    } catch (err) {
      clearProofProgress();
      const msg = err instanceof Error ? err.message : 'Creation failed';
      toast.error('Failed to create circle', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
      {/* Title */}
      <div>
        <label className="label">Circle Name *</label>
        <input
          className="input"
          placeholder="e.g. Crypto Savers Q2"
          maxLength={80}
          required
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
        />
      </div>

      {/* Description */}
      <div>
        <label className="label">Description</label>
        <textarea
          className="input resize-none"
          rows={3}
          placeholder="What's this circle for?"
          maxLength={500}
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      {/* Organizer alias */}
      <div>
        <label className="label">Your Alias (optional)</label>
        <input
          className="input"
          placeholder="e.g. alice_crypto"
          maxLength={40}
          value={form.organizerAlias}
          onChange={(e) => update('organizerAlias', e.target.value)}
        />
        <p className="text-xs text-text-muted mt-1">
          Public display name. Not linked to your wallet identity.
        </p>
      </div>

      {/* Category */}
      <div>
        <label className="label">Category</label>
        <select
          className="input"
          value={form.category}
          onChange={(e) => update('category', e.target.value as CircleCategory)}
        >
          {CATEGORY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Member count */}
      <div>
        <label className="label">Member Count *</label>
        <div className="flex gap-2">
          {MEMBER_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => update('variant', n)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border transition-all ${
                form.variant === n
                  ? 'bg-violet/10 border-violet text-violet'
                  : 'bg-surface-2 border-border text-text-secondary hover:border-border-2'
              }`}
            >
              {n} members
            </button>
          ))}
        </div>
        <p className="text-xs text-text-muted mt-1">
          Each member gets one payout round. {form.variant} members = {form.variant} rounds.
        </p>
      </div>

      {/* Contribution amount */}
      <div>
        <label className="label">Contribution Amount (tDUST) *</label>
        <div className="relative">
          <input
            className="input pr-16"
            type="number"
            min="1"
            required
            value={form.contributionAmountTdust}
            onChange={(e) => update('contributionAmountTdust', e.target.value)}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
            tDUST
          </span>
        </div>
        <p className="text-xs text-text-muted mt-1">
          Each round, {form.variant} members contribute this amount.
          The payout recipient gets {form.variant}× = {parseInt(form.contributionAmountTdust || '0') * form.variant} tDUST.
        </p>
      </div>

      {/* Round duration */}
      <div>
        <label className="label">Round Duration *</label>
        <div className="flex gap-2 flex-wrap">
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => update('roundDurationDays', days)}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
                form.roundDurationDays === days
                  ? 'bg-violet/10 border-violet text-violet'
                  : 'bg-surface-2 border-border text-text-secondary hover:border-border-2'
              }`}
            >
              {days} days
            </button>
          ))}
          <input
            type="number"
            min="1"
            max="90"
            className="input w-24 text-sm"
            placeholder="Custom"
            value={[7, 14, 30].includes(form.roundDurationDays) ? '' : form.roundDurationDays}
            onChange={(e) => update('roundDurationDays', parseInt(e.target.value) || 7)}
          />
        </div>
      </div>

      {/* Summary */}
      <div className="card bg-violet/5 border-violet/20 space-y-2 text-sm">
        <div className="flex items-center gap-2 font-semibold text-violet mb-1">
          <Shield className="w-4 h-4" />
          Circle Summary
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Members</span>
          <span className="text-text-primary">{form.variant}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Contribution / round</span>
          <span className="text-text-primary">{form.contributionAmountTdust} tDUST</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Total rounds</span>
          <span className="text-text-primary">{form.variant}</span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Payout per winner</span>
          <span className="text-text-primary font-semibold">
            {parseInt(form.contributionAmountTdust || '0') * form.variant} tDUST
          </span>
        </div>
        <div className="flex justify-between text-text-secondary">
          <span>Total duration</span>
          <span className="text-text-primary">{form.variant * form.roundDurationDays} days</span>
        </div>
      </div>

      <div className="flex items-start gap-2 text-xs text-text-muted">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Creating a circle will generate a ZK proof and deploy a smart contract to Midnight Network.
          This takes 30-60 seconds and costs a small gas fee in tDUST.
        </span>
      </div>

      <button
        type="submit"
        disabled={loading || !walletAPI || !form.title || !form.contributionAmountTdust}
        className="btn-primary w-full"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Creating...
          </>
        ) : (
          <>
            <Shield className="w-4 h-4" />
            Create Circle
          </>
        )}
      </button>
    </form>
  );
}
