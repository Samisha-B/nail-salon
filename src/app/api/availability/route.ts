import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { BOOKING } from "@/lib/booking/config";
import { istClock, istToday, isValidDate } from "@/lib/booking/slots";
import { BookingError, getAvailability, loadSelection } from "@/lib/booking/load";
import { fmtTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const idList = z.array(z.number().int().positive()).max(10);
const ids = (s: string | null) => (s ? s.split(",").filter(Boolean).map(Number) : []);
const bad = (message: string) => NextResponse.json({ error: message }, { status: 400 });

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const date = p.get("date") ?? "";
  const services = idList.safeParse(ids(p.get("services")));
  const addons = idList.safeParse(ids(p.get("addons")));
  if (!services.success || !addons.success || services.data.length === 0) return bad("Choose at least one valid service");

  const now = Date.now();
  const today = istToday(now);
  const last = istToday(now + BOOKING.maxAdvanceDays * 86_400_000);
  if (!isValidDate(date) || date < today || date > last) return bad("Pick a valid date within the booking window");

  const { db, close } = getDb();
  try {
    const sel = await loadSelection(db, services.data, addons.data);
    const slots = await getAvailability(db, date, sel.quote, now);
    return NextResponse.json(
      {
        date,
        quote: sel.quote,
        slots: slots.map((ms) => ({ startAt: new Date(ms).toISOString(), label: fmtTime(istClock(ms)) })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof BookingError) return bad(e.message);
    console.error("availability failed", e);
    return NextResponse.json({ error: "Could not load availability" }, { status: 500 });
  } finally {
    await close();
  }
}
