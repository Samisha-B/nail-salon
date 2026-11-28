import { and, count, eq, ne } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookings, payments } from "@/db/schema";

type Db = ReturnType<typeof getDb>["db"];

export type ConfirmResult =
  | { kind: "confirmed"; bookingId: string }
  | { kind: "already"; bookingId: string }
  | { kind: "slot_lost"; bookingId: string; paymentRowId: string }
  | { kind: "mismatch"; bookingId: string }
  | { kind: "unknown" };

function pgCode(e: unknown): string | undefined {
  let cur: unknown = e;
  for (let i = 0; i < 4 && cur && typeof cur === "object"; i++) {
    const o = cur as { code?: unknown; cause?: unknown };
    if (typeof o.code === "string") return o.code;
    cur = o.cause;
  }
  return undefined;
}

// Turns a paid order into a confirmed booking. Safe to call many times and from several places
// at once (browser verify and webhook): the payment row is locked, and a paid payment is a no-op.
// If the slot can no longer be given to this client, the payment is marked needs_refund.
export async function confirmPayment(
  db: Db,
  i: { orderId: string; paymentId: string; amountPaise: number; eventId?: string },
  now: number = Date.now(),
): Promise<ConfirmResult> {
  try {
    return await db.transaction(async (tx): Promise<ConfirmResult> => {
      const [p] = await tx.select().from(payments).where(eq(payments.razorpayOrderId, i.orderId)).for("update");
      if (!p) return { kind: "unknown" };
      if (p.status === "paid" || p.status === "refunded") return { kind: "already", bookingId: p.bookingId };
      if (p.status === "needs_refund") return { kind: "slot_lost", bookingId: p.bookingId, paymentRowId: p.id };

      if (i.amountPaise !== p.amountPaise) {
        await tx.update(payments).set({ status: "mismatch", razorpayPaymentId: i.paymentId }).where(eq(payments.id, p.id));
        return { kind: "mismatch", bookingId: p.bookingId };
      }

      const [b] = await tx.select().from(bookings).where(eq(bookings.id, p.bookingId)).for("update");
      if (!b) return { kind: "mismatch", bookingId: p.bookingId };

      const needsRefund = async (): Promise<ConfirmResult> => {
        await tx.update(payments).set({ status: "needs_refund", razorpayPaymentId: i.paymentId }).where(eq(payments.id, p.id));
        return { kind: "slot_lost", bookingId: b.id, paymentRowId: p.id };
      };

      if (b.status === "cancelled") return needsRefund();

      if (b.status === "confirmed") {
        const [dup] = await tx
          .select({ n: count() })
          .from(payments)
          .where(and(eq(payments.bookingId, b.id), eq(payments.status, "paid"), ne(payments.id, p.id)));
        if ((dup?.n ?? 0) > 0) return needsRefund();
      } else {
        if (b.startAt.getTime() <= now) return needsRefund();
        await tx
          .update(bookings)
          .set({ status: "confirmed", holdExpiresAt: null, updatedAt: new Date(now) })
          .where(eq(bookings.id, b.id));
      }

      await tx
        .update(payments)
        .set({ status: "paid", razorpayPaymentId: i.paymentId, lastEventId: i.eventId ?? p.lastEventId })
        .where(eq(payments.id, p.id));
      return { kind: "confirmed", bookingId: b.id };
    });
  } catch (e) {
    if (pgCode(e) !== "23P01") throw e;
    const [p] = await db
      .update(payments)
      .set({ status: "needs_refund", razorpayPaymentId: i.paymentId })
      .where(eq(payments.razorpayOrderId, i.orderId))
      .returning({ id: payments.id, bookingId: payments.bookingId });
    if (!p) return { kind: "unknown" };
    return { kind: "slot_lost", bookingId: p.bookingId, paymentRowId: p.id };
  }
}
