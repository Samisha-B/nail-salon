import { and, asc, count, eq, gte, ilike, inArray, lt, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { bookingItems, bookings, customers, payments } from "@/db/schema";
import { inr } from "@/lib/format";
import { istDayStart, istToday } from "@/lib/booking/slots";
import { Badge, Notice, PageHeader, Stat } from "@/components/admin/ui";
import ConfirmButton from "./ConfirmButton";
import { dismissPayment, markCompleted, markNoShow, ownerCancel, reschedule, retryRefund } from "./actions";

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
const STATUS_TONE: Record<string, "petal" | "plum" | "mauve" | "outline"> = { confirmed: "petal", completed: "plum", no_show: "mauve", cancelled: "outline" };

const MESSAGES: Record<string, { text: string; good: boolean }> = {
  cancelled: { text: "Booking cancelled and the refund was sent.", good: true },
  cancelled_no_refund: { text: "Booking cancelled. No refund was due.", good: true },
  cancelled_refund_failed: { text: "Booking cancelled, but the refund did not go through. It is listed under Needs attention with the reason.", good: false },
  already_cancelled: { text: "This booking was already cancelled.", good: true },
  not_allowed: { text: "This booking cannot be cancelled.", good: false },
  refund_ok: { text: "Refund sent.", good: true },
  refund_failed: { text: "The refund did not go through. The reason is shown under Needs attention.", good: false },
  dismissed: { text: "Removed from Needs attention. No money was sent.", good: true },
  completed: { text: "Marked as completed.", good: true },
  no_show: { text: "Marked as no-show.", good: true },
  not_allowed_status: { text: "Only confirmed bookings can be changed.", good: false },
  rescheduled: { text: "Booking moved to the new time. The deposit stays with the booking.", good: true },
  slot_taken: { text: "That time overlaps another booking. Pick a different time.", good: false },
  reschedule_bad: { text: "Could not move the booking. Check the new time is in the future.", good: false },
  manual_ok: { text: "Booking added.", good: true },
  manual_bad: { text: "Could not add the booking. Check the name, phone, services and time.", good: false },
};

type SP = { msg?: string; range?: string; status?: string; q?: string; date?: string };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const notice = sp.msg ? MESSAGES[sp.msg] : undefined;
  const range = RANGES.some((r) => r.key === sp.range) ? (sp.range as string) : "all";
  const statusFilter = STATUSES.includes(sp.status ?? "") ? (sp.status as string) : "";
  const q = (sp.q ?? "").replace(/[%_\\]/g, "").trim().slice(0, 60);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? (sp.date as string) : "";
  const filtered = Boolean(statusFilter || q || date || range !== "all");

  const now = Date.now();
  const dayStart = istDayStart(istToday(now));
  const conds = [inArray(bookings.status, statusFilter ? [statusFilter] : STATUSES)];
  if (date) {
    const ds = istDayStart(date);
    conds.push(gte(bookings.startAt, new Date(ds)), lt(bookings.startAt, new Date(ds + 86_400_000)));
  } else if (range === "today") conds.push(gte(bookings.startAt, new Date(dayStart)), lt(bookings.startAt, new Date(dayStart + 86_400_000)));
  else if (range === "week") conds.push(gte(bookings.startAt, new Date(dayStart)), lt(bookings.startAt, new Date(dayStart + 7 * 86_400_000)));
  else conds.push(gte(bookings.startAt, new Date(now - 7 * 86_400_000)));
  const qCond = q ? or(ilike(customers.name, `%${q}%`), ilike(customers.phone, `%${q}%`)) : undefined;
  if (qCond) conds.push(qCond);

  const { db, close } = getDb();
  try {
    const statusCounts = await db.select({ status: bookings.status, n: count() }).from(bookings).groupBy(bookings.status);
    const [upcomingRow] = await db.select({ n: count() }).from(bookings).where(and(eq(bookings.status, "confirmed"), gte(bookings.startAt, new Date(now))));
    const by = (s: string) => statusCounts.find((c) => c.status === s)?.n ?? 0;
    const total = statusCounts.reduce((sum, c) => sum + c.n, 0);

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

    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title="Bookings"
          description="Every appointment, with its status, deposit and actions. Use the filters to find a client or a day."
          actions={
            <>
              <a href="/api/admin/bookings-export" className="btn btn-secondary btn-sm">Export CSV</a>
              <a href="/admin/bookings/new" className="btn btn-primary btn-sm">+ Add booking</a>
            </>
          }
        />

        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Total bookings" value={total} hint="All time" />
          <Stat label="Upcoming" value={upcomingRow?.n ?? 0} hint="Confirmed, still to come" />
          <Stat label="Completed" value={by("completed")} />
          <Stat label="Cancelled or no-show" value={by("cancelled") + by("no_show")} />
        </div>

        {notice && <Notice tone={notice.good ? "good" : "bad"}>{notice.text}</Notice>}

        {attention.length > 0 && (
          <section className="mb-8 rounded-2xl border border-petal bg-petal/15 p-5">
            <h2 className="font-serif text-xl font-medium">Needs attention</h2>
            <p className="mb-4 mt-1 text-sm text-plum/70">
              Retry sends the refund again. Dismiss removes the item without sending any money, for old test payments or refunds you already handled in the Razorpay dashboard.
            </p>
            <ul className="space-y-4">
              {attention.map((a) => (
                <li key={a.id} className="rounded-xl bg-white/70 p-4 text-sm">
                  <p>
                    <strong>{a.name}</strong> ({a.phone}), {when(a.startAt)}:{" "}
                    {a.status === "refund_pending" && "booking cancelled, refund not sent yet."}
                    {a.status === "needs_refund" && `paid ${inr(a.amountPaise)} but the time was lost; full refund not sent yet.`}
                    {a.status === "mismatch" && "payment amount did not match. Check the payment in the Razorpay dashboard."}
                  </p>
                  {a.refundStatus?.startsWith("error:") && <p className="mt-1 break-words text-xs opacity-70">Last refund attempt: {a.refundStatus.slice(7)}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {a.status !== "mismatch" && (
                      <ConfirmButton action={retryRefund} value={a.id} label="Retry refund" message="Send this refund now?" />
                    )}
                    <ConfirmButton
                      action={dismissPayment}
                      value={a.id}
                      label="Dismiss"
                      tone="danger"
                      message={`Remove this from Needs attention? No refund will be sent. Only do this for an old test payment or a refund you already handled in Razorpay (${a.name}, ${inr(a.amountPaise)}).`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form method="get" action="/admin/bookings" aria-label="Filter bookings" className="mb-8 grid gap-3 rounded-2xl border border-mauve/40 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          <div>
            <label htmlFor="f-q" className="label">Search</label>
            <input id="f-q" name="q" defaultValue={q} placeholder="Name or phone" className="field" />
          </div>
          <div>
            <label htmlFor="f-date" className="label">Date</label>
            <input id="f-date" name="date" type="date" defaultValue={date} className="field" />
          </div>
          <div>
            <label htmlFor="f-range" className="label">Period</label>
            <select id="f-range" name="range" defaultValue={range} className="field">
              {RANGES.map((r) => (
                <option key={r.key} value={r.key}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-status" className="label">Status</label>
            <select id="f-status" name="status" defaultValue={statusFilter} className="field">
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace("_", "-")}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            {filtered && <a href="/admin/bookings" className="btn btn-secondary btn-sm">Clear</a>}
          </div>
        </form>

        {rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-mauve p-10 text-center">
            <p className="font-serif text-2xl">No bookings found</p>
            <p className="mt-1 text-sm text-plum/70">{filtered ? "Try clearing the filters." : "New bookings will appear here."}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {Array.from(days.entries()).map(([day, list]) => (
              <section key={day}>
                <h2 className="mb-3 flex items-baseline gap-3 font-serif text-2xl font-medium">
                  {day}
                  <span className="text-sm font-normal text-plum/60">{list.length} {list.length === 1 ? "booking" : "bookings"}</span>
                </h2>
                <ul className="space-y-3">
                  {list.map((b) => {
                    const bp = pays.filter((p) => p.bookingId === b.id && PAID_STATES.includes(p.status));
                    const paid = bp.reduce((s, p) => s + p.amountPaise, 0);
                    const refunded = bp.reduce((s, p) => s + p.refundedPaise, 0);
                    const names = items.filter((i) => i.bookingId === b.id).map((i) => i.name).join(", ");
                    const wa = `https://wa.me/${b.phone.replace(/\D/g, "")}`;
                    const future = b.startAt.getTime() > now;
                    return (
                      <li key={b.id} className="rounded-2xl border border-mauve/40 bg-white p-4 shadow-[0_1px_2px_rgba(74,53,91,0.06)] transition hover:border-petal hover:shadow-md focus-within:border-orchid">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                          <div className="flex shrink-0 items-baseline gap-2 sm:w-24 sm:flex-col sm:gap-0">
                            <p className="font-serif text-3xl leading-none">{time(b.startAt)}</p>
                            <p className="text-xs text-plum/60 sm:mt-1">to {time(b.endAt)}</p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 font-medium">
                              {b.name}
                              <Badge tone={STATUS_TONE[b.status] ?? "mauve"}>{b.status.replace("_", "-")}</Badge>
                              {b.source === "manual" && <Badge tone="outline">manual</Badge>}
                            </p>
                            <p className="text-sm text-plum/70">{b.phone}</p>
                            {names && <p className="mt-1 text-sm">{names}</p>}
                            <p className="mt-1 text-sm text-plum/70">
                              Total {inr(b.totalPaise)}, deposit paid {inr(paid)}
                              {refunded > 0 && `, refunded ${inr(refunded)}`}
                            </p>
                            {b.notes && <p className="mt-1 text-sm text-plum/70">Notes: {b.notes}</p>}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-sm sm:w-44 sm:flex-col sm:items-stretch">
                            <a href={wa} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">WhatsApp</a>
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
                          <details className="mt-3 border-t border-mauve/30 pt-3 text-sm">
                            <summary className="cursor-pointer font-medium text-orchid underline underline-offset-4">Move to another time</summary>
                            <form action={reschedule} className="mt-3 flex flex-wrap items-end gap-3">
                              <input type="hidden" name="id" value={b.id} />
                              <div>
                                <label htmlFor={`when-${b.id}`} className="label">New date and time</label>
                                <input id={`when-${b.id}`} type="datetime-local" name="when" required className="field" />
                              </div>
                              <button type="submit" className="btn btn-primary btn-sm">Move booking</button>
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
