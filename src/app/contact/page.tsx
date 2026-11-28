import type { Metadata } from "next";
import { getContactData, getSeo } from "@/lib/content";
import { waLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo("/contact");
  return {
    title: seo?.title || "Contact | Jia's Nailroom",
    description: seo?.description || undefined,
  };
}

const btn = "rounded-full border border-gold/60 px-6 py-3 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-plum hover:text-ivoria";

export default async function ContactPage() {
  const info = await getContactData();

  return (
    <section className="mx-auto max-w-4xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Get in touch</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Visit <em className="text-petal">the nailroom</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <div className="space-y-2">
          <p className="eyebrow text-mauve">Address</p>
          <p className="font-serif text-2xl">{info.addressLine}</p>
          <p className="text-plum/70">{info.city}, {info.region}, {info.country}</p>
          <a href={info.mapsUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm underline decoration-gold underline-offset-4">Open in Google Maps</a>
        </div>
        <div className="space-y-2">
          <p className="eyebrow text-mauve">Hours</p>
          {info.hours.length === 0 ? (
            <p className="text-plum/80">Message us for opening hours.</p>
          ) : (
            info.hours.map((h) => (
              <p key={h.day} className="flex justify-between gap-6 text-plum/80">
                <span>{h.day}</span>
                <span>{h.text}</span>
              </p>
            ))
          )}
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-4">
        <a href={`tel:${info.phoneTel}`} className={btn}>Call {info.phoneDisplay}</a>
        <a href={waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`)} target="_blank" rel="noreferrer" className={btn}>WhatsApp</a>
        <a href={info.instagramUrl} target="_blank" rel="noreferrer" className={btn}>Instagram</a>
        {info.email && <a href={`mailto:${info.email}`} className={btn}>Email</a>}
      </div>
      {info.bulkOrders && <p className="mt-8 text-sm text-plum/70">Bulk orders are welcome - message us on WhatsApp.</p>}
    </section>
  );
}
