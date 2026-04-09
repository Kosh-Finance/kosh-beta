'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Loader } from 'lucide-react';
import Link from 'next/link';
import { listCircles, queryKeys } from '@/lib/api/client';
import { CircleCard } from '@/components/circles/CircleCard';
import { CircleFilters } from '@/components/circles/CircleFilters';
import type { ListCirclesQuery } from '@kosh/shared';

export default function DiscoverPage() {
  const [filters, setFilters] = useState<ListCirclesQuery>({ page: 1, limit: 20 });

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.circles(filters),
    queryFn: () => listCircles(filters),
    staleTime: 10_000,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-heading">Discover Circles</h1>
          <p className="text-text-secondary text-sm mt-1">
            Join an open savings circle. Your participation stays private.
          </p>
        </div>
        <Link href="/app/circles/create" className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          Create Circle
        </Link>
      </div>

      {/* Filters */}
      <CircleFilters filters={filters} onChange={setFilters} />

      {/* Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 gap-3 text-text-muted">
          <Loader className="w-5 h-5 animate-spin" />
          <span>Loading circles...</span>
        </div>
      ) : !data?.circles?.length ? (
        <div className="card text-center py-16">
          <p className="text-text-secondary">No circles found.</p>
          <p className="text-text-muted text-sm mt-1">
            Be the first to{' '}
            <Link href="/app/circles/create" className="text-violet hover:underline">
              create a circle
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {data.circles.map((circle) => (
              <CircleCard key={circle.contractAddress} circle={circle} />
            ))}
          </div>

          {/* Pagination */}
          {data.total > (filters.limit ?? 20) && (
            <div className="flex justify-center gap-2">
              <button
                onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) - 1 }))}
                disabled={(filters.page ?? 1) <= 1}
                className="btn-secondary"
              >
                Previous
              </button>
              <span className="btn-ghost cursor-default">
                Page {filters.page ?? 1} of {Math.ceil(data.total / (filters.limit ?? 20))}
              </span>
              <button
                onClick={() => setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))}
                disabled={
                  (filters.page ?? 1) >= Math.ceil(data.total / (filters.limit ?? 20))
                }
                className="btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
