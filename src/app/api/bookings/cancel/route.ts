import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { bookings } from "@/db/schema";
import { notifyOwner } from "@/lib/notify/owner";
import { sameOriginOk } from "@/lib/payments/access";
import { cancelBooking } from "@/lib/payments/cancel";
import { issueRefund } from "@/lib/payments/settle";

export const dynamic = "force-dynamic";

const json = (body: Record<string, unknown>, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const input = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,80}$/) });

// Client cancellation from the private link. The refund amount is calculated on the server.
export async function POST(req: Request) {
  if (!sameOriginOk(req)) return json({ error: "Forbidden" }, 403);
  if (Number(req.headers.get("content-length") ?? "0") > 1000) return json({ error: "Request too large" }, 413);
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  const parsed = input.safeParse(body);
  if (!parsed.success) return json({ error: "Invalid request" }, 400);

  const { db, close } = getDb();
  try {
    const [row] = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.manageToken, parsed.data.token)).limit(1);
    if (!row) return json({ error: "Booking not found" }, 404);

    const r = await cancelBooking(db, { bookingId: row.id, actor: "client", reason: "Cancelled by client" }, issueRefund);
    if (r.kind === "cancelled") {
      await notifyOwner(db, "client_cancelled", row.id, { refundPaise: r.refundPaise, refundOk: r.refundOk });
      return json({ status: "cancelled", refundPaise: r.refundPaise, refundOk: r.refundOk }, 200);
    }
    if (r.kind === "already") return json({ status: "cancelled", already: true }, 200);
    return json({ error: "This booking can no longer be cancelled online. Please message us on WhatsApp." }, 409);
  } catch (e) {
    console.error("cancel failed", e);
    return json({ error: "Could not cancel right now. Please try again or message us on WhatsApp." }, 500);
  } finally {
    await close();
  }
}
