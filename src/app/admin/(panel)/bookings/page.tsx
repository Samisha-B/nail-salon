import { and, asc, eq, gte, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { bookingItems, bookings, customers, payments } from "@/db/schema";
import { inr } from "@/lib/format";
import ConfirmButton from "./ConfirmButton";
import { ownerCancel, retryRefund } from "./actions";

export const dynamic = "force-dynamic";

const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const time = (d: Date) => d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
const PAID_STATES = ["paid", "refund_pending", "refunded"];

const MESSAGES: Record<string, { text: string; good: boolean }> = {
  cancelled: { text: "Booking cancelled and the refund was sent.", good: true },
  cancelled_no_refund: { text: "Booking cancelled. No refund was due.", good: true },
  cancelled_refund_failed: { text: "Booking cancelled, but the refund did not go through. It is listed under Needs attention with the reason.", good: false },
  already_cancelled: { text: "This booking was already cancelled.", good: true },
  not_allowed: { text: "This booking cannot be cancelled.", good: false },
  refund_ok: { text: "Refund sent.", good: true },
  refund_failed: { text: "The refund did not go through. The reason is shown under Needs attention.", good: false },
};

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requireAdmin();
  const { msg } = await searchParams;
  const notice = msg ? MESSAGES[msg] : undefined;
  const { db, close } = getDb();
  try {
    const rows = await db
      .select({
        id: bookings.id,
        startAt: bookings.startAt,
        endAt: bookings.endAt,
        status: bookings.status,
        totalPaise: bookings.totalPaise,
        notes: bookings.notes,
        name: customers.name,
        phone: customers.phone,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(and(gte(bookings.startAt, new Date(Date.now() - 7 * 86_400_000)), inArray(bookings.status, ["confirmed", "cancelled", "completed"])))
      .orderBy(asc(bookings.startAt))
      .limit(150);
    const ids = rows.map((r) => r.id);
    const items = ids.length ? await db.select({ bookingId: bookingItems.bookingId, name: bookingItems.nameSnapshot }).from(bookingItems).where(inArray(bookingItems.bookingId, ids)) : [];
    const pays = ids.length ? await db.select().from(payments).where(inArray(payments.bookingId, ids)) : [];
    const attention = await db
      .select({
        id: payments.id,
        status: payments.status,
        amountPaise: payments.amountPaise,
        refundedPaise: payments.refundedPaise,
        refundStatus: payments.refundStatus,
        name: customers.name,
        phone: customers.phone,
        startAt: bookings.startAt,
      })
      .from(payments)
      .innerJoin(bookings, eq(payments.bookingId, bookings.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(inArray(payments.status, ["refund_pending", "needs_refund", "mismatch"]));

    const now = Date.now();
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-6 font-serif text-3xl">Bookings</h1>

        {notice && (
          <p role="status" className={`mb-6 rounded-xl border p-4 text-sm ${notice.good ? "border-[#BFA2DC] bg-[#BFA2DC]/15" : "border-red-300 bg-red-50 text-red-900"}`}>
            {notice.text}
          </p>
        )}

        {attention.length > 0 && (
          <section className="mb-8 rounded-2xl border border-[#C9A8B8] bg-[#BFA2DC]/20 p-5">
            <h2 className="mb-3 font-medium">Needs attention</h2>
            <ul className="space-y-4">
              {attention.map((a) => (
                <li key={a.id} className="text-sm">
                  <p>
                    <strong>{a.name}</strong> ({a.phone}), {when(a.startAt)}:{" "}
                    {a.status === "refund_pending" && "booking cancelled, refund not sent yet."}
                    {a.status === "needs_refund" && `paid ${inr(a.amountPaise)} but the time was lost; full refund not sent yet.`}
                    {a.status === "mismatch" && "payment amount did not match. Check the payment in the Razorpay dashboard."}
                  </p>
                  {a.refundStatus?.startsWith("error:") && <p className="mt-1 break-words text-xs opacity-70">Last refund attempt: {a.refundStatus.slice(7)}</p>}
                  {a.status !== "mismatch" && (
                    <div className="mt-2">
                      <ConfirmButton action={retryRefund} value={a.id} label="Retry refund" message="Send this refund now?" />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {rows.length === 0 ? (
          <p className="opacity-70">No bookings yet.</p>
        ) : (
          <ul className="space-y-3">
            {rows.map((b) => {
              const bp = pays.filter((p) => p.bookingId === b.id && PAID_STATES.includes(p.status));
              const paid = bp.reduce((s, p) => s + p.amountPaise, 0);
              const refunded = bp.reduce((s, p) => s + p.refundedPaise, 0);
              const names = items.filter((i) => i.bookingId === b.id).map((i) => i.name).join(", ");
              const wa = `https://wa.me/${b.phone.replace(/\D/g, "")}`;
              return (
                <li key={b.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {b.name}
                        <span className="ml-2 rounded-full bg-[#BFA2DC]/30 px-2 py-0.5 text-xs">{b.status}</span>
                      </p>
                      <p className="text-sm opacity-70">{when(b.startAt)} to {time(b.endAt)}</p>
                      {names && <p className="text-sm opacity-70">{names}</p>}
                      <p className="text-sm opacity-70">
                        Total {inr(b.totalPaise)}, deposit paid {inr(paid)}
                        {refunded > 0 && `, refunded ${inr(refunded)}`}
                      </p>
                      {b.notes && <p className="mt-1 text-sm opacity-70">Notes: {b.notes}</p>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2 text-sm">
                      <a href={wa} target="_blank" rel="noreferrer" className="underline">WhatsApp</a>
                      {b.status === "confirmed" && b.startAt.getTime() > now && (
                        <ConfirmButton
                          action={ownerCancel}
                          value={b.id}
                          label="Cancel and refund"
                          message={`Cancel ${b.name}'s booking? Their deposit will be refunded as per your owner cancellation rule.`}
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  } finally {
    await close();
  }
}
