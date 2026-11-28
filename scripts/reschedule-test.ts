// Run with: npm run test:reschedule
// Talks to the real database in DATABASE_URL. Creates test bookings, then deletes them.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { createManualBooking, rescheduleBooking, setBookingStatus } from "../src/lib/booking/admin-ops";
import { getAvailability, loadSelection } from "../src/lib/booking/load";
import { MIN, istToday } from "../src/lib/booking/slots";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set in .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
const db = drizzle(pool, { schema });
const phones = ["9999900011", "9999900012", "9999900013"];
const created: string[] = [];
let failed = 0;

function check(name: string, ok: boolean, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`);
}
async function refused(fn: () => Promise<unknown>) {
  try {
    await fn();
    return false;
  } catch {
    return true;
  }
}

async function main() {
  const svc = await db.select().from(schema.services).where(eq(schema.services.active, true)).limit(1);
  if (!svc[0]) throw new Error("No active service found");
  const sel = await loadSelection(db, [svc[0].id], []);
  const span = (sel.quote.serviceMin + sel.quote.bufferMin) * MIN;

  let s1 = 0, s2 = 0, s3 = 0;
  for (let day = 1; day <= 20 && !s3; day++) {
    const slots = await getAvailability(db, istToday(Date.now() + day * 86_400_000), sel.quote);
    const a = slots[0];
    const b = slots.find((x) => a !== undefined && x >= a + 2 * span);
    const c = slots.find((x) => b !== undefined && x >= b + 2 * span);
    if (a !== undefined && b !== undefined && c !== undefined) [s1, s2, s3] = [a, b, c];
  }
  if (!s3) throw new Error("Could not find three free slots on one day in the next 20 days");
  const iso = (ms: number) => new Date(ms).toISOString();
  const base = { serviceIds: [svc[0].id], notes: "reschedule test" };

  const a = await createManualBooking(db, { ...base, name: "Resched Test A", phone: phones[0], startAt: iso(s1) });
  created.push(a.bookingId);
  const b = await createManualBooking(db, { ...base, name: "Resched Test B", phone: phones[1], startAt: iso(s2) });
  created.push(b.bookingId);
  check("two manual bookings in separate slots both succeed", true);

  check("manual booking on a taken slot is refused", await refused(() => createManualBooking(db, { ...base, name: "Resched Test C", phone: phones[2], startAt: iso(s1) })));
  check("reschedule onto another booking is refused", await refused(() => rescheduleBooking(db, b.bookingId, iso(s1))));
  const still = await db.select().from(schema.bookings).where(eq(schema.bookings.id, b.bookingId));
  check("refused reschedule leaves the booking where it was", still[0]?.startAt.getTime() === s2);

  await rescheduleBooking(db, b.bookingId, iso(s3));
  const moved = await db.select().from(schema.bookings).where(eq(schema.bookings.id, b.bookingId));
  check("reschedule to a free slot works", moved[0]?.startAt.getTime() === s3 && moved[0].endAt.getTime() === s3 + span, `start=${moved[0]?.startAt.toISOString()}`);
  check("slot it left is free again", !(await refused(async () => {
    const t = await createManualBooking(db, { ...base, name: "Resched Test C", phone: phones[2], startAt: iso(s2) });
    created.push(t.bookingId);
  })));

  await setBookingStatus(db, b.bookingId, "completed");
  const done = await db.select().from(schema.bookings).where(eq(schema.bookings.id, b.bookingId));
  check("mark completed works", done[0]?.status === "completed");
  check("completed booking cannot be rescheduled", await refused(() => rescheduleBooking(db, b.bookingId, iso(s2 + span * 3))));
  check("completed booking cannot be changed again", await refused(() => setBookingStatus(db, b.bookingId, "no_show")));
}

async function cleanup() {
  if (created.length) await db.delete(schema.bookings).where(inArray(schema.bookings.id, created));
  await db.delete(schema.customers).where(inArray(schema.customers.phone, phones.map((p) => `+91${p}`)));
}

main()
  .catch((e) => {
    failed++;
    console.log("ERROR", e);
  })
  .finally(async () => {
    try {
      await cleanup();
    } catch (e) {
      console.log("Cleanup problem, delete test rows by hand:", e);
    }
    await pool.end();
    console.log(failed === 0 ? "\nAll reschedule tests passed" : `\n${failed} check(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
