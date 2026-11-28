import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { BookingError } from "@/lib/booking/load";
import { SlotTakenError, createHold, holdInput } from "@/lib/booking/hold";

export const dynamic = "force-dynamic";

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return fail("Forbidden", 403);
    } catch {
      return fail("Forbidden", 403);
    }
  }
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > 5000) return fail("Request too large", 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request", 400);
  }
  const parsed = holdInput.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check your details", 400);

  const { db, close } = getDb();
  try {
    const hold = await createHold(db, parsed.data);
    return NextResponse.json(hold, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SlotTakenError) return fail(e.message, 409);
    if (e instanceof BookingError) return fail(e.message, 400);
    console.error("hold failed", e);
    return fail("Could not hold this time. Please try again.", 500);
  } finally {
    await close();
  }
}
