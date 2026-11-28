import type { Metadata } from "next";
import { salon, whatsappLink } from "@/config/salon";

export const metadata: Metadata = { title: "Contact | Jia's Nailroom" };

const btn = "rounded-full border border-gold/60 px-6 py-3 text-xs uppercase tracking-[0.2em] text-plum transition hover:bg-plum hover:text-ivoria";

export default function ContactPage() {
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
          <p className="font-serif text-2xl">{salon.address.line}</p>
          <p className="text-plum/70">{salon.address.city}, {salon.address.region}, {salon.address.country}</p>
          <a href={salon.mapsUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm underline decoration-gold underline-offset-4">Open in Google Maps</a>
        </div>
        <div className="space-y-2">
          <p className="eyebrow text-mauve">Hours</p>
          {salon.hours.map((h) => (
            <p key={h.days} className="text-plum/80">{h.days}: {h.time}</p>
          ))}
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-4">
        <a href={`tel:${salon.phoneTel}`} className={btn}>Call {salon.phoneDisplay}</a>
        <a href={whatsappLink()} target="_blank" rel="noreferrer" className={btn}>WhatsApp</a>
        <a href={salon.instagram.url} target="_blank" rel="noreferrer" className={btn}>Instagram</a>
      </div>
      {salon.bulkOrders && <p className="mt-8 text-sm text-plum/70">Bulk orders are welcome - message us on WhatsApp.</p>}
    </section>
  );
}
