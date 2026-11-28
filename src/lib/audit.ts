import { auditLog } from "@/db/schema";
import type { getDb } from "@/lib/db";

type Db = ReturnType<typeof getDb>["db"];

export async function audit(
  db: Db,
  adminId: string,
  action: string,
  entity: string,
  entityId?: string | number,
  diff?: unknown,
) {
  await db.insert(auditLog).values({
    adminId,
    action,
    entity,
    entityId: entityId === undefined ? null : String(entityId),
    diff: diff ?? null,
  });
}
