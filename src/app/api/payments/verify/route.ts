import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { readEnv } from "@/lib/env";
import { payments } from "@/db/schema";
import { notifyOwner } from "@/lib/notify/owner";
import { loadBookingByToken, sameOriginOk } from "@/lib/payments/access";
import { confirmPayment } from "@/lib/payments/confirm";
import { fetchPayment } from "@/lib/payments/razorpay";
import { refundLostSlot } from "@/lib/payments/settle";
import { verifyPaymentSignature } from "@/lib/payments/signature";

export const dynamic = "force-dynamic";

const json = (body: Record<string, unknown>, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const input = z.object({
  bookingId: z.uuid(),
  manageToken: z.string().min(20).max(80),
  razorpay_order_id: z.string().min(5).max(64),
  razorpay_payment_id: z.string().min(5).max(64),
  razorpay_signature: z.string().min(32).max(128),
});

// Called by the browser right after Razorpay Checkout succeeds. Never trusts the browser:
// checks the signature against OUR stored order, then asks Razorpay for the real payment.
export async function POST(req: Request) {
  const secret = readEnv("RAZORPAY_KEY_SECRET");
  if (!secret) return json({ error: "Online payment is not available yet." }, 503);
  if (!sameOriginOk(req)) return json({ error: "Forbidden" }, 403);
  if (Number(req.headers.get("content-length") ?? "0") > 4000) return json({ error: "Request too large" }, 413);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  const parsed = input.safeParse(body);
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const d = parsed.data;

  const { db, close } = getDb();
  try {
    const row = await loadBookingByToken(db, d.bookingId, d.manageToken);
    if (!row) return json({ error: "Booking not found" }, 404);

    const [p] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.bookingId, row.booking.id), eq(payments.razorpayOrderId, d.razorpay_order_id)))
      .limit(1);
    if (!p) return json({ error: "Payment not found" }, 400);

    const valid = await verifyPaymentSignature(p.razorpayOrderId, d.razorpay_payment_id, d.razorpay_signature, secret);
    if (!valid) return json({ error: "We could not verify this payment. Please message us on WhatsApp." }, 400);

    let rp;
    try {
      rp = await fetchPayment(d.razorpay_payment_id);
    } catch (e) {
      console.error("fetch payment failed", e);
      return json({ status: "pending" }, 202);
    }
    if (rp.order_id !== p.razorpayOrderId || rp.amount !== p.amountPaise) {
      return json({ error: "This payment does not match the booking. Please message us on WhatsApp." }, 400);
    }
    if (rp.status !== "captured") return json({ status: "pending" }, 202);

    const r = await confirmPayment(db, { orderId: p.razorpayOrderId, paymentId: rp.id, amountPaise: rp.amount });
    if (r.kind === "confirmed") {
      await notifyOwner(db, "booking_confirmed", r.bookingId);
      return json({ status: "confirmed" }, 200);
    }
    if (r.kind === "already") return json({ status: "confirmed" }, 200);
    if (r.kind === "slot_lost") {
      const refunded = await refundLostSlot(db, r.paymentRowId);
      await notifyOwner(db, "slot_lost", r.bookingId, { refundOk: refunded });
      return json(
        {
          status: "refunded",
          error: refunded
            ? "Sorry, that time was taken before your payment finished. Your deposit is being refunded in full."
            : "Sorry, that time was taken before your payment finished. We will refund your deposit in full. Please message us on WhatsApp if you do not hear from us.",
        },
        409,
      );
    }
    if (r.kind === "mismatch") await notifyOwner(db, "amount_mismatch", r.bookingId);
    return json({ error: "We could not confirm this payment. Please message us on WhatsApp with your payment receipt." }, 409);
  } catch (e) {
    console.error("verify failed", e);
    return json({ status: "pending" }, 202);
  } finally {
    await close();
  }
}
