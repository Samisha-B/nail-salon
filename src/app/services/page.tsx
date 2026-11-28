import type { Metadata } from "next";
import { getSeo, getServicesData } from "@/lib/content";
import { inr, waLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo("/services");
  return {
    title: seo?.title || "Services | Jia's Nailroom",
    description: seo?.description || undefined,
  };
}

export default async function ServicesPage() {
  const { menu, info } = await getServicesData();
  const wa = waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`);

  return (
    <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">The menu</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Our <em className="text-petal">services</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      {menu.groups.length === 0 ? (
        <p className="mt-12 max-w-xl text-plum/70">Our menu is being updated. Message us on WhatsApp for services and prices.</p>
      ) : (
        menu.groups.map(({ cat, items }) => (
          <div key={cat.id} id={cat.slug} className="mt-14">
            <h2 className="font-serif text-3xl text-plum">{cat.name}</h2>
            {cat.description && <p className="mt-2 max-w-xl text-sm text-plum/70">{cat.description}</p>}
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((s) => (
                <li key={s.id} className="rounded-2xl border border-gold/40 bg-white/40 p-6">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-serif text-2xl text-plum">{s.name}</p>
                    <p className="font-serif text-xl text-plum">{inr(s.pricePaise)}</p>
                  </div>
                  <p className="eyebrow mt-2 text-[0.62rem] text-mauve">{s.durationMin} min</p>
                  {s.description && <p className="mt-3 text-sm text-plum/70">{s.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      {menu.addOns.length > 0 && (
        <div className="mt-14">
          <h2 className="font-serif text-3xl text-plum">Add-ons</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {menu.addOns.map((a) => (
              <li key={a.id} className="flex items-baseline justify-between rounded-2xl border border-gold/40 bg-white/40 px-6 py-4">
                <span className="text-plum">{a.name}</span>
                <span className="font-serif text-lg text-plum">+{inr(a.pricePaise)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-16">
        <a href={wa} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum">
          Book on WhatsApp
        </a>
      </div>
    </section>
  );
}
