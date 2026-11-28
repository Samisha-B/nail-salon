import type { Metadata } from "next";
import Link from "next/link";
import { getContactData, getSeo } from "@/lib/content";
import { waLink } from "@/lib/format";
import { resolveMap } from "@/lib/map";
import MapEmbed from "@/components/ui/MapEmbed";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo("/contact");
  return {
    title: seo?.title || "Contact | Jia's Nailroom",
    description: seo?.description || undefined,
  };
}

const btn = "rounded-full border border-plum/40 px-6 py-3 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum active:scale-95";

export default async function ContactPage() {
  const info = await getContactData();
  const map = resolveMap(info);

  return (
    <section className="mx-auto max-w-5xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">Get in touch</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Visit <em className="text-petal">the nailroom</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Link href="/book" className="rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95">
          Book an Appointment
        </Link>
        <a href={waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`)} target="_blank" rel="noreferrer" className={btn}>WhatsApp</a>
        <a href={`tel:${info.phoneTel}`} className={btn}>Call {info.phoneDisplay}</a>
        <a href={info.instagramUrl} target="_blank" rel="noreferrer" className={btn}>Instagram</a>
        {info.email && <a href={`mailto:${info.email}`} className={btn}>Email</a>}
      </div>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <div className="space-y-2">
          <p className="eyebrow text-mauve">Address</p>
          <p className="font-serif text-2xl">{info.addressLine}</p>
          <p className="text-plum/70">{info.city}, {info.region}, {info.country}</p>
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

      <div className="mt-12">
        <MapEmbed {...map} />
      </div>

      {info.bulkOrders && <p className="mt-8 text-sm text-plum/70">Bulk orders are welcome - message us on WhatsApp.</p>}
    </section>
  );
}
