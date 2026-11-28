import { and, asc, count, eq, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookings, customers } from "@/db/schema";

export const dynamic = "force-dynamic";

const IST_MS = 5.5 * 60 * 60 * 1000;

function todayRangeIst() {
  const ist = new Date(Date.now() + IST_MS);
  const start = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_MS);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

const time = (d: Date) =>
  d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });

export default async function TodayPage() {
  const { start, end } = todayRangeIst();
  const { db, close } = getDb();
  let today: { id: string; startAt: Date; endAt: Date; status: string; name: string; phone: string }[] = [];
  let upcoming = 0;
  try {
    today = await db
      .select({
        id: bookings.id,
        startAt: bookings.startAt,
        endAt: bookings.endAt,
        status: bookings.status,
        name: customers.name,
        phone: customers.phone,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(and(gte(bookings.startAt, start), lt(bookings.startAt, end), inArray(bookings.status, ["confirmed", "completed"])))
      .orderBy(asc(bookings.startAt));
    const [row] = await db
      .select({ n: count() })
      .from(bookings)
      .where(and(gte(bookings.startAt, new Date()), eq(bookings.status, "confirmed")));
    upcoming = row?.n ?? 0;
  } finally {
    await close();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-3xl">Today</h1>
      <div className="mb-8 grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#BFA2DC]/25 p-5">
          <p className="text-3xl font-semibold">{today.length}</p>
          <p className="text-sm opacity-70">Bookings today</p>
        </div>
        <div className="rounded-2xl bg-[#C9A8B8]/30 p-5">
          <p className="text-3xl font-semibold">{upcoming}</p>
          <p className="text-sm opacity-70">Upcoming confirmed</p>
        </div>
      </div>
      {today.length === 0 ? (
        <p className="opacity-70">No bookings today.</p>
      ) : (
        <ul className="space-y-3">
          {today.map((b) => (
            <li key={b.id} className="flex items-center justify-between rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
              <div>
                <p className="font-medium">{b.name}</p>
                <p className="text-sm opacity-70">{b.phone}</p>
              </div>
              <p className="text-sm">{time(b.startAt)} - {time(b.endAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
