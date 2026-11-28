import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { services } from "@/db/schema";
import { inr } from "@/lib/format";
import { createManual } from "../actions";

export const dynamic = "force-dynamic";

const field = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white p-2";

export default async function NewManualBooking() {
  await requireAdmin();
  const { db, close } = getDb();
  try {
    const list = await db.select().from(services).where(eq(services.active, true)).orderBy(asc(services.sortOrder));
    return (
      <div className="mx-auto max-w-xl">
        <h1 className="mb-2 font-serif text-3xl">Add a booking</h1>
        <p className="mb-6 text-sm opacity-70">For walk-ins and Instagram or WhatsApp clients. Times are in IST. No online deposit is taken.</p>
        <form action={createManual} className="space-y-4">
          <label className="block text-sm">Name<input name="name" required minLength={2} className={field} /></label>
          <label className="block text-sm">Phone<input name="phone" required inputMode="tel" className={field} /></label>
          <fieldset className="text-sm">
            <legend className="mb-1">Services</legend>
            <div className="space-y-1">
              {list.map((s) => (
                <label key={s.id} className="flex items-center gap-2">
                  <input type="checkbox" name="service" value={s.id} />
                  {s.name} <span className="opacity-60">({s.durationMin} min, {inr(s.pricePaise)})</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm">Date and time<input type="datetime-local" name="when" required className={field} /></label>
          <label className="block text-sm">Notes<textarea name="notes" maxLength={300} rows={2} className={field} /></label>
          <div className="flex items-center gap-4">
            <button type="submit" className="rounded-full bg-[#BFA2DC] px-5 py-2 text-sm font-medium">Add booking</button>
            <a href="/admin/bookings" className="text-sm underline">Back</a>
          </div>
        </form>
      </div>
    );
  } finally {
    await close();
  }
}
