import { eq } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { bookings, customers } from "@/db/schema";
import { safeEqual } from "@/lib/payments/signature";

type Db = ReturnType<typeof getDb>["db"];

export function sameOriginOk(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// The booking id alone is not enough: the caller must also know the private token.
export async function loadBookingByToken(db: Db, bookingId: string, token: string) {
  const [row] = await db
    .select({ booking: bookings, customer: customers })
    .from(bookings)
    .innerJoin(customers, eq(bookings.customerId, customers.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  if (!row || !row.booking.manageToken || !safeEqual(row.booking.manageToken, token)) return null;
  return row;
}
