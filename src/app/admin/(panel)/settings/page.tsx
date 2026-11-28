import { asc, gte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { seoPaths } from "@/lib/seo-paths";
import { blockedDates, businessHours, seoPages } from "@/db/schema";
import {
  addBlockedDate,
  deleteBlockedDate,
  saveBookingSettings,
  saveContact,
  saveHours,
  saveSeo,
} from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm";
const btn = "rounded-full bg-[#4A355B] px-5 py-2 text-xs uppercase tracking-widest text-[#FFFCF4]";
const card = "rounded-2xl bg-[#BFA2DC]/20 p-5";
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, string | number>) : {});
const hm = (t: string | null) => (t ? t.slice(0, 5) : "");

export default async function SettingsPage() {
  const { db, close } = getDb();
  let s: Record<string, unknown> = {};
  let hours: (typeof businessHours.$inferSelect)[] = [];
  let blocked: (typeof blockedDates.$inferSelect)[] = [];
  let seo: (typeof seoPages.$inferSelect)[] = [];
  try {
    s = await getAllSettings(db);
    hours = await db.select().from(businessHours).orderBy(asc(businessHours.weekday));
    const today = new Date().toISOString().slice(0, 10);
    blocked = await db.select().from(blockedDates).where(gte(blockedDates.date, today)).orderBy(asc(blockedDates.date));
    seo = await db.select().from(seoPages);
  } finally {
    await close();
  }

  const contact = obj(s.contact);
  const refund = obj(s.refund_rules);
  const notify = obj(s.notifications);
  const policy = typeof s.cancellation_policy === "string" ? s.cancellation_policy : "";
  const deposit = typeof s.deposit_percent === "number" ? s.deposit_percent : 30;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <h1 className="font-serif text-3xl">Settings</h1>

      <section className={card}>
        <h2 className="mb-3 font-serif text-xl">Contact</h2>
        <form action={saveContact} className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs">Phone<input name="phone" defaultValue={contact.phone ?? "+91 99880 88324"} className={input} /></label>
          <label className="text-xs">WhatsApp<input name="whatsapp" defaultValue={contact.whatsapp ?? "919988088324"} className={input} /></label>
          <label className="text-xs">Email<input name="email" defaultValue={contact.email ?? ""} className={input} /></label>
          <label className="text-xs">Instagram<input name="instagram" defaultValue={contact.instagram ?? "@jias_nailroom"} className={input} /></label>
          <label className="text-xs sm:col-span-2">Address<input name="addressLine" defaultValue={contact.addressLine ?? "Basant Avenue"} className={input} /></label>
          <label className="text-xs">City<input name="city" defaultValue={contact.city ?? "Amritsar"} className={input} /></label>
          <label className="text-xs">Google Maps link<input name="mapUrl" defaultValue={contact.mapUrl ?? ""} className={input} /></label>
          <div className="sm:col-span-2"><button className={btn}>Save contact</button></div>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-serif text-xl">Booking, refunds and alerts</h2>
        <form action={saveBookingSettings} className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs">Default deposit (%)<input name="depositPercent" type="number" min="0" max="100" defaultValue={deposit} className={input} /></label>
          <label className="text-xs">Refund if client cancels (%)<input name="clientRefundPercent" type="number" min="0" max="100" defaultValue={refund.clientPercent ?? 50} className={input} /></label>
          <label className="text-xs">Refund if salon cancels (%)<input name="ownerRefundPercent" type="number" min="0" max="100" defaultValue={refund.ownerPercent ?? 100} className={input} /></label>
          <label className="text-xs sm:col-span-3">Cancellation policy (shown to clients)<textarea name="policy" rows={3} defaultValue={policy} className={input} /></label>
          <label className="text-xs sm:col-span-2">Owner email for booking alerts<input name="ownerEmail" defaultValue={notify.ownerEmail ?? ""} className={input} /></label>
          <label className="text-xs">Telegram chat ID<input name="telegramChatId" defaultValue={notify.telegramChatId ?? ""} className={input} /></label>
          <div className="sm:col-span-3"><button className={btn}>Save booking settings</button></div>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-serif text-xl">Opening hours</h2>
        <form action={saveHours} className="space-y-2">
          {days.map((name, d) => {
            const h = hours.find((x) => x.weekday === d);
            return (
              <div key={d} className="grid grid-cols-[6rem_1fr_1fr_auto] items-center gap-2 text-sm">
                <span>{name}</span>
                <input name={`open_${d}`} type="time" defaultValue={hm(h?.openTime ?? "10:00")} className={input} />
                <input name={`close_${d}`} type="time" defaultValue={hm(h?.closeTime ?? "19:00")} className={input} />
                <label className="flex items-center gap-1 text-xs">
                  <input type="checkbox" name={`closed_${d}`} defaultChecked={h?.closed ?? d === 0} /> Closed
                </label>
              </div>
            );
          })}
          <button className={btn}>Save hours</button>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-serif text-xl">Holidays and blocked time</h2>
        {blocked.length > 0 && (
          <ul className="mb-4 space-y-2">
            {blocked.map((b) => (
              <li key={b.id} className="flex items-center justify-between rounded-xl bg-white p-3 text-sm">
                <span>
                  {b.date}
                  {b.startTime ? ` ${hm(b.startTime)}-${hm(b.endTime)}` : " (all day)"}
                  {b.reason ? ` · ${b.reason}` : ""}
                </span>
                <form action={deleteBlockedDate}>
                  <input type="hidden" name="id" value={b.id} />
                  <button className="text-xs underline">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addBlockedDate} className="grid gap-3 sm:grid-cols-4">
          <label className="text-xs">Date<input name="date" type="date" required className={input} /></label>
          <label className="text-xs">From (optional)<input name="startTime" type="time" className={input} /></label>
          <label className="text-xs">To (optional)<input name="endTime" type="time" className={input} /></label>
          <label className="text-xs">Reason<input name="reason" className={input} /></label>
          <div className="sm:col-span-4"><button className={btn}>Block</button></div>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-serif text-xl">Search engine text</h2>
        <form action={saveSeo} className="space-y-4">
          {seoPaths.map((path, i) => {
            const row = seo.find((x) => x.path === path);
            return (
              <div key={path} className="space-y-2">
                <p className="text-sm font-medium">{path === "/" ? "Home" : path}</p>
                <input name={`title_${i}`} placeholder="Title (max 70)" defaultValue={row?.title ?? ""} className={input} />
                <textarea name={`description_${i}`} rows={2} placeholder="Description (max 200)" defaultValue={row?.description ?? ""} className={input} />
              </div>
            );
          })}
          <button className={btn}>Save SEO text</button>
        </form>
      </section>
    </div>
  );
}
