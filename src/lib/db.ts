import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

// Workers cannot reuse I/O objects across requests, so open a pool per request and close it after.
// DATABASE_URL must be the Supabase TRANSACTION pooler URL (port 6543).
export function getDb() {
  const { env } = getCloudflareContext();
  const connectionString = env.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString, max: 1 });
  return { db: drizzle(pool, { schema }), close: () => pool.end().catch(() => {}) };
}
