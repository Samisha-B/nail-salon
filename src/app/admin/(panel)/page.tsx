import Link from "next/link";
import { and, asc, count, eq, gt, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookingItems, bookings, customers } from "@/db/schema";

export const dynamic = "force-dynamic";

const IST_MS = 5.5 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const LIVE = ["confirmed", "completed"];

const dateKey = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);
const startOfIstDay = (k: string) => new Date(Date.parse(`${k}T00:00:00Z`) - IST_MS);
const time = (d: Date) => d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
const dayLabel = (d: Date) => d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });
const longDay = (k: string) => new Date(`${k}T12:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

type Row = { id: string; startAt: Date; endAt: Date; status: string; name: string; phone: string };

function Stat({ value, label, tone }: { value: number; label: string; tone: string }) {
  return (
    <div className={`rounded-2xl p-5 ${tone}`}>
      <p className="text-3xl font-semibold">{value}</p>
      <p className="text-sm opacity-70">{label}</p>
    </div>
  );
}

function BookingRow({ b, services, showDate }: { b: Row; services: string[]; showDate?: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
      <div className="min-w-0">
        <p className="font-medium">{b.name}</p>
        <a href={`tel:${b.phone}`} className="text-sm opacity-70 underline-offset-4 hover:underline">{b.phone}</a>
        {services.length > 0 && <p className="mt-1 text-xs opacity-70">{services.join(", ")}</p>}
      </div>
      <div className="text-right text-sm">
        {showDate && <p className="font-medium">{dayLabel(b.startAt)}</p>}
        <p>{time(b.startAt)} - {time(b.endAt)}</p>
        {b.status === "completed" && <p className="text-xs opacity-60">Completed</p>}
      </div>
    </li>
  );
}

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const sp = await searchParams;
  const todayKey = dateKey(new Date());
  const dOk = sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) && !Number.isNaN(Date.parse(sp.d));
  const selected = dOk ? (sp.d as string) : todayKey;
  const mOk = sp.m && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m);
  const month = mOk ? (sp.m as string) : selected.slice(0, 7);
  const [y, mo] = month.split("-").map(Number);
  const prevM = new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7);
  const nextM = new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);
  const mStart = new Date(Date.UTC(y, mo - 1, 1) - IST_MS);
  const mEnd = new Date(Date.UTC(y, mo, 1) - IST_MS);
  const dStart = startOfIstDay(selected);
  const dEnd = new Date(dStart.getTime() + DAY);
  const nowD = new Date();

  const cols = { id: bookings.id, startAt: bookings.startAt, endAt: bookings.endAt, status: bookings.status, name: customers.name, phone: customers.phone };

  let error = false;
  let monthRows: { startAt: Date }[] = [];
  let dayRows: Row[] = [];
  let next: Row[] = [];
  let weekCount = 0;
  let upcomingTotal = 0;
  let awaiting = 0;
  let names = new Map<string, string[]>();

  const { db, close } = getDb();
  try {
    const [m, d, u, w, t, a] = await Promise.all([
      db.select({ startAt: bookings.startAt }).from(bookings).where(and(gte(bookings.startAt, mStart), lt(bookings.startAt, mEnd), inArray(bookings.status, LIVE))),
      db.select(cols).from(bookings).innerJoin(customers, eq(bookings.customerId, customers.id)).where(and(gte(bookings.startAt, dStart), lt(bookings.startAt, dEnd), inArray(bookings.status, LIVE))).orderBy(asc(bookings.startAt)),
      db.select(cols).from(bookings).innerJoin(customers, eq(bookings.customerId, customers.id)).where(and(gte(bookings.startAt, nowD), eq(bookings.status, "confirmed"))).orderBy(asc(bookings.startAt)).limit(6),
      db.select({ n: count() }).from(bookings).where(and(gte(bookings.startAt, nowD), lt(bookings.startAt, new Date(nowD.getTime() + 7 * DAY)), eq(bookings.status, "confirmed"))),
      db.select({ n: count() }).from(bookings).where(and(gte(bookings.startAt, nowD), eq(bookings.status, "confirmed"))),
      db.select({ n: count() }).from(bookings).where(and(eq(bookings.status, "held"), gt(bookings.holdExpiresAt, nowD))),
    ]);
    monthRows = m;
    dayRows = d;
    next = u;
    weekCount = w[0]?.n ?? 0;
    upcomingTotal = t[0]?.n ?? 0;
    awaiting = a[0]?.n ?? 0;
    const ids = Array.from(new Set([...d, ...u].map((r) => r.id)));
    if (ids.length > 0) {
      const items = await db.select({ bookingId: bookingItems.bookingId, name: bookingItems.nameSnapshot }).from(bookingItems).where(inArray(bookingItems.bookingId, ids));
      for (const it of items) names.set(it.bookingId, [...(names.get(it.bookingId) ?? []), it.name]);
    }
  } catch {
    error = true;
    names = new Map();
  } finally {
    await close();
  }

  const perDay = new Map<string, number>();
  for (const r of monthRows) perDay.set(dateKey(r.startAt), (perDay.get(dateKey(r.startAt)) ?? 0) + 1);
  const lead = (new Date(Date.UTC(y, mo - 1, 1)).getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  const monthName = new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });
  const navBtn = "rounded-full border border-[#C9A8B8] px-4 py-1.5 text-sm transition hover:bg-[#4A355B] hover:text-[#FFFCF4]";

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Today</h1>
          <p className="text-sm opacity-70">{longDay(todayKey)}</p>
        </div>
        <Link href="/admin/bookings" className="rounded-full bg-[#4A355B] px-5 py-2 text-xs uppercase tracking-widest text-[#FFFCF4] transition hover:bg-[#3a2a48]">All bookings</Link>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load bookings right now. Check your connection and refresh the page.
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat value={perDay.get(todayKey) ?? 0} label="Bookings today" tone="bg-[#BFA2DC]/25" />
        <Stat value={weekCount} label="Next 7 days" tone="bg-[#C9A8B8]/30" />
        <Stat value={upcomingTotal} label="Upcoming confirmed" tone="bg-[#BFA2DC]/25" />
        <Stat value={awaiting} label="Awaiting payment" tone="bg-[#C9A8B8]/30" />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="Calendar" className="rounded-2xl border border-[#C9A8B8]/60 bg-white p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <Link href={`/admin?m=${prevM}`} aria-label="Previous month" className={navBtn}>&larr;</Link>
            <h2 className="font-serif text-xl">{monthName}</h2>
            <Link href={`/admin?m=${nextM}`} aria-label="Next month" className={navBtn}>&rarr;</Link>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wider opacity-60">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
              <span key={w} className="py-1">{w}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((k, i) =>
              k === null ? (
                <span key={`e${i}`} />
              ) : (
                <Link
                  key={k}
                  href={`/admin?m=${month}&d=${k}`}
                  aria-label={`${longDay(k)}, ${perDay.get(k) ?? 0} bookings`}
                  aria-current={k === selected ? "date" : undefined}
                  className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-xl text-sm transition ${k === selected ? "bg-[#4A355B] text-[#FFFCF4]" : "hover:bg-[#BFA2DC]/25"} ${k === todayKey && k !== selected ? "ring-1 ring-[#4A355B]" : ""}`}
                >
                  <span>{Number(k.slice(8))}</span>
                  {(perDay.get(k) ?? 0) > 0 && (
                    <span className={`mt-0.5 rounded-full px-1.5 text-[10px] ${k === selected ? "bg-[#FFFCF4] text-[#4A355B]" : "bg-[#BFA2DC]/50"}`}>{perDay.get(k)}</span>
                  )}
                </Link>
              ),
            )}
          </div>
          {selected.slice(0, 7) !== todayKey.slice(0, 7) || month !== todayKey.slice(0, 7) ? (
            <Link href="/admin" className="mt-4 inline-block text-sm underline underline-offset-4">Back to today</Link>
          ) : null}
        </section>

        <section aria-label="Selected day">
          <h2 className="mb-3 font-serif text-xl">{selected === todayKey ? "Today" : longDay(selected)}</h2>
          {dayRows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">No bookings on this day.</p>
          ) : (
            <ul className="space-y-3">
              {dayRows.map((b) => (
                <BookingRow key={b.id} b={b} services={Array.from(new Set(names.get(b.id) ?? []))} />
              ))}
            </ul>
          )}

          <h2 className="mb-3 mt-10 font-serif text-xl">Next appointments</h2>
          {next.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">Nothing upcoming yet.</p>
          ) : (
            <ul className="space-y-3">
              {next.map((b) => (
                <BookingRow key={b.id} b={b} showDate services={Array.from(new Set(names.get(b.id) ?? []))} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
