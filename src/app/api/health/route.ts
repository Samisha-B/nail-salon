import { NextResponse } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { connectivityCheck as t } from "@/db/schema";

export const dynamic = "force-dynamic";

// GET: read test (count + latest row). POST: write test (insert a row, then read it back).
export async function GET() {
  const started = Date.now();
  const { db, close } = getDb();
  try {
    const [{ value }] = await db.select({ value: count() }).from(t);
    const [latest] = await db.select().from(t).orderBy(desc(t.id)).limit(1);
    return NextResponse.json({ ok: true, op: "read", count: value, latest: latest ?? null, ms: Date.now() - started });
  } catch (e) {
    console.error("health GET failed", e);
    return NextResponse.json({ ok: false, op: "read", error: e instanceof Error ? e.name : "UnknownError" }, { status: 500 });
  } finally {
    await close();
  }
}

export async function POST() {
  const started = Date.now();
  const { db, close } = getDb();
  try {
    const [row] = await db.insert(t).values({ note: `write test ${new Date().toISOString()}` }).returning();
    const [back] = await db.select().from(t).where(eq(t.id, row.id));
    return NextResponse.json({ ok: true, op: "write", row: back, ms: Date.now() - started });
  } catch (e) {
    console.error("health POST failed", e);
    return NextResponse.json({ ok: false, op: "write", error: e instanceof Error ? e.name : "UnknownError" }, { status: 500 });
  } finally {
    await close();
  }
}
