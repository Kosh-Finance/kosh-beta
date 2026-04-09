'use client';

/**
 * Kosh Backend API Client
 *
 * Type-safe fetch wrappers for all backend endpoints.
 * Used with TanStack Query for caching and refetching.
 */

import type {
  Circle,
  CircleSummary,
  CircleEvent,
  CompletionReceipt,
  ListCirclesQuery,
  ListCirclesResponse,
  CreateCircleRequest,
  VerifyReceiptRequest,
  VerifyReceiptResponse,
  IndexerStatus,
  UserAlias,
} from '@kosh/shared';

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error((error as { error?: string }).error ?? `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ─── Circles ──────────────────────────────────────────────────

export async function listCircles(query: ListCirclesQuery = {}): Promise<ListCirclesResponse> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.category) params.set('category', query.category);
  if (query.minAmount) params.set('minAmount', query.minAmount);
  if (query.maxAmount) params.set('maxAmount', query.maxAmount);
  if (query.page) params.set('page', String(query.page));
  if (query.limit) params.set('limit', String(query.limit));

  const qs = params.toString();
  return apiFetch<ListCirclesResponse>(`/api/circles${qs ? `?${qs}` : ''}`);
}

export async function getCircle(contractAddress: string): Promise<Circle & { recentEvents: CircleEvent[] }> {
  return apiFetch(`/api/circles/${contractAddress}`);
}

export async function registerCircle(data: CreateCircleRequest): Promise<Circle> {
  return apiFetch('/api/circles', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCircle(
  contractAddress: string,
  data: Partial<Pick<Circle, 'title' | 'description' | 'organizerAlias'>>,
): Promise<Circle> {
  return apiFetch(`/api/circles/${contractAddress}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getCircleEvents(
  contractAddress: string,
  params: { page?: number; limit?: number; type?: CircleEvent['eventType'] } = {},
): Promise<{ events: CircleEvent[]; page: number; limit: number }> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.type) qs.set('type', params.type);
  return apiFetch(`/api/circles/${contractAddress}/events?${qs.toString()}`);
}

// ─── Events ───────────────────────────────────────────────────

export async function getRecentEvents(limit = 20): Promise<{ events: CircleEvent[] }> {
  return apiFetch(`/api/events/recent?limit=${limit}`);
}

// ─── Reputation ───────────────────────────────────────────────

export async function verifyReceipt(req: VerifyReceiptRequest): Promise<VerifyReceiptResponse> {
  return apiFetch('/api/reputation/verify', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export async function getReceipt(
  hash: string,
): Promise<CompletionReceipt & { circleTitle: string | null }> {
  return apiFetch(`/api/reputation/receipt/${hash}`);
}

// ─── Users ────────────────────────────────────────────────────

export async function getUser(walletAddress: string): Promise<UserAlias & { createdAt: string | null }> {
  return apiFetch(`/api/users/${walletAddress}`);
}

export async function setAlias(walletAddress: string, alias: string): Promise<UserAlias> {
  return apiFetch('/api/users/alias', {
    method: 'POST',
    body: JSON.stringify({ walletAddress, alias }),
  });
}

// ─── Health ───────────────────────────────────────────────────

export async function getIndexerStatus(): Promise<IndexerStatus> {
  return apiFetch('/api/indexer/status');
}

// ─── TanStack Query Keys ──────────────────────────────────────

export const queryKeys = {
  circles: (query?: ListCirclesQuery) => ['circles', query] as const,
  circle: (address: string) => ['circle', address] as const,
  circleEvents: (address: string) => ['circle-events', address] as const,
  recentEvents: () => ['events', 'recent'] as const,
  user: (wallet: string) => ['user', wallet] as const,
  indexerStatus: () => ['indexer-status'] as const,
} as const;
