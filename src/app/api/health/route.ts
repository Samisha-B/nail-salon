import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET: read test (count + latest row). POST: write test (insert a row, then read it back).
export async function GET() {
  const started = Date.now();
  const prisma = getPrisma();
  try {
    const [count, latest] = await Promise.all([
      prisma.connectivityCheck.count(),
      prisma.connectivityCheck.findFirst({ orderBy: { id: "desc" } }),
    ]);
    return NextResponse.json({ ok: true, op: "read", count, latest, ms: Date.now() - started });
  } catch (e) {
    console.error("health GET failed", e);
    return NextResponse.json({ ok: false, op: "read", error: e instanceof Error ? e.name : "UnknownError" }, { status: 500 });
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
}

export async function POST() {
  const started = Date.now();
  const prisma = getPrisma();
  try {
    const row = await prisma.connectivityCheck.create({ data: { note: `write test ${new Date().toISOString()}` } });
    const back = await prisma.connectivityCheck.findUnique({ where: { id: row.id } });
    return NextResponse.json({ ok: true, op: "write", row: back, ms: Date.now() - started });
  } catch (e) {
    console.error("health POST failed", e);
    return NextResponse.json({ ok: false, op: "write", error: e instanceof Error ? e.name : "UnknownError" }, { status: 500 });
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
}
