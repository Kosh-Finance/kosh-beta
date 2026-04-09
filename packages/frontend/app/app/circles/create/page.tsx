import { CircleCreateForm } from '@/components/circles/CircleCreateForm';
import { ShieldedBadge } from '@/components/shared/ShieldedBadge';
import { Shield } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Create Circle' };

export default function CreateCirclePage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Shield className="w-5 h-5 text-violet" />
          <ShieldedBadge label="ZK Protected" />
        </div>
        <h1 className="page-heading">Create a Savings Circle</h1>
        <p className="text-text-secondary text-sm mt-1 max-w-xl">
          Deploy a new ZK-ROSCA on Midnight Network. Members join anonymously, contribute privately,
          and receive payouts in order — without anyone learning who is who.
        </p>
      </div>

      <CircleCreateForm />
    </div>
  );
}
