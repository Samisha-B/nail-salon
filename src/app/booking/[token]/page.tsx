import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookingItems, bookings, customers, payments } from "@/db/schema";
import { getServicesData } from "@/lib/content";
import { inr, waLink } from "@/lib/format";
import { getRefundRules } from "@/lib/payments/cancel";
import { canClientCancel, computeRefund } from "@/lib/payments/refund";
import CancelButton from "./CancelButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your booking | Jia's Nailroom",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  held: "Waiting for payment",
  cancelled: "Cancelled",
  expired: "Expired",
  completed: "Completed",
};
const PAID_STATES = ["paid", "refund_pending", "refunded"];

export default async function ManageBookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) notFound();

  const { info } = await getServicesData();
  const { db, close } = getDb();
  let data;
  try {
    const [row] = await db
      .select({ booking: bookings, customer: customers })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(bookings.manageToken, token))
      .limit(1);
    if (!row) notFound();
    const items = await db.select({ name: bookingItems.nameSnapshot }).from(bookingItems).where(eq(bookingItems.bookingId, row.booking.id));
    const pays = await db.select().from(payments).where(eq(payments.bookingId, row.booking.id));
    const rules = await getRefundRules(db);
    data = { ...row, items, pays, rules };
  } finally {
    await close();
  }

  const { booking: b, customer: c, items, pays, rules } = data;
  const paidRows = pays.filter((p) => PAID_STATES.includes(p.status));
  const paid = paidRows.reduce((s, p) => s + p.amountPaise, 0);
  const refunded = paidRows.reduce((s, p) => s + p.refundedPaise, 0);
  const pending = pays.some((p) => p.status === "refund_pending");
  const when = b.startAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "short" });
  const canCancel = canClientCancel({ status: b.status, startMs: b.startAt.getTime(), now: Date.now() });
  const clientRefund = computeRefund({ paidPaise: paid, alreadyRefundedPaise: refunded, actor: "client", clientPercent: rules.clientPercent, ownerPercent: rules.ownerPercent });
  const refundText =
    clientRefund > 0
      ? `If you cancel, ${inr(clientRefund)} of your ${inr(paid)} deposit will be refunded to your original payment method.`
      : "If you cancel, your deposit will not be refunded.";
  const wa = waLink(info.whatsapp, `Hi ${info.name}! About my booking on ${when}.`);

  return (
    <section className="mx-auto max-w-2xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Your booking</p>
      <h1 className="font-serif text-[clamp(2rem,6vw,3.5rem)] font-light text-plum">{LABELS[b.status] ?? b.status}</h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-8 space-y-3 text-plum/80">
        <p className="font-serif text-2xl text-plum">{when}</p>
        <p>For {c.name}</p>
        {items.length > 0 && <p>{items.map((i) => i.name).join(", ")}</p>}
        <p>
          Total {inr(b.totalPaise)}. Deposit paid {inr(paid)}.
          {b.status === "confirmed" && ` Balance due at your appointment: ${inr(Math.max(0, b.totalPaise - paid))}.`}
        </p>
      </div>

      {b.status === "cancelled" && (
        <div className="mt-8 rounded-2xl border border-gold/50 bg-white/60 p-5 text-plum/80">
          {refunded > 0 && <p>{inr(refunded)} has been refunded to your original payment method. Refunds usually take 5 to 7 working days to show up.</p>}
          {refunded === 0 && pending && <p>Your refund is being processed. If you do not see it within a few days, please message us.</p>}
          {refunded === 0 && !pending && <p>This booking was cancelled.</p>}
        </div>
      )}

      {canCancel && (
        <div className="mt-10">
          <CancelButton token={token} refundText={refundText} />
        </div>
      )}

      <p className="mt-12 text-sm text-plum/65">
        Need to change the time? <a href={wa} target="_blank" rel="noreferrer" className="underline decoration-gold underline-offset-4">Message us on WhatsApp</a>.
        Keep this link private: anyone who has it can cancel the booking.
      </p>
    </section>
  );
}
