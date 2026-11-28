import type { Metadata } from "next";
import BookingFlow from "@/components/booking/BookingFlow";
import { getServicesData } from "@/lib/content";
import { readEnv } from "@/lib/env";
import { waLink } from "@/lib/format";
import { BOOKING } from "@/lib/booking/config";
import { istToday } from "@/lib/booking/slots";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book online | Jia's Nailroom",
  description: "Choose your services, pick a time and reserve your slot at Jia's Nailroom, Amritsar.",
};

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const { menu, info } = await getServicesData();
  const wa = waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`);
  const enabled = readEnv("ONLINE_BOOKING_ENABLED") === "true";
  const now = Date.now();
  const wanted = Number(service);
  const initialServiceId = Number.isInteger(wanted) && menu.groups.some((g) => g.items.some((s) => s.id === wanted)) ? wanted : undefined;

  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Reserve your set</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Book <em className="text-petal">online</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      {!enabled || menu.groups.length === 0 ? (
        <div className="mt-10">
          <p className="max-w-xl text-plum/75">Online booking is opening soon. For now, message us on WhatsApp and we will fix a time with you.</p>
          <a href={wa} target="_blank" rel="noreferrer" className="mt-8 inline-block rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum">
            Book on WhatsApp
          </a>
        </div>
      ) : (
        <div className="mt-10">
          <BookingFlow
            groups={menu.groups.map((g) => ({
              id: g.cat.id,
              name: g.cat.name,
              items: g.items.map((s) => ({ id: s.id, name: s.name, description: s.description, pricePaise: s.pricePaise, durationMin: s.durationMin })),
            }))}
            addOns={menu.addOns.map((a) => ({ id: a.id, name: a.name, pricePaise: a.pricePaise, durationMin: a.durationMin }))}
            siteKey={readEnv("TURNSTILE_SITE_KEY") ?? ""}
            minDate={istToday(now)}
            maxDate={istToday(now + BOOKING.maxAdvanceDays * 86_400_000)}
            whatsappHref={wa}
            initialServiceId={initialServiceId}
          />
        </div>
      )}
    </section>
  );
}
