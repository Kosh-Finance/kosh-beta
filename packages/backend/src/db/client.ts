import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// Lazy initialization — only connect when first queried.
// This allows the server to boot and show a friendly error on
// first query rather than crashing at import time.
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

function getDB(): ReturnType<typeof drizzle<typeof schema>> {
  if (_db) return _db;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL not set. Copy the Transaction pooler connection string from ' +
        'https://supabase.com/dashboard/project/nmbzmiwofuoeyggqxdcl/settings/database ' +
        'and paste it into packages/backend/.env',
    );
  }

  // Disable prefetch — not supported in Supabase transaction pooling mode
  const client = postgres(connectionString, { prepare: false });
  _db = drizzle(client, { schema, logger: process.env.NODE_ENV === 'development' });
  return _db;
}

// Proxy that lazily forwards to the real db instance
export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_target, prop) {
    const realDb = getDB() as unknown as Record<string | symbol, unknown>;
    const value = realDb[prop];
    return typeof value === 'function' ? (value as Function).bind(realDb) : value;
  },
});

export type DB = typeof db;
