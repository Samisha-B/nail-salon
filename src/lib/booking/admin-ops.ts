import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookingItems, bookings, customers } from "@/db/schema";
import { BookingError, loadSelection } from "@/lib/booking/load";
import { SlotTakenError } from "@/lib/booking/hold";
import { normalisePhone } from "@/lib/booking/phone";
import { MIN } from "@/lib/booking/slots";
import { newToken } from "@/lib/booking/token";

type Db = ReturnType<typeof getDb>["db"];

function pgCode(e: unknown): string | undefined {
  let cur: unknown = e;
  for (let i = 0; i < 4 && cur && typeof cur === "object"; i++) {
    const o = cur as { code?: unknown; cause?: unknown };
    if (typeof o.code === "string") return o.code;
    cur = o.cause;
  }
  return undefined;
}

export type ManualInput = { name: string; phone: string; serviceIds: number[]; startAt: string; notes?: string };

// Walk-in / Instagram booking made by the owner. No online payment, so deposit is 0.
// The bookings_no_overlap constraint still blocks double booking.
export async function createManualBooking(db: Db, input: ManualInput) {
  const name = input.name.trim();
  if (name.length < 2) throw new BookingError("Please enter the client's name");
  const phone = normalisePhone(input.phone);
  if (!phone) throw new BookingError("Please enter a valid phone number");
  const startMs = Date.parse(input.startAt);
  if (Number.isNaN(startMs)) throw new BookingError("Please choose a valid date and time");
  const sel = await loadSelection(db, input.serviceIds, []);
  const endMs = startMs + (sel.quote.serviceMin + sel.quote.bufferMin) * MIN;
  try {
    return await db.transaction(async (tx) => {
      const [cust] = await tx.insert(customers).values({ name, phone }).returning({ id: customers.id });
      const [b] = await tx
        .insert(bookings)
        .values({
          customerId: cust.id,
          startAt: new Date(startMs),
          endAt: new Date(endMs),
          status: "confirmed",
          totalPaise: sel.quote.totalPaise,
          depositPaise: 0,
          source: "manual",
          notes: input.notes?.trim() || null,
          manageToken: newToken(),
        })
        .returning({ id: bookings.id });
      await tx.insert(bookingItems).values(
        sel.services.map((s) => ({
          bookingId: b.id,
          serviceId: s.id,
          nameSnapshot: s.name,
          pricePaise: s.pricePaise,
          durationMin: s.durationMin,
        })),
      );
      return { bookingId: b.id };
    });
  } catch (e) {
    if (pgCode(e) === "23P01") throw new SlotTakenError("That time overlaps another booking.");
    throw e;
  }
}

// Moves a confirmed booking to a new start time. Length stays the same and the deposit is kept
// (payments are not touched). Hours and blocked dates are the owner's call; overlaps are refused.
export async function rescheduleBooking(db: Db, bookingId: string, newStartIso: string, now: number = Date.now()) {
  const rows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  const b = rows[0];
  if (!b) throw new BookingError("Booking not found");
  if (b.status !== "confirmed") throw new BookingError("Only confirmed bookings can be moved");
  const startMs = Date.parse(newStartIso);
  if (Number.isNaN(startMs)) throw new BookingError("Please choose a valid date and time");
  if (startMs < now) throw new BookingError("The new time is in the past");
  const length = b.endAt.getTime() - b.startAt.getTime();
  try {
    await db
      .update(bookings)
      .set({ startAt: new Date(startMs), endAt: new Date(startMs + length), updatedAt: new Date(now) })
      .where(eq(bookings.id, bookingId));
  } catch (e) {
    if (pgCode(e) === "23P01") throw new SlotTakenError("That time overlaps another booking.");
    throw e;
  }
  return { from: b.startAt.toISOString(), to: new Date(startMs).toISOString() };
}

export async function setBookingStatus(db: Db, bookingId: string, status: "completed" | "no_show") {
  const rows = await db.select({ status: bookings.status }).from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!rows[0]) throw new BookingError("Booking not found");
  if (rows[0].status !== "confirmed") throw new BookingError("Only confirmed bookings can be changed");
  await db.update(bookings).set({ status, updatedAt: new Date() }).where(eq(bookings.id, bookingId));
  return { from: rows[0].status, to: status };
}
