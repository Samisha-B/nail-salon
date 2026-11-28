// Run with: npm run test:pay
// Talks to the real database in DATABASE_URL. Creates test bookings and payments, then deletes them.
// Does not call Razorpay.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { createHold, type HoldInput } from "../src/lib/booking/hold";
import { getAvailability, loadSelection } from "../src/lib/booking/load";
import { istToday } from "../src/lib/booking/slots";
import { confirmPayment } from "../src/lib/payments/confirm";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set in .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: url, max: 1 });
const db = drizzle(pool, { schema });
const phones = ["9999900011", "9999900012", "9999900013", "9999900014", "9999900015"];
const createdBookings: string[] = [];
const stamp = Date.now();
let failed = 0;

function check(name: string, ok: boolean, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`);
}

const bookingStatus = async (id: string) => (await db.select().from(schema.bookings).where(eq(schema.bookings.id, id)))[0]?.status;
const paymentStatus = async (orderId: string) => (await db.select().from(schema.payments).where(eq(schema.payments.razorpayOrderId, orderId)))[0]?.status;

async function addPayment(bookingId: string, amountPaise: number, tag: string) {
  const orderId = `order_TEST_${tag}_${stamp}`;
  await db.insert(schema.payments).values({ bookingId, razorpayOrderId: orderId, amountPaise });
  return orderId;
}

async function main() {
  const svc = await db.select().from(schema.services).where(eq(schema.services.active, true)).limit(1);
  if (!svc[0]) throw new Error("No active service found");
  const sel = await loadSelection(db, [svc[0].id], []);
  const deposit = sel.quote.depositPaise;

  const slots: number[] = [];
  for (let day = 1; day <= 40 && slots.length < 4; day++) {
    const date = istToday(Date.now() + day * 86_400_000);
    const free = await getAvailability(db, date, sel.quote);
    if (free.length > 2) slots.push(free[1]);
  }
  if (slots.length < 4) throw new Error("Need free slots on 4 different days in the next 40 days");

  const hold = async (n: number, slot: number) => {
    const input: HoldInput = { services: [svc[0].id], addons: [], startAt: new Date(slot).toISOString(), name: `Pay Test ${n}`, phone: phones[n], email: "", notes: "payment test" };
    const h = await createHold(db, input);
    createdBookings.push(h.bookingId);
    return h.bookingId;
  };

  const unknown = await confirmPayment(db, { orderId: `order_TEST_NONE_${stamp}`, paymentId: `pay_TEST_NONE_${stamp}`, amountPaise: deposit });
  check("unknown order is ignored", unknown.kind === "unknown", unknown.kind);

  const a = await hold(0, slots[0]);
  const orderA = await addPayment(a, deposit, "A");
  const a1 = await confirmPayment(db, { orderId: orderA, paymentId: `pay_TEST_A_${stamp}`, amountPaise: deposit });
  check("paid hold becomes a confirmed booking", a1.kind === "confirmed" && (await bookingStatus(a)) === "confirmed" && (await paymentStatus(orderA)) === "paid", a1.kind);
  const a2 = await confirmPayment(db, { orderId: orderA, paymentId: `pay_TEST_A_${stamp}`, amountPaise: deposit });
  check("same payment confirmed twice is harmless", a2.kind === "already", a2.kind);
  const orderA2 = await addPayment(a, deposit, "A2");
  const a3 = await confirmPayment(db, { orderId: orderA2, paymentId: `pay_TEST_A2_${stamp}`, amountPaise: deposit });
  check("a second payment for the same booking is flagged for refund", a3.kind === "slot_lost" && (await paymentStatus(orderA2)) === "needs_refund", a3.kind);

  const b = await hold(1, slots[1]);
  const orderB = await addPayment(b, deposit, "B");
  const b1 = await confirmPayment(db, { orderId: orderB, paymentId: `pay_TEST_B_${stamp}`, amountPaise: deposit + 100 });
  check("wrong amount is rejected and the booking is not confirmed", b1.kind === "mismatch" && (await bookingStatus(b)) === "held" && (await paymentStatus(orderB)) === "mismatch", b1.kind);

  const c = await hold(2, slots[2]);
  const orderC = await addPayment(c, deposit, "C");
  await db.update(schema.bookings).set({ holdExpiresAt: new Date(Date.now() - 60_000) }).where(eq(schema.bookings.id, c));
  const d = await hold(3, slots[2]);
  check("someone else can take a slot after the hold lapsed", (await bookingStatus(c)) === "expired" && (await bookingStatus(d)) === "held");
  const c1 = await confirmPayment(db, { orderId: orderC, paymentId: `pay_TEST_C_${stamp}`, amountPaise: deposit });
  check("late payment for a lost slot is flagged for refund", c1.kind === "slot_lost" && (await paymentStatus(orderC)) === "needs_refund", c1.kind);
  check("the other person's booking is untouched", (await bookingStatus(d)) === "held" && (await bookingStatus(c)) === "expired");

  const e = await hold(4, slots[3]);
  const orderE = await addPayment(e, deposit, "E");
  await db.update(schema.bookings).set({ status: "expired", holdExpiresAt: new Date(Date.now() - 60_000) }).where(eq(schema.bookings.id, e));
  const e1 = await confirmPayment(db, { orderId: orderE, paymentId: `pay_TEST_E_${stamp}`, amountPaise: deposit });
  check("late payment still confirms when the slot is free", e1.kind === "confirmed" && (await bookingStatus(e)) === "confirmed", e1.kind);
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
    console.log(failed === 0 ? "\nAll payment confirmation tests passed" : `\n${failed} check(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
