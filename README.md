# Kosh Beta — ZK Savings Circles on Midnight Network

The first privacy-preserving ROSCA (rotating savings and credit association) built on [Midnight Network](https://midnight.network). Members save together with zero-knowledge privacy: who contributes, who receives payouts, and member positions all stay private by default.

## Architecture

```
kosh-beta/
├── packages/
│   ├── contract/     # Compact smart contracts (3 variants: 4/8/16 members)
│   ├── shared/       # Shared TypeScript types (frontend + backend)
│   ├── frontend/     # Next.js 15 DApp
│   └── backend/      # Fastify API + Midnight event indexer
└── docker/           # Local dev infrastructure
```

**Tech Stack:** Compact · Next.js 15 · Fastify · Drizzle ORM · Supabase · BullMQ · pnpm + Turborepo

## Quick Start

### Prerequisites

- Node.js 20+, pnpm 9+
- Docker Desktop
- [Lace wallet](https://www.lace.io/) browser extension (Midnight-enabled)
- [Compact compiler](https://docs.midnight.network/develop/reference/compact/lang-ref) (`compactc`)
- Supabase project — get your `DATABASE_URL`

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start local Midnight infrastructure

```bash
docker-compose -f docker/docker-compose.yml up -d
# Wait ~30s for the node to initialize
```

| Service | URL |
|---------|-----|
| Midnight Node | http://localhost:9944 |
| Indexer GraphQL | http://localhost:8088/api/v3/graphql |
| Proof Server | http://localhost:6300 |

### 3. Configure environment

```bash
cp packages/frontend/.env.local.example packages/frontend/.env.local
cp packages/backend/.env.example packages/backend/.env
# Edit packages/backend/.env → add your DATABASE_URL from Supabase
```

### 4. Set up database

```bash
cd packages/backend && pnpm db:push
```

### 5. Compile contracts

> Requires `compactc` installed. See: https://docs.midnight.network/develop/reference/compact/lang-ref

```bash
pnpm compile:contracts

# Copy ZK artifacts to frontend:
mkdir -p packages/frontend/public/zkir
cp -r packages/contract/managed/kosh-4  packages/frontend/public/zkir/
cp -r packages/contract/managed/kosh-8  packages/frontend/public/zkir/
cp -r packages/contract/managed/kosh-16 packages/frontend/public/zkir/
```

### 6. Seed demo data + start dev servers

```bash
pnpm seed:demo

# Terminal 1 — backend
pnpm --filter backend run dev     # http://localhost:3001

# Terminal 2 — frontend
pnpm --filter frontend run dev    # http://localhost:3000
```

### 7. Connect Lace wallet

1. Install [Lace wallet](https://www.lace.io/) in your browser
2. In Lace: switch to "Local Dev" network (`undeployed`)
3. Visit http://localhost:3000 → click "Connect Wallet"

---

## Demo Walkthrough (5 minutes)

Four demo circles are pre-seeded:

| Circle | State | Action to demo |
|--------|-------|----------------|
| Crypto Savers Q2 | Open — 2/4 members | **Join** |
| Sunday Savings Club | Active — payout ready | **Contribute → Claim** |
| Latam Tanda Alpha | Active — default pending | **Report Default** |
| Stokvel Pioneers 001 | Complete | **Generate Receipt** |

**Live demo script:**
1. Connect Lace → show balance
2. Discover page → join "Crypto Savers Q2" → watch ZK proof (~45s) → *"Your secret never left this device"*
3. Switch to "Sunday Savings Club" → contribute → claim 400 tDUST payout
4. Switch to "Latam Tanda Alpha" → report default → show revealed defaulter hash
5. Switch to "Stokvel Pioneers 001" → generate completion receipt → download JSON
6. Reputation page → paste hash → verify → *"Valid — 4/4 rounds completed"*

---

## Preprod Testnet

Change these in `packages/frontend/.env.local`:

```bash
NEXT_PUBLIC_NETWORK_ID=testnet-02
NEXT_PUBLIC_NODE_URL=https://rpc.testnet-02.midnight.network
NEXT_PUBLIC_INDEXER_URL=https://indexer.testnet-02.midnight.network/api/v3/graphql
NEXT_PUBLIC_PROOF_SERVER_URL=https://proof.testnet-02.midnight.network
```

Then redeploy contracts and update `NEXT_PUBLIC_KOSH_CONTRACT_*`.

---

## Contract Circuits

| Circuit | Description |
|---------|-------------|
| `createCircle` | Deploy + initialize (contribution amount, rounds, duration) |
| `joinCircle` | ZK identity commitment → insert into Merkle tree |
| `contribute` | Prove membership, unlinkable round ID, transfer tDUST |
| `claimPayout` | Prove Merkle position = round number, receive pool |
| `reportDefault` | After deadline — reveal defaulter commitment hashes only |
| `generateCompletionReceipt` | Portable ZK reputation proof after completion |

Three compiled variants: `kosh_circle_4`, `kosh_circle_8`, `kosh_circle_16`.

---

## Key Design Decisions

- **Chain = source of truth** for funds and state. Backend = fast discovery + metadata cache.
- **Private data never leaves the browser.** Secrets and Merkle paths stay in IndexedDB.
- **Three contract variants** because Compact requires compile-time bounded loops.
- **Conditional deanonymization** — `disclose()` only reveals defaulters. Honest members stay anonymous.
- **Unlinkable contributions** — `hash(secret, round)` is unlinkable to the Merkle commitment.

---

## License

Apache 2.0
