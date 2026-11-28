import { siteSettings } from "@/db/schema";
import type { getDb } from "@/lib/db";

type Db = ReturnType<typeof getDb>["db"];

export async function getAllSettings(db: Db): Promise<Record<string, unknown>> {
  const rows = await db.select().from(siteSettings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSetting(db: Db, key: string, value: unknown) {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
}
