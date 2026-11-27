import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Workers cannot reuse I/O objects across requests, so build a client per request.
// DATABASE_URL must be the Supabase TRANSACTION pooler URL (port 6543).
export function getPrisma() {
  const { env } = getCloudflareContext();
  const connectionString = env.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}
