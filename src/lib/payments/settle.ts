import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { payments } from "@/db/schema";
import { fetchPayment, refundPayment } from "@/lib/payments/razorpay";

type Db = ReturnType<typeof getDb>["db"];

// Sends one refund to Razorpay and records it. Before sending, it asks Razorpay whether this
// payment was already refunded, so a retry after a lost database update cannot refund twice.
// Returns true when the refund is in place. On failure the payment keeps its pending state
// and the reason is saved in refund_status so the owner can see it in admin.
export async function issueRefund(db: Db, paymentRowId: string, amountPaise: number): Promise<boolean> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentRowId)).limit(1);
  if (!p || !p.razorpayPaymentId || amountPaise <= 0) return false;
  if (p.razorpayRefundId) return true;
  try {
    const rp = await fetchPayment(p.razorpayPaymentId);
    if ((rp.amount_refunded ?? 0) > 0) {
      await db
        .update(payments)
        .set({ status: "refunded", refundedPaise: rp.amount_refunded ?? 0, refundStatus: "already_refunded" })
        .where(eq(payments.id, p.id));
      return true;
    }
    const r = await refundPayment({
      paymentId: p.razorpayPaymentId,
      amountPaise,
      receipt: `r-${p.bookingId}`,
      notes: { bookingId: p.bookingId },
    });
    await db
      .update(payments)
      .set({ status: "refunded", refundedPaise: amountPaise, razorpayRefundId: r.id, refundStatus: r.status })
      .where(eq(payments.id, p.id));
    return true;
  } catch (e) {
    console.error("refund failed, needs retry", p.id, e);
    const reason = e instanceof Error ? e.message : "unknown error";
    try {
      await db
        .update(payments)
        .set({ refundStatus: `error: ${reason}`.slice(0, 250) })
        .where(eq(payments.id, p.id));
    } catch {
      // saving the reason is best effort
    }
    return false;
  }
}

// Full automatic refund when a paid deposit cannot be turned into a booking.
export async function refundLostSlot(db: Db, paymentRowId: string): Promise<boolean> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentRowId)).limit(1);
  if (!p) return false;
  if (p.status === "refunded") return true;
  return issueRefund(db, paymentRowId, p.amountPaise - p.refundedPaise);
}
