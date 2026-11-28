import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { payments } from "@/db/schema";
import { refundPayment } from "@/lib/payments/razorpay";

type Db = ReturnType<typeof getDb>["db"];

// Full automatic refund when a paid deposit cannot be turned into a booking.
// Returns true when the refund was accepted by Razorpay. On failure the payment stays
// "needs_refund" so it can be retried (the webhook retry or the owner will pick it up).
export async function refundLostSlot(db: Db, paymentRowId: string): Promise<boolean> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentRowId)).limit(1);
  if (!p || !p.razorpayPaymentId) return false;
  if (p.status === "refunded") return true;
  const amount = p.amountPaise - p.refundedPaise;
  if (amount <= 0) return true;
  try {
    const r = await refundPayment({
      paymentId: p.razorpayPaymentId,
      amountPaise: amount,
      receipt: `l-${p.bookingId}`,
      notes: { reason: "slot_unavailable", bookingId: p.bookingId },
    });
    await db
      .update(payments)
      .set({ status: "refunded", refundedPaise: p.amountPaise, razorpayRefundId: r.id, refundStatus: r.status })
      .where(eq(payments.id, p.id));
    return true;
  } catch (e) {
    console.error("auto-refund failed, needs manual refund", p.id, e);
    return false;
  }
}
