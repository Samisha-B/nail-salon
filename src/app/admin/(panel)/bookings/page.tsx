import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { bookingItems, bookings, customers, payments } from "@/db/schema";
import { inr } from "@/lib/format";
import { istDayStart, istToday } from "@/lib/booking/slots";
import ConfirmButton from "./ConfirmButton";
import { markCompleted, markNoShow, ownerCancel, reschedule, retryRefund } from "./actions";

export const dynamic = "force-dynamic";

const TZ = "Asia/Kolkata";
const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" });
const time = (d: Date) => d.toLocaleTimeString("en-IN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dayLabel = (d: Date) => d.toLocaleDateString("en-IN", { timeZone: TZ, weekday: "long", day: "numeric", month: "short" });
const PAID_STATES = ["paid", "refund_pending", "refunded"];
const STATUSES = ["confirmed", "completed", "no_show", "cancelled"];
const RANGES = [
  { key: "all", label: "Recent and upcoming" },
  { key: "today", label: "Today" },
  { key: "week", label: "Next 7 days" },
];

const MESSAGES: Record<string, { text: string; good: boolean }> = {
  cancelled: { text: "Booking cancelled and the refund was sent.", good: true },
  cancelled_no_refund: { text: "Booking cancelled. No refund was due.", good: true },
  cancelled_refund_failed: { text: "Booking cancelled, but the refund did not go through. It is listed under Needs attention with the reason.", good: false },
  already_cancelled: { text: "This booking was already cancelled.", good: true },
  not_allowed: { text: "This booking cannot be cancelled.", good: false },
  refund_ok: { text: "Refund sent.", good: true },
  refund_failed: { text: "The refund did not go through. The reason is shown under Needs attention.", good: false },
  completed: { text: "Marked as completed.", good: true },
  no_show: { text: "Marked as no-show.", good: true },
  not_allowed_status: { text: "Only confirmed bookings can be changed.", good: false },
  rescheduled: { text: "Booking moved to the new time. The deposit stays with the booking.", good: true },
  slot_taken: { text: "That time overlaps another booking. Pick a different time.", good: false },
  reschedule_bad: { text: "Could not move the booking. Check the new time is in the future.", good: false },
  manual_ok: { text: "Booking added.", good: true },
  manual_bad: { text: "Could not add the booking. Check the name, phone, services and time.", good: false },
};

type SP = { msg?: string; range?: string; status?: string };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const notice = sp.msg ? MESSAGES[sp.msg] : undefined;
  const range = RANGES.some((r) => r.key === sp.range) ? (sp.range as string) : "all";
  const statusFilter = STATUSES.includes(sp.status ?? "") ? (sp.status as string) : "";
  const href = (r: string, s: string) => `/admin/bookings?range=${r}${s ? `&status=${s}` : ""}`;

  const now = Date.now();
  const dayStart = istDayStart(istToday(now));
  const conds = [inArray(bookings.status, statusFilter ? [statusFilter] : STATUSES)];
  if (range === "today") conds.push(gte(bookings.startAt, new Date(dayStart)), lt(bookings.startAt, new Date(dayStart + 86_400_000)));
  else if (range === "week") conds.push(gte(bookings.startAt, new Date(dayStart)), lt(bookings.startAt, new Date(dayStart + 7 * 86_400_000)));
  else conds.push(gte(bookings.startAt, new Date(now - 7 * 86_400_000)));

  const { db, close } = getDb();
  try {
    const rows = await db
      .select({
        id: bookings.id,
        startAt: bookings.startAt,
        endAt: bookings.endAt,
        status: bookings.status,
        source: bookings.source,
        totalPaise: bookings.totalPaise,
        notes: bookings.notes,
        name: customers.name,
        phone: customers.phone,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(and(...conds))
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

    const days = new Map<string, typeof rows>();
    for (const r of rows) {
      const k = dayLabel(r.startAt);
      days.set(k, [...(days.get(k) ?? []), r]);
    }
    const pill = (on: boolean) => `rounded-full border px-3 py-1 text-sm ${on ? "border-[#BFA2DC] bg-[#BFA2DC]/30" : "border-[#C9A8B8]/60"}`;

    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl">Bookings</h1>
          <div className="flex items-center gap-3 text-sm">
            <a href="/api/admin/bookings-export" className="underline">Export CSV</a>
            <a href="/admin/bookings/new" className="rounded-full bg-[#BFA2DC] px-4 py-2 font-medium">Add booking</a>
          </div>
        </div>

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

        <nav aria-label="Filters" className="mb-6 space-y-2">
          <div className="flex flex-wrap gap-2">
            {RANGES.map((r) => (
              <a key={r.key} href={href(r.key, statusFilter)} className={pill(range === r.key)}>{r.label}</a>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={href(range, "")} className={pill(!statusFilter)}>All statuses</a>
            {STATUSES.map((s) => (
              <a key={s} href={href(range, s)} className={pill(statusFilter === s)}>{s.replace("_", "-")}</a>
            ))}
          </div>
        </nav>

        {rows.length === 0 ? (
          <p className="opacity-70">No bookings match these filters.</p>
        ) : (
          <div className="space-y-8">
            {Array.from(days.entries()).map(([day, list]) => (
              <section key={day}>
                <h2 className="mb-3 text-sm font-medium uppercase tracking-wide opacity-60">{day}</h2>
                <ul className="space-y-3">
                  {list.map((b) => {
                    const bp = pays.filter((p) => p.bookingId === b.id && PAID_STATES.includes(p.status));
                    const paid = bp.reduce((s, p) => s + p.amountPaise, 0);
                    const refunded = bp.reduce((s, p) => s + p.refundedPaise, 0);
                    const names = items.filter((i) => i.bookingId === b.id).map((i) => i.name).join(", ");
                    const wa = `https://wa.me/${b.phone.replace(/\D/g, "")}`;
                    const future = b.startAt.getTime() > now;
                    return (
                      <li key={b.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium">
                              {b.name}
                              <span className="ml-2 rounded-full bg-[#BFA2DC]/30 px-2 py-0.5 text-xs">{b.status.replace("_", "-")}</span>
                              {b.source === "manual" && <span className="ml-1 rounded-full border border-[#C9A8B8] px-2 py-0.5 text-xs">manual</span>}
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
                            {b.status === "confirmed" && !future && (
                              <>
                                <ConfirmButton action={markCompleted} value={b.id} label="Mark completed" message={`Mark ${b.name}'s booking as completed?`} />
                                <ConfirmButton action={markNoShow} value={b.id} label="No-show" message={`Mark ${b.name} as a no-show?`} />
                              </>
                            )}
                            {b.status === "confirmed" && future && (
                              <ConfirmButton
                                action={ownerCancel}
                                value={b.id}
                                label="Cancel and refund"
                                message={`Cancel ${b.name}'s booking? Their deposit will be refunded as per your owner cancellation rule.`}
                              />
                            )}
                          </div>
                        </div>
                        {b.status === "confirmed" && future && (
                          <details className="mt-3 text-sm">
                            <summary className="cursor-pointer underline">Move to another time</summary>
                            <form action={reschedule} className="mt-2 flex flex-wrap items-center gap-2">
                              <input type="hidden" name="id" value={b.id} />
                              <input type="datetime-local" name="when" required aria-label="New date and time" className="rounded-lg border border-[#C9A8B8] bg-white p-2" />
                              <button type="submit" className="rounded-full bg-[#BFA2DC] px-4 py-2 font-medium">Move</button>
                            </form>
                          </details>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    );
  } finally {
    await close();
  }
}
