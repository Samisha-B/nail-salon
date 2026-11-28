import { and, eq, gt, inArray, lt } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { addOns, blockedDates, bookings, businessHours, services } from "@/db/schema";
import { BOOKING } from "@/lib/booking/config";
import { computeQuote, type Quote } from "@/lib/booking/quote";
import {
  MIN,
  generateSlots,
  istDayStart,
  istMinutesToMs,
  istWeekday,
  parseTimeToMinutes,
  type Interval,
} from "@/lib/booking/slots";

type Db = ReturnType<typeof getDb>["db"];

export class BookingError extends Error {}

export async function loadSelection(db: Db, serviceIds: number[], addOnIds: number[]) {
  const sIds = Array.from(new Set(serviceIds));
  const aIds = Array.from(new Set(addOnIds));
  if (sIds.length === 0) throw new BookingError("Choose at least one service");

  const svc = await db.select().from(services).where(and(inArray(services.id, sIds), eq(services.active, true)));
  if (svc.length !== sIds.length) throw new BookingError("One or more services are unavailable");
  const adds = aIds.length
    ? await db.select().from(addOns).where(and(inArray(addOns.id, aIds), eq(addOns.active, true)))
    : [];
  if (adds.length !== aIds.length) throw new BookingError("One or more add-ons are unavailable");

  const settings = await getAllSettings(db);
  const pct = typeof settings.deposit_percent === "number" ? settings.deposit_percent : 30;

  const quote = computeQuote(
    svc.map((s) => ({
      pricePaise: s.pricePaise,
      durationMin: s.durationMin,
      bufferMin: s.bufferMin,
      depositType: s.depositType === "fixed" ? ("fixed" as const) : ("percent" as const),
      depositValue: s.depositValue,
    })),
    adds.map((a) => ({ pricePaise: a.pricePaise, durationMin: a.durationMin })),
    pct,
  );
  return { services: svc, addOns: adds, quote };
}

// A held booking whose hold has run out no longer blocks time.
export const isLiveBooking = (r: { status: string; holdExpiresAt: Date | null }, now: number) =>
  !(r.status === "held" && r.holdExpiresAt && r.holdExpiresAt.getTime() <= now);

export async function getAvailability(
  db: Db,
  date: string,
  quote: Pick<Quote, "serviceMin" | "bufferMin">,
  now: number = Date.now(),
): Promise<number[]> {
  const hoursRows = await db.select().from(businessHours).where(eq(businessHours.weekday, istWeekday(date))).limit(1);
  const h = hoursRows[0];
  const open = h && !h.closed && h.openTime && h.closeTime ? parseTimeToMinutes(h.openTime) : null;
  const close = h && !h.closed && h.openTime && h.closeTime ? parseTimeToMinutes(h.closeTime) : null;
  if (open == null || close == null) return [];

  const blockedRows = await db.select().from(blockedDates).where(eq(blockedDates.date, date));
  const blocked: Interval[] = [];
  for (const r of blockedRows) {
    if (!r.startTime || !r.endTime) return [];
    blocked.push({
      start: istMinutesToMs(date, parseTimeToMinutes(r.startTime)),
      end: istMinutesToMs(date, parseTimeToMinutes(r.endTime)),
    });
  }

  const dayStart = istDayStart(date);
  const dayEnd = dayStart + 24 * 60 * MIN;
  const rows = await db
    .select({ startAt: bookings.startAt, endAt: bookings.endAt, status: bookings.status, holdExpiresAt: bookings.holdExpiresAt })
    .from(bookings)
    .where(
      and(
        inArray(bookings.status, ["held", "confirmed"]),
        lt(bookings.startAt, new Date(dayEnd)),
        gt(bookings.endAt, new Date(dayStart)),
      ),
    );
  const busy: Interval[] = rows
    .filter((r) => isLiveBooking(r, now))
    .map((r) => ({ start: r.startAt.getTime(), end: r.endAt.getTime() }));

  return generateSlots({
    date,
    open,
    close,
    serviceMin: quote.serviceMin,
    bufferMin: quote.bufferMin,
    busy,
    blocked,
    now,
    stepMin: BOOKING.stepMin,
    leadMin: BOOKING.leadMin,
  });
}
