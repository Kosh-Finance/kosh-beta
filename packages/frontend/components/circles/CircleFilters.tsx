'use client';

import { type ChangeEvent } from 'react';
import type { ListCirclesQuery, CircleStatus, CircleCategory } from '@kosh/shared';

interface CircleFiltersProps {
  filters: ListCirclesQuery;
  onChange: (filters: ListCirclesQuery) => void;
}

const STATUS_OPTIONS: Array<{ value: CircleStatus | ''; label: string }> = [
  { value: '', label: 'All Status' },
  { value: 'open', label: 'Open' },
  { value: 'active', label: 'Active' },
  { value: 'complete', label: 'Complete' },
  { value: 'defaulted', label: 'Defaulted' },
];

const CATEGORY_OPTIONS: Array<{ value: CircleCategory | ''; label: string }> = [
  { value: '', label: 'All Categories' },
  { value: 'general', label: 'General' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'latam-tanda', label: 'Latam Tanda' },
  { value: 'africa-stokvel', label: 'Africa Stokvel' },
  { value: 'asia-hui', label: 'Asia Hui' },
];

export function CircleFilters({ filters, onChange }: CircleFiltersProps) {
  function update(key: keyof ListCirclesQuery, value: string) {
    onChange({
      ...filters,
      [key]: value || undefined,
      page: 1, // reset page on filter change
    });
  }

  return (
    <div className="flex flex-wrap gap-3">
      {/* Status */}
      <select
        value={filters.status ?? ''}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => update('status', e.target.value)}
        className="input w-auto text-sm pr-8"
      >
        {STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      {/* Category */}
      <select
        value={filters.category ?? ''}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => update('category', e.target.value)}
        className="input w-auto text-sm pr-8"
      >
        {CATEGORY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      {/* Min amount */}
      <input
        type="number"
        placeholder="Min tDUST"
        value={filters.minAmount ?? ''}
        onChange={(e) => update('minAmount', e.target.value)}
        className="input w-32 text-sm"
        min="0"
      />

      {/* Max amount */}
      <input
        type="number"
        placeholder="Max tDUST"
        value={filters.maxAmount ?? ''}
        onChange={(e) => update('maxAmount', e.target.value)}
        className="input w-32 text-sm"
        min="0"
      />

      {/* Clear */}
      {(filters.status || filters.category || filters.minAmount || filters.maxAmount) && (
        <button
          onClick={() => onChange({ page: 1 })}
          className="btn-ghost text-sm"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
