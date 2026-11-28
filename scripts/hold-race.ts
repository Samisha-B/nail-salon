// Run with: npm run test:hold
// Talks to the real database in DATABASE_URL. Creates a few test bookings, then deletes them.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, inArray } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { createHold, type HoldInput } from "../src/lib/booking/hold";
import { getAvailability, loadSelection } from "../src/lib/booking/load";
import { istToday } from "../src/lib/booking/slots";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set in .env");
  process.exit(1);
}

const poolA = new Pool({ connectionString: url, max: 1 });
const poolB = new Pool({ connectionString: url, max: 1 });
const dbA = drizzle(poolA, { schema });
const dbB = drizzle(poolB, { schema });
const phones = ["9999900001", "9999900002", "9999900003", "9999900004"];
const created: string[] = [];
let failed = 0;

function check(name: string, ok: boolean, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " - " + detail : ""}`);
}

async function main() {
  const svc = await dbA.select().from(schema.services).where(eq(schema.services.active, true)).limit(1);
  if (!svc[0]) throw new Error("No active service found");
  const sel = await loadSelection(dbA, [svc[0].id], []);

  let slot = 0;
  for (let day = 1; day <= 20 && !slot; day++) {
    const date = istToday(Date.now() + day * 86_400_000);
    const slots = await getAvailability(dbA, date, sel.quote);
    if (slots.length > 2) slot = slots[1];
  }
  if (!slot) throw new Error("No free slot found in the next 20 days");

  const input = (n: number): HoldInput => ({
    services: [svc[0].id],
    addons: [],
    startAt: new Date(slot).toISOString(),
    name: `Race Test ${n}`,
    phone: phones[n],
    email: "",
    notes: "hold-race test",
  });

  const results = await Promise.allSettled([createHold(dbA, input(0)), createHold(dbB, input(1))]);
  const ok = results.filter((r) => r.status === "fulfilled");
  const bad = results.filter((r) => r.status === "rejected");
  for (const r of ok) if (r.status === "fulfilled") created.push(r.value.bookingId);
  check("two simultaneous holds: exactly one wins", ok.length === 1 && bad.length === 1, `${ok.length} won, ${bad.length} refused`);
  if (bad[0] && bad[0].status === "rejected") console.log("     refused with:", String(bad[0].reason?.message ?? bad[0].reason));

  let again = "";
  try {
    const r = await createHold(dbA, input(2));
    created.push(r.bookingId);
    again = "allowed";
  } catch (e) {
    again = "refused";
  }
  check("same slot while a live hold exists is refused", again === "refused");

  const winner = created[0];
  await dbA.update(schema.bookings).set({ holdExpiresAt: new Date(Date.now() - 60_000) }).where(eq(schema.bookings.id, winner));
  let afterExpiry = "";
  try {
    const r = await createHold(dbA, input(3));
    created.push(r.bookingId);
    afterExpiry = "allowed";
  } catch (e) {
    afterExpiry = "refused: " + String((e as Error).message);
  }
  check("slot is free again after the hold expires", afterExpiry === "allowed", afterExpiry);

  const old = await dbA.select().from(schema.bookings).where(eq(schema.bookings.id, winner));
  check("expired hold is marked expired", old[0]?.status === "expired", `status=${old[0]?.status}`);
}

async function cleanup() {
  if (created.length) await dbA.delete(schema.bookings).where(inArray(schema.bookings.id, created));
  await dbA.delete(schema.customers).where(inArray(schema.customers.phone, phones.map((p) => `+91${p}`)));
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
    await poolA.end();
    await poolB.end();
    console.log(failed === 0 ? "\nAll hold tests passed" : `\n${failed} check(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
