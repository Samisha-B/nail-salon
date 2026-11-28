import { and, eq, inArray } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookings, payments } from "@/db/schema";
import { getAllSettings } from "@/lib/settings";
import { planCancel } from "@/lib/payments/plan";
import { computeRefund, type RefundActor } from "@/lib/payments/refund";

type Db = ReturnType<typeof getDb>["db"];

// Sends the refund to Razorpay (see issueRefund in settle.ts). Passed in so tests can fake it.
export type Refunder = (db: Db, paymentRowId: string, amountPaise: number) => Promise<boolean>;

export type CancelResult =
  | { kind: "cancelled"; refundPaise: number; refundOk: boolean }
  | { kind: "already" }
  | { kind: "not_allowed"; reason: string }
  | { kind: "not_found" };

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const PAID_STATES = ["paid", "refund_pending", "refunded"];

export async function getRefundRules(db: Db) {
  const s = await getAllSettings(db);
  const r = (s.refund_rules && typeof s.refund_rules === "object" ? s.refund_rules : {}) as Record<string, unknown>;
  return { clientPercent: num(r.clientPercent, 50), ownerPercent: num(r.ownerPercent, 100) };
}

// Cancels a booking and refunds the deposit. The refund amount is worked out here, on the server.
// Step 1 (one locked transaction): check the rules, mark the booking cancelled, mark the refund as pending.
// Step 2: ask Razorpay for the refund. If step 2 fails the payment stays "refund_pending" and can be retried.
export async function cancelBooking(
  db: Db,
  i: { bookingId: string; actor: RefundActor; reason?: string },
  refunder: Refunder,
  now: number = Date.now(),
): Promise<CancelResult> {
  const rules = await getRefundRules(db);

  type Step1 = CancelResult | { kind: "go"; refundPaise: number; paymentRowId: string | null };
  const step1 = await db.transaction(async (tx): Promise<Step1> => {
    const [b] = await tx.select().from(bookings).where(eq(bookings.id, i.bookingId)).for("update");
    if (!b) return { kind: "not_found" };
    if (b.status === "cancelled") return { kind: "already" };

    const pays = await tx
      .select()
      .from(payments)
      .where(and(eq(payments.bookingId, b.id), inArray(payments.status, PAID_STATES)))
      .for("update");
    const paidPaise = pays.reduce((s, p) => s + p.amountPaise, 0);
    const alreadyRefundedPaise = pays.reduce((s, p) => s + p.refundedPaise, 0);

    const plan = planCancel({
      status: b.status,
      startMs: b.startAt.getTime(),
      now,
      actor: i.actor,
      paidPaise,
      alreadyRefundedPaise,
      clientPercent: rules.clientPercent,
      ownerPercent: rules.ownerPercent,
    });
    if (!plan.ok) return { kind: "not_allowed", reason: plan.reason };

    await tx
      .update(bookings)
      .set({
        status: "cancelled",
        holdExpiresAt: null,
        cancelledAt: new Date(now),
        cancelledBy: i.actor,
        cancelReason: i.reason ?? null,
        updatedAt: new Date(now),
      })
      .where(eq(bookings.id, b.id));

    const target = pays[0];
    if (target && plan.refundPaise > 0) {
      await tx.update(payments).set({ status: "refund_pending" }).where(eq(payments.id, target.id));
      return { kind: "go", refundPaise: plan.refundPaise, paymentRowId: target.id };
    }
    return { kind: "go", refundPaise: 0, paymentRowId: null };
  });

  if (step1.kind !== "go") return step1;
  let refundOk = true;
  if (step1.paymentRowId && step1.refundPaise > 0) refundOk = await refunder(db, step1.paymentRowId, step1.refundPaise);
  return { kind: "cancelled", refundPaise: step1.refundPaise, refundOk };
}

// Retries a refund that did not go through: a cancelled booking (refund_pending)
// or a payment for a slot that was lost (needs_refund).
export async function retryPendingRefund(db: Db, paymentRowId: string, refunder: Refunder): Promise<boolean> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentRowId)).limit(1);
  if (!p) return false;
  let amount = 0;
  if (p.status === "needs_refund") {
    amount = p.amountPaise - p.refundedPaise;
  } else if (p.status === "refund_pending") {
    const [b] = await db.select().from(bookings).where(eq(bookings.id, p.bookingId)).limit(1);
    if (!b) return false;
    const rules = await getRefundRules(db);
    amount = computeRefund({
      paidPaise: p.amountPaise,
      alreadyRefundedPaise: p.refundedPaise,
      actor: b.cancelledBy === "owner" ? "owner" : "client",
      clientPercent: rules.clientPercent,
      ownerPercent: rules.ownerPercent,
    });
  } else {
    return false;
  }
  if (amount <= 0) return false;
  return refunder(db, p.id, amount);
}
