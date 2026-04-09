'use client';

import { useQuery } from '@tanstack/react-query';
import { useCirclesStore } from '@/stores/circles.store';
import { getCircle } from '@/lib/api/client';
import { CircleCard } from '@/components/circles/CircleCard';
import { LayoutDashboard, Loader } from 'lucide-react';
import Link from 'next/link';

export default function MyCirclesPage() {
  const joinedCircles = useCirclesStore((s) => s.joinedCircles);
  const addresses = Object.keys(joinedCircles);

  if (addresses.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-heading">My Circles</h1>
          <p className="text-text-secondary text-sm mt-1">
            Circles you&apos;ve created or joined appear here.
          </p>
        </div>
        <div className="card text-center py-16">
          <LayoutDashboard className="w-10 h-10 text-text-muted mx-auto mb-3" />
          <p className="text-text-secondary">You haven&apos;t joined any circles yet.</p>
          <Link href="/app/circles" className="btn-primary mt-4 inline-flex">
            Discover Circles
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">My Circles</h1>
        <p className="text-text-secondary text-sm mt-1">
          {addresses.length} circle{addresses.length !== 1 ? 's' : ''} in your private state.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {addresses.map((address) => (
          <MyCircleCard key={address} address={address} />
        ))}
      </div>
    </div>
  );
}

function MyCircleCard({ address }: { address: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['circle', address],
    queryFn: () => getCircle(address),
  });

  if (isLoading) {
    return (
      <div className="card flex items-center justify-center py-10">
        <Loader className="w-5 h-5 animate-spin text-text-muted" />
      </div>
    );
  }

  if (!data) return null;

  return <CircleCard circle={data} />;
}
