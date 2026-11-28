import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { readEnv } from "@/lib/env";
import { payments, webhookEvents } from "@/db/schema";
import { notifyOwner } from "@/lib/notify/owner";
import { confirmPayment } from "@/lib/payments/confirm";
import { parseWebhook } from "@/lib/payments/events";
import { refundLostSlot } from "@/lib/payments/settle";
import { verifyWebhookSignature } from "@/lib/payments/signature";

export const dynamic = "force-dynamic";

const json = (body: Record<string, unknown>, status: number) => NextResponse.json(body, { status });

export async function POST(req: Request) {
  const secret = readEnv("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) return json({ error: "Webhook not configured" }, 503);

  const raw = await req.text();
  if (raw.length > 200_000) return json({ error: "Too large" }, 413);
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  if (!(await verifyWebhookSignature(raw, signature, secret))) return json({ error: "Bad signature" }, 400);

  const evt = parseWebhook(raw);
  if (!evt) return json({ ok: true, ignored: true }, 200);
  const eventId = req.headers.get("x-razorpay-event-id");

  const { db, close } = getDb();
  try {
    if (eventId) {
      const [seen] = await db.select({ id: webhookEvents.eventId }).from(webhookEvents).where(eq(webhookEvents.eventId, eventId)).limit(1);
      if (seen) return json({ ok: true, duplicate: true }, 200);
    }

    if ((evt.type === "payment.captured" || evt.type === "order.paid") && evt.orderId && evt.paymentId && evt.amountPaise !== undefined) {
      const r = await confirmPayment(db, { orderId: evt.orderId, paymentId: evt.paymentId, amountPaise: evt.amountPaise, eventId: eventId ?? undefined });
      if (r.kind === "confirmed") await notifyOwner(db, "booking_confirmed", r.bookingId);
      if (r.kind === "slot_lost") {
        const refunded = await refundLostSlot(db, r.paymentRowId);
        await notifyOwner(db, "slot_lost", r.bookingId, { refundOk: refunded });
      }
      if (r.kind === "mismatch") {
        console.error("payment amount mismatch", evt.orderId, evt.paymentId);
        await notifyOwner(db, "amount_mismatch", r.bookingId);
      }
    } else if ((evt.type === "refund.processed" || evt.type === "refund.failed") && evt.paymentId) {
      await db
        .update(payments)
        .set({ refundStatus: evt.type === "refund.processed" ? "processed" : "failed" })
        .where(eq(payments.razorpayPaymentId, evt.paymentId));
    }

    if (eventId) await db.insert(webhookEvents).values({ eventId, type: evt.type }).onConflictDoNothing();
    return json({ ok: true }, 200);
  } catch (e) {
    console.error("webhook failed", e);
    return json({ error: "Processing failed" }, 500);
  } finally {
    await close();
  }
}
