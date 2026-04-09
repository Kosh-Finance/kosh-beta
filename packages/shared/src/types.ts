// ═══════════════════════════════════════════════════════════
// KOSH SHARED TYPES
// Shared between frontend and backend. No runtime dependencies.
// ═══════════════════════════════════════════════════════════

// ─── Circle ────────────────────────────────────────────────

export type CircleStatus = 'open' | 'active' | 'complete' | 'defaulted';

export type CircleVariant = 4 | 8 | 16;

export type CircleCategory =
  | 'general'
  | 'crypto'
  | 'latam-tanda'
  | 'africa-stokvel'
  | 'asia-hui'
  | 'other';

export interface Circle {
  id: string;
  contractAddress: string;
  variant: CircleVariant; // member cap: 4 | 8 | 16
  title: string;
  description: string | null;
  organizerAlias: string | null;
  organizerWalletPrefix: string | null; // first 8 chars of wallet address
  category: CircleCategory;
  maxMembers: number;
  contributionAmountTdust: string; // bigint as string (atomic tDUST units)
  totalRounds: number;
  roundDurationDays: number;
  status: CircleStatus;
  currentRound: number;
  memberCount: number;
  createdAt: string; // ISO 8601
  updatedAt: string;
  createdBlock: number;
  lastSyncedBlock: number;
}

export interface CircleSummary
  extends Pick<
    Circle,
    | 'contractAddress'
    | 'title'
    | 'status'
    | 'maxMembers'
    | 'memberCount'
    | 'contributionAmountTdust'
    | 'currentRound'
    | 'totalRounds'
    | 'roundDurationDays'
    | 'category'
    | 'organizerAlias'
  > {}

// ─── Circle Events ──────────────────────────────────────────

export type CircleEventType =
  | 'created'
  | 'joined'
  | 'contributed'
  | 'payout_claimed'
  | 'default_reported'
  | 'receipt_generated';

export interface CircleEvent {
  id: string;
  circleId: string;
  contractAddress: string;
  eventType: CircleEventType;
  blockNumber: number;
  txHash: string;
  roundNumber: number | null;
  defaulterHash: string | null; // only set for default_reported events
  metadata: Record<string, unknown> | null;
  indexedAt: string;
}

// ─── Completion Receipts ────────────────────────────────────

export interface CompletionReceipt {
  id: string;
  receiptHash: string;
  circleId: string;
  contractAddress: string;
  totalRounds: number;
  roundsCompleted: number;
  recordedAt: string;
  recordedBlock: number;
}

/** Downloadable JSON artifact for portable reputation proof */
export interface ReceiptArtifact {
  version: '1';
  receiptHash: string;
  circleContractAddress: string;
  totalRounds: number;
  roundsCompleted: number;
  generatedAt: string; // ISO 8601
  verifyAt: string; // URL to verify this receipt
}

// ─── User Aliases ───────────────────────────────────────────

export interface UserAlias {
  walletAddress: string;
  alias: string;
  createdAt: string;
}

// ─── API Request / Response Shapes ─────────────────────────

export interface ListCirclesQuery {
  status?: CircleStatus;
  category?: CircleCategory;
  minAmount?: string;
  maxAmount?: string;
  page?: number;
  limit?: number;
}

export interface ListCirclesResponse {
  circles: CircleSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateCircleRequest {
  contractAddress: string;
  variant: CircleVariant;
  title: string;
  description?: string;
  organizerAlias?: string;
  organizerWalletPrefix?: string;
  category?: CircleCategory;
  maxMembers: number;
  contributionAmountTdust: string;
  totalRounds: number;
  roundDurationDays: number;
  createdBlock: number;
}

export interface VerifyReceiptRequest {
  receiptHash: string;
}

export interface VerifyReceiptResponse {
  valid: boolean;
  receipt: CompletionReceipt | null;
}

export interface IndexerStatus {
  lastProcessedBlock: number;
  currentBlock: number;
  lag: number;
  lastSyncedAt: string;
}

// ─── Private State (frontend only, never sent to backend) ──

/** Stored in IndexedDB via levelPrivateStateProvider */
export interface CircleMemberPrivateState {
  contractAddress: string;
  secret: Uint8Array; // 32 bytes
  nonce: Uint8Array; // 32 bytes
  joinedAtBlock: number;
  myMerkleIndex: number | null; // null until circle is active
}

// ─── Local Transaction History (frontend only) ─────────────

export type LocalTxType = 'join' | 'contribute' | 'claim' | 'create' | 'default' | 'receipt';
export type LocalTxStatus = 'pending' | 'confirmed' | 'failed';

export interface LocalTransaction {
  id: string;
  txHash: string;
  type: LocalTxType;
  status: LocalTxStatus;
  contractAddress: string;
  circleTitle: string;
  roundNumber: number | null;
  amountTdust: string | null;
  timestamp: string; // ISO 8601
}

// ─── Proof Generation State (frontend UI) ──────────────────

export type ProofStage =
  | 'idle'
  | 'preparing'
  | 'proving'
  | 'signing'
  | 'submitting'
  | 'confirmed'
  | 'failed';

export interface ProofProgress {
  stage: ProofStage;
  estimatedSecondsRemaining: number | null;
  errorMessage: string | null;
}
