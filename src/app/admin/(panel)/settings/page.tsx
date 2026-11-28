import { asc, gte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { seoPaths } from "@/lib/seo-paths";
import { blockedDates, businessHours, seoPages } from "@/db/schema";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import { Notice, PageHeader, Panel } from "@/components/admin/ui";
import {
  addBlockedDate,
  deleteBlockedDate,
  saveBookingSettings,
  saveContact,
  saveHours,
  saveSeo,
} from "./actions";

export const dynamic = "force-dynamic";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SECTIONS = [
  { id: "contact", label: "Contact" },
  { id: "booking", label: "Booking and alerts" },
  { id: "hours", label: "Opening hours" },
  { id: "holidays", label: "Holidays" },
  { id: "seo", label: "Search text" },
];

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, string | number>) : {});
const hm = (t: string | null) => (t ? t.slice(0, 5) : "");

function Group({ title, description, children, cols = "sm:grid-cols-2" }: { title: string; description?: string; children: React.ReactNode; cols?: string }) {
  return (
    <fieldset className="rounded-xl border border-mauve/50 p-4">
      <legend className="eyebrow px-2 text-[0.62rem] text-orchid">{title}</legend>
      {description && <p className="mb-3 text-xs text-plum/65">{description}</p>}
      <div className={`grid gap-3 ${cols}`}>{children}</div>
    </fieldset>
  );
}

function SaveRow({ children }: { children: React.ReactNode }) {
  return <div className="flex justify-end border-t border-mauve/30 pt-4">{children}</div>;
}

export default async function SettingsPage() {
  const { db, close } = getDb();
  let s: Record<string, unknown> = {};
  let hours: (typeof businessHours.$inferSelect)[] = [];
  let blocked: (typeof blockedDates.$inferSelect)[] = [];
  let seo: (typeof seoPages.$inferSelect)[] = [];
  let error = false;
  try {
    s = await getAllSettings(db);
    hours = await db.select().from(businessHours).orderBy(asc(businessHours.weekday));
    const today = new Date().toISOString().slice(0, 10);
    blocked = await db.select().from(blockedDates).where(gte(blockedDates.date, today)).orderBy(asc(blockedDates.date));
    seo = await db.select().from(seoPages);
  } catch {
    error = true;
  } finally {
    await close();
  }

  const contact = obj(s.contact);
  const refund = obj(s.refund_rules);
  const notify = obj(s.notifications);
  const policy = typeof s.cancellation_policy === "string" ? s.cancellation_policy : "";
  const deposit = typeof s.deposit_percent === "number" ? s.deposit_percent : 30;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" description="Studio details, booking rules and alerts. Each section has its own save button, and changes appear on the website and in booking straight away." />

      {error && (
        <Notice tone="bad">Could not load settings right now. Do not save until this page loads correctly, or you may overwrite your settings with defaults. Refresh the page.</Notice>
      )}

      <nav aria-label="Settings sections" className="mb-8 flex flex-wrap gap-2">
        {SECTIONS.map((x) => (
          <a key={x.id} href={`#${x.id}`} className="rounded-full border border-mauve bg-white px-4 py-1.5 text-xs transition hover:border-orchid hover:bg-petal/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">
            {x.label}
          </a>
        ))}
      </nav>

      <div className="space-y-8">
        <Panel id="contact" title="Studio and contact" description="Shown on the Contact page, in the footer and used for WhatsApp links.">
          <ActionForm action={saveContact} className="space-y-4" successText="Contact details saved.">
            <Group title="Reach the studio">
              <div><label className="label" htmlFor="c-phone">Phone</label><input id="c-phone" name="phone" defaultValue={contact.phone ?? "+91 99880 88324"} className="field" /></div>
              <div><label className="label" htmlFor="c-wa">WhatsApp</label><input id="c-wa" name="whatsapp" defaultValue={contact.whatsapp ?? "919988088324"} className="field" /></div>
              <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" name="email" defaultValue={contact.email ?? ""} className="field" /></div>
              <div><label className="label" htmlFor="c-ig">Instagram</label><input id="c-ig" name="instagram" defaultValue={contact.instagram ?? "@jias_nailroom"} className="field" /></div>
            </Group>
            <Group title="Location">
              <div className="sm:col-span-2"><label className="label" htmlFor="c-addr">Address</label><input id="c-addr" name="addressLine" defaultValue={contact.addressLine ?? "Basant Avenue"} className="field" /></div>
              <div><label className="label" htmlFor="c-city">City</label><input id="c-city" name="city" defaultValue={contact.city ?? "Amritsar"} className="field" /></div>
              <div>
                <label className="label" htmlFor="c-map">Google Maps link</label>
                <input id="c-map" name="mapUrl" defaultValue={contact.mapUrl ?? ""} className="field" />
                <span className="hint">The website map is drawn from the address. For an exact pin, ask your developer to set MAP_EMBED_URL.</span>
              </div>
            </Group>
            <SaveRow><SubmitButton>Save contact</SubmitButton></SaveRow>
          </ActionForm>
        </Panel>

        <Panel id="booking" title="Booking, refunds and alerts" description="How deposits, cancellations and booking notifications work.">
          <ActionForm action={saveBookingSettings} className="space-y-4" successText="Booking settings saved.">
            <Group title="Deposit and refunds" cols="sm:grid-cols-3">
              <div><label className="label" htmlFor="b-dep">Default deposit (%)</label><input id="b-dep" name="depositPercent" type="number" min="0" max="100" defaultValue={deposit} className="field" /></div>
              <div><label className="label" htmlFor="b-cr">Refund if client cancels (%)</label><input id="b-cr" name="clientRefundPercent" type="number" min="0" max="100" defaultValue={refund.clientPercent ?? 50} className="field" /></div>
              <div><label className="label" htmlFor="b-or">Refund if salon cancels (%)</label><input id="b-or" name="ownerRefundPercent" type="number" min="0" max="100" defaultValue={refund.ownerPercent ?? 100} className="field" /></div>
            </Group>
            <Group title="Cancellation policy" cols="grid-cols-1">
              <div>
                <label className="label" htmlFor="b-pol">Policy text</label>
                <textarea id="b-pol" name="policy" rows={3} defaultValue={policy} className="field" />
                <span className="hint">Shown to clients when they book.</span>
              </div>
            </Group>
            <Group title="Notifications" description="Where you are told about new bookings.">
              <div><label className="label" htmlFor="b-mail">Owner email for booking alerts</label><input id="b-mail" name="ownerEmail" defaultValue={notify.ownerEmail ?? ""} className="field" /></div>
              <div><label className="label" htmlFor="b-tg">Telegram chat ID</label><input id="b-tg" name="telegramChatId" defaultValue={notify.telegramChatId ?? ""} className="field" /></div>
            </Group>
            <SaveRow><SubmitButton>Save booking settings</SubmitButton></SaveRow>
          </ActionForm>
        </Panel>

        <Panel id="hours" title="Opening hours" description="Clients can only book inside these hours.">
          <ActionForm action={saveHours} className="space-y-3" successText="Opening hours saved.">
            <div className="hidden grid-cols-[7rem_1fr_1fr_auto] gap-2 px-1 text-xs text-plum/60 sm:grid">
              <span>Day</span><span>Opens</span><span>Closes</span><span className="w-16">Closed</span>
            </div>
            {days.map((name, d) => {
              const h = hours.find((x) => x.weekday === d);
              return (
                <div key={d} className="grid grid-cols-[1fr_1fr] items-center gap-2 rounded-xl border border-mauve/30 p-3 sm:grid-cols-[7rem_1fr_1fr_auto] sm:border-0 sm:p-0">
                  <span className="col-span-2 font-medium sm:col-span-1">{name}</span>
                  <input name={`open_${d}`} type="time" aria-label={`${name} opens`} defaultValue={hm(h?.openTime ?? "10:00")} className="field" />
                  <input name={`close_${d}`} type="time" aria-label={`${name} closes`} defaultValue={hm(h?.closeTime ?? "19:00")} className="field" />
                  <label className="col-span-2 flex w-16 items-center gap-1.5 text-xs sm:col-span-1">
                    <input type="checkbox" name={`closed_${d}`} defaultChecked={h?.closed ?? d === 0} className="h-4 w-4 accent-[#4A355B]" /> Closed
                  </label>
                </div>
              );
            })}
            <SaveRow><SubmitButton>Save hours</SubmitButton></SaveRow>
          </ActionForm>
        </Panel>

        <Panel id="holidays" title="Holidays and blocked time" description="Block a day or a time range so clients cannot book it.">
          {blocked.length === 0 ? (
            <p className="mb-4 rounded-xl border border-dashed border-mauve/60 p-4 text-sm text-plum/60">No upcoming blocked dates.</p>
          ) : (
            <ul className="mb-5 divide-y divide-mauve/30 overflow-hidden rounded-xl border border-mauve/40">
              {blocked.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                  <span>
                    <strong className="font-medium">{b.date}</strong>
                    {b.startTime ? ` ${hm(b.startTime)}-${hm(b.endTime)}` : " (all day)"}
                    {b.reason ? ` \u00b7 ${b.reason}` : ""}
                  </span>
                  <ActionForm action={deleteBlockedDate} successText="Removed.">
                    <input type="hidden" name="id" value={b.id} />
                    <SubmitButton className="btn btn-danger btn-sm" pendingText="Removing..." confirmText="Remove this blocked time? Clients will be able to book it again.">Remove</SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addBlockedDate} className="space-y-4" successText="Blocked." resetOnSuccess>
            <Group title="Block a new time" cols="sm:grid-cols-4">
              <div><label className="label" htmlFor="h-date">Date</label><input id="h-date" name="date" type="date" required className="field" /></div>
              <div><label className="label" htmlFor="h-from">From (optional)</label><input id="h-from" name="startTime" type="time" className="field" /></div>
              <div><label className="label" htmlFor="h-to">To (optional)</label><input id="h-to" name="endTime" type="time" className="field" /></div>
              <div><label className="label" htmlFor="h-why">Reason</label><input id="h-why" name="reason" className="field" /></div>
            </Group>
            <SaveRow><SubmitButton pendingText="Blocking...">Block time</SubmitButton></SaveRow>
          </ActionForm>
        </Panel>

        <Panel id="seo" title="Search engine text" description="The title and description that appear in Google results for each page.">
          <ActionForm action={saveSeo} className="space-y-4" successText="Search text saved.">
            {seoPaths.map((path, i) => {
              const row = seo.find((x) => x.path === path);
              return (
                <Group key={path} title={path === "/" ? "Home" : path} cols="grid-cols-1">
                  <div>
                    <label className="label" htmlFor={`seo-t-${i}`}>Title (max 70)</label>
                    <input id={`seo-t-${i}`} name={`title_${i}`} defaultValue={row?.title ?? ""} className="field" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`seo-d-${i}`}>Description (max 200)</label>
                    <textarea id={`seo-d-${i}`} name={`description_${i}`} rows={2} defaultValue={row?.description ?? ""} className="field" />
                  </div>
                </Group>
              );
            })}
            <SaveRow><SubmitButton>Save search text</SubmitButton></SaveRow>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
