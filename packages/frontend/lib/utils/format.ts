'use client';

import { formatDistanceToNow, format, isPast } from 'date-fns';
import type { CircleStatus } from '@kosh/shared';

const TDUST_DECIMALS = 6; // tDUST has 6 decimal places

/**
 * Format atomic tDUST units to a human-readable string.
 * "100000000" → "100 tDUST"
 */
export function formatTDust(atomicUnits: string | bigint, decimals = 2): string {
  const n = typeof atomicUnits === 'string' ? BigInt(atomicUnits) : atomicUnits;
  const divisor = BigInt(10 ** TDUST_DECIMALS);
  const whole = n / divisor;
  const frac = n % divisor;

  if (frac === 0n || decimals === 0) {
    return `${whole.toLocaleString()} tDUST`;
  }

  const fracStr = frac.toString().padStart(TDUST_DECIMALS, '0').slice(0, decimals);
  const trimmed = fracStr.replace(/0+$/, '');
  if (!trimmed) return `${whole.toLocaleString()} tDUST`;
  return `${whole.toLocaleString()}.${trimmed} tDUST`;
}

/**
 * Parse a human-readable tDUST value to atomic units.
 * "100" → 100000000n
 */
export function parseTDust(humanAmount: string): bigint {
  const [whole = '0', frac = ''] = humanAmount.replace(/,/g, '').split('.');
  const fracPadded = frac.padEnd(TDUST_DECIMALS, '0').slice(0, TDUST_DECIMALS);
  return BigInt(whole) * BigInt(10 ** TDUST_DECIMALS) + BigInt(fracPadded || '0');
}

/**
 * Format a round deadline as a human-readable countdown.
 * "in 5 days" / "2 hours ago"
 */
export function formatDeadline(deadline: Date | string): string {
  const d = typeof deadline === 'string' ? new Date(deadline) : deadline;
  return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * Check if a deadline has passed.
 */
export function isDeadlinePassed(deadline: Date | string): boolean {
  const d = typeof deadline === 'string' ? new Date(deadline) : deadline;
  return isPast(d);
}

/**
 * Format a date for display.
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d, yyyy');
}

/**
 * Format a block number for display.
 */
export function formatBlock(blockNumber: number): string {
  return `#${blockNumber.toLocaleString()}`;
}

/**
 * Get the display label and color class for a circle status.
 */
export function getStatusDisplay(status: CircleStatus): {
  label: string;
  className: string;
} {
  const map: Record<CircleStatus, { label: string; className: string }> = {
    open: { label: 'Open', className: 'badge-open' },
    active: { label: 'Active', className: 'badge-active' },
    complete: { label: 'Complete', className: 'badge-complete' },
    defaulted: { label: 'Defaulted', className: 'badge-defaulted' },
  };
  return map[status] ?? { label: status, className: 'badge' };
}

/**
 * Shorten a wallet address for display.
 * "3xF8a91b...k3L2" format
 */
export function shortenAddress(address: string, chars = 6): string {
  if (!address || address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-4)}`;
}

/**
 * Format a circle size as "4 members", "8 members", etc.
 */
export function formatMemberCount(current: number, max: number): string {
  return `${current}/${max} members`;
}
