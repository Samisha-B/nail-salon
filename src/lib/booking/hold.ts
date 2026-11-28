import { and, eq, gt, lte, sql } from "drizzle-orm";
import { z } from "zod";
import type { getDb } from "@/lib/db";
import { bookingItems, bookings, customers } from "@/db/schema";
import { BOOKING } from "@/lib/booking/config";
import { BookingError, getAvailability, loadSelection } from "@/lib/booking/load";
import { normalisePhone } from "@/lib/booking/phone";
import { MIN, istToday } from "@/lib/booking/slots";
import { newToken } from "@/lib/booking/token";

type Db = ReturnType<typeof getDb>["db"];

export class SlotTakenError extends BookingError {}

export const holdInput = z.object({
  services: z.array(z.number().int().positive()).min(1).max(10),
  addons: z.array(z.number().int().positive()).max(10).default([]),
  startAt: z.iso.datetime(),
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().min(8, "Please enter a valid phone number").max(20),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email").max(120)]).default(""),
  notes: z.string().trim().max(300).default(""),
});
export type HoldInput = z.infer<typeof holdInput>;

function pgCode(e: unknown): string | undefined {
  let cur: unknown = e;
  for (let i = 0; i < 4 && cur && typeof cur === "object"; i++) {
    const o = cur as { code?: unknown; cause?: unknown };
    if (typeof o.code === "string") return o.code;
    cur = o.cause;
  }
  return undefined;
}

// Creates a held booking for BOOKING.holdMinutes. The database exclusion constraint
// (bookings_no_overlap) is the final guard against double booking.
export async function createHold(db: Db, input: HoldInput, now: number = Date.now()) {
  const phone = normalisePhone(input.phone);
  if (!phone) throw new BookingError("Please enter a valid phone number");

  const startMs = Date.parse(input.startAt);
  const sel = await loadSelection(db, input.services, input.addons);
  if (sel.quote.depositPaise < BOOKING.minDepositPaise) {
    throw new BookingError("Online booking is not available for this selection. Please message us on WhatsApp.");
  }

  const date = istToday(startMs);
  if (date > istToday(now + BOOKING.maxAdvanceDays * 86_400_000)) {
    throw new BookingError("That date is too far ahead. Please pick an earlier date.");
  }
  const slots = await getAvailability(db, date, sel.quote, now);
  if (!slots.includes(startMs)) throw new SlotTakenError("That time is no longer available. Please pick another.");

  const endMs = startMs + (sel.quote.serviceMin + sel.quote.bufferMin) * MIN;
  const holdExpiresAt = new Date(now + BOOKING.holdMinutes * MIN);
  const manageToken = newToken();

  try {
    return await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({ status: "expired", updatedAt: new Date(now) })
        .where(and(eq(bookings.status, "held"), lte(bookings.holdExpiresAt, new Date(now))));

      const live = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(bookings)
        .innerJoin(customers, eq(bookings.customerId, customers.id))
        .where(and(eq(customers.phone, phone), eq(bookings.status, "held"), gt(bookings.holdExpiresAt, new Date(now))));
      if ((live[0]?.n ?? 0) >= BOOKING.maxLiveHoldsPerPhone) {
        throw new BookingError("You already have bookings waiting for payment. Please complete them or wait a few minutes.");
      }
      const recent = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(bookings)
        .innerJoin(customers, eq(bookings.customerId, customers.id))
        .where(and(eq(customers.phone, phone), gt(bookings.createdAt, new Date(now - 60 * MIN))));
      if ((recent[0]?.n ?? 0) >= BOOKING.maxHoldsPerPhonePerHour) {
        throw new BookingError("Too many booking attempts. Please try again later or message us on WhatsApp.");
      }

      const [cust] = await tx
        .insert(customers)
        .values({ name: input.name, phone, email: input.email || null })
        .returning({ id: customers.id });

      const [b] = await tx
        .insert(bookings)
        .values({
          customerId: cust.id,
          startAt: new Date(startMs),
          endAt: new Date(endMs),
          status: "held",
          holdExpiresAt,
          totalPaise: sel.quote.totalPaise,
          depositPaise: sel.quote.depositPaise,
          source: "web",
          notes: input.notes || null,
          manageToken,
        })
        .returning({ id: bookings.id });

      await tx.insert(bookingItems).values([
        ...sel.services.map((s) => ({
          bookingId: b.id,
          serviceId: s.id,
          nameSnapshot: s.name,
          pricePaise: s.pricePaise,
          durationMin: s.durationMin,
        })),
        ...sel.addOns.map((a) => ({
          bookingId: b.id,
          addOnId: a.id,
          nameSnapshot: a.name,
          pricePaise: a.pricePaise,
          durationMin: a.durationMin,
        })),
      ]);

      return {
        bookingId: b.id,
        manageToken,
        startAt: new Date(startMs).toISOString(),
        endAt: new Date(endMs).toISOString(),
        holdExpiresAt: holdExpiresAt.toISOString(),
        quote: sel.quote,
      };
    });
  } catch (e) {
    if (pgCode(e) === "23P01") throw new SlotTakenError("That time was just taken by someone else. Please pick another.");
    throw e;
  }
}
