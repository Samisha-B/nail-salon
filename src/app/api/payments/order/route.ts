import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { readEnv } from "@/lib/env";
import { bookings, payments } from "@/db/schema";
import { BOOKING } from "@/lib/booking/config";
import { loadBookingByToken, sameOriginOk } from "@/lib/payments/access";
import { createOrder, razorpayKeyId } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });
const input = z.object({ bookingId: z.uuid(), manageToken: z.string().min(20).max(80) });

// Creates (or reuses) the Razorpay order for a held booking. The amount always comes from our
// database, never from the browser.
export async function POST(req: Request) {
  if (readEnv("ONLINE_BOOKING_ENABLED") !== "true") return fail("Online booking is not open yet. Please message us on WhatsApp.", 503);
  if (!readEnv("RAZORPAY_KEY_ID") || !readEnv("RAZORPAY_KEY_SECRET")) return fail("Online payment is not available yet. Please message us on WhatsApp.", 503);
  if (!sameOriginOk(req)) return fail("Forbidden", 403);
  if (Number(req.headers.get("content-length") ?? "0") > 2000) return fail("Request too large", 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request", 400);
  }
  const parsed = input.safeParse(body);
  if (!parsed.success) return fail("Invalid request", 400);

  const { db, close } = getDb();
  try {
    const row = await loadBookingByToken(db, parsed.data.bookingId, parsed.data.manageToken);
    if (!row) return fail("Booking not found", 404);
    const { booking: b, customer: c } = row;
    if (b.status === "confirmed") return fail("This booking is already confirmed.", 409);
    const now = Date.now();
    if (b.status !== "held" || !b.holdExpiresAt || b.holdExpiresAt.getTime() <= now) {
      return fail("This hold has expired. Please choose your time again.", 410);
    }

    const [existing] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.bookingId, b.id), eq(payments.status, "created")))
      .orderBy(desc(payments.createdAt))
      .limit(1);

    let orderId = existing?.razorpayOrderId;
    let holdExpiresAt = b.holdExpiresAt;
    if (!orderId) {
      const order = await createOrder({ amountPaise: b.depositPaise, receipt: b.id, notes: { bookingId: b.id } });
      holdExpiresAt = new Date(Math.max(b.holdExpiresAt.getTime(), now + BOOKING.holdMinutes * 60_000));
      await db.transaction(async (tx) => {
        await tx.insert(payments).values({ bookingId: b.id, razorpayOrderId: order.id, amountPaise: b.depositPaise });
        await tx.update(bookings).set({ holdExpiresAt, updatedAt: new Date(now) }).where(eq(bookings.id, b.id));
      });
      orderId = order.id;
    }

    return NextResponse.json(
      {
        keyId: razorpayKeyId(),
        orderId,
        amountPaise: b.depositPaise,
        currency: "INR",
        name: c.name,
        email: c.email ?? "",
        phone: c.phone,
        holdExpiresAt: holdExpiresAt.toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("order failed", e);
    return fail("Could not start the payment. Please try again or message us on WhatsApp.", 502);
  } finally {
    await close();
  }
}
