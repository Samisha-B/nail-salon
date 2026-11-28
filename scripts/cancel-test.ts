// Run with: npm run test:cancel
// Talks to the real database in DATABASE_URL. Creates test bookings, then deletes them.
// Razorpay is replaced by a fake that only records the refund it was asked for.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { createHold, type HoldInput } from "../src/lib/booking/hold";
import { getAvailability, loadSelection } from "../src/lib/booking/load";
import { istToday } from "../src/lib/booking/slots";
import { cancelBooking, getRefundRules, retryPendingRefund, type Refunder } from "../src/lib/payments/cancel";
import { computeRefund } from "../src/lib/payments/refund";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set in .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
const db = drizzle(pool, { schema });
const phones = ["9999900021", "9999900022", "9999900023", "9999900024", "9999900025"];
const createdBookings: string[] = [];
const stamp = Date.now();
const calls: { id: string; amount: number }[] = [];
let failed = 0;

const refunder: Refunder = async (_db, id, amount) => {
  calls.push({ id, amount });
  return true;
};

function check(name: string, ok: boolean, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`);
}

const booking = async (id: string) => (await db.select().from(schema.bookings).where(eq(schema.bookings.id, id)))[0];
const payment = async (id: string) => (await db.select().from(schema.payments).where(eq(schema.payments.id, id)))[0];

async function main() {
  const svc = await db.select().from(schema.services).where(eq(schema.services.active, true)).limit(1);
  if (!svc[0]) throw new Error("No active service found");
  const sel = await loadSelection(db, [svc[0].id], []);
  const rules = await getRefundRules(db);

  const slots: number[] = [];
  for (let day = 1; day <= 40 && slots.length < 3; day++) {
    const free = await getAvailability(db, istToday(Date.now() + day * 86_400_000), sel.quote);
    if (free.length > 2) slots.push(free[1]);
  }
  if (slots.length < 3) throw new Error("Need free slots on 3 different days in the next 40 days");

  const hold = async (n: number, slot: number) => {
    const input: HoldInput = { services: [svc[0].id], addons: [], startAt: new Date(slot).toISOString(), name: `Cancel Test ${n}`, phone: phones[n], email: "", notes: "cancel test" };
    const h = await createHold(db, input);
    createdBookings.push(h.bookingId);
    return h;
  };
  const paidBooking = async (n: number, slot: number) => {
    const h = await hold(n, slot);
    await db.update(schema.bookings).set({ status: "confirmed", holdExpiresAt: null }).where(eq(schema.bookings.id, h.bookingId));
    const [p] = await db
      .insert(schema.payments)
      .values({ bookingId: h.bookingId, razorpayOrderId: `order_TEST_X${n}_${stamp}`, razorpayPaymentId: `pay_TEST_X${n}_${stamp}`, amountPaise: h.quote.depositPaise, status: "paid" })
      .returning({ id: schema.payments.id });
    return { bookingId: h.bookingId, paymentId: p.id, deposit: h.quote.depositPaise };
  };

  const a = await paidBooking(0, slots[0]);
  const expectClient = computeRefund({ paidPaise: a.deposit, alreadyRefundedPaise: 0, actor: "client", ...rules });
  const a1 = await cancelBooking(db, { bookingId: a.bookingId, actor: "client" }, refunder);
  const ab = await booking(a.bookingId);
  check("client cancel: booking cancelled and refund worked out on the server", a1.kind === "cancelled" && a1.refundPaise === expectClient && ab?.status === "cancelled" && ab?.cancelledBy === "client", `${a1.kind}, refund ${a1.kind === "cancelled" ? a1.refundPaise : "-"} of ${a.deposit}`);
  check("client cancel: refunder asked for exactly that amount", expectClient > 0 ? calls.length === 1 && calls[0].amount === expectClient && calls[0].id === a.paymentId : calls.length === 0, JSON.stringify(calls));
  check("client cancel: payment marked refund pending", expectClient > 0 ? (await payment(a.paymentId))?.status === "refund_pending" : (await payment(a.paymentId))?.status === "paid");

  const callsBefore = calls.length;
  const a2 = await cancelBooking(db, { bookingId: a.bookingId, actor: "client" }, refunder);
  check("cancelling twice refunds only once", a2.kind === "already" && calls.length === callsBefore, a2.kind);

  let freed = "";
  try {
    await hold(1, slots[0]);
    freed = "allowed";
  } catch (e) {
    freed = "refused: " + String((e as Error).message);
  }
  check("cancelled slot can be booked by someone else", freed === "allowed", freed);

  if (expectClient > 0) {
    const callsBeforeRetry = calls.length;
    const ok = await retryPendingRefund(db, a.paymentId, refunder);
    check("retry asks for the same refund amount", ok && calls.length === callsBeforeRetry + 1 && calls[calls.length - 1].amount === expectClient, JSON.stringify(calls[calls.length - 1]));
  }

  const b = await paidBooking(2, slots[1]);
  const expectOwner = computeRefund({ paidPaise: b.deposit, alreadyRefundedPaise: 0, actor: "owner", ...rules });
  const b1 = await cancelBooking(db, { bookingId: b.bookingId, actor: "owner" }, refunder);
  check("owner cancel: refund uses the owner rule", b1.kind === "cancelled" && b1.refundPaise === expectOwner && (await booking(b.bookingId))?.cancelledBy === "owner", `refund ${b1.kind === "cancelled" ? b1.refundPaise : "-"} of ${b.deposit}`);

  const c = await hold(3, slots[2]);
  const c1 = await cancelBooking(db, { bookingId: c.bookingId, actor: "client" }, refunder);
  check("client cannot cancel an unpaid hold", c1.kind === "not_allowed" && (await booking(c.bookingId))?.status === "held", c1.kind);

  await db.update(schema.bookings).set({ status: "confirmed", holdExpiresAt: null, startAt: new Date(Date.now() - 30 * 60_000) }).where(eq(schema.bookings.id, c.bookingId));
  const c2 = await cancelBooking(db, { bookingId: c.bookingId, actor: "client" }, refunder);
  check("client cannot cancel after the appointment started", c2.kind === "not_allowed" && (await booking(c.bookingId))?.status === "confirmed", c2.kind);

  const none = await cancelBooking(db, { bookingId: "00000000-0000-4000-8000-000000000000", actor: "client" }, refunder);
  check("unknown booking is reported as not found", none.kind === "not_found", none.kind);
}

async function cleanup() {
  if (createdBookings.length) {
    await db.delete(schema.payments).where(inArray(schema.payments.bookingId, createdBookings));
    await db.delete(schema.bookings).where(inArray(schema.bookings.id, createdBookings));
  }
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
    console.log(failed === 0 ? "\nAll cancellation tests passed" : `\n${failed} check(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
